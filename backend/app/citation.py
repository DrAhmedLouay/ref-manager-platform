import re
import json
from typing import List, Dict, Any, Optional
from app.schemas import Author, ReferenceBase


def _authors_list(reference: ReferenceBase) -> List[Author]:
    if reference.authors:
        if isinstance(reference.authors, str):
            try:
                return [Author(**a) for a in json.loads(reference.authors)]
            except Exception:
                return [Author(full=reference.authors)]
        return reference.authors
    return []


def _editors_list(reference: ReferenceBase) -> List[Author]:
    if reference.editors:
        if isinstance(reference.editors, str):
            try:
                return [Author(**a) for a in json.loads(reference.editors)]
            except Exception:
                return [Author(full=reference.editors)]
        return reference.editors
    return []


def _author_last_first(a: Author) -> str:
    if a.full:
        parts = a.full.strip().split()
        if len(parts) > 1:
            return f"{parts[-1]}, {parts[0]}"
        return a.full
    if a.last:
        first = f" {a.first}" if a.first else ""
        middle = f" {a.middle}" if a.middle else ""
        return f"{a.last}{first}{middle}"
    return a.full or ""


def _author_initials_last(a: Author) -> str:
    if a.last:
        initials = ""
        if a.first:
            initials += a.first[0] + "."
        if a.middle:
            initials += a.middle[0] + "."
        return f"{a.last} {initials}".strip()
    return a.full or ""


def _author_full_inverted(a: Author) -> str:
    if a.last:
        first = f" {a.first}" if a.first else ""
        middle = f" {a.middle}" if a.middle else ""
        return f"{a.last}, {first.strip()} {middle.strip()}".strip()
    return a.full or ""


def _format_authors_apa(authors: List[Author]) -> str:
    if not authors:
        return ""
    if len(authors) == 1:
        return _author_last_first(authors[0])
    if len(authors) == 2:
        return f"{_author_last_first(authors[0])}, & {_author_last_first(authors[1])}"
    parts = [_author_last_first(a) for a in authors[:6]]
    if len(authors) > 6:
        parts = authors[:5]
        parts_str = ", ".join(_author_last_first(a) for a in parts)
        return f"{parts_str}, ... {_author_last_first(authors[-1])}"
    return ", ".join(parts[:-1]) + f", & {parts[-1]}"


def _format_authors_mla(authors: List[Author]) -> str:
    if not authors:
        return ""
    if len(authors) == 1:
        return _author_last_first(authors[0])
    if len(authors) == 2:
        return f"{_author_last_first(authors[0])}, and {_author_full_inverted(authors[1])}"
    return f"{_author_last_first(authors[0])}, et al."


def _format_authors_ieee(authors: List[Author]) -> str:
    if not authors:
        return ""
    if len(authors) == 1:
        return _author_initials_last(authors[0])
    if len(authors) == 2:
        return f"{_author_initials_last(authors[0])} and {_author_initials_last(authors[1])}"
    if len(authors) <= 3:
        return ", ".join(_author_initials_last(a) for a in authors[:-1]) + f", and {_author_initials_last(authors[-1])}"
    return f"{_author_initials_last(authors[0])} et al."


def _format_authors_vancouver(authors: List[Author]) -> str:
    if not authors:
        return ""
    if len(authors) <= 6:
        return ", ".join(_author_initials_last(a) for a in authors)
    return f"{', '.join(_author_initials_last(a) for a in authors[:6])} et al."


def _format_authors_harvard(authors: List[Author]) -> str:
    if not authors:
        return ""
    if len(authors) == 1:
        return _author_last_first(authors[0])
    if len(authors) == 2:
        return f"{_author_last_first(authors[0])} and {_author_last_first(authors[1])}"
    if len(authors) <= 3:
        return ", ".join(_author_last_first(a) for a in authors[:-1]) + f", and {_author_last_first(authors[-1])}"
    return f"{_author_last_first(authors[0])} et al."


