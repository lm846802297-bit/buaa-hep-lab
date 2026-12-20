#!/usr/bin/env python3
"""Generate static public academic feeds from verified content modules.

Reads verbatim from:
  - frontend/src/content/lab.js (directions, publications)
  - frontend/src/content/hepEvents.js (hepEvents)

Generates:
  - frontend/public/rss.xml
  - frontend/public/sitemap.xml
  - frontend/public/buaa-hep-events.ics
"""

from __future__ import annotations

import argparse
import datetime as dt
import email.utils
import json
import sys
import xml.sax.saxutils as xmlutils
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parent.parent
LAB_JS_PATH = REPO_ROOT / "frontend" / "src" / "content" / "lab.js"
HEP_EVENTS_JS_PATH = REPO_ROOT / "frontend" / "src" / "content" / "hepEvents.js"
PUBLIC_DIR = REPO_ROOT / "frontend" / "public"
SITE_ORIGIN = "https://buaa-hep-hub.pages.dev"


import re


def _extract_const_strings(source: str) -> dict[str, str]:
    consts: dict[str, str] = {}
    for match in re.finditer(r"""^\s*const\s+([A-Za-z_]\w*)\s*=\s*(['"])((?:\\.|[^\\])*?)\2\s*;?\s*$""", source, re.MULTILINE):
        consts[match.group(1)] = match.group(3)
    return consts


def _js_literal_to_json(raw: str, consts: dict[str, str]) -> str:
    """Convert a restricted JS array/object literal into strict JSON."""
    out: list[str] = []
    i = 0
    n = len(raw)

    while i < n:
        ch = raw[i]

        # Skip line comments // ...
        if ch == "/" and i + 1 < n and raw[i + 1] == "/":
            i += 2
            while i < n and raw[i] != "\n":
                i += 1
            continue

        # Skip block comments /* ... */
        if ch == "/" and i + 1 < n and raw[i + 1] == "*":
            i += 2
            while i + 1 < n and not (raw[i] == "*" and raw[i + 1] == "/"):
                i += 1
            i += 2
            continue

        # String literals (single or double quoted)
        if ch in ('"', "'"):
            quote = ch
            i += 1
            buf: list[str] = []
            while i < n:
                c = raw[i]
                if c == "\\":
                    if i + 1 < n:
                        nxt = raw[i + 1]
                        if quote == "'" and nxt == "'":
                            buf.append("'")
                        elif nxt == '"':
                            buf.append('\\"')
                        elif nxt in ("\\", "/", "b", "f", "n", "r", "t", "u"):
                            buf.append("\\" + nxt)
                        else:
                            buf.append(nxt)
                        i += 2
                    else:
                        i += 1
                elif c == quote:
                    i += 1
                    break
                else:
                    if c == '"':
                        buf.append('\\"')
                    elif c == "\n":
                        buf.append("\\n")
                    elif c == "\r":
                        buf.append("\\r")
                    else:
                        buf.append(c)
                    i += 1
            out.append('"' + "".join(buf) + '"')
            continue

        # Identifiers: unquoted object keys, booleans/null, or top-level const string refs
        if ch.isalpha() or ch in ("_", "$"):
            start = i
            while i < n and (raw[i].isalnum() or raw[i] in ("_", "$")):
                i += 1
            ident = raw[start:i]
            j = i
            while j < n and raw[j] in " \t\r\n":
                j += 1
            if j < n and raw[j] == ":":
                out.append(json.dumps(ident))
            elif ident in ("true", "false", "null"):
                out.append(ident)
            elif ident in consts:
                out.append(json.dumps(consts[ident]))
            else:
                raise ValueError(f"Unsupported JS identifier `{ident}` in literal")
            continue

        out.append(ch)
        i += 1

    # Remove trailing commas before ] or }
    result = "".join(out)
    result = re.sub(r",(\s*[\]}])", r"\1", result)
    return result


def extract_js_array(source: str, export_name: str) -> list[dict[str, Any]]:
    consts = _extract_const_strings(source)
    marker = f"export const {export_name} ="
    start_idx = source.find(marker)
    if start_idx == -1:
        raise ValueError(f"Missing `{marker}`")
    bracket_start = source.find("[", start_idx)
    if bracket_start == -1:
        raise ValueError(f"Missing `[` for `{export_name}`")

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

    raw_literal = source[bracket_start : end_idx + 1]
    return json.loads(_js_literal_to_json(raw_literal, consts))


