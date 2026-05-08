# UFO Disclosure

A pipeline that collects, downloads, and extracts text from the recently declassified UFO/UAP government documents published on [war.gov/UFO](https://www.war.gov/UFO), with the goal of building a website that presents the key findings in a clear, readable format — topics, summaries, and details — without requiring users to wade through hundreds of pages of PDFs.

## How it works

The pipeline runs in three sequential steps:

```
war.gov/UFO  →  scrape.js  →  pdfs.json
pdfs.json    →  download.js  →  pdfs/
pdfs/        →  ocr_processor.py  →  extracted-text/
```

### Step 1 — Scrape (`scrape.js`)

Uses Puppeteer to automate a real Chrome browser session on `war.gov/UFO`. For each record on the site it:

- Opens each record row and checks if the document type is a PDF
- Captures the PDF download URL by intercepting the new tab opened by the download button
- Captures the document description
- Paginates through all pages until the next button is disabled

Results are saved to `pdfs.json` as a list of objects with `filepath`, `url`, and `description`.

```bash
node scrape.js
```

### Step 2 — Download (`download.js`)

Downloads each PDF listed in `pdfs.json` into the `pdfs/` folder. Because the site is protected by Akamai's WAF (which blocks plain HTTP clients via TLS fingerprinting and session cookies), downloads run inside the same Puppeteer browser session using the browser's own `fetch()` API — making requests indistinguishable from normal browser traffic.

Skips files that have already been downloaded, so it is safe to re-run after interruptions.

```bash
node download.js
```

### Step 3 — OCR (`ocr_processor.py`)

Processes each PDF in `pdfs/` using macOS's built-in Vision framework (no third-party OCR service required). For each PDF it:

- Renders every page to a PNG at 2× resolution using PyMuPDF
- Runs `VNRecognizeTextRequest` (accurate mode, language correction on) on each image
- Saves the extracted text to `extracted-text/<pdf_name>/page-1.txt`, `page-2.txt`, etc.

Skips pages that already have a `.txt` file, so it is safe to resume mid-run.

```bash
python3 ocr_processor.py
```

## Output structure

```
pdfs/                          # downloaded PDF files
extracted-text/
  └── <pdf_name>/
        ├── page-1.txt
        ├── page-2.txt
        └── ...
pdfs.json                      # index of all documents with URLs and descriptions
```

## Requirements

**Node.js scripts**
```bash
npm install
```

**Python OCR script**

Requires macOS (Vision framework). Python dependencies should already be available via system Python or a virtual environment:

```bash
pip3 install pymupdf pyobjc-framework-Vision pyobjc-framework-Quartz
```

## Next steps

The `extracted-text/` output is the input for an LLM processing step that will analyze each document, extract key topics and findings, and produce structured data to power the final website.
