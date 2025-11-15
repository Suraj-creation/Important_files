"""
app.py — Single-file demo for "Gemini CBSE Classroom"

Save as: app.py
Run locally (dev preview): 
    uvicorn app:app --reload --port 8000

Notes:
- This is a preview/demo. No DB. All state is in-memory and files uploaded to ./uploads.
- The script will try to call Gemini using `google.generativeai` if available and if a valid API key
  (user-provided via UI or fallback configured below) is set. If not available, a mock response is returned.
- The frontend uses PDF.js (CDN) for rendering and selection. When user selects text, it POSTs to /api/expand.
- Chat messages are handled via /api/chat and stored in-memory per expansion.
- The uploaded Full Developer Specification guided implementation; referenced here. :contentReference[oaicite:1]{index=1}
"""

import os
import io
import base64
import uuid
import json
import pathlib
import traceback
from typing import Dict, Any, List, Optional
from datetime import datetime, timedelta

from fastapi import FastAPI, UploadFile, File, Form, Request, HTTPException
from fastapi.responses import HTMLResponse, JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware

# Try typical PDF text extraction libs. Use PyPDF2 if available; fallback to bytes -> not ideal.
try:
    import PyPDF2
    HAVE_PYPDF2 = True
except Exception:
    HAVE_PYPDF2 = False

# Try import google.generativeai — we'll use it if available and configured.
try:
    import google.generativeai as genai  # type: ignore
    HAVE_GENAI = True
except Exception:
    genai = None
    HAVE_GENAI = False

# Basic config (for preview): fallback API key (simulate .env fallback)
# For security DO NOT commit real keys. Replace the fallback with your real key only locally.
FALLBACK_GEMINI_KEY = "FALLBACK-DEMO-KEY-REPLACE-LATER"

# App and directories
BASE_DIR = pathlib.Path(__file__).parent.resolve()
UPLOAD_DIR = BASE_DIR / "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

app = FastAPI(title="Gemini CBSE Classroom — Demo")

# Allow same-origin for local preview
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory sessions storage (ephemeral)
SESSIONS: Dict[str, Dict[str, Any]] = {}
# Structure per session:
# { session_id: { 'class': int, 'subjects': [...], 'files': {file_id: file_meta}, 'expansions': {exp_id: {...}}, 'created_at': datetime } }

# Helper utilities
def new_session_id() -> str:
    return str(uuid.uuid4())

def mask_key(k: str) -> str:
    if not k:
        return ""
    if len(k) <= 8:
        return k[:2] + "***"
    return k[:4] + "***" + k[-4:]

def ensure_session(session_id: Optional[str]) -> str:
    if session_id and session_id in SESSIONS:
        return session_id
    sid = new_session_id()
    SESSIONS[sid] = {
        "created_at": datetime.utcnow(),
        "files": {},
        "expansions": {},
        "class": None,
        "subjects": [],
        "api_key": None,
        "session_brief": "",
    }
    return sid

def save_upload(file: UploadFile, session_id: str) -> Dict[str, Any]:
    # Save file to uploads/<session_id>/<file_id> and extract text per page if PDF else read text
    sess_dir = UPLOAD_DIR / session_id
    os.makedirs(sess_dir, exist_ok=True)
    file_id = str(uuid.uuid4())
    filename = file.filename or f"upload_{file_id}"
    dest = sess_dir / f"{file_id}_{filename}"
    contents = file.file.read()
    with open(dest, "wb") as f:
        f.write(contents)
    # Attempt to extract per-page text
    pages_text = []
    pages = 1
    try:
        if filename.lower().endswith(".pdf") and HAVE_PYPDF2:
            reader = PyPDF2.PdfReader(io.BytesIO(contents))
            pages = len(reader.pages)
            for p in reader.pages:
                try:
                    txt = p.extract_text() or ""
                except Exception:
                    txt = ""
                pages_text.append(txt)
        elif filename.lower().endswith(".txt"):
            txt_all = contents.decode(errors="ignore")
            pages_text = [txt_all]
            pages = 1
        else:
            # Fallback: store entire bytes as single "page" text (best-effort)
            try:
                txt = contents.decode(errors="ignore")
            except Exception:
                txt = ""
            pages_text = [txt]
            pages = 1
    except Exception:
        pages_text = [""]
        pages = 1

    meta = {
        "file_id": file_id,
        "filename": filename,
        "path": str(dest),
        "pages": pages,
        "pages_text": pages_text,
        "uploaded_at": datetime.utcnow().isoformat(),
    }
    SESSIONS[session_id]["files"][file_id] = meta
    return meta

def save_upload_bytes(contents: bytes, filename: str, session_id: str) -> Dict[str, Any]:
    """
    Save bytes to uploads and attempt per-page text extraction similar to save_upload.
    """
    sess_dir = UPLOAD_DIR / session_id
    os.makedirs(sess_dir, exist_ok=True)
    file_id = str(uuid.uuid4())
    filename = filename or f"upload_{file_id}"
    dest = sess_dir / f"{file_id}_{filename}"
    with open(dest, "wb") as f:
        f.write(contents)
    pages_text: List[str] = []
    pages = 1
    try:
        if filename.lower().endswith(".pdf") and HAVE_PYPDF2:
            reader = PyPDF2.PdfReader(io.BytesIO(contents))
            pages = len(reader.pages)
            for p in reader.pages:
                try:
                    txt = p.extract_text() or ""
                except Exception:
                    txt = ""
                pages_text.append(txt)
        elif filename.lower().endswith(".txt"):
            txt_all = contents.decode(errors="ignore")
            pages_text = [txt_all]
            pages = 1
        else:
            try:
                txt = contents.decode(errors="ignore")
            except Exception:
                txt = ""
            pages_text = [txt]
            pages = 1
    except Exception:
        pages_text = [""]
        pages = 1

    meta = {
        "file_id": file_id,
        "filename": filename,
        "path": str(dest),
        "pages": pages,
        "pages_text": pages_text,
        "uploaded_at": datetime.utcnow().isoformat(),
    }
    SESSIONS[session_id]["files"][file_id] = meta
    return meta

