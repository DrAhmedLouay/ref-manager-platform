import re
import json
from typing import List, Dict, Any, Tuple
from app.schemas import Author, ReferenceCreate


RIS_TYPE_MAP = {
    "JOUR": "article",
    "ART": "article",
    "BOOK": "book",
    "CHAP": "book_section",
    "THES": "thesis",
    "CONF": "conference",
    "ELEC": "website",
    "WEB": "website",
    "RPRT": "report",
    "PAT": "patent",
    "VIDEO": "video",
    "GEN": "article",
}

RIS_FIELD_MAP = {
    "TY": "ref_type",
    "AU": "authors",
    "A1": "authors",
    "TI": "title",
    "T1": "title",
    "JO": "journal",
    "JA": "journal",
    "VL": "volume",
    "IS": "issue",
    "SP": "pages",
    "EP": "pages",
    "PY": "year",
    "Y1": "year",
    "PB": "publisher",
    "CY": "place",
    "BT": "booktitle",
    "DO": "doi",
    "SN": "issn",
    "UR": "url",
    "AB": "abstract",
    "KW": "keywords",
    "N1": "notes",
    "LA": "language",
    "ID": "citation_key",
    "C1": "number",
}


def parse_ris(content: str) -> List[Dict[str, Any]]:
    records = []
    current = {}
    authors = []
    pages_parts = []

    for raw_line in content.splitlines():
        line = raw_line.strip()
        if not line:
            continue
        if line.startswith("ER  -"):
            if current:
                if authors:
                    current["authors"] = authors
                if pages_parts:
                    current["pages"] = "--".join(pages_parts)
                records.append(_normalize_ris_record(current))
            current = {}
            authors = []
            pages_parts = []
            continue
        if line.startswith("---"):
            continue
        if " - " in line:
            tag, value = line.split(" - ", 1)
            tag = tag.strip()
            value = value.strip()
            if tag == "AU":
                authors.append(value)
            elif tag in ("SP", "EP"):
                pages_parts.append(value)
            else:
                current[tag] = value

    return records


def _normalize_ris_record(raw: Dict[str, Any]) -> Dict[str, Any]:
    ref_type = RIS_TYPE_MAP.get(raw.get("TY", "GEN"), "article")
    authors_raw = raw.pop("AU", None)
    if isinstance(authors_raw, str):
        authors_raw = [authors_raw]
    authors = []
    for a in (authors_raw or []):
        parts = a.split(",", 1)
        if len(parts) == 2:
            authors.append({"last": parts[0].strip(), "first": parts[1].strip()})
        else:
            authors.append({"full": a.strip()})

    pages = raw.get("pages", "")
    if "--" in pages:
        sp, ep = pages.split("--", 1)
        pages = f"{sp.strip()}–{ep.strip()}"

    data = {
        "ref_type": ref_type,
        "title": raw.get("T1") or raw.get("TI", ""),
        "authors": authors if authors else None,
        "year": int(raw.get("Y1") or raw.get("PY", "0")) or None,
        "journal": raw.get("JO") or raw.get("JA"),
        "volume": raw.get("VL"),
        "issue": raw.get("IS"),
        "pages": pages or None,
        "publisher": raw.get("PB"),
        "place": raw.get("CY"),
        "booktitle": raw.get("BT"),
        "doi": raw.get("DO"),
        "issn": raw.get("SN"),
        "url": raw.get("UR"),
        "abstract": raw.get("AB"),
        "keywords": raw.get("KW"),
        "notes": raw.get("N1"),
        "language": raw.get("LA"),
        "citation_key": raw.get("ID"),
    }
    return {k: v for k, v in data.items() if v is not None and v != ""}


def parse_bibtex(content: str) -> List[Dict[str, Any]]:
    records = []
    pattern = re.compile(r"@(\w+)\s*\{([^,\n]+),\s*(.*?)\n\}", re.DOTALL)
    for m in pattern.finditer(content):
        entry_type = m.group(1).lower()
        key = m.group(2).strip()
        fields_block = m.group(3)
        fields = {}
        for field_match in re.finditer(r"(\w+)\s*=\s*\{([^}]*)\}", fields_block):
            fields[field_match.group(1).strip().lower()] = field_match.group(2).strip()
        for field_match in re.finditer(r"(\w+)\s*=\s*\"([^\"]*)\"", fields_block):
            fields[field_match.group(1).strip().lower()] = field_match.group(2).strip()

        authors_raw = fields.get("author", "")
        authors = []
        if authors_raw:
            for a in authors_raw.split(" and "):
                a = a.strip()
                parts = a.split(",", 1)
                if len(parts) == 2:
                    authors.append({"last": parts[0].strip(), "first": parts[1].strip()})
                else:
                    authors.append({"full": a})

        year_raw = fields.get("year", "")
        year = int(year_raw) if year_raw.isdigit() else None

        pages = fields.get("pages", "").replace("--", "–")

        data = {
            "ref_type": _bibtex_type_map(entry_type),
            "title": fields.get("title", ""),
            "authors": authors if authors else None,
            "year": year,
            "journal": fields.get("journal") or fields.get("journaltitle"),
            "volume": fields.get("volume"),
            "number": fields.get("number"),
            "pages": pages or None,
            "publisher": fields.get("publisher"),
            "address": fields.get("address"),
            "booktitle": fields.get("booktitle"),
            "school": fields.get("school"),
            "institution": fields.get("institution"),
            "organization": fields.get("organization"),
            "doi": fields.get("doi"),
            "isbn": fields.get("isbn"),
            "issn": fields.get("issn"),
            "url": fields.get("url"),
            "abstract": fields.get("abstract"),
            "keywords": fields.get("keywords"),
            "note": fields.get("note"),
            "language": fields.get("language"),
            "citation_key": key,
        }
        records.append({k: v for k, v in data.items() if v is not None and v != ""})
    return records


def _bibtex_type_map(entry_type: str) -> str:
    mapping = {
        "article": "article",
        "book": "book",
        "inbook": "book_section",
        "incollection": "book_section",
        "inproceedings": "conference",
        "proceedings": "conference",
        "phdthesis": "thesis",
        "mastersthesis": "thesis",
        "misc": "article",
        "electronic": "website",
        "online": "website",
        "techreport": "report",
        "patent": "patent",
    }
    return mapping.get(entry_type, "article")


def detect_duplicates(records: List[Dict[str, Any]], existing_dois: set, existing_keys: set) -> Tuple[List[int], List[Dict[str, Any]]]:
    duplicate_indices = []
    clean = []
    for i, rec in enumerate(records):
        doi = rec.get("doi")
        key = rec.get("citation_key")
        title = rec.get("title", "").strip().lower()
        is_dup = False
        if doi and doi in existing_dois:
            is_dup = True
        if key and key in existing_keys:
            is_dup = True
        if is_dup:
            duplicate_indices.append(i)
        else:
            clean.append(rec)
    return duplicate_indices, clean


def records_to_reference_creates(records: List[Dict[str, Any]]) -> List[ReferenceCreate]:
    result = []
    for rec in records:
        result.append(ReferenceCreate(**rec))
    return result
