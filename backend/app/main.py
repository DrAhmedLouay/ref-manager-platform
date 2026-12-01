from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Form, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from typing import List, Optional
import os
import shutil
import uuid
import json

from app import models, schemas, crud, citation, import_export
from app.database import SessionLocal, engine, get_db, init_db

models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Reference Manager Platform", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")


@app.on_event("startup")
def startup():
    init_db()
    _seed_styles()


def _seed_styles():
    db = SessionLocal()
    try:
        styles = [
            {"name": "APA 7th Edition", "key": "apa", "description": "American Psychological Association 7th edition"},
            {"name": "MLA 9th Edition", "key": "mla", "description": "Modern Language Association 9th edition"},
            {"name": "Chicago 17th Edition", "key": "chicago", "description": "The Chicago Manual of Style 17th edition"},
            {"name": "IEEE", "key": "ieee", "description": "Institute of Electrical and Electronics Engineers"},
            {"name": "Vancouver", "key": "vancouver", "description": "ICMJE / Vancouver style"},
            {"name": "Harvard", "key": "harvard", "description": "Harvard referencing style"},
        ]
        for s in styles:
            exists = db.query(models.CitationStyle).filter(models.CitationStyle.key == s["key"]).first()
            if not exists:
                db.add(models.CitationStyle(**s))
        db.commit()
    finally:
        db.close()


# ---------- Groups ----------
@app.post("/groups/", response_model=schemas.GroupOut)
def api_create_group(group: schemas.GroupCreate, db: Session = Depends(get_db)):
    return crud.create_group(db, group)


@app.get("/groups/", response_model=List[schemas.GroupOut])
def api_list_groups(db: Session = Depends(get_db)):
    return crud.get_groups(db)


@app.get("/groups/{group_id}", response_model=schemas.GroupOut)
def api_get_group(group_id: int, db: Session = Depends(get_db)):
    g = crud.get_group(db, group_id)
    if not g:
        raise HTTPException(status_code=404, detail="Group not found")
    return g


@app.patch("/groups/{group_id}", response_model=schemas.GroupOut)
def api_update_group(group_id: int, group: schemas.GroupUpdate, db: Session = Depends(get_db)):
    g = crud.update_group(db, group_id, group)
    if not g:
        raise HTTPException(status_code=404, detail="Group not found")
    return g


