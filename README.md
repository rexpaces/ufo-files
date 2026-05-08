# UFO Disclosure Website

A complete pipeline and web application for browsing declassified UFO/UAP government documents. Collects documents from [war.gov/UFO](https://www.war.gov/UFO), extracts text via OCR, generates AI-powered keywords, and displays them in a modern, responsive website with keyword filtering.

## ✨ Features

- **Document Pipeline**: Automated scraping, downloading, and OCR processing
- **Keyword Filtering**: Filter 420+ curated keywords with modal interface
- **Responsive Design**: Works seamlessly on desktop and mobile
- **Dark/Light Mode**: Theme toggle with persistent state
- **PDF Links**: Direct links to original source documents
- **Markdown Summaries**: Clean, readable document descriptions
- **Static Generation**: Pre-built keyword list for fast performance
- **Modern UX**: Sticky filter controls, smooth animations, newspaper aesthetic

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
[Manual: Create .md summaries]
    ↓
add_dates.py       (extract dates from summaries)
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

### Design
- **Typography**: Crimson Text (body, 18px) + Montserrat (UI, uppercase)
- **Colors**: Neutral grays (#f5f5f5 light, #1a1a1a dark) + oxblood accent (#8B0000)
- **Responsive**: Mobile-first, breakpoint at 768px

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
├── add_dates.py               # Extract dates from .md files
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
Manually create `.md` files in `website/public/summaries/` with:
- Document title (H1)
- Key findings and details
- Keep under 4000 characters for efficient processing

Example: `website/public/summaries/65_hs1-123456_summary.md`

### 5. Add Metadata
```bash
python3 add_dates.py
```
- Extracts dates from summary files
- Updates `pdfs.json` with `date` and `summaryPath` fields
- Handles missing dates gracefully

### 6. Extract Keywords
```bash
python3 extract_keywords.py
```
- Uses Claude Haiku API to analyze summaries
- Extracts 10-15 distinctive keywords per document
- Adds `keywords` array to `pdfs.json`
- Resumable (skips documents with existing keywords)

### 7. Build Keywords List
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

### Keyword Curation
**Removed:**
- Dates (years, months, specific dates)
- Speed measurements (mph, knots, velocity)
- Overly specific military units (squadron names, base designations)
- Obscure location names and acronyms

**Kept:**
- Famous locations (Roswell, Area 51)
- Known programs (Project Blue Book, AATIP)
- Distinctive phenomena (humanoid beings, recovered craft)
- Clear characteristics (silent flight, impossible maneuvers)
- Notable individuals (Kenneth Arnold, Ryan Graves)

**Total: 420 curated keywords**

## 🎨 UI Components

### Filter Modal
- **Select All** - Check all keywords
- **Deselect All** - Uncheck all keywords
- **Sticky Controls** - Buttons stay at top while scrolling (mobile)
- **Responsive Grid** - 3+ columns on desktop, 1 column on mobile

### Header
- Fixed position during scroll
- Title on left, dark/light toggle on right
- Responsive font sizes (14px mobile, 32px desktop)

### Documents
- Keyword tags above content
- Markdown-rendered text
- Clickable filename links to original PDF
- Results counter (e.g., "Showing 45 of 230 documents")

### Mobile Optimizations
- Full-width modal with 12px margin
- Single-column keyword list
- Stacked buttons in filter modal
- Larger touch targets (18px font)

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
| `add_dates.py` | Extract dates | `pdfs.json` + `.md` files | Updated `pdfs.json` |
| `extract_keywords.py` | AI keyword extraction | `pdfs.json` + text | Updated `pdfs.json` |
| `build-keywords.js` | Build keyword list | `pdfs.json` | `keywords.json` |

## 📊 Performance Notes

- **Static Keywords**: Pre-built list eliminates runtime extraction
- **Parallel Loading**: Fetch `pdfs.json` and `keywords.json` simultaneously
- **Lazy Summaries**: Load markdown content on-demand per document
- **CSS Animations**: Use `transform` and `opacity` for 60fps
- **Fixed Header**: No layout shift when scrolling

## 🐛 Troubleshooting

### OCR Errors
- Verify macOS Vision framework availability
- Check PDF format (some may be image-only)
- Increase page rendering scale if text is blurry

### PDF Download 403 Errors
- Akamai WAF blocks non-browser clients
- Solution: Use Puppeteer + `fetch()` API (already implemented)
- Curl-based downloads will always fail

### Keyword Extraction Timeouts
- Reduce document size limit in `extract_keywords.py`
- Process documents in batches if API limits hit
- Check `ANTHROPIC_API_KEY` is set correctly

### Mobile Layout Issues
- Clear browser cache (`Cmd+Shift+R`)
- Check viewport meta tag in `index.html`
- Test on real device vs. DevTools emulation

## 📝 License

Declassified documents are public domain. This project is for educational and research purposes.

## 🤝 Contributing

To add new documents:
1. Add entry to `pdfs.json`
2. Run `download.js` to fetch PDF
3. Run `ocr_processor.py` to extract text
4. Create `.md` summary in `website/public/summaries/`
5. Run `add_dates.py` then `extract_keywords.py`
6. Run `build-keywords.js`
7. Test locally: `npm run dev` in `website/`
8. Deploy to Netlify

## 📚 Resources

- [war.gov/UFO](https://www.war.gov/UFO) - Original document source
- [Claude API Docs](https://docs.anthropic.com) - Keyword extraction AI
- [Puppeteer Docs](https://pptr.dev) - Browser automation
- [macOS Vision](https://developer.apple.com/documentation/vision) - OCR framework
