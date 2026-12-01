from sqlalchemy.orm import Session
from sqlalchemy import or_, func, desc, asc
from typing import Optional
from app import models, schemas
import json
import os
import shutil
import uuid
from datetime import datetime


# ---------- Groups ----------
def create_group(db: Session, group: schemas.GroupCreate) -> models.Group:
    db_group = models.Group(**group.model_dump())
    db.add(db_group)
    db.commit()
    db.refresh(db_group)
    return db_group


def get_groups(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Group).offset(skip).limit(limit).all()


def get_group(db: Session, group_id: int):
    return db.query(models.Group).filter(models.Group.id == group_id).first()


def update_group(db: Session, group_id: int, group: schemas.GroupUpdate):
    db_group = get_group(db, group_id)
    if not db_group:
        return None
    for k, v in group.model_dump(exclude_unset=True).items():
        setattr(db_group, k, v)
    db.commit()
    db.refresh(db_group)
    return db_group


def delete_group(db: Session, group_id: int) -> bool:
    db_group = get_group(db, group_id)
    if not db_group:
        return False
    db.delete(db_group)
    db.commit()
    return True


# ---------- References ----------
def _serialize_authors(authors):
    if authors is None:
        return None
    return     json.dumps([a.model_dump() if hasattr(a, "model_dump") else a for a in authors])


def create_reference(db: Session, ref: schemas.ReferenceCreate) -> models.Reference:
    data = ref.model_dump()
    data["authors"] = _serialize_authors(data.get("authors"))
    data["editors"] = _serialize_authors(data.get("editors"))
    db_ref = models.Reference(**data)
    db.add(db_ref)
    db.commit()
    db.refresh(db_ref)
    return db_ref


def get_reference(db: Session, ref_id: int):
    return db.query(models.Reference).filter(models.Reference.id == ref_id).first()


def get_existing_keys(db: Session):
    return {r.citation_key for r in db.query(models.Reference.citation_key).filter(models.Reference.citation_key.isnot(None)).all()}


# ---------- References ----------
def _get_sort_column(sort_by: Optional[str]):
    """Map frontend sort field to database column."""
    column_map = {
        'title': models.Reference.title,
        'year': models.Reference.year,
        'first_author': models.Reference.authors,
        'journal': models.Reference.journal,
        'created_at': models.Reference.created_at,
        'updated_at': models.Reference.updated_at,
    }
    return column_map.get(sort_by, models.Reference.created_at)


def get_references(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    search: Optional[str] = None,
    group_id: Optional[int] = None,
    ref_type: Optional[str] = None,
    sort: Optional[str] = 'created_at',
    order: Optional[str] = 'desc',
):
    q = db.query(models.Reference)
    if search:
        like = f"%{search}%"
        q = q.filter(
            or_(
                models.Reference.title.ilike(like),
                models.Reference.authors.ilike(like),
                models.Reference.journal.ilike(like),
                models.Reference.doi.ilike(like),
                models.Reference.keywords.ilike(like),
            )
        )
    if group_id is not None:
        q = q.filter(models.Reference.group_id == group_id)
    if ref_type:
        q = q.filter(models.Reference.ref_type == ref_type)
    # Sorting
    sort_col = _get_sort_column(sort)
    if order == 'desc':
        q = q.order_by(desc(sort_col))
    else:
        q = q.order_by(sort_col)
    return q.offset(skip).limit(limit).all()


def update_reference(db: Session, ref_id: int, ref: schemas.ReferenceUpdate):
    db_ref = get_reference(db, ref_id)
    if not db_ref:
        return None
    data = ref.model_dump(exclude_unset=True)
    if "authors" in data:
        data["authors"] = _serialize_authors(data["authors"])
    if "editors" in data:
        data["editors"] = _serialize_authors(data["editors"])
    for k, v in data.items():
        setattr(db_ref, k, v)
    db.commit()
    db.refresh(db_ref)
    return db_ref


def delete_reference(db: Session, ref_id: int) -> bool:
    db_ref = get_reference(db, ref_id)
    if not db_ref:
        return False
    db.delete(db_ref)
    db.commit()
    return True


def get_existing_dois(db: Session):
    return {r.doi for r in db.query(models.Reference.doi).filter(models.Reference.doi.isnot(None)).all()}


def get_existing_keys(db: Session):
    return {r.citation_key for r in db.query(models.Reference.citation_key).filter(models.Reference.citation_key.isnot(None)).all()}


# ---------- Files ----------
def add_file_to_reference(
    db: Session,
    ref_id: int,
    filename: str,
    original_filename: str,
    file_path: str,
    file_size: Optional[int] = None,
    mime_type: Optional[str] = None,
) -> models.ReferenceFile:
    db_file = models.ReferenceFile(
        reference_id=ref_id,
        filename=filename,
        original_filename=original_filename,
        file_path=file_path,
        file_size=file_size,
        mime_type=mime_type,
    )
    db.add(db_file)
    db.commit()
    db.refresh(db_file)
    return db_file


def get_files_for_reference(db: Session, ref_id: int):
    return db.query(models.ReferenceFile).filter(models.ReferenceFile.reference_id == ref_id).all()


def delete_file(db: Session, file_id: int) -> bool:
    f = db.query(models.ReferenceFile).filter(models.ReferenceFile.id == file_id).first()
    if not f:
        return False
    try:
        if os.path.exists(f.file_path):
            os.remove(f.file_path)
    except Exception:
        pass
    db.delete(f)
    db.commit()
    return True
