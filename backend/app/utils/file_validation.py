import os
import uuid
import shutil
from fastapi import UploadFile, HTTPException, status
from app.core.config import settings

MAX_FILE_SIZE = 5 * 1024 * 1024  # 5MB

# Mapping of file extensions to their expected magic byte signatures and content-types
MAGIC_BYTES = {
    ".pdf": (b"%PDF", "application/pdf"),
    ".png": (b"\x89PNG\r\n\x1a\n", "image/png"),
    ".jpg": (b"\xff\xd8\xff", "image/jpeg"),
    ".jpeg": (b"\xff\xd8\xff", "image/jpeg"),
}

def validate_and_save_upload(
    upload_file: UploadFile,
    allowed_extensions: list,
    subdirectory: str
) -> str:
    """Validates the file's extension, size, and content magic bytes.
    Saves it using a randomly generated UUID filename to prevent path traversal and script execution.
    Returns the final saved file path relative to settings.UPLOAD_DIR or as saved.
    """
    # 1. Validate Extension
    ext = os.path.splitext(upload_file.filename)[1].lower()
    if ext not in allowed_extensions:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File extension '{ext}' not allowed. Allowed: {', '.join(allowed_extensions)}"
        )

    # 2. Validate Content (Magic Bytes check)
    header = upload_file.file.read(8)
    upload_file.file.seek(0)  # Reset stream

    expected_signature, _ = MAGIC_BYTES.get(ext, (None, None))
    if expected_signature:
        if not header.startswith(expected_signature):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"File content check failed: Header signature does not match '{ext}' extension format."
            )

    # 3. Validate Size
    upload_file.file.seek(0, os.SEEK_END)
    size = upload_file.file.tell()
    upload_file.file.seek(0)  # Reset stream
    if size > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File size exceeds limit of 5MB (uploaded size: {size / (1024*1024):.2f}MB)."
        )

    # 4. Generate Safe UUID Filename & Save
    fn = f"{uuid.uuid4()}{ext}"
    target_dir = os.path.join(settings.UPLOAD_DIR, subdirectory)
    os.makedirs(target_dir, exist_ok=True)
    fp = os.path.join(target_dir, fn)

    with open(fp, "wb") as buf:
        shutil.copyfileobj(upload_file.file, buf)

    # Convert to forward slashes for cross-platform URL compatibility
    return fp.replace("\\", "/")
