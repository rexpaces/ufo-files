#!/usr/bin/env python3
"""
Extract dates from .md summaries and add them to pdfs.json.
Also adds a summaryPath field pointing to each .md file.
"""

import json
import re
from pathlib import Path
from datetime import datetime

BASE_DIR = Path(__file__).parent
PDFS_JSON = BASE_DIR / "pdfs.json"
EXTRACTED_DIR = BASE_DIR / "extracted-text"

# Regex patterns for common date formats
DATE_PATTERNS = [
    r'(\d{4})-(\d{2})-(\d{2})',  # YYYY-MM-DD
    r'(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),?\s+(\d{4})',  # Month DD, YYYY
    r'(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})',  # DD Month YYYY
    r'(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})',  # Month YYYY
    r'(\d{4})',  # Just year
]

MONTH_MAP = {
    'january': 1, 'february': 2, 'march': 3, 'april': 4, 'may': 5, 'june': 6,
    'july': 7, 'august': 8, 'september': 9, 'october': 10, 'november': 11, 'december': 12,
}


def extract_date_from_text(text: str) -> str | None:
    """Extract the earliest/most significant date from text.

    Tries full dates first, then falls back to year-only if no full date found.
    """
    dates = []

    for pattern in DATE_PATTERNS:
        matches = re.finditer(pattern, text, re.IGNORECASE)
        for match in matches:
            groups = match.groups()

            if len(groups) == 3 and groups[0].isdigit() and groups[1].isdigit() and groups[2].isdigit():
                # YYYY-MM-DD format
                year, month, day = int(groups[0]), int(groups[1]), int(groups[2])
                if 1900 <= year <= 2100 and 1 <= month <= 12 and 1 <= day <= 31:
                    dates.append((year, month, day))

            elif len(groups) == 3 and not groups[0].isdigit():
                # Month DD, YYYY or DD Month YYYY
                month_name = groups[1] if not groups[1].isdigit() else groups[0]
                day = int(groups[2]) if not groups[2].isdigit() else int(groups[1])
                year = int(groups[2]) if groups[2].isdigit() else int(groups[0])

                month = MONTH_MAP.get(month_name.lower())
                if month and 1900 <= year <= 2100 and 1 <= day <= 31:
                    dates.append((year, month, day))

            elif len(groups) == 2 and not groups[0].isdigit():
                # Month YYYY
                month = MONTH_MAP.get(groups[0].lower())
                year = int(groups[1])
                if month and 1900 <= year <= 2100:
                    dates.append((year, month, 1))

            elif len(groups) == 1 and groups[0].isdigit():
                # Just year
                year = int(groups[0])
                if 1900 <= year <= 2100:
                    dates.append((year, 1, 1))

    if not dates:
        # Fallback: look for any 4-digit year near date keywords
        year_match = re.search(r'(?:date|incident|occurred|year|between|from|during|in|reported)\s+\D*(\d{4})', text, re.IGNORECASE)
        if year_match:
            year = int(year_match.group(1))
            if 1900 <= year <= 2100:
                return f"{year:04d}-01-01"
        return None

    # Sort and return the earliest date (most likely the document's primary date)
    dates.sort()
    year, month, day = dates[0]
    return f"{year:04d}-{month:02d}-{day:02d}"


def main():
    if not PDFS_JSON.exists():
        print(f"pdfs.json not found at {PDFS_JSON}")
        return

    if not EXTRACTED_DIR.exists():
        print(f"extracted-text/ not found at {EXTRACTED_DIR}")
        return

    # Load pdfs.json
    entries = json.loads(PDFS_JSON.read_text())
    print(f"Loaded {len(entries)} entries from pdfs.json\n")

    updated = 0
    skipped = 0

    for i, entry in enumerate(entries, 1):
        filepath = entry.get("filepath")
        if not filepath:
            print(f"[{i}/{len(entries)}] SKIP — no filepath in entry")
            skipped += 1
            continue

        pdf_stem = Path(filepath).stem
        md_file = EXTRACTED_DIR / pdf_stem / f"{pdf_stem}.md"

        if not md_file.exists():
            print(f"[{i}/{len(entries)}] SKIP {filepath} — {pdf_stem}.md not found")
            skipped += 1
            continue

        # Read the .md summary
        md_content = md_file.read_text(encoding="utf-8")

        # Extract date from .md content
        date = extract_date_from_text(md_content)

        # Fallback: try to extract date from filename
        if not date:
            date = extract_date_from_text(pdf_stem)

        # Add fields to entry
        entry["summaryPath"] = str(md_file.relative_to(BASE_DIR))
        if date:
            entry["date"] = date
            print(f"[{i}/{len(entries)}] {filepath} — date: {date}")
        else:
            print(f"[{i}/{len(entries)}] ⚠️  WARNING: {filepath} — no date found")

        updated += 1

    # Write back to pdfs.json
    PDFS_JSON.write_text(json.dumps(entries, indent="\t"), encoding="utf-8")
    print(f"\nUpdated {updated} entries, skipped {skipped}")
    print(f"Saved to {PDFS_JSON.name}")


if __name__ == "__main__":
    main()
