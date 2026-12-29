"""Step 2: PDF Rendering (PyMuPDF) and Image Preprocessing (OpenCV)."""

from dataclasses import dataclass
from pathlib import Path
from typing import List, Tuple

import cv2
import numpy as np

try:
    import fitz  # PyMuPDF
except ImportError:  # pragma: no cover
    fitz = None


@dataclass
class PreprocessedPage:
    page_number: int
    image: np.ndarray
    blur_score: float
    skew_angle: float
    is_low_quality: bool


class DocumentPreprocessor:
    """Extracts pages from PDFs/images and enhances legibility for OCR."""

    def __init__(self, dpi: int = 300, max_pages: int = 5, blur_threshold: float = 45.0):
        self.dpi = dpi
        self.max_pages = max_pages
        self.blur_threshold = blur_threshold

    def load_pages(self, file_path: str) -> List[np.ndarray]:
        path = Path(file_path)
        ext = path.suffix.lower()

        if ext == ".pdf":
            if fitz is None:
                raise RuntimeError("PyMuPDF (fitz) is required to process PDF files.")
            pages: List[np.ndarray] = []
            with fitz.open(str(path)) as doc:
                zoom = self.dpi / 72.0
                matrix = fitz.Matrix(zoom, zoom)
                for idx, page in enumerate(doc):
                    if idx >= self.max_pages:
                        break
                    pix = page.get_pixmap(matrix=matrix, alpha=False)
                    img = np.frombuffer(pix.samples, dtype=np.uint8).reshape(
                        pix.height, pix.width, pix.n
                    )
                    pages.append(cv2.cvtColor(img, cv2.COLOR_RGB2BGR))
            return pages

        img = cv2.imread(str(path))
        if img is None:
            raise ValueError(f"Could not decode image file: {file_path}")
        return [img]

    def estimate_blur(self, gray: np.ndarray) -> float:
        return float(cv2.Laplacian(gray, cv2.CV_64F).var())

    def deskew(self, gray: np.ndarray) -> Tuple[np.ndarray, float]:
        """Correct minor scan tilt (-15 to +15 degrees) using minAreaRect."""
        inv = cv2.bitwise_not(gray)
        _, thresh = cv2.threshold(inv, 0, 255, cv2.THRESH_BINARY | cv2.THRESH_OTSU)
        coords = np.column_stack(np.where(thresh > 0))
        if len(coords) < 50:
            return gray, 0.0

        angle = cv2.minAreaRect(coords)[-1]
        if angle < -45:
            angle = -(90 + angle)
        else:
            angle = -angle

        if abs(angle) < 0.5 or abs(angle) > 15.0:
            return gray, 0.0

        h, w = gray.shape[:2]
        matrix = cv2.getRotationMatrix2D((w // 2, h // 2), angle, 1.0)
        rotated = cv2.warpAffine(
            gray, matrix, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE
        )
        return rotated, round(float(angle), 2)

    def preprocess_image(self, bgr_image: np.ndarray) -> Tuple[np.ndarray, float, float]:
        """Convert to grayscale, upscale tiny scans, deskew, denoise, and threshold."""
        gray = cv2.cvtColor(bgr_image, cv2.COLOR_BGR2GRAY)

        h, w = gray.shape[:2]
        if w < 1000:
            scale = 1000.0 / max(w, 1)
            gray = cv2.resize(gray, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)

        blur_score = round(self.estimate_blur(gray), 2)
        deskewed, angle = self.deskew(gray)
        denoised = cv2.fastNlMeansDenoising(deskewed, h=10)
        enhanced = cv2.adaptiveThreshold(
            denoised,
            255,
            cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
            cv2.THRESH_BINARY,
            31,
            11,
        )
        return enhanced, blur_score, angle

    def process_file(self, file_path: str) -> List[PreprocessedPage]:
        raw_pages = self.load_pages(file_path)
        results: List[PreprocessedPage] = []
        for idx, bgr in enumerate(raw_pages, start=1):
            cleaned, blur_score, skew_angle = self.preprocess_image(bgr)
            results.append(
                PreprocessedPage(
                    page_number=idx,
                    image=cleaned,
                    blur_score=blur_score,
                    skew_angle=skew_angle,
                    is_low_quality=blur_score < self.blur_threshold,
                )
            )
        return results