def build_session_brief(session_id: str, max_chars: int = 2000) -> str:
    """Create a lightweight brief from uploaded files to provide background context.
    Includes filenames and the beginning of their first page text.
    """
    sess = SESSIONS.get(session_id, {})
    files: Dict[str, Any] = sess.get("files", {})
    parts: List[str] = []
    for f in files.values():
        fname = f.get("filename", "file")
        pages_text = f.get("pages_text", []) or []
        first_page_text = pages_text[0] if pages_text else ""
        snippet = (first_page_text or "").strip().replace("\n", " ")
        if len(snippet) > 400:
            snippet = snippet[:400] + "…"
        parts.append(f"- {fname}: {snippet}")
        if sum(len(p) for p in parts) > max_chars:
            break
    brief = "\n".join(parts)
    SESSIONS[session_id]["session_brief"] = brief
    return brief

# ----- Gemini calling helper (best-effort) -----
def call_gemini_api(prompt: str, api_key: Optional[str], temperature: float = 0.2, max_tokens: int = 800) -> Dict[str, Any]:
    """
    Attempt to call Gemini (Google generative ai library) if available.
    If not available or API key missing, return a safe mock response.
    NOTE: This function is written defensively because library APIs vary.
    Replace the body with your organization's precise client call when integrating.
    """
    used_key = api_key or FALLBACK_GEMINI_KEY
    if not used_key or used_key.startswith("FALLBACK-DEMO"):
        # Mock response for preview/demo
        summary = "Demo expansion (Gemini key not set). Replace with a valid Gemini API key to get real responses."
        explanation = (
            "This is a placeholder expansion generated by the demo when no runnable Gemini key is available. "
            "In production, the prompt below would be sent to the Gemini API and a detailed contextual answer returned.\n\n"
            f"Prompt used (truncated to 800 chars):\n{prompt[:800]}"
        )
        mock_text = f"{summary}\n\n{explanation}"
        return {"success": False, "model": "demo", "text": mock_text, "tokens_used": 0, "prompt": prompt}
    # Try to use google.generativeai with modern SDK
    if HAVE_GENAI:
        try:
            genai.configure(api_key=used_key)
            # Prefer a fast, cheap default with solid context window
            model_name = os.environ.get("GEMINI_MODEL", "gemini-1.5-flash")
            if hasattr(genai, "GenerativeModel"):
                model = genai.GenerativeModel(model_name)
                resp = model.generate_content(prompt, generation_config={
                    "temperature": float(temperature),
                    "max_output_tokens": int(max_tokens)
                })
                # Newer SDK returns .text or candidates
                if hasattr(resp, "text") and resp.text:
                    return {"success": True, "model": model_name, "text": resp.text, "tokens_used": 0, "prompt": prompt}
                # Fallback parse
                try:
                    c0 = resp.candidates[0]
                    parts = getattr(c0.content, "parts", []) or []
                    text_join = "\n".join([getattr(p, "text", "") for p in parts])
                    if text_join.strip():
                        return {"success": True, "model": model_name, "text": text_join, "tokens_used": 0, "prompt": prompt}
                except Exception:
                    pass
                raise RuntimeError("Could not parse response from GenerativeModel.generate_content().")
            # Older SDKs
            if hasattr(genai, "generate_text"):
                r = genai.generate_text(model="text-bison-001", prompt=prompt, max_output_tokens=max_tokens, temperature=temperature)
                resp_text = getattr(r, "text", None) or (r.get("candidates")[0]["content"] if isinstance(r, dict) and r.get("candidates") else str(r))
                return {"success": True, "model": "text-bison-001", "text": resp_text, "tokens_used": 0, "prompt": prompt}
            raise RuntimeError("google.generativeai SDK present but no supported APIs found.")
        except Exception as e:
            tb = traceback.format_exc()[:1200]
            return {"success": False, "model": "gemini", "text": f"Gemini call failed: {e}\n{tb}", "tokens_used": 0, "prompt": prompt}
    # If no client available
    return {"success": False, "model": "demo", "text": "Gemini client/library not available in this environment. Install google.generativeai and configure a valid API key.", "tokens_used": 0, "prompt": prompt}


# --------------- API endpoints ---------------

@app.get("/", response_class=HTMLResponse)
async def homepage(request: Request):
    """
    Serve the single-page frontend (embedded HTML/JS/CSS).
    """
    # Minimal HTML with embedded frontend. Uses PDF.js from CDN for rendering.
    # Exposes endpoints:
    # - POST /api/upload -> upload files (form-data)
    # - GET /api/files?session_id=...
    # - GET /api/file/{file_id}/page/{page_num}
    # - POST /api/expand -> { session_id, file_id, page_num, selected_text, user_api_key? }
    # - POST /api/chat -> { session_id, expansion_id, message, user_api_key? }
    html = FRONTEND_HTML.replace("{{FALLBACK_KEY}}", mask_key(FALLBACK_GEMINI_KEY))
    return HTMLResponse(html)


@app.post("/api/upload")
async def api_upload(request: Request, file: UploadFile = File(...), session_id: Optional[str] = Form(None), class_level: Optional[str] = Form(None), subject: Optional[str] = Form(None)):
    """
    Accept a single file upload per request for simplicity.
    Returns file metadata and session_id.
    """
    sid = ensure_session(session_id)
    # Save file and extract
    try:
        meta = save_upload(file, sid)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"File save/extract failed: {e}")
    # Optionally set class/subject if provided
    if class_level:
        SESSIONS[sid]["class"] = class_level
    if subject:
        SESSIONS[sid]["subjects"] = [subject]
    return JSONResponse({"session_id": sid, "file": meta})


