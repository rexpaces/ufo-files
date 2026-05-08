#!/usr/bin/env python3
"""
OCR processor for PDF files using macOS Vision framework.
Reads pdfs.json, looks for each PDF in the pdfs/ folder, and saves
extracted text to extracted-text/<pdf_name>/page-n.txt files.
"""

import json
import os
import sys
import tempfile
from pathlib import Path

import fitz  # PyMuPDF
import Quartz
import Vision
from Foundation import NSURL


def ocr_image_file(image_path: str) -> str:
    url = NSURL.fileURLWithPath_(image_path)
    src = Quartz.CGImageSourceCreateWithURL(url, None)
    if src is None:
        return ""
    cg_image = Quartz.CGImageSourceCreateImageAtIndex(src, 0, None)
    if cg_image is None:
        return ""

    request = Vision.VNRecognizeTextRequest.alloc().init()
    request.setRecognitionLevel_(Vision.VNRequestTextRecognitionLevelAccurate)
    request.setUsesLanguageCorrection_(True)

    handler = Vision.VNImageRequestHandler.alloc().initWithCGImage_options_(
        cg_image, {}
    )
    success, error = handler.performRequests_error_([request], None)
    if not success:
        print(f"  Vision error: {error}", file=sys.stderr)
        return ""

    observations = request.results()
    if not observations:
        return ""

    lines = []
    for obs in observations:
        candidates = obs.topCandidates_(1)
        if candidates:
            lines.append(candidates[0].string())
    return "\n".join(lines)


def process_pdf(pdf_path: Path, output_dir: Path) -> None:
    output_dir.mkdir(parents=True, exist_ok=True)
    doc = fitz.open(str(pdf_path))
    total = len(doc)
    print(f"  {total} pages found")

    with tempfile.TemporaryDirectory() as tmp:
        for page_num in range(total):
            out_txt = output_dir / f"page-{page_num + 1}.txt"
            if out_txt.exists():
                print(f"  page {page_num + 1}/{total} — already done, skipping")
                continue

            page = doc[page_num]
            # Render at 2x scale for better OCR accuracy
            mat = fitz.Matrix(2.0, 2.0)
            pix = page.get_pixmap(matrix=mat)
            img_path = os.path.join(tmp, f"page_{page_num + 1}.png")
            pix.save(img_path)

            text = ocr_image_file(img_path)
            out_txt.write_text(text, encoding="utf-8")
            print(f"  page {page_num + 1}/{total} — {len(text)} chars extracted")

    doc.close()


def main() -> None:
    base = Path(__file__).parent
    pdfs_json = base / "pdfs.json"
    pdfs_dir = base / "pdfs"
    extracted_dir = base / "extracted-text"

    if not pdfs_json.exists():
        sys.exit("pdfs.json not found")

    entries = json.loads(pdfs_json.read_text())

    for entry in entries:
        filepath = pdfs_dir / entry["filepath"]
        if not filepath.exists():
            print(f"[SKIP] {entry['filepath']} — not found in pdfs/")
            continue

        pdf_stem = filepath.stem
        output_dir = extracted_dir / pdf_stem
        print(f"\n[PDF] {filepath.name} → extracted-text/{pdf_stem}/")
        process_pdf(filepath, output_dir)

    print("\nDone.")


if __name__ == "__main__":
    main()
