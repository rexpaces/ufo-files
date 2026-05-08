#!/usr/bin/env node

/**
 * Build script to extract all unique keywords from pdfs.json
 * and save them to a static keywords.json file.
 * Run: node build-keywords.js
 */

const fs = require('fs');
const path = require('path');

const PDFS_JSON = path.join(__dirname, 'pdfs.json');
const KEYWORDS_JSON = path.join(__dirname, 'keywords.json');
const PUBLIC_KEYWORDS_JSON = path.join(__dirname, 'website', 'public', 'keywords.json');

function buildKeywords() {
  if (!fs.existsSync(PDFS_JSON)) {
    console.error('✗ pdfs.json not found');
    process.exit(1);
  }

  const entries = JSON.parse(fs.readFileSync(PDFS_JSON, 'utf8'));

  // Extract all unique keywords
  const keywordSet = new Set();
  entries.forEach((entry) => {
    if (entry.keywords && Array.isArray(entry.keywords)) {
      entry.keywords.forEach((kw) => keywordSet.add(kw));
    }
  });

  const keywords = Array.from(keywordSet).sort();

  console.log(`Found ${keywords.length} unique keywords\n`);

  // Save to project root
  fs.writeFileSync(KEYWORDS_JSON, JSON.stringify(keywords, null, 2));
  console.log(`✓ Saved to ${KEYWORDS_JSON}`);

  // Also save to website/public/ for easier access in the app
  if (fs.existsSync(path.join(__dirname, 'website', 'public'))) {
    fs.writeFileSync(PUBLIC_KEYWORDS_JSON, JSON.stringify(keywords, null, 2));
    console.log(`✓ Saved to ${PUBLIC_KEYWORDS_JSON}`);
  }

  console.log(`\nKeywords (${keywords.length}):`);
  keywords.forEach((kw) => console.log(`  - ${kw}`));
}

buildKeywords();
