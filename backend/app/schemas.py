from pydantic import BaseModel, Field, field_validator
from typing import List, Optional, Dict, Any
from datetime import datetime
import json


# ---------- Group ----------
class GroupBase(BaseModel):
    name: str
    description: Optional[str] = None
    color: str = "#3b82f6"


class GroupCreate(GroupBase):
    pass


class GroupUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    color: Optional[str] = None


class GroupOut(GroupBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ---------- Reference ----------
class Author(BaseModel):
    first: Optional[str] = None
    last: Optional[str] = None
    middle: Optional[str] = None
    full: Optional[str] = None

    @field_validator('first', 'last', 'middle', 'full', mode='before')
    @classmethod
    def _empty_str_none(cls, v):
        return v or None


class ReferenceBase(BaseModel):
    ref_type: str = "article"
    citation_key: Optional[str] = None
    title: str
    authors: Optional[List[Author]] = None
    editors: Optional[List[Author]] = None
    year: Optional[int] = None
    month: Optional[str] = None
    day: Optional[int] = None
    journal: Optional[str] = None
    volume: Optional[str] = None
    issue: Optional[str] = None
    pages: Optional[str] = None
    publisher: Optional[str] = None
    place: Optional[str] = None
    booktitle: Optional[str] = None
    institution: Optional[str] = None
    school: Optional[str] = None
    organization: Optional[str] = None
    doi: Optional[str] = None
    isbn: Optional[str] = None
    issn: Optional[str] = None
    url: Optional[str] = None
    abstract: Optional[str] = None
    keywords: Optional[str] = None
    notes: Optional[str] = None
    language: str = "en"
    group_id: Optional[int] = None

    @field_validator('authors', 'editors', mode='before')
    @classmethod
    def _parse_authors_json(cls, v):
        if v is None:
            return None
        if isinstance(v, list):
            return v
        if isinstance(v, str):
            try:
                parsed = json.loads(v)
                if isinstance(parsed, list):
                    return parsed
            except (json.JSONDecodeError, ValueError):
                pass
        return [Author(**v)] if isinstance(v, dict) else None


class ReferenceCreate(ReferenceBase):
    pass


class ReferenceUpdate(BaseModel):
    ref_type: Optional[str] = None
    citation_key: Optional[str] = None
    title: Optional[str] = None
    authors: Optional[List[Author]] = None
    editors: Optional[List[Author]] = None
    year: Optional[int] = None
    month: Optional[str] = None
    day: Optional[int] = None
    journal: Optional[str] = None
    volume: Optional[str] = None
    issue: Optional[str] = None
    pages: Optional[str] = None
    publisher: Optional[str] = None
    place: Optional[str] = None
    booktitle: Optional[str] = None
    institution: Optional[str] = None
    school: Optional[str] = None
    organization: Optional[str] = None
    doi: Optional[str] = None
    isbn: Optional[str] = None
    issn: Optional[str] = None
    url: Optional[str] = None
    abstract: Optional[str] = None
    keywords: Optional[str] = None
    notes: Optional[str] = None
    language: Optional[str] = None
    group_id: Optional[int] = None


class ReferenceFileOut(BaseModel):
    id: int
    filename: str
    original_filename: str
    file_size: Optional[int] = None
    mime_type: Optional[str] = None
    uploaded_at: datetime

    class Config:
        from_attributes = True


class ReferenceOut(ReferenceBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    is_duplicate: bool = False
    files: List[ReferenceFileOut] = []

    class Config:
        from_attributes = True


# ---------- Citation ----------
class CitationRequest(BaseModel):
    reference_ids: List[int]
    style: str = "apa"


class CitationResponse(BaseModel):
    citations: Dict[str, str]
    bibliography: List[str]


# ---------- Import/Export ----------
class ImportPreview(BaseModel):
    total: int
    references: List[Dict[str, Any]]
    duplicates: List[int]


# ---------- Citation Style ----------
class CitationStyleOut(BaseModel):
    id: int
    name: str
    key: str
    description: Optional[str] = None
    is_active: bool

    class Config:
        from_attributes = True
