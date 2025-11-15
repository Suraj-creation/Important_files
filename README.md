Gemini CBSE Classroom
======================

Single-origin FastAPI backend with an optional React/MUI frontend in `src/`.

Prerequisites
-------------
- Python 3.10+
- Node.js 18+ (for the React UI)

Backend (FastAPI)
-----------------
1) Install deps (PowerShell, no activation required):
- `./venv/Scripts/python.exe -m pip install -r requirements.txt`
2) Run server:
- `./venv/Scripts/python.exe -m uvicorn app:app --reload --port 8000`
- Visit `http://127.0.0.1:8000`

Frontend (React UI in src/)
---------------------------
1) Install deps: `npm install`
2) Dev server: `npm run dev`
3) Open the URL printed by Vite

Endpoints
---------
- `POST /api/upload` (multipart) and `POST /api/upload_json` (base64 JSON fallback)
- `GET /api/files`
- `GET /api/file/{file_id}/page/{page_num}`
- `GET /api/file/{file_id}/pdf`
- `POST /api/expand`
- `POST /api/chat`

Notes
-----
- Provide your Gemini API key in the top-right input in the web UI.
- PDFs render with PDF.js canvas + textLayer for accurate selection.

