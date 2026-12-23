"""Backend of the Lumiar Retail Media & Trade Hub: serves the React build and bridges to the Genie Agent."""
import os
import re
from pathlib import Path

import uvicorn
from databricks.sdk import WorkspaceClient
from fastapi import Body, FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

SPACE_ID = os.environ.get("GENIE_SPACE_ID", "")
STATIC = Path(__file__).parent / "static"
MAX_ROWS = 200

# O Genie responde no idioma da interface: a instrução vai junto de cada pergunta.
LANG_HINT = {
    "en": "Answer in English. ",
    "pt": "Responda em português do Brasil. ",
}

app = FastAPI()
_w = None


def ws() -> WorkspaceClient:
    global _w
    if _w is None:
        _w = WorkspaceClient()
    return _w


def genie(method: str, path: str, body: dict | None = None) -> dict:
    try:
        return ws().api_client.do(method, f"/api/2.0/genie/spaces/{SPACE_ID}{path}", body=body)
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e)) from e


@app.get("/health")
def health():
    return {"ok": True}


@app.get("/api/config")
def config():
    return {"genie": bool(SPACE_ID), "space_id": SPACE_ID, "host": ws().config.host if SPACE_ID else None}


@app.post("/api/genie/ask")
def ask(payload: dict = Body(...)):
    question = (payload.get("question") or "").strip()
    if not question:
        raise HTTPException(status_code=400, detail="Empty question")
    lang = payload.get("lang") if payload.get("lang") in LANG_HINT else "en"
    content = LANG_HINT[lang] + question
    conv = payload.get("conversation_id")
    if conv:
        m = genie("POST", f"/conversations/{conv}/messages", {"content": content})
        return {"conversation_id": conv, "message_id": m.get("message_id") or m.get("id")}
    m = genie("POST", "/start-conversation", {"content": content})
    return {"conversation_id": m["conversation_id"], "message_id": m["message_id"]}


def tables_from_sql(sql: str) -> list[str]:
    found = re.findall(r"(?:FROM|JOIN)\s+`?([\w]+)`?\.`?([\w]+)`?\.`?([\w]+)`?", sql, flags=re.I)
    return sorted({".".join(t) for t in found})


@app.get("/api/genie/message")
def message(conversation_id: str, message_id: str):
    base = f"/conversations/{conversation_id}/messages/{message_id}"
    msg = genie("GET", base)
    out = {"status": msg.get("status"), "text": None, "sql": None, "description": None,
           "columns": [], "rows": [], "row_count": 0, "suggested": [], "tables": [], "error": None}
    if msg.get("status") == "FAILED":
        out["error"] = (msg.get("error") or {}).get("error") or "The Genie could not answer."
    if msg.get("status") != "COMPLETED":
        return out
    for a in msg.get("attachments") or []:
        if "text" in a:
            out["text"] = a["text"].get("content")
        if "suggested_questions" in a:
            out["suggested"] = a["suggested_questions"].get("questions", [])
        if "query" in a:
            q = a["query"]
            out["sql"] = q.get("query")
            out["description"] = q.get("description")
            out["tables"] = tables_from_sql(out["sql"] or "")
            r = genie("GET", f"{base}/attachments/{a['attachment_id']}/query-result")
            sr = r.get("statement_response") or {}
            cols = (sr.get("manifest") or {}).get("schema", {}).get("columns", [])
            out["columns"] = [{"name": c["name"], "type": c.get("type_name")} for c in cols]
            data = (sr.get("result") or {}).get("data_array") or []
            out["rows"] = data[:MAX_ROWS]
            out["row_count"] = (sr.get("manifest") or {}).get("total_row_count", len(data))
    return out


@app.post("/api/genie/feedback")
def feedback(payload: dict = Body(...)):
    rating = {"up": "POSITIVE", "down": "NEGATIVE"}.get(payload.get("rating"), "NONE")
    genie("POST", f"/conversations/{payload['conversation_id']}/messages/{payload['message_id']}/feedback", {"rating": rating})
    return {"ok": True}


if STATIC.exists():
    app.mount("/assets", StaticFiles(directory=STATIC / "assets"), name="assets")

    @app.get("/{path:path}")
    def spa(path: str):
        f = STATIC / path
        return FileResponse(f if path and f.is_file() else STATIC / "index.html")


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=int(os.environ.get("DATABRICKS_APP_PORT", "8000")))
