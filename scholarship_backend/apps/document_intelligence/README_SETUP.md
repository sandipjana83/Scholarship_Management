# AI Document Intelligence Module — Setup & Integration Guide

## 1. Install System OCR Engine (Tesseract — Recommended First)
### Windows
1. Download the official UB-Mannheim Tesseract installer:
   https://github.com/UB-Mannheim/tesseract/wiki
2. Install to the default path: `C:\Program Files\Tesseract-OCR\`
3. Add `C:\Program Files\Tesseract-OCR` to your Windows PATH (or set `TESSERACT_CMD=C:\Program Files\Tesseract-OCR\tesseract.exe` in `backend/.env`).
4. Verify in PowerShell: `tesseract --version`

### Ubuntu / Debian
```bash
sudo apt update && sudo apt install -y tesseract-ocr libgl1
```

### macOS
```bash
brew install tesseract
```

## 2. Install Python Dependencies
Activate your Django virtual environment (`venv`) and run:
```powershell
pip install -r apps/document_intelligence/requirements-ai.txt
```
*(To later enable PaddleOCR as an alternative engine, uncomment `paddlepaddle` and `paddleocr` in `requirements-ai.txt` and set `OCR_ENGINE=paddle` in `.env`.)*

## 3. Integrate into `scholarship_backend/`
1. Copy the entire `document_intelligence/` folder into `scholarship_backend/apps/document_intelligence/`.
2. Add `"apps.document_intelligence"` to `INSTALLED_APPS` in `config/settings.py`.
3. Add the route in `config/urls.py`:
   ```python
   path("api/v1/document-intelligence/", include("apps.document_intelligence.urls")),
   ```
4. Run migrations:
   ```powershell
   python manage.py makemigrations document_intelligence
   python manage.py migrate
   ```
5. Run the unit tests:
   ```powershell
   python -m unittest discover -s apps/document_intelligence -p "tests.py" -v
   ```

## Human-in-the-Loop Policy
OCR extraction and deficiency detection are **advisory only**. This module never declares a government certificate authentic or fraudulent and never auto-approves or auto-rejects any scholarship application. All uncertain results are routed to `manual_review_required` for an authorized Verification Officer.