def rfc2822_from_iso(date_str: str) -> str:
    try:
        parsed = dt.datetime.strptime(date_str[:10], "%Y-%m-%d").replace(tzinfo=dt.timezone.utc)
    except ValueError:
        parsed = dt.datetime(2026, 1, 1, tzinfo=dt.timezone.utc)
    return email.utils.format_datetime(parsed, usegmt=True)


def build_rss_xml(publications: list[dict[str, Any]], origin: str = SITE_ORIGIN) -> str:
    sorted_pubs = sorted(
        publications,
        key=lambda p: (str(p.get("arxivSubmitted") or ""), str(p.get("year") or ""), str(p.get("id") or "")),
        reverse=True,
    )
    latest_date = (
        sorted_pubs[0].get("last_verified_at") or sorted_pubs[0].get("arxivSubmitted") or "2026-10-20"
        if sorted_pubs
        else "2026-10-20"
    )
    last_build = rfc2822_from_iso(str(latest_date))

    items_xml: list[str] = []
    for pub in sorted_pubs:
        title = xmlutils.escape(str(pub.get("title") or ""))
        link = xmlutils.escape(str(pub.get("source_url") or f"{origin}/publications"))
        guid = xmlutils.escape(f"https://arxiv.org/abs/{pub['id']}")
        pub_date = rfc2822_from_iso(str(pub.get("arxivSubmitted") or f"{pub.get('year', '2026')}-01-01"))
        authors = ", ".join(pub.get("authors") or [])
        venue = str(pub.get("journal") or "").strip() or f"arXiv:{pub['id']} (Preprint)"
        doi = str(pub.get("doi") or "").strip()
        summary = str(pub.get("summary") or "").strip()
        desc_parts = [f"Authors: {authors}", f"Venue: {venue}"]
        if doi:
            desc_parts.append(f"DOI: https://doi.org/{doi}")
        if pub.get("inspire_url"):
            desc_parts.append(f"INSPIRE-HEP: {pub['inspire_url']}")
        if summary:
            desc_parts.append(f"Summary: {summary}")
        description = xmlutils.escape(" | ".join(desc_parts))
        categories = "".join(
            f"\n      <category>{xmlutils.escape(str(cat))}</category>"
            for cat in (pub.get("categories") or [pub.get("category", "hep-ph")])
            if cat
        )
        items_xml.append(
            f"""    <item>
      <title>{title}</title>
      <link>{link}</link>
      <guid isPermaLink="true">{guid}</guid>
      <pubDate>{pub_date}</pubDate>{categories}
      <description>{description}</description>
    </item>"""
        )

    channel_title = xmlutils.escape("引力之外 · 北航粒子物理研究组论文更新 | BUAA HEP Publications")
    channel_desc = xmlutils.escape(
        "北京航空航天大学物理学院高能理论与粒子唯象研究组已核验公开论文列表（暗物质、中微子、希格斯与对撞机、相变与引力波、量子计量学）。"
    )
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n'
        "  <channel>\n"
        f"    <title>{channel_title}</title>\n"
        f"    <link>{origin}/publications</link>\n"
        f'    <atom:link href="{origin}/rss.xml" rel="self" type="application/rss+xml" />\n'
        f"    <description>{channel_desc}</description>\n"
        "    <language>zh-CN</language>\n"
        f"    <lastBuildDate>{last_build}</lastBuildDate>\n"
        + "\n".join(items_xml)
        + "\n  </channel>\n</rss>\n"
    )


STATIC_SITEMAP_ROUTES = ["/", "/publications", "/people", "/events", "/tools", "/guide", "/join"]


def build_sitemap_xml(directions: list[dict[str, Any]], origin: str = SITE_ORIGIN, lastmod: str = "") -> str:
    routes = list(STATIC_SITEMAP_ROUTES) + [
        f"/research/{d['id']}" for d in directions if d.get("id")
    ]
    lastmod_tag = f"\n    <lastmod>{xmlutils.escape(lastmod)}</lastmod>" if lastmod else ""
    urls = "\n".join(
        f"  <url>\n    <loc>{xmlutils.escape(origin + route)}</loc>{lastmod_tag}\n  </url>"
        for route in routes
    )
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f"{urls}\n"
        "</urlset>\n"
    )


def ics_escape(value: str) -> str:
    return (
        str(value or "")
        .replace("\\", "\\\\")
        .replace(";", "\\;")
        .replace(",", "\\,")
        .replace("\r\n", "\\n")
        .replace("\n", "\\n")
    )


def next_date_compact(iso_date: str) -> str:
    parsed = dt.date.fromisoformat(iso_date[:10]) + dt.timedelta(days=1)
    return parsed.strftime("%Y%m%d")


