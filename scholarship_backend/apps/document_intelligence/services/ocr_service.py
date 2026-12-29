"""Step 3: Pluggable OCR Service (Tesseract default, optional PaddleOCR)."""

import os
from dataclasses import dataclass
from typing import List

import numpy as np


@dataclass
class OCRResult:
    engine: str
    full_text: str
    average_confidence: float
    page_count: int
    ocr_status: str  # "success" | "low_confidence" | "failed"


class OCRService:
    """Runs OCR over preprocessed page images using Tesseract or PaddleOCR."""

    def __init__(self, engine: str = None, lang: str = "eng"):
        self.engine = (engine or os.getenv("OCR_ENGINE", "tesseract")).lower()
        self.lang = lang
        self._paddle = None

    def _run_tesseract(self, image: np.ndarray) -> tuple[str, float]:
        import pytesseract

        tesseract_cmd = os.getenv("TESSERACT_CMD")
        if tesseract_cmd:
            pytesseract.pytesseract.tesseract_cmd = tesseract_cmd

        data = pytesseract.image_to_data(
            image, lang=self.lang, config="--oem 3 --psm 6", output_type=pytesseract.Output.DICT
        )
        words: List[str] = []
        confs: List[float] = []
        for text, conf in zip(data.get("text", []), data.get("conf", [])):
            cleaned = (text or "").strip()
            try:
                conf_val = float(conf)
            except (TypeError, ValueError):
                conf_val = -1.0
            if cleaned:
                words.append(cleaned)
            if conf_val >= 0:
                confs.append(conf_val / 100.0)

        raw_text = pytesseract.image_to_string(image, lang=self.lang, config="--oem 3 --psm 6")
        avg_conf = sum(confs) / len(confs) if confs else 0.0
        return raw_text.strip(), round(avg_conf, 3)

    def _run_paddle(self, image: np.ndarray) -> tuple[str, float]:
        if self._paddle is None:
            from paddleocr import PaddleOCR

            self._paddle = PaddleOCR(use_angle_cls=True, lang="en", show_log=False)

        result = self._paddle.ocr(image, cls=True)
        lines: List[str] = []
        confs: List[float] = []
        for block in result or []:
            for item in block or []:
                text, conf = item[1]
                lines.append(text)
                confs.append(float(conf))

        avg_conf = sum(confs) / len(confs) if confs else 0.0
        return "\n".join(lines).strip(), round(avg_conf, 3)

    def extract_text(self, page_images: List[np.ndarray]) -> OCRResult:
        if not page_images:
            return OCRResult(self.engine, "", 0.0, 0, "failed")

        texts: List[str] = []
        confidences: List[float] = []

        for img in page_images:
            if self.engine == "paddle":
                text, conf = self._run_paddle(img)
            else:
                text, conf = self._run_tesseract(img)
            if text:
                texts.append(text)
            confidences.append(conf)

        full_text = "\n\n".join(texts).strip()
        avg_conf = round(sum(confidences) / len(confidences), 3) if confidences else 0.0

        if not full_text or len(full_text) < 15:
            status = "failed"
        elif avg_conf < 0.55:
            status = "low_confidence"
        else:
            status = "success"

        return OCRResult(
            engine=self.engine,
            full_text=full_text,
            average_confidence=avg_conf,
            page_count=len(page_images),
            ocr_status=status,
        )
