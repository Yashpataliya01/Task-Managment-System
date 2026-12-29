from pathlib import Path
from fastapi import HTTPException, status
import pymupdf


def _extract_from_document(pdf_document: pymupdf.Document) -> str:
    try:
        extracted_text = "".join(page.get_text() for page in pdf_document)
    finally:
        pdf_document.close()

    if not extracted_text.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No readable text found in PDF",
        )
    return extracted_text


def extract_pdf_text_from_bytes(pdf_bytes: bytes) -> str:
    if not pdf_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded PDF file is empty",
        )
    try:
        pdf_document = pymupdf.open(stream=pdf_bytes, filetype="pdf")
    except pymupdf.FileDataError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or corrupted PDF file",
        ) from exc
    return _extract_from_document(pdf_document)


def extract_pdf_text(file_path: Path) -> str:
    if not file_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="PDF file not found",
        )
    try:
        pdf_document = pymupdf.open(str(file_path))
    except pymupdf.FileDataError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or corrupted PDF file",
        ) from exc
    return _extract_from_document(pdf_document)
