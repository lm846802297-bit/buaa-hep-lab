#!/usr/bin/env python3
"""Fetch INSPIRE-HEP literature candidates for human review.

This script NEVER modifies frontend/src/content/lab.js directly. It compares
INSPIRE-HEP records against the verified allowlist in lab.js and writes:
  - docs/audit/publication-candidates.json
  - docs/audit/publication-candidates.md
so group members can inspect and manually approve additions or journal updates.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import socket
import sys
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

socket.setdefaulttimeout(30)

REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_LAB_JS = REPO_ROOT / "frontend" / "src" / "content" / "lab.js"
DEFAULT_JSON_OUT = REPO_ROOT / "docs" / "audit" / "publication-candidates.json"
DEFAULT_MD_OUT = REPO_ROOT / "docs" / "audit" / "publication-candidates.md"

INSPIRE_API_URL = "https://inspirehep.net/api/literature"
DEFAULT_QUERIES = [
    'a "Wang, Xiao-Ping" and (aff Beihang or aff "Beihang U.")',
    'a "Wang, Xiao-Ping" and a "Liu, Jia"',
]


def extract_js_array(source: str, export_name: str) -> list[dict[str, Any]]:
    """Extract a JSON-compatible exported array from lab.js without executing JS."""
    marker = f"export const {export_name} ="
    start_idx = source.find(marker)
    if start_idx == -1:
        raise ValueError(f"Could not find `{marker}` in lab.js")
    bracket_start = source.find("[", start_idx)
    if bracket_start == -1:
        raise ValueError(f"Could not find opening `[` for `{export_name}`")

    depth = 0
    in_string = False
    string_char = ""
    escaped = False
    end_idx = -1
    for i in range(bracket_start, len(source)):
        ch = source[i]
        if in_string:
            if escaped:
                escaped = False
            elif ch == "\\":
                escaped = True
            elif ch == string_char:
                in_string = False
        else:
            if ch in ('"', "'"):
                in_string = True
                string_char = ch
            elif ch == "[":
                depth += 1
            elif ch == "]":
                depth -= 1
                if depth == 0:
                    end_idx = i
                    break

    if end_idx == -1:
        raise ValueError(f"Unbalanced brackets for `{export_name}`")

    raw_array = source[bracket_start : end_idx + 1]
    return json.loads(raw_array)


def load_verified_publications(lab_js_path: Path) -> list[dict[str, Any]]:
    source = lab_js_path.read_text(encoding="utf-8")
    return extract_js_array(source, "publications")


def extract_inspire_id(url: str) -> str:
    match = re.search(r"/literature/(\d+)", url or "")
    return match.group(1) if match else ""


def format_publication_info(pub_info_list: list[dict[str, Any]]) -> tuple[str, str]:
    """Format primary journal string and year from INSPIRE publication_info."""
    for info in pub_info_list or []:
        journal = str(info.get("journal_title") or "").strip()
        volume = str(info.get("journal_volume") or "").strip()
        year = str(info.get("year") or "").strip()
        artid = str(info.get("artid") or info.get("page_start") or "").strip()
        if journal:
            parts = [journal]
            if volume:
                parts.append(volume)
            if year:
                parts.append(f"({year})")
            if artid:
                parts.append(artid)
            return " ".join(parts), year
    return "", ""


def normalize_inspire_hit(hit: dict[str, Any]) -> dict[str, Any] | None:
    """Convert an INSPIRE-HEP API literature hit into a reviewable candidate dict."""
    meta = hit.get("metadata") or {}
    recid = str(hit.get("id") or meta.get("control_number") or "").strip()
    eprints = meta.get("arxiv_eprints") or []
    arxiv_id = str(eprints[0].get("value") or "").strip() if eprints else ""

    titles = meta.get("titles") or []
    title = str(titles[0].get("title") or "").strip() if titles else ""
    if not title or (not arxiv_id and not recid):
        return None

    authors = []
    for author in meta.get("authors") or []:
        full_name = str(author.get("full_name") or "").strip()
        if "," in full_name:
            last, first = [part.strip() for part in full_name.split(",", 1)]
            full_name = f"{first} {last}".strip()
        if full_name:
            authors.append(full_name)

    journal, pub_year = format_publication_info(meta.get("publication_info") or [])
    dois = meta.get("dois") or []
    doi = str(dois[0].get("value") or "").strip() if dois else ""

    earliest_date = str(meta.get("earliest_date") or "").strip()
    year = pub_year or (earliest_date[:4] if len(earliest_date) >= 4 else "")
    status = "published" if (journal or doi) else "preprint"

    return {
        "id": arxiv_id or f"inspire-{recid}",
        "inspire_id": recid,
        "year": year,
        "title": title,
        "authors": authors,
        "journal": journal,
        "doi": doi,
        "status": status,
        "arxivSubmitted": earliest_date if re.match(r"^\d{4}-\d{2}-\d{2}$", earliest_date) else "",
        "source_url": f"https://arxiv.org/abs/{arxiv_id}" if arxiv_id else f"https://inspirehep.net/literature/{recid}",
        "inspire_url": f"https://inspirehep.net/literature/{recid}" if recid else "",
        "citation_count": meta.get("citation_count"),
    }


def diff_candidates(
    verified: list[dict[str, Any]],
    fetched_records: list[dict[str, Any]],
) -> dict[str, Any]:
    """Identify new candidate papers and preprint->published status upgrades."""
    by_arxiv = {str(p.get("id") or "").strip(): p for p in verified if p.get("id")}
    by_inspire = {
        extract_inspire_id(str(p.get("inspire_url") or "")): p
        for p in verified
        if extract_inspire_id(str(p.get("inspire_url") or ""))
    }

    seen_keys: set[str] = set()
    new_candidates: list[dict[str, Any]] = []
    journal_updates: list[dict[str, Any]] = []

    for rec in fetched_records:
        dedup_key = rec["id"] or f"inspire-{rec['inspire_id']}"
        if dedup_key in seen_keys:
            continue
        seen_keys.add(dedup_key)

        existing = by_arxiv.get(rec["id"]) or by_inspire.get(rec["inspire_id"])
        if existing is None:
            new_candidates.append(rec)
            continue

        # Detect preprint -> published upgrade or missing DOI/journal backfill
        existing_status = str(existing.get("status") or "")
        existing_journal = str(existing.get("journal") or "").strip()
        existing_doi = str(existing.get("doi") or "").strip()
        if (
            (existing_status == "preprint" and rec["status"] == "published")
            or (not existing_journal and rec["journal"])
            or (not existing_doi and rec["doi"])
        ):
            journal_updates.append(
                {
                    "id": existing["id"],
                    "title": existing["title"],
                    "current_status": existing_status,
                    "current_journal": existing_journal,
                    "current_doi": existing_doi,
                    "proposed_status": rec["status"],
                    "proposed_journal": rec["journal"],
                    "proposed_doi": rec["doi"],
                    "inspire_url": rec["inspire_url"] or existing.get("inspire_url", ""),
                }
            )

    new_candidates.sort(key=lambda item: (item.get("arxivSubmitted") or item.get("year") or "", item["id"]), reverse=True)
    journal_updates.sort(key=lambda item: item["id"], reverse=True)

    return {
        "verified_count": len(verified),
        "fetched_count": len(seen_keys),
        "new_candidates": new_candidates,
        "journal_updates": journal_updates,
    }


def fetch_inspire_query(query: str, size: int = 50) -> list[dict[str, Any]]:
    params = urllib.parse.urlencode(
        {
            "q": query,
            "sort": "mostrecent",
            "size": str(size),
            "fields": "titles,authors.full_name,arxiv_eprints,publication_info,dois,earliest_date,control_number,citation_count",
        }
    )
    url = f"{INSPIRE_API_URL}?{params}"
    req = urllib.request.Request(
        url,
        headers={
            "Accept": "application/json",
            "User-Agent": "buaa-hep-lab-publication-sync/1.0 (+https://buaa-hep-hub.pages.dev)",
        },
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        payload = json.loads(resp.read().decode("utf-8"))
    hits = (payload.get("hits") or {}).get("hits") or []
    records = []
    for hit in hits:
        normalized = normalize_inspire_hit(hit)
        if normalized is not None:
            records.append(normalized)
    return records


def render_markdown_report(report: dict[str, Any]) -> str:
    lines = [
        "# INSPIRE-HEP Publication Candidate Audit",
        "",
        f"- Checked at (UTC): `{report['checked_at_utc']}`",
        f"- Verified allowlist entries in `lab.js`: `{report['verified_count']}`",
        f"- Unique INSPIRE-HEP records scanned: `{report['fetched_count']}`",
        f"- New candidate papers (for manual review): `{len(report['new_candidates'])}`",
        f"- Potential journal/DOI updates for existing entries: `{len(report['journal_updates'])}`",
        "",
        "> **Policy**: This file is generated for human review only. Do not publish unverified records to `frontend/src/content/lab.js` without group confirmation.",
        "",
    ]

    lines.append("## New Candidate Papers")
    if not report["new_candidates"]:
        lines.append("")
        lines.append("No new unverified candidates found.")
    else:
        lines.append("")
        lines.append("| ID | Year | Status | Title | Journal / DOI | INSPIRE |")
        lines.append("| --- | --- | --- | --- | --- | --- |")
        for item in report["new_candidates"]:
            venue = " / ".join(x for x in [item["journal"], item["doi"]] if x) or "Preprint"
            inspire_link = f"[INSPIRE]({item['inspire_url']})" if item["inspire_url"] else "-"
            safe_title = item["title"].replace("|", "\\|")
            lines.append(f"| `{item['id']}` | {item['year'] or '-'} | {item['status']} | {safe_title} | {venue} | {inspire_link} |")

    lines.append("")
    lines.append("## Potential Journal / DOI Updates")
    if not report["journal_updates"]:
        lines.append("")
        lines.append("No journal or DOI updates detected for existing preprints.")
    else:
        lines.append("")
        lines.append("| ID | Current | Proposed Journal | Proposed DOI | INSPIRE |")
        lines.append("| --- | --- | --- | --- | --- |")
        for upd in report["journal_updates"]:
            inspire_link = f"[INSPIRE]({upd['inspire_url']})" if upd["inspire_url"] else "-"
            lines.append(
                f"| `{upd['id']}` | {upd['current_status']} | {upd['proposed_journal'] or '-'} | {upd['proposed_doi'] or '-'} | {inspire_link} |"
            )

    lines.append("")
    return "\n".join(lines)


def run_self_test(lab_js_path: Path) -> None:
    verified = load_verified_publications(lab_js_path)
    assert len(verified) >= 16, f"Expected >= 16 verified publications, got {len(verified)}"

    first_preprint = next((p for p in verified if p.get("status") == "preprint"), None)
    assert first_preprint is not None, "Expected at least one verified preprint in lab.js"

    mock_hits = [
        {
            "id": "9999999",
            "metadata": {
                "control_number": 9999999,
                "titles": [{"title": "Mock Candidate Paper for Offline Self-Test"}],
                "authors": [{"full_name": "Wang, Xiao-Ping"}, {"full_name": "Liu, Jia"}],
                "arxiv_eprints": [{"value": "2612.99999"}],
                "earliest_date": "2026-12-18",
                "publication_info": [],
                "dois": [],
            },
        },
        {
            "id": extract_inspire_id(first_preprint.get("inspire_url", "")) or "3211613",
            "metadata": {
                "control_number": int(extract_inspire_id(first_preprint.get("inspire_url", "")) or "3211613"),
                "titles": [{"title": first_preprint["title"]}],
                "authors": [{"full_name": "Wang, Xiao-Ping"}],
                "arxiv_eprints": [{"value": first_preprint["id"]}],
                "earliest_date": first_preprint["arxivSubmitted"],
                "publication_info": [
                    {"journal_title": "Phys.Rev.D", "journal_volume": "114", "year": 2026, "artid": "095001"}
                ],
                "dois": [{"value": "10.1103/mock-doi-self-test"}],
            },
        },
    ]

    normalized = [rec for hit in mock_hits if (rec := normalize_inspire_hit(hit)) is not None]
    result = diff_candidates(verified, normalized)
    assert len(result["new_candidates"]) == 1, f"Expected 1 new candidate, got {result['new_candidates']}"
    assert result["new_candidates"][0]["id"] == "2612.99999"
    assert len(result["journal_updates"]) == 1, f"Expected 1 journal update, got {result['journal_updates']}"
    assert result["journal_updates"][0]["id"] == first_preprint["id"]
    assert result["journal_updates"][0]["proposed_status"] == "published"

    report = {
        "checked_at_utc": "2026-12-19T00:00:00Z",
        "queries": DEFAULT_QUERIES,
        **result,
    }
    md = render_markdown_report(report)
    assert "2612.99999" in md and first_preprint["id"] in md
    print(f"sync_inspire_publications self-test passed ({len(verified)} verified entries parsed; diff & markdown verified).")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Check INSPIRE-HEP for new publication candidates (review-only).")
    parser.add_argument("--lab-js", type=Path, default=DEFAULT_LAB_JS, help="Path to frontend/src/content/lab.js")
    parser.add_argument("--json-out", type=Path, default=DEFAULT_JSON_OUT, help="Output JSON candidate file")
    parser.add_argument("--md-out", type=Path, default=DEFAULT_MD_OUT, help="Output Markdown summary file")
    parser.add_argument("--query", action="append", dest="queries", help="INSPIRE-HEP query (repeatable)")
    parser.add_argument("--size", type=int, default=50, help="Max results per query")
    parser.add_argument("--self-test", action="store_true", help="Run offline self-test without network calls")
    args = parser.parse_args(argv)

    if args.self_test:
        run_self_test(args.lab_js)
        return 0

    verified = load_verified_publications(args.lab_js)
    queries = args.queries or DEFAULT_QUERIES
    fetched: list[dict[str, Any]] = []
    errors: list[dict[str, str]] = []

    for query in queries:
        try:
            fetched.extend(fetch_inspire_query(query, size=args.size))
        except Exception as exc:  # noqa: BLE001
            errors.append({"query": query, "error": str(exc)})

    result = diff_candidates(verified, fetched)
    report = {
        "checked_at_utc": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "queries": queries,
        "errors": errors,
        **result,
    }

    args.json_out.parent.mkdir(parents=True, exist_ok=True)
    args.json_out.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    args.md_out.parent.mkdir(parents=True, exist_ok=True)
    args.md_out.write_text(render_markdown_report(report), encoding="utf-8")

    print(
        f"INSPIRE candidate audit complete: {len(report['new_candidates'])} new candidate(s), "
        f"{len(report['journal_updates'])} potential journal update(s), {len(errors)} query error(s)."
    )
    return 1 if (errors and not fetched) else 0


if __name__ == "__main__":
    sys.exit(main())
