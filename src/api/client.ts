export type FileMeta = {
  file_id: string;
  filename: string;
  pages: number;
  uploaded_at: string;
};

export type ExpansionResponse = {
  expansion_id: string;
  expansion_text: string;
  model: string;
  success: boolean;
};

const jsonHeaders = { 'Content-Type': 'application/json' };

export async function uploadFile(
  file: File,
  selectedClass: string,
  selectedSubject: string,
  sessionId?: string
): Promise<{ session_id: string; file: FileMeta }>{
  const form = new FormData();
  form.append('file', file);
  form.append('class_level', selectedClass);
  form.append('subject', selectedSubject);
  if (sessionId) form.append('session_id', sessionId);

  let resp = await fetch('/api/upload', { method: 'POST', body: form });
  if (!resp.ok) {
    // fallback to JSON base64 upload when multipart is unavailable
    const arrayBuf = await file.arrayBuffer();
    const base64 = btoa(String.fromCharCode(...new Uint8Array(arrayBuf)));
    resp = await fetch('/api/upload_json', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify({
        session_id: sessionId,
        filename: file.name,
        content_base64: base64,
        class_level: selectedClass,
        subject: selectedSubject,
      }),
    });
  }
  if (!resp.ok) {
    const err = await safeJson(resp);
    throw new Error(err?.detail || `Upload failed (${resp.status})`);
  }
  return resp.json();
}

export async function listFiles(sessionId?: string): Promise<{ files: FileMeta[]; session_id: string }>{
  const resp = await fetch(`/api/files?session_id=${encodeURIComponent(sessionId || '')}`);
  if (!resp.ok) throw new Error(`files failed (${resp.status})`);
  return resp.json();
}

export async function getPageText(fileId: string, page: number, sessionId?: string): Promise<string> {
  const resp = await fetch(`/api/file/${fileId}/page/${page}?session_id=${encodeURIComponent(sessionId || '')}`);
  if (!resp.ok) return '';
  const data = await resp.json();
  return data?.page_text || '';
}

export async function getPdfBlob(fileId: string, sessionId?: string): Promise<Blob> {
  const resp = await fetch(`/api/file/${fileId}/pdf?session_id=${encodeURIComponent(sessionId || '')}`);
  if (!resp.ok) throw new Error(`pdf fetch failed (${resp.status})`);
  return resp.blob();
}

export async function expandSelection(
  sessionId: string,
  fileId: string,
  page: number,
  selectedText: string,
  userApiKey?: string
): Promise<ExpansionResponse> {
  const resp = await fetch('/api/expand', {
    method: 'POST',
    headers: jsonHeaders,
    body: JSON.stringify({
      session_id: sessionId,
      file_id: fileId,
      page_num: page,
      selected_text: selectedText,
      user_api_key: userApiKey || null,
    }),
  });
  if (!resp.ok) throw new Error(`expand failed (${resp.status})`);
  return resp.json();
}

export async function sendChat(
  sessionId: string,
  expansionId: string,
  message: string,
  userApiKey?: string
) {
  const resp = await fetch('/api/chat', {
    method: 'POST',
    headers: jsonHeaders,
    body: JSON.stringify({
      session_id: sessionId,
      expansion_id: expansionId,
      message,
      user_api_key: userApiKey || null,
    }),
  });
  if (!resp.ok) throw new Error(`chat failed (${resp.status})`);
  return resp.json();
}

async function safeJson(r: Response) {
  try { return await r.json(); } catch { return null; }
}


