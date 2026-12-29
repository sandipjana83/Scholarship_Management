"""Step 1: Document Upload Validation (extension, size, MIME, and magic bytes)."""

from pathlib import Path
from typing import BinaryIO, Tuple

ALLOWED_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png"}
ALLOWED_MIME_TYPES = {"application/pdf", "image/jpeg", "image/png"}
MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB

MAGIC_SIGNATURES = {
    ".pdf": (b"%PDF-",),
    ".jpg": (b"\xff\xd8\xff",),
    ".jpeg": (b"\xff\xd8\xff",),
    ".png": (b"\x89PNG\r\n\x1a\n",),
}


class DocumentValidationError(ValueError):
    """Raised when an uploaded file fails security or format validation."""


def validate_uploaded_document(
    file_obj: BinaryIO,
    filename: str,
    content_type: str = "",
    max_size_bytes: int = MAX_FILE_SIZE_BYTES,
) -> Tuple[str, int]:
    """Validate extension, size, MIME type, and file header magic bytes.

    Returns (normalized_extension, file_size_bytes) on success.
    """
    ext = Path(filename or "").suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise DocumentValidationError(
            f"Unsupported file extension '{ext}'. Allowed: PDF, JPG, JPEG, PNG."
        )

    if content_type and content_type.lower() not in ALLOWED_MIME_TYPES:
        raise DocumentValidationError(
            f"Unsupported MIME type '{content_type}'. Allowed: application/pdf, image/jpeg, image/png."
        )

    pos = file_obj.tell()
    file_obj.seek(0, 2)
    size = file_obj.tell()
    file_obj.seek(0)
    header = file_obj.read(16)
    file_obj.seek(pos)

    if size == 0:
        raise DocumentValidationError("Uploaded file is empty.")
    if size > max_size_bytes:
        max_mb = round(max_size_bytes / (1024 * 1024), 1)
        raise DocumentValidationError(
            f"File size exceeds the {max_mb} MB limit."
        )

    expected_prefixes = MAGIC_SIGNATURES[ext]
    if not any(header.startswith(prefix) for prefix in expected_prefixes):
        raise DocumentValidationError(
            f"File content does not match its '{ext}' extension (invalid file signature)."
        )

    return ext, size
