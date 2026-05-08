const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

const PDFS_FILE = path.join(__dirname, 'pdfs.json');
const OUTPUT_DIR = path.join(__dirname, 'pdfs');
const SITE_URL = 'https://www.war.gov/UFO';

function formatBytes(bytes) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Fetch the PDF from inside the browser context so Akamai sees a real browser
// request with all cookies/headers intact. Returns the file as a Buffer.
async function fetchInBrowser(page, url) {
  const base64 = await page.evaluate(async (pdfUrl) => {
    const res = await fetch(pdfUrl, { credentials: 'include' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const buffer = await res.arrayBuffer();
    const bytes = new Uint8Array(buffer);

    // btoa in chunks to avoid call-stack overflow on large files
    let binary = '';
    const chunk = 8192;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }, url);

  return Buffer.from(base64, 'base64');
}

async function main() {
  if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR);

  const records = JSON.parse(fs.readFileSync(PDFS_FILE, 'utf8'));
  console.log(`${records.length} records in pdfs.json\n`);

  const browser = await puppeteer.launch({
    headless: false,
    args: ['--no-sandbox'],
  });

  const page = await browser.newPage();

  // Visit the site first so Akamai sets its session cookies
  console.log('Establishing session on main site...');
  await page.goto(SITE_URL, { waitUntil: 'networkidle2', timeout: 30_000 });
  console.log('Session ready.\n');

  let downloaded = 0, skipped = 0, failed = 0;

  for (let i = 0; i < records.length; i++) {
    const { filepath, url } = records[i];

    if (!url) {
      console.log(`[${i + 1}/${records.length}] SKIP (no url) — ${filepath}`);
      skipped++;
      continue;
    }

    const dest = path.join(OUTPUT_DIR, filepath);

    if (fs.existsSync(dest) && fs.statSync(dest).size > 0) {
      console.log(`[${i + 1}/${records.length}] already exists — ${filepath}`);
      skipped++;
      continue;
    }

    process.stdout.write(`[${i + 1}/${records.length}] downloading — ${filepath} ... `);
    try {
      const buf = await fetchInBrowser(page, url);
      fs.writeFileSync(dest, buf);
      console.log(formatBytes(buf.length));
      downloaded++;
    } catch (err) {
      console.log(`FAILED: ${err.message}`);
      failed++;
    }
  }

  await browser.close();
  console.log(`\nDone. downloaded=${downloaded} skipped=${skipped} failed=${failed}`);
}

main().catch(err => { console.error(err); process.exit(1); });
