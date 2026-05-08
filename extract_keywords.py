#!/usr/bin/env python3
"""
Extract relevant UFO/UAP keywords from each .md summary using Claude.
Adds a "keywords" array to each entry in pdfs.json.
"""

import json
import sys
from pathlib import Path

from anthropic import Anthropic

BASE_DIR = Path(__file__).parent
PDFS_JSON = BASE_DIR / "pdfs.json"
EXTRACTED_DIR = BASE_DIR / "extracted-text"

# Set to None to process all, or a number to limit (e.g., 1 for testing)
LIMIT = None

KEYWORD_PROMPT = """You are an expert in UFO/UAP research extracting distinctive keywords from declassified documents.

Extract 5-10 specific, interesting keywords that would help researchers find documents about unique topics or findings.
Focus on what makes THIS document distinctive and searchable, not generic categories.

Extract keywords for:
1. **Specific locations/incidents**: Roswell, Area 51, Pentagon, Edwards AFB, Benicia, Levelland, etc.
2. **Named programs/operations**: AATIP, Project Blue Book, Operation Grudge, Sign, Majestic, etc.
3. **Distinctive phenomena**: humanoid being, recovered craft, missing time, anti-gravity, telepathy, radiation burns, missing memories, etc.
4. **Notable characteristics**: silent flight, impossible maneuvers, no propulsion visible, vertical takeoff, hovering, high acceleration, etc.
5. **Specific years/periods**: 1947, 1950s, Cold War, post-war, etc.
6. **Named individuals**: specific investigators, witnesses, military officers (if named)
7. **Unusual evidence types**: landing traces, vehicle interference, power outages, animal reactions, etc.
8. **Technical details**: propulsion system, alloy, material recovery, energy signatures, electromagnetic, etc.

Rules:
- Extract ONLY keywords that are specific and distinctive to this document
- Avoid generic terms like "sighting", "military", "evidence", "investigation"
- Include proper names (locations, programs, specific entities)
- Include unusual or remarkable details
- Keep keywords concise (1-3 words each)

Return ONLY a JSON array of keywords (strings), like:
["Roswell", "humanoid being", "AATIP", "anti-gravity propulsion", "1947"]

Do not include explanations, just the JSON array."""


def extract_keywords_from_md(client: Anthropic, md_content: str, filename: str = "") -> list[str]:
    """Extract keywords from markdown content using Claude."""
    try:
        user_message = f"Document summary:\n\n{md_content}\n\nExtract relevant UFO/UAP research keywords."

        print(f"\n{'='*60}")
        print(f"DEBUG: Processing {filename}")
        print(f"{'='*60}")
        print(f"\nSystem Prompt:\n{KEYWORD_PROMPT}\n")
        print(f"{'─'*60}")
        print(f"User Message (first 500 chars):\n{user_message[:500]}\n")
        print(f"{'─'*60}\n")

        message = client.messages.create(
            model="claude-haiku-4-5-20251001",
            max_tokens=500,
            messages=[
                {
                    "role": "user",
                    "content": user_message,
                }
            ],
            system=KEYWORD_PROMPT,
        )

        response_text = message.content[0].text.strip()

        print(f"Claude Response:\n{response_text}\n")
        print(f"{'='*60}\n")

        # Parse JSON array from response
        try:
            # Handle markdown code blocks (```json ... ```)
            if "```json" in response_text:
                start = response_text.find("```json") + 7
                end = response_text.find("```", start)
                json_str = response_text[start:end].strip()
            elif "```" in response_text:
                start = response_text.find("```") + 3
                end = response_text.find("```", start)
                json_str = response_text[start:end].strip()
            else:
                json_str = response_text

            keywords = json.loads(json_str)
            if isinstance(keywords, list):
                return [k.strip() for k in keywords if isinstance(k, str)]
        except json.JSONDecodeError as e:
            print(f"  ⚠️  Could not parse JSON response: {e}")
            print(f"  Extracted JSON string was: {json_str}")
            return []

        return []
    except Exception as err:
        print(f"  ✗ Error extracting keywords: {err}")
        import traceback
        traceback.print_exc()
        return []


def main():
    if not PDFS_JSON.exists():
        sys.exit(f"pdfs.json not found at {PDFS_JSON}")

    if not EXTRACTED_DIR.exists():
        sys.exit(f"extracted-text/ not found at {EXTRACTED_DIR}")

    client = Anthropic()

    # Load pdfs.json
    entries = json.loads(PDFS_JSON.read_text())
    print(f"Processing {len(entries)} documents for keyword extraction\n")

    updated = 0
    skipped = 0

    # Limit processing if LIMIT is set
    entries_to_process = entries[:LIMIT] if LIMIT else entries
    print(f"Processing {len(entries_to_process)} document(s) (LIMIT={LIMIT})\n")

    for i, entry in enumerate(entries_to_process, 1):
        filepath = entry.get("summaryPath")
        if not filepath:
            print(f"[{i}/{len(entries)}] SKIP — no filepath")
            skipped += 1
            continue

        # Skip if keywords already exist
        if "keywords" in entry and entry["keywords"]:
            print(f"[{i}/{len(entries)}] SKIP {filepath} — keywords already present")
            skipped += 1
            continue

        pdf_stem = Path(filepath).stem
        md_file = EXTRACTED_DIR / pdf_stem / f"{pdf_stem}.md"

        if not md_file.exists():
            print(f"[{i}/{len(entries)}] SKIP {filepath} — .md not found")
            skipped += 1
            continue

        # Read markdown content
        md_content = md_file.read_text(encoding="utf-8")

        # Truncate if too long (keep under 4000 chars for efficiency)
        if len(md_content) > 4000:
            md_content = md_content[:4000]

        print(f"[{i}/{len(entries)}] Extracting keywords for {filepath}...")

        # Extract keywords
        keywords = extract_keywords_from_md(client, md_content, filename=filepath)

        if keywords:
            entry["keywords"] = keywords
            print(f"  ✓ Found {len(keywords)} keywords: {', '.join(keywords)}\n")
            updated += 1
        else:
            print(f"  ⚠️  No keywords extracted\n")
            skipped += 1

    # Save updated pdfs.json
    PDFS_JSON.write_text(json.dumps(entries, indent="\t"), encoding="utf-8")
    print(f"Updated {updated} entries, skipped {skipped}")
    print(f"Saved to {PDFS_JSON.name}")


if __name__ == "__main__":
    main()
