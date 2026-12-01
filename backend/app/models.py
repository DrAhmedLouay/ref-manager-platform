from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Boolean, Float
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base
import uuid


class Group(Base):
    __tablename__ = "groups"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    color = Column(String(20), default="#3b82f6")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    references = relationship("Reference", back_populates="group")


class Reference(Base):
    __tablename__ = "references"

    id = Column(Integer, primary_key=True, index=True)
    ref_type = Column(String(50), nullable=False, default="article")  # article, book, book_section, thesis, conference, website, report, patent, video, etc.
    citation_key = Column(String(100), unique=True, index=True, nullable=True)

    title = Column(Text, nullable=False)
    authors = Column(Text, nullable=True)  # JSON string list of author dicts
    editors = Column(Text, nullable=True)
    year = Column(Integer, nullable=True)
    month = Column(String(20), nullable=True)
    day = Column(Integer, nullable=True)

    journal = Column(String(255), nullable=True)
    volume = Column(String(50), nullable=True)
    issue = Column(String(50), nullable=True)
    pages = Column(String(100), nullable=True)

    publisher = Column(String(255), nullable=True)
    place = Column(String(255), nullable=True)

    booktitle = Column(String(255), nullable=True)
    institution = Column(String(255), nullable=True)
    school = Column(String(255), nullable=True)
    organization = Column(String(255), nullable=True)

    doi = Column(String(255), nullable=True, index=True)
    isbn = Column(String(100), nullable=True)
    issn = Column(String(100), nullable=True)
    url = Column(Text, nullable=True)
    abstract = Column(Text, nullable=True)
    keywords = Column(Text, nullable=True)  # comma separated
    notes = Column(Text, nullable=True)
    language = Column(String(20), default="en")

    group_id = Column(Integer, ForeignKey("groups.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    is_duplicate = Column(Boolean, default=False)

    group = relationship("Group", back_populates="references")
    files = relationship("ReferenceFile", back_populates="reference", cascade="all, delete-orphan")


class ReferenceFile(Base):
    __tablename__ = "reference_files"

    id = Column(Integer, primary_key=True, index=True)
    reference_id = Column(Integer, ForeignKey("references.id", ondelete="CASCADE"), nullable=False)
    filename = Column(String(255), nullable=False)
    original_filename = Column(String(255), nullable=False)
    file_path = Column(String(500), nullable=False)
    file_size = Column(Integer, nullable=True)
    mime_type = Column(String(100), nullable=True)
    uploaded_at = Column(DateTime(timezone=True), server_default=func.now())

    reference = relationship("Reference", back_populates="files")


class CitationStyle(Base):
    __tablename__ = "citation_styles"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False, unique=True)
    key = Column(String(50), nullable=False, unique=True)  # apa, mla, chicago, ieee, vancouver, harvard
    description = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
