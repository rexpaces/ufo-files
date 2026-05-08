# UFO Files — Web

A React SPA displaying the UFO/UAP declassified documents in a newspaper-style layout.

## Features

- **Newspaper design** — classic serif fonts and clean layout
- **Light/Dark mode** — toggle between light (default) and dark themes
- **Sortable by date** — oldest first or newest first
- **Responsive** — works on desktop and mobile
- **Markdown rendering** — displays summary content directly

## Setup

Before running the site, you need to prepare the data:

```bash
cd website
npm install
npm run setup
```

The `setup` command copies:
- `pdfs.json` → `public/pdfs.json`
- `extracted-text/` → `public/extracted-text/`

## Development

```bash
npm run dev
```

Opens at `http://localhost:5173`

## Build & Deploy

### Build for production

```bash
npm run build
```

Output goes to `dist/`

### Deploy to Netlify

**Option A — Netlify CLI**

```bash
npm install -g netlify-cli
netlify deploy --prod --dir=dist
```

**Option B — Git push (recommended)**

1. Push your repo to GitHub
2. Connect to Netlify: https://app.netlify.com
3. Select repo, build command: `npm run build`, publish dir: `dist`
4. Netlify auto-deploys on every push to main

**Option C — Drag & drop**

```bash
npm run build
# Go to netlify.com, drag the dist/ folder
```

## Data Format

`pdfs.json` must contain an array of objects:

```json
[
  {
    "filepath": "document_name.pdf",
    "url": "https://...",
    "description": "...",
    "date": "1947-06-15",
    "summaryPath": "extracted-text/document_name/document_name.md"
  }
]
```

- `date` (optional) — YYYY-MM-DD format for sorting
- `summaryPath` — path to the .md summary file (relative to public/)
- Documents without a date appear last

## Customization

**Colors/fonts** — Edit `src/App.css`
- Light mode: `:root` variables
- Dark mode: `:root.dark` variables

**Title** — Edit `src/App.jsx` line 65

**Layout** — Modify `.content` in `src/App.css`

## Browser Support

Modern browsers with ES2020+ support (Chrome, Firefox, Safari, Edge)