def _format_authors_chicago(authors: List[Author]) -> str:
    if not authors:
        return ""
    if len(authors) == 1:
        return _author_last_first(authors[0])
    if len(authors) == 2:
        return f"{_author_last_first(authors[0])} and {_author_full_inverted(authors[1])}"
    if len(authors) <= 3:
        return ", ".join(_author_last_first(a) for a in authors[:-1]) + f", and {_author_full_inverted(authors[-1])}"
    return f"{_author_last_first(authors[0])} et al."


def _title_case(s: str) -> str:
    small = {"a", "an", "the", "and", "but", "or", "for", "nor", "on", "at", "to", "from", "by", "in", "of"}
    words = s.split()
    result = []
    for i, w in enumerate(words):
        if i == 0 or i == len(words) - 1 or w.lower() not in small:
            result.append(w.capitalize())
        else:
            result.append(w.lower())
    return " ".join(result)


def _sentence_case(s: str) -> str:
    if not s:
        return s
    return s[0].upper() + s[1:] if len(s) > 1 else s.upper()


def format_citation(reference: ReferenceBase, style: str) -> str:
    authors = _authors_list(reference)
    year = f"({reference.year})" if reference.year else "(n.d.)"
    title = reference.title or ""

    if style == "apa":
        auth = _format_authors_apa(authors)
        parts = []
        if auth:
            parts.append(auth)
        parts.append(year)
        if reference.ref_type == "article":
            parts.append(title)
            if reference.journal:
                parts.append(f"*{reference.journal}*")
            if reference.volume:
                parts.append(f"*{reference.volume}*")
            if reference.issue:
                parts.append(f"({reference.issue})")
            if reference.pages:
                parts.append(f", {reference.pages}")
        elif reference.ref_type == "book":
            parts.append(f"*{title}*")
            if reference.publisher:
                parts.append(f". {reference.publisher}")
        elif reference.ref_type == "website":
            parts.append(f"*{title}*")
            if reference.url:
                parts.append(f". {reference.url}")
        else:
            parts.append(title)
        return ", ".join(parts) + "."

    if style == "mla":
        auth = _format_authors_mla(authors)
        parts = []
        if auth:
            parts.append(auth + ".")
        parts.append(f"*{title}*.")
        if reference.ref_type == "article":
            if reference.journal:
                parts.append(f"*{reference.journal}*,")
            if reference.volume:
                parts.append(f"vol. {reference.volume},")
            if reference.issue:
                parts.append(f"no. {reference.issue},")
            if reference.year:
                parts.append(f"{reference.year},")
            if reference.pages:
                parts.append(f"pp. {reference.pages}.")
        elif reference.ref_type == "book":
            if reference.publisher:
                parts.append(f"{reference.publisher},")
            if reference.year:
                parts.append(f"{reference.year}.")
        else:
            if reference.year:
                parts.append(f"{reference.year}.")
        return " ".join(parts)

    if style == "ieee":
        auth = _format_authors_ieee(authors)
        parts = []
        if auth:
            parts.append(auth + ",")
        parts.append(f"*{title}*,")
        if reference.ref_type == "article":
            if reference.journal:
                parts.append(f"*{reference.journal}*,")
            if reference.volume:
                parts.append(f"vol. {reference.volume},")
            if reference.issue:
                parts.append(f"no. {reference.issue},")
            if reference.year:
                parts.append(f"{reference.year},")
            if reference.pages:
                parts.append(f"pp. {reference.pages}.")
        elif reference.ref_type == "book":
            if reference.publisher:
                parts.append(f"{reference.publisher},")
            if reference.place:
                parts.append(f"{reference.place},")
            if reference.year:
                parts.append(f"{reference.year}.")
        else:
            if reference.year:
                parts.append(f"{reference.year}.")
        return " ".join(parts)

    if style == "vancouver":
        auth = _format_authors_vancouver(authors)
        parts = []
        if auth:
            parts.append(auth + ". ")
        parts.append(title + ". ")
        if reference.ref_type == "article":
            if reference.journal:
                parts.append(f"{reference.journal}. ")
            if reference.year:
                parts.append(f"{reference.year};")
            if reference.volume:
                parts.append(f" {reference.volume}")
            if reference.issue:
                parts.append(f"({reference.issue})")
            if reference.pages:
                parts.append(f":{reference.pages}.")
        elif reference.ref_type == "book":
            if reference.place:
                parts.append(f"{reference.place}: ")
            if reference.publisher:
                parts.append(f"{reference.publisher}; ")
            if reference.year:
                parts.append(f"{reference.year}.")
        else:
            if reference.year:
                parts.append(f"{reference.year}.")
        return "".join(parts)

    if style == "harvard":
        auth = _format_authors_harvard(authors)
        parts = []
        if auth:
            parts.append(auth)
        parts.append(year)
        if reference.ref_type == "article":
            parts.append(title)
            if reference.journal:
                parts.append(f"*{reference.journal}*")
            if reference.volume:
                parts.append(f", {reference.volume}")
            if reference.issue:
                parts.append(f"({reference.issue})")
            if reference.pages:
                parts.append(f", pp. {reference.pages}")
        elif reference.ref_type == "book":
            parts.append(f"*{title}*")
            if reference.place:
                parts.append(f", {reference.place}")
            if reference.publisher:
                parts.append(f", {reference.publisher}")
        else:
            parts.append(title)
        return ". ".join(parts) + "."

    if style == "chicago":
        auth = _format_authors_chicago(authors)
        parts = []
        if auth:
            parts.append(auth + ".")
        parts.append(f"*{title}*. ")
        if reference.ref_type == "article":
            if reference.journal:
                parts.append(f"*{reference.journal}* {reference.volume}")
                if reference.issue:
                    parts.append(f", no. {reference.issue}")
                if reference.year:
                    parts.append(f" ({reference.year}): {reference.pages}.")
        elif reference.ref_type == "book":
            if reference.place:
                parts.append(f"{reference.place}: ")
            if reference.publisher:
                parts.append(f"{reference.publisher}, ")
            if reference.year:
                parts.append(f"{reference.year}.")
        else:
            if reference.year:
                parts.append(f"{reference.year}.")
        return " ".join(parts)

    return f"{title} ({reference.year or 'n.d.'}"