@app.post("/api/upload_json")
async def api_upload_json(payload: Dict[str, Any]):
    """
    JSON upload alternative when multipart/form-data is unavailable.
    Payload: {
        session_id?: str,
        filename: str,
        content_base64: str,  # base64 of raw file bytes
        class_level?: str,
        subject?: str
    }
    """
    sid = ensure_session(payload.get("session_id"))
    filename = payload.get("filename") or "upload.bin"
    content_b64 = payload.get("content_base64") or ""
    if not content_b64:
        raise HTTPException(status_code=400, detail="content_base64 is required")
    try:
        contents = base64.b64decode(content_b64)
    except Exception:
        raise HTTPException(status_code=400, detail="content_base64 is invalid")

    try:
        meta = save_upload_bytes(contents, filename, sid)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"File save/extract failed: {e}")

    class_level = payload.get("class_level")
    subject = payload.get("subject")
    if class_level:
        SESSIONS[sid]["class"] = class_level
    if subject:
        SESSIONS[sid]["subjects"] = [subject]

    return JSONResponse({"session_id": sid, "file": meta})


@app.get("/api/files")
async def api_files(session_id: Optional[str] = None):
    sid = ensure_session(session_id)
    files = list(SESSIONS[sid]["files"].values())
    return JSONResponse({"files": files, "session_id": sid})


@app.get("/api/file/{file_id}/page/{page_num}")
async def api_get_page(file_id: str, page_num: int, session_id: Optional[str] = None):
    sid = ensure_session(session_id)
    files = SESSIONS[sid]["files"]
    if file_id not in files:
        raise HTTPException(status_code=404, detail="file not found")
    meta = files[file_id]
    pages_text = meta.get("pages_text", [])
    if page_num < 1 or page_num > len(pages_text):
        return JSONResponse({"page_text": ""})
    return JSONResponse({"page_text": pages_text[page_num - 1]})


@app.get("/api/file/{file_id}/pdf")
async def api_get_pdf(file_id: str, session_id: Optional[str] = None):
    sid = ensure_session(session_id)
    files = SESSIONS[sid]["files"]
    if file_id not in files:
        raise HTTPException(status_code=404, detail="file not found")
    meta = files[file_id]
    file_path = meta.get("path")
    
    if not file_path or not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="file not found on disk")
    
    return FileResponse(file_path, media_type="application/pdf")


@app.post("/api/expand")
async def api_expand(payload: Dict[str, Any]):
    """
    payload: {
        session_id: str,
        file_id: str,
        page_num: int,
        selected_text: str,
        user_api_key: Optional[str],
        temperature: Optional[float]
    }
    """
    session_id = payload.get("session_id")
    sid = ensure_session(session_id)
    file_id = payload.get("file_id")
    page_num = int(payload.get("page_num", 1))
    selected_text = payload.get("selected_text", "") or ""
    user_key = payload.get("user_api_key") or None
    temperature = float(payload.get("temperature", 0.2))
    if not file_id or file_id not in SESSIONS[sid]["files"]:
        raise HTTPException(status_code=400, detail="file_id missing or invalid")
    meta = SESSIONS[sid]["files"][file_id]
    pages_text = meta.get("pages_text", [])
    # Find selection position naive approach
    page_text = pages_text[page_num - 1] if 0 < page_num <= len(pages_text) else ""
    # normalize
    normalized_page = " ".join(page_text.split())
    normalized_sel = " ".join(selected_text.split())
    start_idx = normalized_page.find(normalized_sel) if normalized_sel else -1
    if start_idx >= 0:
        # compute snippet preserving nearby sentences
        N = 500
        s = max(0, start_idx - N)
        e = min(len(normalized_page), start_idx + len(normalized_sel) + N)
        context_snippet = normalized_page[s:e]
    else:
        # fallback: use first 800 chars of page
        context_snippet = normalized_page[:800]
    # Build prompt template
    cls = SESSIONS[sid].get("class") or "Unknown"
    subjects = SESSIONS[sid].get("subjects", [])
    subj = subjects[0] if subjects else "General"
    # Build a brief session-level context from uploaded files
    session_brief = SESSIONS[sid].get("session_brief") or build_session_brief(sid)

    # instructive prompt (modernized per spec)
    prompt = (
        f"System: You are an expert CBSE tutor for Class {cls}, subject {subj}. Use a friendly, simple tone appropriate for Class {cls}.\n"
        "Your goal is to produce a deeply explanatory, accessible, and engaging breakdown of the highlighted passage.\n\n"
        f"Session brief (uploaded materials overview):\n{session_brief}\n\n"
        f"User selection: \n{selected_text}\n\n"
        f"Context snippet (page {page_num}): \n{context_snippet}\n\n"
        "Instructions:\n"
        "1) Start with a concise 2-line summary.\n"
        "2) Provide a conceptual explanation in numbered steps.\n"
        "3) Give 1-2 simple examples or analogies suited for the class.\n"
        "4) Provide 2 short practice questions with brief answers.\n"
        "5) End with 1 real-world application sentence.\n"
        "If context is insufficient, say 'Insufficient context to expand.' Keep language simple and avoid unexplained jargon.\n"
    )
    # Call Gemini (or mock)
    result = call_gemini_api(prompt, user_key or SESSIONS[sid].get("api_key"), temperature=temperature, max_tokens=900)
    expansion_id = str(uuid.uuid4())
    SESSIONS[sid]["expansions"][expansion_id] = {
        "expansion_id": expansion_id,
        "file_id": file_id,
        "page_num": page_num,
        "selected_text": selected_text,
        "context_snippet": context_snippet,
        "prompt": prompt,
        "response_text": result.get("text", ""),
        "model_info": result.get("model"),
        "tokens_used": result.get("tokens_used", 0),
        "created_at": datetime.utcnow().isoformat(),
        "chat": [],  # messages as dicts
    }
    return JSONResponse({"expansion_id": expansion_id, "expansion_text": result.get("text"), "model": result.get("model"), "success": result.get("success", True)})


