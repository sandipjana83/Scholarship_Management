import hashlib
from django.conf import settings
from django.core.exceptions import ValidationError

ALLOWED_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png"}
ALLOWED_CONTENT_TYPES = {"application/pdf", "image/jpeg", "image/png"}

# Magic byte signatures prevent disguised executable uploads
MAGIC_SIGNATURES = {
    ".pdf": (b"%PDF-",),
    ".jpg": (b"\xff\xd8\xff",),
    ".jpeg": (b"\xff\xd8\xff",),
    ".png": (b"\x89PNG\r\n\x1a\n",),
}


def validate_uploaded_document(uploaded_file) -> str:
    """Validates file size, extension, MIME type, and magic bytes; returns SHA-256 hex digest."""
    max_bytes = getattr(settings, "MAX_UPLOAD_SIZE_MB", 5) * 1024 * 1024
    if uploaded_file.size > max_bytes:
        raise ValidationError(
            f"File size exceeds maximum limit of {settings.MAX_UPLOAD_SIZE_MB} MB."
        )

    filename = uploaded_file.name.lower()
    ext = "." + filename.rsplit(".", 1)[-1] if "." in filename else ""
    if ext not in ALLOWED_EXTENSIONS:
        raise ValidationError("Unsupported file extension. Allowed: PDF, JPG, JPEG, PNG.")

    content_type = getattr(uploaded_file, "content_type", "")
    if content_type and content_type not in ALLOWED_CONTENT_TYPES:
        raise ValidationError("Unsupported MIME type. Allowed: application/pdf, image/jpeg, image/png.")

    header = uploaded_file.read(16)
    uploaded_file.seek(0)
    valid_sigs = MAGIC_SIGNATURES.get(ext, ())
    if not any(header.startswith(sig) for sig in valid_sigs):
        raise ValidationError("File content does not match its extension (invalid file signature).")

    sha256 = hashlib.sha256()
    for chunk in uploaded_file.chunks():
        sha256.update(chunk)
    uploaded_file.seek(0)
    return sha256.hexdigest()
