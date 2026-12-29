import cv2
import numpy as np
import pymupdf
import pytesseract
from pytesseract import Output
from celery import shared_task

from .models import ApplicationDocument, OCRResult
from .services import extract_fields_and_check_consistency

TESS_CONFIG = "--oem 3 --psm 6"


def _run_tesseract_with_confidence(img) -> tuple[str, float]:
    data = pytesseract.image_to_data(img, config=TESS_CONFIG, output_type=Output.DICT)
    words = []
    confs = []
    for text, conf in zip(data.get("text", []), data.get("conf", [])):
        cleaned = (text or "").strip()
        try:
            c = float(conf)
        except (TypeError, ValueError):
            c = -1.0
        if cleaned and c >= 0:
            words.append(cleaned)
            confs.append(c)

    raw_text = pytesseract.image_to_string(img, config=TESS_CONFIG) or ""
    avg_conf = round((sum(confs) / len(confs)) / 100.0, 4) if confs else 0.0
    return raw_text.strip(), avg_conf


def _ocr_image_bytes(img_array) -> tuple[str, float]:
    h, w = img_array.shape[:2]
    # Upscale only small images; downscale huge phone photos so Tesseract stays fast
    if max(h, w) < 1200:
        img_array = cv2.resize(img_array, None, fx=1.8, fy=1.8, interpolation=cv2.INTER_CUBIC)
    elif max(h, w) > 2200:
        scale = 2200 / max(h, w)
        img_array = cv2.resize(img_array, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)

    gray = cv2.cvtColor(img_array, cv2.COLOR_BGR2GRAY)
    denoised = cv2.bilateralFilter(gray, 7, 50, 50)

    # Pass 1: CLAHE
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8)).apply(denoised)
    text_clahe, conf_clahe = _run_tesseract_with_confidence(clahe)
    if conf_clahe >= 0.75 and len(text_clahe) >= 40:
        return text_clahe, conf_clahe

    # Pass 2: Adaptive threshold fallback only when Pass 1 confidence is low
    adaptive = cv2.adaptiveThreshold(
        denoised, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 31, 11
    )
    text_adapt, conf_adapt = _run_tesseract_with_confidence(adaptive)
    if conf_adapt > conf_clahe and len(text_adapt) >= len(text_clahe) * 0.7:
        return text_adapt, conf_adapt
    return text_clahe, conf_clahe

@shared_task(bind=True, max_retries=2)
def process_document_ocr_task(self, document_id: str):
    """Extract text from digital PDFs, scanned PDFs, and images via PyMuPDF + OpenCV + Tesseract."""
    doc = ApplicationDocument.objects.select_related(
        "requirement", "application__student__user", "ocr_result"
    ).get(id=document_id)
    ocr_result = doc.ocr_result

    try:
        file_path = doc.file.path
        raw_text = ""
        confidence = 0.0
        engine_used = "pymupdf"

        if file_path.lower().endswith(".pdf"):
            with pymupdf.open(file_path) as pdf_doc:
                raw_text = "\n".join((page.get_text() or "") for page in pdf_doc).strip()
                if raw_text:
                    confidence = 0.95
                else:
                    engine_used = "pymupdf+tesseract"
                    page_texts, page_confs = [], []
                    for page in pdf_doc:
                        pix = page.get_pixmap(dpi=300)
                        img = np.frombuffer(pix.samples, dtype=np.uint8).reshape(
                            pix.height, pix.width, pix.n
                        )
                        if pix.n == 4:
                            img = cv2.cvtColor(img, cv2.COLOR_RGBA2BGR)
                        elif pix.n == 3:
                            img = cv2.cvtColor(img, cv2.COLOR_RGB2BGR)
                        else:
                            img = cv2.cvtColor(img, cv2.COLOR_GRAY2BGR)
                        p_text, p_conf = _ocr_image_bytes(img)
                        if p_text:
                            page_texts.append(p_text)
                            page_confs.append(p_conf)
                    raw_text = "\n".join(page_texts).strip()
                    confidence = round(sum(page_confs) / len(page_confs), 4) if page_confs else 0.0
        else:
            engine_used = "opencv+tesseract"
            data = np.fromfile(file_path, dtype=np.uint8)
            img = cv2.imdecode(data, cv2.IMREAD_COLOR)
            if img is None:
                raise ValueError(f"Could not decode image file: {doc.original_filename}")
            raw_text, confidence = _ocr_image_bytes(img)

        findings = extract_fields_and_check_consistency(raw_text, doc)
        ocr_result.raw_text = raw_text[:10000]
        ocr_result.detected_document_type = findings["detected_document_type"]
        ocr_result.extracted_fields = findings["extracted_fields"]
        ocr_result.missing_fields = findings["missing_fields"]
        ocr_result.inconsistencies = findings["inconsistencies"]
        ocr_result.ocr_engine = engine_used
        ocr_result.confidence_score = confidence
        ocr_result.status = OCRResult.ProcessingStatus.COMPLETED
        ocr_result.save()
        return {"document_id": str(doc.id), "engine": engine_used, "confidence": confidence, "chars": len(raw_text)}
    except Exception:
        ocr_result.status = OCRResult.ProcessingStatus.FAILED
        ocr_result.save(update_fields=["status", "updated_at"])
        raise