@app.post("/api/chat")
async def api_chat(payload: Dict[str, Any]):
    """
    payload: { session_id, expansion_id, message, user_api_key }
    """
    session_id = payload.get("session_id")
    sid = ensure_session(session_id)
    expansion_id = payload.get("expansion_id")
    message = payload.get("message", "")
    user_key = payload.get("user_api_key") or None
    if not expansion_id or expansion_id not in SESSIONS[sid]["expansions"]:
        raise HTTPException(status_code=400, detail="expansion_id missing or not found")
    exp = SESSIONS[sid]["expansions"][expansion_id]
    # Append user message to chat
    msg_id = str(uuid.uuid4())
    msg = {"message_id": msg_id, "role": "user", "text": message, "created_at": datetime.utcnow().isoformat()}
    exp["chat"].append(msg)
    # Build chat prompt: system + expansion + recent messages
    system_prompt = (
        "System: You are an expert CBSE tutor. Continue the conversation about the selected passage and the prior AI expansion. "
        "Keep tone friendly and suitable for the class. If you don't know, say so briefly and ask clarifying questions."
    )
    # Build conversation text (simple concatenation)
    sess = SESSIONS[sid]
    session_brief = sess.get("session_brief") or build_session_brief(sid)
    cls = sess.get("class") or "Unknown"
    subjects = sess.get("subjects", [])
    subj = subjects[0] if subjects else "General"
    conv = (
        f"System: You are an expert CBSE tutor for Class {cls}, subject {subj}.\n"
        f"Session brief (uploaded materials overview):\n{session_brief}\n\n"
        "Continue the conversation about the selected passage and the prior AI expansion. Keep tone friendly and suitable for the class.\n\n"
        "---\nPrior expansion:\n" + (exp.get("response_text") or "") + "\n\n---\nConversation (latest first):\n"
    )
    # include last up to 8 messages
    last_msgs = exp["chat"][-8:]
    for m in last_msgs:
        conv += f"{m['role'].upper()}: {m['text']}\n"
    conv += "\nAssistant:"
    # Call Gemini
    result = call_gemini_api(conv, user_key or SESSIONS[sid].get("api_key"), temperature=0.25, max_tokens=600)
    assistant_text = result.get("text", "No response (mock or error).")
    # Append assistant reply
    assistant_msg = {"message_id": str(uuid.uuid4()), "role": "assistant", "text": assistant_text, "created_at": datetime.utcnow().isoformat()}
    exp["chat"].append(assistant_msg)
    return JSONResponse({"message": assistant_msg, "model": result.get("model"), "success": result.get("success", True)})


@app.get("/api/session/{session_id}/state")
async def api_session_state(session_id: str):
    sid = ensure_session(session_id)
    sess = SESSIONS[sid]
    # prune heavy fields for quick view
    files = []
    for f in sess["files"].values():
        files.append({"file_id": f["file_id"], "filename": f["filename"], "pages": f["pages"]})
    exps = []
    for e in sess["expansions"].values():
        exps.append({"expansion_id": e["expansion_id"], "file_id": e["file_id"], "page_num": e["page_num"], "created_at": e["created_at"]})
    return JSONResponse({"session_id": sid, "class": sess.get("class"), "subjects": sess.get("subjects"), "files": files, "expansions": exps})

