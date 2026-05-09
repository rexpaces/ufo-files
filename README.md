# UFO Disclosure Website

A complete pipeline and web application for browsing declassified UFO/UAP government documents. Collects documents from [war.gov/UFO](https://www.war.gov/UFO), extracts text via OCR, generates AI-powered keywords, and displays them in a modern, responsive website with keyword filtering.

## 🌐 Live Demo

Check out the live application: **[https://aliens.webviniservices.com](https://aliens.webviniservices.com)**

## ✨ Features

- **Document Pipeline**: Automated scraping, downloading, and OCR processing
- **React Website**: Read PDF summaries directly in the browser

## 🏗️ Architecture

### Full Pipeline
```
war.gov/UFO
    ↓
scrape.js          (extract URLs & metadata)
    ↓
pdfs.json
    ↓
download.js        (use Puppeteer to bypass Akamai WAF)
    ↓
pdfs/ (PDF files)
    ↓
ocr_processor.py   (macOS Vision framework)
    ↓
extracted-text/
    ↓
summarize.py  (Create .md summaries from PDF extracted text)
    ↓
extract_keywords.py (Claude API for AI-powered keywords)
    ↓
build-keywords.js  (generate static keywords.json)
    ↓
React Website (Vite)
```

## 🛠️ Tech Stack

### Frontend
- **React 19** - UI components and state management
- **Vite** - Build tool and dev server
- **React Markdown** - Render document summaries
- **CSS3** - Custom properties, dark mode, responsive layouts

### Backend/Processing
- **Node.js** - Scraping and build scripts
- **Puppeteer** - Browser automation (scraping, PDF download)
- **Python 3** - OCR and data processing
- **Claude API (Haiku)** - AI keyword extraction
- **macOS Vision Framework** - OCR without third-party services

## 📁 Project Structure

```
ufo-disclosure/
├── website/                    # React Vite application
│   ├── src/
│   │   ├── App.jsx            # Main component with filtering
│   │   ├── App.css            # All styling & animations
│   │   ├── index.css          # Global styles
│   │   └── main.jsx           # React entry point
│   ├── public/
│   │   ├── pdfs.json          # Document metadata
│   │   ├── keywords.json      # Curated keywords
│   │   └── summaries/         # .md files for each document
│   └── package.json           # Dependencies & scripts
│
├── pdfs/                       # Downloaded PDF files
├── extracted-text/            # OCR output (text files by page)
├── pdfs.json                  # Master document index
├── keywords.json              # Keyword list (root copy)
│
├── scrape.js                  # Scrape war.gov/UFO
├── download.js                # Download PDFs
├── ocr_processor.py           # Extract text via Vision
├── extract_keywords.py        # Generate keywords with Claude
├── build-keywords.js          # Create static keywords.json
│
└── README.md                  # This file
```

## 🚀 Quick Start

### Installation
```bash
# Install dependencies
npm install
cd website && npm install && cd ..

# Python environment (macOS)
python3 -m venv venv
source venv/bin/activate
pip install pymupdf anthropic pyobjc-framework-Vision
```

### Development
```bash
cd website
npm run dev
```
Opens http://localhost:5173 with hot reload

### Build for Production
```bash
cd website
npm run build
```
Outputs to `website/dist/`

## 📋 Complete Data Pipeline

### 1. Scrape Documents
```bash
node scrape.js
```
- Crawls war.gov/UFO using Puppeteer
- Extracts PDF URLs, descriptions, metadata
- Saves to `pdfs.json`

### 2. Download PDFs
```bash
node download.js
```
- Downloads all PDFs from `pdfs.json`
- Uses Puppeteer's fetch() API to bypass Akamai WAF
- Saves to `pdfs/` folder
- Resumable (skips already-downloaded files)

### 3. Extract Text (OCR)
```bash
python3 ocr_processor.py
```
- Processes each PDF using macOS Vision framework
- Renders pages at 2× resolution for accuracy
- Saves text to `extracted-text/<pdf_name>/page-N.txt`
- Resumable (skips already-processed pages)

### 4. Create Summaries
### 4. Create Summaries
```bash
python3 summarize.py
```
- Processes each page-N.txt from extracted text
- Generates summaries via Anthropic API
- Saves .md summaries to `website/public/summaries/`

### 5. Extract Keywords
```bash
python3 extract_keywords.py
```
- Uses Claude Haiku API to analyze summaries
- Extracts 10-15 distinctive keywords per document
- Adds `keywords` array to `pdfs.json`
- Resumable (skips documents with existing keywords)

### 6. Build Keywords List
```bash
node build-keywords.js
```
- Deduplicates all keywords from `pdfs.json`
- Generates sorted `keywords.json` (420+ unique keywords)
- Saves to both root and `website/public/`

## 🔍 Filter System

### How It Works
1. Load pre-built `keywords.json` on app startup
2. User opens filter modal (⚙ button, bottom-right)
3. Select/deselect individual keywords
4. Documents filter in real-time
5. Results counter updates dynamically

## 🚀 Deployment

### Netlify

**Option 1: GitHub Integration (Recommended)**
```bash
git push origin main
```
1. Go to [netlify.com](https://netlify.com)
2. Click "Add new site" → "Import an existing project"
3. Connect GitHub and authorize
4. Set build settings:
   - **Base directory**: `website`
   - **Build command**: `npm run build`
   - **Publish directory**: `website/dist`

**Option 2: Drag & Drop**
```bash
cd website && npm run build
```
Then drag `website/dist/` to [netlify.com](https://netlify.com)

**Option 3: Netlify CLI**
```bash
npm install -g netlify-cli
cd website
netlify deploy --prod --dir=dist
```

## ⚙️ Configuration

### Environment Variables
- `ANTHROPIC_API_KEY` - Required for `extract_keywords.py`

### API Rate Limiting
- Claude Haiku: ~1M tokens per minute (sufficient for ~200 documents)
- Adjust document size limit in `extract_keywords.py` if needed

### PDF Handling
- Akamai WAF requires Puppeteer (curl won't work)
- Vision OCR works best on scanned documents
- Image-only PDFs with no text layer require OCR

## 🔧 Scripts Reference

| Script | Purpose | Input | Output |
|--------|---------|-------|--------|
| `scrape.js` | Crawl war.gov/UFO | — | `pdfs.json` |
| `download.js` | Download PDFs | `pdfs.json` | `pdfs/` |
| `ocr_processor.py` | Extract text via Vision | PDF files | `extracted-text/` |
| `extract_keywords.py` | AI keyword extraction | `pdfs.json` + text | Updated `pdfs.json` |
| `build-keywords.js` | Build keyword list | `pdfs.json` | `keywords.json` |


## 📝 License

Declassified documents are public domain. This project is for educational and research purposes.