def build_hep_events_ics(events: list[dict[str, Any]]) -> str:
    sorted_events = sorted(events, key=lambda e: (str(e.get("start") or ""), str(e.get("id") or "")))
    lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//BUAA HEP//Curated HEP Academic Events//ZH",
        "CALSCALE:GREGORIAN",
        "METHOD:PUBLISH",
        "X-WR-CALNAME:引力之外 · 高能物理学术会议与暑期学校日历",
    ]
    for ev in sorted_events:
        start_raw = str(ev.get("start") or "").strip()
        if not start_raw:
            continue
        end_raw = str(ev.get("end") or start_raw).strip()
        dtstart = start_raw.replace("-", "")
        dtend = next_date_compact(end_raw)
        checked = str(ev.get("checkedOn") or start_raw).replace("-", "")
        dtstamp = f"{checked}T000000Z"

        desc_parts = []
        if ev.get("speaker"):
            desc_parts.append(f"Speaker: {ev['speaker']}")
        if ev.get("localStart") and ev.get("timeZone"):
            desc_parts.append(f"Local start: {ev['localStart']} ({ev['timeZone']})")
        if ev.get("platform"):
            desc_parts.append(f"Format/Access: {ev['platform']}")
        if ev.get("topics"):
            desc_parts.append("Topics: " + ", ".join(str(t) for t in ev["topics"]))
        if ev.get("fundingNote"):
            desc_parts.append(f"Note: {ev['fundingNote']}")
        if ev.get("url"):
            desc_parts.append(f"Organizer URL: {ev['url']}")
        if ev.get("checkedOn"):
            desc_parts.append(f"Checked on: {ev['checkedOn']}")

        lines.extend(
            [
                "BEGIN:VEVENT",
                f"UID:{ics_escape(ev.get('id', 'event'))}@buaa-hep-hub.pages.dev",
                f"DTSTAMP:{dtstamp}",
                f"DTSTART;VALUE=DATE:{dtstart}",
                f"DTEND;VALUE=DATE:{dtend}",
                f"SUMMARY:{ics_escape(ev.get('name', ''))}",
                f"LOCATION:{ics_escape(ev.get('city', ''))}",
                f"DESCRIPTION:{ics_escape(' | '.join(desc_parts))}",
                f"URL:{ics_escape(ev.get('url', ''))}",
                f"CATEGORIES:{ics_escape(str(ev.get('type', 'hep-event')))}",
                "END:VEVENT",
            ]
        )

    lines.append("END:VCALENDAR")
    return "\r\n".join(lines) + "\r\n"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Generate rss.xml, sitemap.xml, and buaa-hep-events.ics.")
    parser.add_argument("--check", action="store_true", help="Verify generated files match disk without writing")
    args = parser.parse_args(argv)

    lab_source = LAB_JS_PATH.read_text(encoding="utf-8")
    events_source = HEP_EVENTS_JS_PATH.read_text(encoding="utf-8")

    directions = extract_js_array(lab_source, "directions")
    publications = extract_js_array(lab_source, "publications")
    hep_events = extract_js_array(events_source, "hepEvents")
    checked_match = re.search(r"export const publicContentIndexCheckedAt\s*=\s*['\"]([^'\"]+)['\"]", lab_source)
    sitemap_lastmod = checked_match.group(1) if checked_match else ""

    outputs = {
        PUBLIC_DIR / "rss.xml": build_rss_xml(publications),
        PUBLIC_DIR / "sitemap.xml": build_sitemap_xml(directions, lastmod=sitemap_lastmod),
        PUBLIC_DIR / "buaa-hep-events.ics": build_hep_events_ics(hep_events),
    }

    if args.check:
        mismatches = []
        for path, expected in outputs.items():
            if not path.exists() or path.read_bytes().decode("utf-8") != expected:
                mismatches.append(str(path.relative_to(REPO_ROOT)))
        if mismatches:
            print("Feed freshness check failed for:", ", ".join(mismatches), file=sys.stderr)
            return 1
        print(
            f"Feed freshness check passed: {len(publications)} publications in rss.xml, "
            f"{len(STATIC_SITEMAP_ROUTES) + len(directions)} URLs in sitemap.xml, {len(hep_events)} events in buaa-hep-events.ics."
        )
        return 0

    for path, content in outputs.items():
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8", newline="")

    print(
        f"Generated static feeds: rss.xml ({len(publications)} items), "
        f"sitemap.xml ({len(STATIC_SITEMAP_ROUTES) + len(directions)} URLs), buaa-hep-events.ics ({len(hep_events)} events)."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