def format_bibliography(references: List[ReferenceBase], style: str) -> List[str]:
    return [format_citation(ref, style) for ref in references]


def generate_inline_citation(reference: ReferenceBase, style: str) -> str:
    authors = _authors_list(reference)
    year = reference.year or "n.d."
    if style == "apa":
        if not authors:
            return f"({title:=reference.title[:20]}, {year})"
        if len(authors) == 1:
            last = authors[0].last or authors[0].full or "source"
            return f"({last}, {year})"
        if len(authors) == 2:
            l1 = authors[0].last or authors[0].full or "source"
            l2 = authors[1].last or authors[1].full or "source"
            return f"({l1} & {l2}, {year})"
        return f"({authors[0].last or 'source'} et al., {year})"
    if style == "mla":
        if not authors:
            return f"({reference.title[:20]} {year})"
        last = authors[0].last or authors[0].full or "source"
        return f"({last} {reference.pages or ''})".strip()
    if style == "ieee":
        return f"[{len(authors)}]"  # placeholder; numbering handled at bibliography level
    if style == "vancouver":
        return "[1]"  # placeholder
    if style == "harvard":
        if not authors:
            return f"({reference.title[:20]}, {year})"
        last = authors[0].last or authors[0].full or "source"
        if len(authors) > 1:
            return f"({last} et al., {year})"
        return f"({last}, {year})"
    if style == "chicago":
        if not authors:
            return f"({reference.title[:20]}, {year})"
        last = authors[0].last or authors[0].full or "source"
        return f"({last} {year})"
    return f"({year})"