# --------------- Frontend HTML (embedded) ---------------
# Large multiline HTML/JS/CSS string. It uses PDF.js from CDN to render the uploaded PDF (served by the browser),
# but for simplicity we use the extracted page text for quick preview + selection detection (and also render PDF canvas).
FRONTEND_HTML = r"""
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Gemini CBSE Classroom — Demo</title>
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <style>
    :root{
      --bg:#0f1724; 
      --muted:#6b7280; 
      --accent:#06b6d4;
      --accent-gradient: linear-gradient(135deg, #06b6d4, #7c3aed);
      --card:#ffffff; 
      --glass:#f8fafc;
      --highlight: #ffeb3b;
      --shadow: 0 8px 30px rgba(0,0,0,0.12);
      --border-radius: 12px;
      --transition: all 0.3s ease;
    }
    html,body{height:100%; margin:0; font-family:'Inter',system-ui,-apple-system,sans-serif; background:linear-gradient(180deg,#f7fbff,#eef7fd);}
    header{display:flex;justify-content:space-between;align-items:center;padding:16px 24px;background:rgba(255,255,255,0.8);backdrop-filter:blur(10px);position:sticky;top:0;z-index:100;box-shadow:0 2px 10px rgba(0,0,0,0.05);}
    .brand{display:flex;gap:16px;align-items:center;transition:var(--transition);}
    .brand:hover .logo {transform: scale(1.05);}
    .logo{width:48px;height:48px;border-radius:12px;background:var(--accent-gradient);display:flex;align-items:center;justify-content:center;color:white;font-weight:700;box-shadow:var(--shadow);transition:var(--transition);}
    .title{font-size:20px;font-weight:700;background:var(--accent-gradient);-webkit-background-clip:text;-webkit-text-fill-color:transparent;}
    .controls{display:flex;gap:12px;align-items:center;}
    select,input{padding:10px 14px;border-radius:var(--border-radius);border:1px solid #e6eef6;font-size:14px;transition:var(--transition);}
    select:focus,input:focus{outline:none;border-color:var(--accent);box-shadow:0 0 0 3px rgba(6,182,212,0.2);}
    button{padding:10px 16px;border-radius:var(--border-radius);border:0;background:var(--accent-gradient);color:white;font-weight:600;cursor:pointer;transition:var(--transition);box-shadow:0 4px 6px rgba(6,182,212,0.1);}
    button:hover{transform:translateY(-2px);box-shadow:0 6px 10px rgba(6,182,212,0.2);}
    button:active{transform:translateY(0);}
    .main{display:flex;height:calc(100vh - 100px);gap:20px;padding:20px 24px;}
    .left{flex:1;background:var(--card);border-radius:var(--border-radius);padding:20px;box-shadow:var(--shadow);overflow:auto;transition:var(--transition);}
    .right{width:500px;background:var(--card);border-radius:var(--border-radius);padding:20px;box-shadow:var(--shadow);overflow:auto;transition:var(--transition);}
    .uploader{border:2px dashed rgba(6,182,212,0.3);padding:20px;border-radius:var(--border-radius);background:#fbfeff;transition:var(--transition);}
    .uploader:hover{border-color:var(--accent);background:rgba(6,182,212,0.05);}
    .file-list{margin-top:16px;}
    .file-item{padding:12px;border-radius:var(--border-radius);border:1px solid #eef6fb;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;transition:var(--transition);}
    .file-item:hover{border-color:var(--accent);transform:translateY(-2px);box-shadow:0 4px 8px rgba(0,0,0,0.05);}
    .pdf-canvas{width:100%;height:auto;border-radius:var(--border-radius);border:1px solid #e8f0f7;box-shadow:0 4px 8px rgba(0,0,0,0.05);transition:var(--transition);}
      /* Legacy fallback text area (kept for debugging) */
    #text-layer{position:relative;margin-top:12px;padding:16px;background:#fff;border-radius:var(--border-radius);border:1px solid #eef6fb;line-height:1.6;white-space:pre-wrap;}
      /* True PDF.js textLayer overlay to align selectable text with canvas */
      #pdf-container{ position: relative; }
      #text-layer-abs.textLayer {
        position: absolute;
        left: 0;
        top: 0;
        right: 0;
        bottom: 0;
        color: transparent; /* keep glyphs invisible; selection shows highlight */
      }
      #text-layer-abs.textLayer > span {
        position: absolute;
        white-space: pre;
        transform-origin: 0% 0%;
        cursor: text;
      }
      #text-layer-abs.textLayer ::selection { background: var(--highlight); }
      .page-toolbar { display:flex; gap:8px; align-items:center; }
      .page-num-input { width: 64px; text-align:center; }
      .expansion-card { padding:20px; border-radius:12px; background:#fff; border:1px solid #eef6fb; box-shadow:0 6px 14px rgba(0,0,0,0.06); }
      .expansion-card h3 { margin:0 0 8px 0; }
      .expansion-meta { color:#64748b; font-size:12px; margin-bottom:12px; }
      .expansion-content p { margin: 10px 0; }
      .expansion-content ul { margin: 8px 0 8px 18px; }
    #text-layer::selection, #text-layer *::selection {background: var(--highlight);}
    .expansion{padding:20px;border-radius:var(--border-radius);background:linear-gradient(180deg,#fff,#fbfcff);border:1px solid #eef6fb;box-shadow:0 4px 12px rgba(0,0,0,0.05);transition:var(--transition);}
    .expansion:hover{box-shadow:0 8px 20px rgba(0,0,0,0.08);transform:translateY(-2px);}
    .chat{margin-top:16px;border-top:1px dashed #eef6fb;padding-top:16px;}
    .msg{padding:14px;border-radius:var(--border-radius);margin-bottom:12px;animation:fadeIn 0.3s ease;}
    @keyframes fadeIn {from {opacity:0;transform:translateY(10px);} to {opacity:1;transform:translateY(0);}}
    .msg.user{background:#ecfeff;border-bottom-right-radius:0;}
    .msg.assistant{background:#f8f9ff;border-bottom-left-radius:0;}
    .small{font-size:13px;color:var(--muted);}
    .hint{padding:16px;border-radius:var(--border-radius);background:#fff;border-left:4px solid var(--accent);box-shadow:0 4px 8px rgba(0,0,0,0.05);}
    .split { display:flex; gap:20px; }
    .left-half { flex:1; }
    .right-half { width:500px; }
    .modal { position:fixed; left:0;right:0;top:0;bottom:0;background:rgba(2,6,23,0.75);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;z-index:1000;animation:fadeIn 0.3s ease;}
     .modal-card { background:white;padding:30px;border-radius:var(--border-radius);max-width:640px;width:100%;box-shadow:var(--shadow);}
     footer{padding:12px 24px;color:var(--muted);font-size:13px;text-align:center;background:rgba(255,255,255,0.8);backdrop-filter:blur(10px);}
     
     /* Loading spinner */
     .loading-spinner {
       width: 40px;
       height: 40px;
       margin: 20px auto;
       border: 4px solid rgba(6,182,212,0.2);
       border-radius: 50%;
       border-top-color: var(--accent);
       animation: spin 1s ease-in-out infinite;
     }
     @keyframes spin {
       to { transform: rotate(360deg); }
     }
     
     /* Error state */
     .expansion.error {
       border-left: 4px solid #ef4444;
       background: #fff5f5;
     }
     
     /* Expansion content styling */
     .expansion-header {
       margin-bottom: 16px;
       padding-bottom: 12px;
       border-bottom: 1px solid #eef6fb;
     }
     .expansion-content {
       line-height: 1.6;
     }
     .expansion-content h1, .expansion-content h2, .expansion-content h3 {
       margin-top: 24px;
       margin-bottom: 16px;
       color: #0f172a;
     }
     .expansion-content p {
       margin-bottom: 16px;
     }
     .expansion-content ul, .expansion-content ol {
       margin-bottom: 16px;
       padding-left: 24px;
     }
     .expansion-content code {
       background: #f1f5f9;
       padding: 2px 6px;
       border-radius: 4px;
       font-family: monospace;
       font-size: 0.9em;
     }
     .expansion-content pre {
       background: #f1f5f9;
       padding: 16px;
       border-radius: var(--border-radius);
       overflow-x: auto;
       margin-bottom: 16px;
     }
     .expansion-toolbar {
       display: flex;
       gap: 12px;
       margin-top: 24px;
       padding-top: 16px;
       border-top: 1px solid #eef6fb;
     }
     
     /* Chat styling */
     .chat-input {
       display: flex;
       gap: 8px;
       margin-top: 16px;
     }
     .chat-input input {
       flex: 1;
     }
     .chat-messages {
       max-height: 400px;
       overflow-y: auto;
     }
  </style>
  <!-- PDF.js CDN -->
  <script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.8.162/pdf.min.js"></script>
  <script>
    // Initialize PDF.js
    const pdfjsLib = window['pdfjs-dist/build/pdf'];
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.8.162/pdf.worker.min.js';
  </script>
</head>
<body>
  <header>
    <div class="brand">
      <div class="logo">GC</div>
      <div>
        <div class="title">Gemini CBSE Classroom (Demo)</div>
        <div class="small">Deep, contextual textbook explanations for Classes 1–12</div>
      </div>
    </div>
    <div class="controls">
      <select id="class-select" title="Choose your class">
        <option>Class 1</option><option>Class 2</option><option>Class 3</option><option>Class 4</option>
        <option>Class 5</option><option selected>Class 6</option><option>Class 7</option><option>Class 8</option>
        <option>Class 9</option><option>Class 10</option><option>Class 11</option><option>Class 12</option>
      </select>
      <select id="subject-select" title="Choose subject">
        <option>Mathematics</option><option selected>Science</option><option>English</option><option>Social Science</option>
      </select>
      <input id="user-api-key" placeholder="Optional Gemini API Key" style="width:260px" />
      <button id="set-key">Use Key</button>
    </div>
  </header>

  <div class="main">
    <div class="left">
      <div class="uploader">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div><strong>Upload textbook (PDF / TXT)</strong></div>
          <div class="small">Max for demo: small files</div>
        </div>
        <div style="margin-top:8px">
          <input type="file" id="file-input" accept=".pdf,.txt" />
          <button id="upload-btn">Upload</button>
        </div>
        <div id="file-list" class="file-list"></div>
      </div>

      <div style="margin-top:14px">
        <div class="small">PDF Preview / Text preview — select text and click "Expand"</div>
        <div id="preview-area" style="margin-top:8px;padding:12px;border-radius:8px;background:#fff;min-height:280px">
          <div id="pdf-container">
            <canvas id="pdf-render" class="pdf-canvas"></canvas>
            <div id="text-layer-abs" class="textLayer"></div>
          </div>
          <div id="text-layer" style="margin-top:8px;white-space:pre-wrap"></div>
        </div>
        <div style="margin-top:8px;display:flex;gap:8px" class="page-toolbar">
          <button id="prev-page">Prev</button>
          <button id="next-page">Next</button>
          <div id="page-info" class="small" style="align-self:center"></div>
          <input id="page-jump" class="page-num-input" placeholder="#" title="Go to page"/>
          <button id="go-page">Go</button>
          <div style="flex:1"></div>
          <button id="expand-selection">Expand selection</button>
        </div>
      </div>
    </div>

    <div class="right">
      <div id="right-content">
        <div class="hint"><strong>Tip:</strong> Upload a textbook, open its pages, select any sentence/paragraph, then click "Expand selection" to see a deep AI explanation and open a contextual chat.</div>
        <div id="expansion-area" style="margin-top:12px"></div>
      </div>
    </div>
  </div>

  <!-- Initial modal prompting for API key / class -->
  <div id="initial-modal" class="modal" style="display:none">
    <div class="modal-card">
      <h3>Welcome to Gemini CBSE Classroom — Demo</h3>
      <p class="small">Choose your class and subject. You can optionally paste your Gemini API key now (or later at top-right). For this local preview, a fallback demo key is shown: <strong>{{FALLBACK_KEY}}</strong></p>
      <div style="display:flex;gap:8px;margin-top:8px">
        <select id="modal-class-select"><option>Class 6</option><option>Class 7</option><option>Class 8</option></select>
        <select id="modal-subject-select"><option>Science</option><option>Mathematics</option><option>English</option></select>
        <input id="modal-api-key" placeholder="Optional Gemini API Key" style="flex:1" />
        <button id="modal-start">Start</button>
      </div>
      <p class="small" style="margin-top:8px">If you skip providing a key, demo responses will be placeholder text. Replace with your key locally to enable real Gemini responses.</p>
    </div>
  </div>

  <footer>Demo — No data is saved permanently. This preview uses in-memory storage only.</footer>

  <script>
    // ---------- client state ----------
    let session_id = null;
    let current_pdf = null; // raw ArrayBuffer for PDF.js
    let current_file_meta = null;
    let current_page = 1;
    let total_pages = 0;
    let selected_text_cache = "";
    let user_api_key = "";

    // show initial modal
    document.getElementById("initial-modal").style.display = "flex";

    document.getElementById("modal-start").onclick = () => {
      const cls = document.getElementById("modal-class-select").value;
      const subj = document.getElementById("modal-subject-select").value;
      const key = document.getElementById("modal-api-key").value.trim();
      document.getElementById("class-select").value = cls;
      document.getElementById("subject-select").value = subj;
      if (key) {
        user_api_key = key;
        document.getElementById("user-api-key").value = key;
      }
      document.getElementById("initial-modal").style.display = "none";
    };

    document.getElementById("set-key").onclick = () => {
      user_api_key = document.getElementById("user-api-key").value.trim();
      alert("Key set for this session (in-memory). Masked: " + (user_api_key ? user_api_key.slice(0,4)+"***"+user_api_key.slice(-4) : "none"));
    };

    // ---------- upload ----------
    document.getElementById("upload-btn").onclick = async () => {
      const input = document.getElementById("file-input");
      if (!input.files.length) { alert("Choose a file"); return; }
      const file = input.files[0];
      const classLevel = document.getElementById("class-select").value;
      const subject = document.getElementById("subject-select").value;
      try {
        // Try multipart first; if it fails, fallback to JSON upload
      const form = new FormData();
      form.append("file", file);
        form.append("class_level", classLevel);
        form.append("subject", subject);
        let resp = await fetch("/api/upload", { method: "POST", body: form });
        if (!resp.ok) {
          // fallback to JSON upload (base64)
          const arrayBuf = await file.arrayBuffer();
          const uint8 = new Uint8Array(arrayBuf);
          let binary = "";
          for (let i = 0; i < uint8.length; i++) binary += String.fromCharCode(uint8[i]);
          const base64 = btoa(binary);
          resp = await fetch("/api/upload_json", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              session_id,
              filename: file.name,
              content_base64: base64,
              class_level: classLevel,
              subject
            })
          });
        }
        const data = await resp.json();
        if (!resp.ok) {
          throw new Error(data?.detail || "Upload failed");
        }
        session_id = data.session_id;
        const file_meta = data.file;
        add_file_to_list(file_meta);
        await load_file_preview(file_meta);
      } catch (e) { console.error(e); alert("Upload failed: " + e); }
    };

    function add_file_to_list(file_meta) {
      const list = document.getElementById("file-list");
      const item = document.createElement("div");
      item.className = "file-item";
      item.innerHTML = `<div><strong>${file_meta.filename}</strong> <div class="small">pages: ${file_meta.pages}</div></div>
                        <div><button class="open-file" data-id="${file_meta.file_id}">Open</button></div>`;
      list.prepend(item);
      item.querySelector(".open-file").onclick = () => load_file_preview(file_meta);
    }

    async function load_file_preview(file_meta) {
      current_file_meta = file_meta;
      // request page 1 text
      session_id = session_id || null;
      const res = await fetch(`/api/file/${file_meta.file_id}/page/1?session_id=${session_id}`);
      const data = await res.json();
      const txt = data.page_text || "";
      document.getElementById("text-layer").textContent = txt || "[No text extracted from this page — PDF rendering may still work]";
      current_page = 1;
      total_pages = file_meta.pages || 1;
      document.getElementById("page-info").textContent = `Page ${current_page} / ${total_pages}`;
      
      // Load and render PDF if it's a PDF file
      if (file_meta.filename.toLowerCase().endsWith(".pdf")) {
        try {
          // Fetch the PDF bytes and pass as ArrayBuffer to PDF.js to avoid any URL/worker/CORS issues
          const pdfRes = await fetch(`/api/file/${file_meta.file_id}/pdf?session_id=${session_id}`);
          if (!pdfRes.ok) {
            throw new Error(`Failed to fetch PDF: ${pdfRes.status}`);
          }
          const pdfArrayBuffer = await pdfRes.arrayBuffer();
          const loadingTask = pdfjsLib.getDocument({ data: pdfArrayBuffer });
          loadingTask.promise.then(function(pdf) {
            current_pdf = pdf;
            // Render the first page
            renderPage(current_page);
          }).catch(function(error) {
            console.error('Error loading PDF:', error);
          });
        } catch (error) {
          console.error('Error fetching PDF:', error);
        }
      }
    }

    // Page navigation
    document.getElementById("prev-page").onclick = async () => {
      if (!current_file_meta) return;
      current_page = Math.max(1, current_page - 1);
      await show_page(current_page);
    };
    document.getElementById("next-page").onclick = async () => {
      if (!current_file_meta) return;
      current_page = Math.min(total_pages, current_page + 1);
      await show_page(current_page);
    };

    async function show_page(page_num) {
      const res = await fetch(`/api/file/${current_file_meta.file_id}/page/${page_num}?session_id=${session_id}`);
      const data = await res.json();
      document.getElementById("text-layer").textContent = data.page_text || "";
      current_page = page_num;
      document.getElementById("page-info").textContent = `Page ${current_page} / ${total_pages}`;
      
      // Render PDF page if PDF is loaded
      if (current_pdf) {
        renderPage(page_num);
      }
    }

    // Page jump handler
    document.getElementById('go-page').onclick = async () => {
      if (!current_file_meta) return;
      const pStr = document.getElementById('page-jump').value.trim();
      const p = Math.max(1, Math.min(total_pages, parseInt(pStr || '1', 10)));
      await show_page(p);
    };
    
    // Function to render a PDF page
    async function renderPage(pageNumber) {
      try {
        // Get the page
        const page = await current_pdf.getPage(pageNumber);
        
        // Get the canvas element
        const canvas = document.getElementById('pdf-render');
        const ctx = canvas.getContext('2d');
        
        // Set the scale for the PDF rendering
        const viewport = page.getViewport({ scale: 1.5 });
        canvas.height = viewport.height;
        canvas.width = viewport.width;
        // Resize text layer overlay to match canvas
        const textLayerDiv = document.getElementById('text-layer-abs');
        textLayerDiv.style.height = canvas.height + 'px';
        textLayerDiv.style.width = canvas.width + 'px';
        textLayerDiv.innerHTML = '';
        
        // Render the PDF page
        const renderContext = {
          canvasContext: ctx,
          viewport: viewport
        };
        
        await page.render(renderContext).promise;
        // Render the selectable text layer aligned with the canvas
        const textContent = await page.getTextContent();
        await pdfjsLib.renderTextLayer({
          textContent,
          container: textLayerDiv,
          viewport,
          textDivs: []
        });
      } catch (error) {
        console.error('Error rendering PDF page:', error);
      }
    }

    // ---------- selection detection ----------
    document.getElementById("preview-area").addEventListener("mouseup", (ev) => {
      const sel = window.getSelection ? window.getSelection().toString() : "";
      if (sel && sel.trim().length > 0) {
        selected_text_cache = sel.trim();
        // Show visual indicator that text is selected
        const expandBtn = document.getElementById("expand-selection");
        expandBtn.style.display = "inline-block";
        expandBtn.classList.add("highlight-btn");
        // Add a small visual indicator near the selection
        const selection = window.getSelection();
        if (selection.rangeCount > 0) {
          const range = selection.getRangeAt(0);
          const rect = range.getBoundingClientRect();
          // Show a small tooltip
          const tooltip = document.createElement("div");
          tooltip.className = "selection-tooltip";
          tooltip.textContent = "Click 'Expand selection' to explain";
          tooltip.style.position = "absolute";
          tooltip.style.top = `${rect.bottom + window.scrollY + 10}px`;
          tooltip.style.left = `${rect.left + window.scrollX}px`;
          tooltip.style.zIndex = "1000";
          document.body.appendChild(tooltip);
          // Remove after 3 seconds
          setTimeout(() => {
            if (tooltip.parentNode) tooltip.parentNode.removeChild(tooltip);
          }, 3000);
        }
        
        // Change layout to split view when text is selected
        document.querySelector('.main').classList.add('split');
        document.querySelector('.left').classList.add('left-half');
        document.querySelector('.right').classList.add('right-half');
        document.querySelector('.right').style.display = 'block';
      }
    });
    
    // Add styles for selection tooltip and highlight button
    const style = document.createElement("style");
    style.textContent = `
      .selection-tooltip {
        background: var(--accent-gradient);
        color: white;
        padding: 5px 10px;
        border-radius: 4px;
        font-size: 12px;
        box-shadow: 0 2px 10px rgba(0,0,0,0.2);
        animation: fadeIn 0.3s ease;
      }
      .highlight-btn {
        animation: pulse 1.5s infinite;
        transform: scale(1.05);
      }
      @keyframes pulse {
        0% { box-shadow: 0 0 0 0 rgba(6,182,212,0.4); }
        70% { box-shadow: 0 0 0 10px rgba(6,182,212,0); }
        100% { box-shadow: 0 0 0 0 rgba(6,182,212,0); }
      }
    `;
    document.head.appendChild(style);

    // Expand selection function
    function expandSelectedText() {
      if (!selected_text_cache || !current_file_meta) {
        alert("Select some text in the preview first.");
        return;
      }
      // Build payload
      const payload = {
        session_id: session_id,
        file_id: current_file_meta.file_id,
        page_num: current_page,
        selected_text: selected_text_cache,
        user_api_key: user_api_key || null
      };
      // show loading
      const expansionArea = document.getElementById("expansion-area");
      expansionArea.innerHTML = `<div class="expansion"><em>Loading deep expansion from Gemini...</em></div>`;
      
      // Call the expand API
      fetch("/api/expand", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      })
      .then(response => response.json())
      .then(data => {
        if (!data.success) {
          expansionArea.innerHTML = `<div class="expansion"><strong>Error or demo mode:</strong><pre style="white-space:pre-wrap">${data.expansion_text || data.expansion_text}</pre></div>`;
        } else {
          render_expansion_card(data.expansion_id, data.expansion_text);
        }
        // Reset the highlight button
        document.getElementById("expand-selection").classList.remove("highlight-btn");
      })
      .catch(error => {
        expansionArea.innerHTML = `<div class="expansion"><strong>Request failed:</strong> ${error}</div>`;
      });
    }
    
    // Expand selection button event
    document.getElementById("expand-selection").onclick = expandSelectedText;

    function render_expansion_card(expansion_id, text) {
      const expansionArea = document.getElementById("expansion-area");
      expansionArea.innerHTML = `
        <div class="expansion-card" id="exp-${expansion_id}">
          <h3>AI Expansion</h3>
          <div class="expansion-meta">Model: Gemini • Page ${current_page} • ${new Date().toLocaleString()}</div>
          <div class="expansion-content">${formatRich(text)}</div>
          <div class="expansion-toolbar">
              <button id="start-chat-${expansion_id}">Open Chat</button>
              <button id="download-${expansion_id}">Save</button>
            </div>
          <div id="chat-area-${expansion_id}" class="chat" style="display:none">
            <div class="chat-messages" id="messages-${expansion_id}"></div>
            <div class="chat-input">
              <input id="chat-input-${expansion_id}" placeholder="Ask a follow-up question..." />
              <button id="send-${expansion_id}">Send</button>
            </div>
          </div>
        </div>
      `;
      document.getElementById(`start-chat-${expansion_id}`).onclick = () => {
        document.getElementById(`chat-area-${expansion_id}`).style.display = "block";
        // seed chat with the expansion as assistant message
        const messagesDiv = document.getElementById(`messages-${expansion_id}`);
        messagesDiv.innerHTML = `<div class="msg assistant">${formatRich(text)}</div>`;
      };
      document.getElementById(`send-${expansion_id}`).onclick = async () => {
        const input = document.getElementById(`chat-input-${expansion_id}`);
        const msg = input.value.trim();
        if (!msg) return;
        // append user message
        const messagesDiv = document.getElementById(`messages-${expansion_id}`);
        messagesDiv.innerHTML += `<div class="msg user">${escapeHtml(msg)}</div>`;
        input.value = "";
        // send to server
        const payload = { session_id: session_id, expansion_id: expansion_id, message: msg, user_api_key: user_api_key || null };
        const r = await fetch("/api/chat", { method: "POST", headers: {"Content-Type":"application/json"}, body: JSON.stringify(payload) });
        const data = await r.json();
        const reply = data.message.text || "[no reply]";
        messagesDiv.innerHTML += `<div class="msg assistant">${formatRich(reply)}</div>`;
        messagesDiv.scrollTop = messagesDiv.scrollHeight;
      };
      document.getElementById(`download-${expansion_id}`).onclick = () => {
        const a = document.createElement("a");
        a.href = "data:text/plain;charset=utf-8," + encodeURIComponent(text);
        a.download = `expansion-${expansion_id}.txt`;
        a.click();
      };
    }

    function escapeHtml(s) {
      if (!s) return "";
      return s.replace(/[&<>"]/g, function (c) {
        return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];
      });
    }

    // Simple Markdown-ish formatter for AI text to improve readability
    function formatRich(s) {
      if (!s) return "";
      let html = escapeHtml(s);
      // Headings
      html = html.replace(/^###\s+(.*)$/gm, '<h3>$1<\/h3>');
      html = html.replace(/^##\s+(.*)$/gm, '<h2>$1<\/h2>');
      html = html.replace(/^#\s+(.*)$/gm, '<h1>$1<\/h1>');
      // Bold/italics
      html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1<\/strong>');
      html = html.replace(/\*(.+?)\*/g, '<em>$1<\/em>');
      // Simple lists (lines starting with - or *)
      html = html.replace(/^(?:\-|\*)\s+(.+)$/gm, '<li>$1<\/li>');
      // Wrap consecutive <li> in <ul>
      html = html.replace(/(<li>.*<\/li>\n?)+/g, function(block){
        const items = block.trim().split(/\n/).join('');
        return `<ul>${items}<\/ul>`;
      });
      // Paragraphs
      html = html.split(/\n{2,}/).map(p => `<p>${p}<\/p>`).join('\n');
      return html;
    }

    // Quick session state fetch for debugging
    async function refresh_session_state() {
      if (!session_id) return;
      const r = await fetch(`/api/session/${session_id}/state`);
      const data = await r.json();
      console.log("Session state:", data);
    }

    // Periodic cleanup (demo)
    setInterval(() => {
      // Nothing heavy; just keep console info
      // console.log("Sessions:", Object.keys(window));
    }, 60_000);

  </script>
</body>
</html>
"""

# This file ends here.
