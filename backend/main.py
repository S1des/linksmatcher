from typing import List

from fastapi import Depends, FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from sqlalchemy.orm import Session

from .auth import require_api_token
from .database import get_db
from .domain_utils import parse_text_domains
from .excel_io import build_export_workbook, domains_from_xlsx
from .matcher import SOURCE_CONFIG, match_domains


app = FastAPI(title="Winndoo Links Matcher API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health():
    return {"ok": True}


@app.post("/api/match")
async def match_links(
    domain: List[str] = Form([]),
    file: UploadFile | None = File(None),
    db: Session = Depends(get_db),
    _token: None = Depends(require_api_token),
):
    domains = parse_text_domains("\n".join(domain))

    if file and file.filename:
        content = await file.read()
        if content:
            try:
                domains.extend(domains_from_xlsx(content))
            except Exception as exc:
                raise HTTPException(status_code=400, detail=f"Failed to read xlsx: {exc}") from exc

    seen = set()
    normalized = []
    for domain in domains:
        if domain not in seen:
            seen.add(domain)
            normalized.append(domain)

    if not normalized:
        raise HTTPException(status_code=400, detail="No valid domains or URLs found.")

    return match_domains(db, normalized)


@app.post("/api/export/{source}")
async def export_results(source: str, payload: dict, _token: None = Depends(require_api_token)):
    if source != "all" and source not in SOURCE_CONFIG:
        raise HTTPException(status_code=404, detail="Unknown source")

    filename, content = build_export_workbook(payload, source=source)
    return Response(
        content,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
