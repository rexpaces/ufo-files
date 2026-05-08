#!/usr/bin/env python3
"""
Summarize each PDF's extracted text using Claude Haiku.
Reads all page-*.txt files in each extracted-text subfolder,
sends them to Claude with a summarization prompt,
and saves the summary as a .md file.
"""

import os
import sys
import time
from pathlib import Path
from anthropic import Anthropic, RateLimitError

EXTRACTED_DIR = Path(__file__).parent / "extracted-text"

PROMPT = """You are analyzing declassified U.S. government documents about UFOs and UAPs.

You will be given the full text of a single document. Produce a short structured Markdown summary that captures only the
most concrete and significant findings.

Skip administrative boilerplate, form headers, index pages, and anything without substantive UFO/UAP content.

Extract only the most concrete and significant findings from these categories:

- Sighting incidents
- Object descriptions and anomalous behavior
- Witness profiles — especially military or government personnel
- Radar or sensor corroboration
- Investigation outcomes, especially cases marked "unexplained"
- Named programs or operations
- Physical evidence or recovered materials
- Effects on witnesses
- Classification or suppression decisions
- Foreign government involvement
- Any reference to biological or non-human entities, bodies, or remains — including indirect language like "occupants",
"non-terrestrial", or "pilots of unknown origin"

Output format — keep it tight:

# [Document Title]

[One or two sentences describing what this document is]

## Key Findings

- bullet point per finding, one sentence each
- remarkable or unique findings should be prefixed with ⚠️

Do not speculate or editorialize. Only report what the documents state. Aim for 10–20 bullet points total — quality over
quantity.
"""


def get_page_files(folder: Path) -> list[Path]:
    """Get all page-*.txt files in a folder, sorted by page number."""
    files = sorted(folder.glob("page-*.txt"), key=lambda f: int(f.stem.split("-")[1]))
    return files


def read_document_text(folder: Path) -> str:
    """Read and concatenate all page-*.txt files in a folder."""
    page_files = get_page_files(folder)
    if not page_files:
        return ""

    text_parts = []
    for file in page_files:
        text_parts.append(file.read_text(encoding="utf-8"))

    return "\n\n---\n\n".join(text_parts)


def summarize_folder(client: Anthropic, folder: Path) -> tuple[str, int, int]:
    """Send the document text to Claude Haiku and get a summary.

    Retries on rate limit (429) errors with a 60-second wait.
    Returns: (summary_text, input_tokens, output_tokens)
    """
    doc_text = read_document_text(folder)

    if not doc_text.strip():
        return "", 0, 0

    # Truncate if too large (Haiku has 200K token context, ~4 chars per token)
    max_chars = 500_000
    if len(doc_text) > max_chars:
        print(f"  warning: document truncated from {len(doc_text)} to {max_chars} chars")
        doc_text = doc_text[:max_chars]

    while True:
        try:
            message = client.messages.create(
                model="claude-haiku-4-5-20251001",
                max_tokens=2048,
                system=PROMPT,
                messages=[
                    {
                        "role": "user",
                        "content": f"Here is the full text of the document:\n\n{doc_text}"
                    }
                ]
            )

            return message.content[0].text, message.usage.input_tokens, message.usage.output_tokens
        except RateLimitError:
            print("  ⏱️  Rate limit reached. Waiting 60 seconds before retrying...")
            time.sleep(60)
            print("  Retrying...")


def main():
    if not EXTRACTED_DIR.exists():
        sys.exit(f"extracted-text/ folder not found at {EXTRACTED_DIR}")

    client = Anthropic()

    # Haiku pricing (per million tokens)
    HAIKU_INPUT_COST = 0.80
    HAIKU_OUTPUT_COST = 4.00

    # Get all subfolders
    subfolders = sorted([d for d in EXTRACTED_DIR.iterdir() if d.is_dir()])

    if not subfolders:
        print("No subfolders found in extracted-text/")
        return

    print(f"Found {len(subfolders)} documents to summarize\n")

    total_input_tokens = 0
    total_output_tokens = 0
    total_cost = 0.0
    last_asked_cost = 0.0

    for i, folder in enumerate(subfolders, 1):
        folder_name = folder.name
        md_file = folder / f"{folder_name}.md"

        if md_file.exists():
            print(f"[{i}/{len(subfolders)}] {folder_name} — already summarized, skipping")
            continue

        print(f"[{i}/{len(subfolders)}] {folder_name} — summarizing...")

        try:
            summary, input_tokens, output_tokens = summarize_folder(client, folder)
            if summary:
                md_file.write_text(summary, encoding="utf-8")

                # Calculate cost for this request
                cost = (input_tokens * HAIKU_INPUT_COST / 1_000_000) + (
                    output_tokens * HAIKU_OUTPUT_COST / 1_000_000
                )
                total_input_tokens += input_tokens
                total_output_tokens += output_tokens
                total_cost += cost

                print(f"  ✓ saved to {folder_name}.md")
                print(f"  tokens: {input_tokens:,} in + {output_tokens:,} out")
                print(f"  cost: ${cost:.4f}")
                print(f"  cumulative: ${total_cost:.4f}\n")

                # Ask if user wants to continue only when cumulative cost increases by $1
                if i < len(subfolders) and (total_cost - last_asked_cost) >= 1.0:
                    response = input("Continue to next? (y/n): ").strip().lower()
                    last_asked_cost = total_cost
                    if response != "y":
                        print(f"\nStopped. Total cost: ${total_cost:.4f}")
                        return
            else:
                print(f"  ✗ no document text found\n")
        except Exception as err:
            print(f"  ✗ error: {err}\n")
            response = input("Continue? (y/n): ").strip().lower()
            if response != "y":
                print(f"\nStopped. Total cost: ${total_cost:.4f}")
                return

    print(f"Done. Total cost: ${total_cost:.4f}")


if __name__ == "__main__":
    main()
