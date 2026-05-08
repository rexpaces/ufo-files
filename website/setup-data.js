#!/usr/bin/env node

/**
 * Setup script to copy pdfs.json and all .md summaries to public/
 * Run this before building or deploying the site.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PROJECT_ROOT = path.join(__dirname, '..');
const PUBLIC_DIR = path.join(__dirname, 'public');

const SOURCE_PDFS_JSON = path.join(PROJECT_ROOT, 'pdfs.json');
const DEST_PDFS_JSON = path.join(PUBLIC_DIR, 'pdfs.json');

const SOURCE_EXTRACTED = path.join(PROJECT_ROOT, 'extracted-text');
const DEST_EXTRACTED = path.join(PUBLIC_DIR, 'extracted-text');

function copyDir(src, dest) {
  if (!fs.existsSync(src)) {
    console.warn(`⚠️  Source not found: ${src}`);
    return;
  }

  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }

  const entries = fs.readdirSync(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

console.log('Setting up data for website...\n');

// Copy pdfs.json
if (fs.existsSync(SOURCE_PDFS_JSON)) {
  fs.copyFileSync(SOURCE_PDFS_JSON, DEST_PDFS_JSON);
  console.log('✓ Copied pdfs.json');
} else {
  console.error('✗ pdfs.json not found at', SOURCE_PDFS_JSON);
  process.exit(1);
}

// Copy extracted-text folder
if (fs.existsSync(SOURCE_EXTRACTED)) {
  copyDir(SOURCE_EXTRACTED, DEST_EXTRACTED);
  console.log('✓ Copied extracted-text folder');
} else {
  console.warn('⚠️  extracted-text folder not found. Run OCR processing first.');
}

console.log('\n✓ Setup complete! You can now run: npm run dev');