@app.delete("/groups/{group_id}")
def api_delete_group(group_id: int, db: Session = Depends(get_db)):
    ok = crud.delete_group(db, group_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Group not found")
    return {"ok": True}


# ---------- References ----------
@app.post("/references/", response_model=schemas.ReferenceOut)
def api_create_reference(ref: schemas.ReferenceCreate, db: Session = Depends(get_db)):
    return crud.create_reference(db, ref)


@app.get("/references/", response_model=List[schemas.ReferenceOut])
def api_list_references(
    skip: int = 0,
    limit: int = 100,
    search: Optional[str] = Query(None),
    group_id: Optional[int] = Query(None),
    ref_type: Optional[str] = Query(None),
    sort: Optional[str] = Query('created_at'),
    order: Optional[str] = Query('desc'),
    db: Session = Depends(get_db),
):
    return crud.get_references(db, skip=skip, limit=limit, search=search, group_id=group_id, ref_type=ref_type, sort=sort, order=order)


@app.get("/references/{ref_id}", response_model=schemas.ReferenceOut)
def api_get_reference(ref_id: int, db: Session = Depends(get_db)):
    r = crud.get_reference(db, ref_id)
    if not r:
        raise HTTPException(status_code=404, detail="Reference not found")
    return r


@app.patch("/references/{ref_id}", response_model=schemas.ReferenceOut)
def api_update_reference(ref_id: int, ref: schemas.ReferenceUpdate, db: Session = Depends(get_db)):
    r = crud.update_reference(db, ref_id, ref)
    if not r:
        raise HTTPException(status_code=404, detail="Reference not found")
    return r


@app.delete("/references/{ref_id}")
def api_delete_reference(ref_id: int, db: Session = Depends(get_db)):
    ok = crud.delete_reference(db, ref_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Reference not found")
    return {"ok": True}


# ---------- Files ----------
@app.post("/references/{ref_id}/files")
def api_upload_file(
    ref_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    ref = crud.get_reference(db, ref_id)
    if not ref:
        raise HTTPException(status_code=404, detail="Reference not found")
    ext = os.path.splitext(file.filename)[1]
    stored_name = f"{uuid.uuid4().hex}{ext}"
    stored_path = os.path.join(UPLOAD_DIR, stored_name)
    with open(stored_path, "wb") as f:
        shutil.copyfileobj(file.file, f)
    size = os.path.getsize(stored_path)
    db_file = crud.add_file_to_reference(
        db,
        ref_id=ref_id,
        filename=stored_name,
        original_filename=file.filename,
        file_path=stored_path,
        file_size=size,
        mime_type=file.content_type,
    )
    return db_file


@app.get("/references/{ref_id}/files", response_model=List[schemas.ReferenceFileOut])
def api_list_files(ref_id: int, db: Session = Depends(get_db)):
    return crud.get_files_for_reference(db, ref_id)


@app.delete("/files/{file_id}")
def api_delete_file(file_id: int, db: Session = Depends(get_db)):
    ok = crud.delete_file(db, file_id)
    if not ok:
        raise HTTPException(status_code=404, detail="File not found")
    return {"ok": True}


# ---------- Citation ----------
@app.post("/citations/generate", response_model=schemas.CitationResponse)
def api_generate_citations(req: schemas.CitationRequest, db: Session = Depends(get_db)):
    refs = []
    for rid in req.reference_ids:
        r = crud.get_reference(db, rid)
        if r:
            refs.append(r)
    if not refs:
        raise HTTPException(status_code=404, detail="No references found")

    citations = {}
    for r in refs:
        citations[str(r.id)] = citation.generate_inline_citation(r, req.style)

    bibliography = citation.format_bibliography(refs, req.style)
    return schemas.CitationResponse(citations=citations, bibliography=bibliography)


@app.get("/citation-inline/{ref_id}")
def api_inline_citation(ref_id: int, style: str = Query("apa"), db: Session = Depends(get_db)):
    r = crud.get_reference(db, ref_id)
    if not r:
        raise HTTPException(status_code=404, detail="Reference not found")
    return {"citation": citation.generate_inline_citation(r, style), "style": style}


# ---------- Styles ----------
@app.get("/styles/", response_model=List[schemas.CitationStyleOut])
def api_list_styles(db: Session = Depends(get_db)):
    return db.query(models.CitationStyle).filter(models.CitationStyle.is_active == True).all()


# ---------- Import / Export ----------
@app.post("/import/preview")
def api_import_preview(
    format: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    content = file.file.read().decode("utf-8", errors="ignore")
    if format.lower() == "ris":
        records = import_export.parse_ris(content)
    elif format.lower() in ("bibtex", "bib"):
        records = import_export.parse_bibtex(content)
    else:
        raise HTTPException(status_code=400, detail="Unsupported format")

    existing_dois = crud.get_existing_dois(db)
    existing_keys = crud.get_existing_keys(db)
    dup_indices, clean = import_export.detect_duplicates(records, existing_dois, existing_keys)
    return {
        "total": len(records),
        "duplicates": dup_indices,
        "new_count": len(clean),
        "preview": clean,
    }


@app.post("/import/confirm")
def api_import_confirm(
    records_json: str = Form(...),
    db: Session = Depends(get_db),
):
    try:
        records = json.loads(records_json)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid records JSON")

    created = []
    for rec in records:
        ref_in = schemas.ReferenceCreate(**rec)
        r = crud.create_reference(db, ref_in)
        created.append(r)
    return {"imported": len(created), "references": created}


@app.get("/export/ris")
def api_export_ris(db: Session = Depends(get_db)):
    refs = crud.get_references(db, limit=10000)
    lines = []
    for r in refs:
        lines.append("TY  - GEN")
        lines.append(f"ID  - {r.citation_key or r.id}")
        lines.append(f"TI  - {r.title}")
        if r.authors:
            try:
                authors_raw = r.authors
                if isinstance(authors_raw, list):
                    authors = authors_raw
                elif isinstance(authors_raw, str):
                    authors = json.loads(authors_raw) if authors_raw.strip() else []
                else:
                    authors = []
                if authors:
                    # Format: Last First (Arabic) or Last, First (Western)
                    for a in authors:
                        last = a.get("last") if isinstance(a, dict) else ""
                        first = a.get("first") if isinstance(a, dict) else ""
                        if last and first:
                            name = f"{last} {first}"
                        elif last:
                            name = last
                        elif first:
                            name = first
                        else:
                            name = a.get("full") or "مؤلف مجهول"
                        lines.append(f"AU  - {name}")
            except Exception:
                # Fallback: try to parse as plain text or use title
                lines.append(f"AU  - {r.title or 'مصدر غير معروف'}" if r.title else "AU  - ")
        if r.year:
            lines.append(f"PY  - {r.year}")
        if r.journal:
            lines.append(f"JO  - {r.journal}")
        if r.volume:
            lines.append(f"VL  - {r.volume}")
        if r.issue:
            lines.append(f"IS  - {r.issue}")
        if r.pages:
            lines.append(f"SP  - {r.pages}")
        if r.publisher:
            lines.append(f"PB  - {r.publisher}")
        if r.place:
            lines.append(f"CY  - {r.place}")
        if r.doi:
            lines.append(f"DO  - {r.doi}")
        if r.url:
            lines.append(f"UR  - {r.url}")
        if r.abstract:
            lines.append(f"AB  - {r.abstract}")
        lines.append("ER  -")
        lines.append("")
    return {"content": "\n".join(lines), "filename": "references.ris"}


@app.get("/export/bibtex")
def api_export_bibtex(db: Session = Depends(get_db)):
    refs = crud.get_references(db, limit=10000)
    entries = []
    for r in refs:
        entries.append(f"@article{{{r.citation_key or r.id},")
        entries.append(f"  title = {{{r.title}}}")
        if r.authors:
            try:
                authors_raw = r.authors
                if isinstance(authors_raw, list):
                    authors = authors_raw
                elif isinstance(authors_raw, str):
                    authors = json.loads(authors_raw) if authors_raw.strip() else []
                else:
                    authors = []
                names = []
                for a in authors:
                    last = a.get("last") if isinstance(a, dict) else ""
                    first = a.get("first") if isinstance(a, dict) else ""
                    full = a.get("full") if isinstance(a, dict) else ""
                    name = full or (f"{last} {first}".strip() if last and first else (last or first or full))
                    if name:
                        names.append(f"{{{name}}}")
                if names:
                    entries.append(f"  author = {{{' and '.join(names)}}}")
            except Exception:
                pass
        if r.year:
            entries.append(f"  year = {{{r.year}}}")
        if r.journal:
            entries.append(f"  journal = {{{r.journal}}}")
        if r.volume:
            entries.append(f"  volume = {{{r.volume}}}")
        if r.issue:
            entries.append(f"  number = {{{r.issue}}}")
        if r.pages:
            entries.append(f"  pages = {{{r.pages}}}")
        if r.publisher:
            entries.append(f"  publisher = {{{r.publisher}}}")
        if r.doi:
            entries.append(f"  doi = {{{r.doi}}}")
        if r.url:
            entries.append(f"  url = {{{r.url}}}")
        entries.append("}")
        entries.append("")
    return {"content": "\n".join(entries), "filename": "references.bib"}


@app.get("/")
def root():
    return {"message": "Reference Manager Platform API", "docs": "/docs"}


@app.get("/health")
def health():
    return {"status": "ok"}
