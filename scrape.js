const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

const OUTPUT_FILE = path.join(__dirname, 'pdfs.json');
const TARGET_URL = 'https://www.war.gov/UFO';

async function loadExisting() {
  try {
    return JSON.parse(fs.readFileSync(OUTPUT_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function save(records) {
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(records, null, '\t'));
}

async function waitFor(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function getRowCount(page) {
  return page.$$eval('.record-list .record-row', rows => rows.length);
}

async function isPaginationNextDisabled(page) {
  return page.$eval('.pagination-button.pagination-next', btn => btn.disabled || btn.classList.contains('disabled'))
    .catch(() => true);
}

async function processRow(page, browser, index, records) {
  // Click the row by index (re-query each time since DOM may refresh after modal close)
  const rows = await page.$$('.record-list .record-row');
  if (index >= rows.length) return false;

  await rows[index].click();

  // Wait for modal to appear
  try {
    await page.waitForSelector('.record-modal-fact', { timeout: 5000 });
  } catch {
    console.log(`  row ${index}: modal did not open, skipping`);
    return true;
  }

  // Check if Document Type is [.pdf]
  const isPdf = await page.evaluate(() => {
    const facts = document.querySelectorAll('.record-modal-fact');
    for (const fact of facts) {
      const dt = fact.querySelector('dt');
      const dd = fact.querySelector('dd');
      if (dt && dt.textContent.trim() === 'Document Type' && dd) {
        return dd.textContent.trim() === '[.pdf]';
      }
    }
    return false;
  });

  if (!isPdf) {
    console.log(`  row ${index}: not a PDF, skipping`);
    await closeModal(page);
    return true;
  }

  // Get description
  const description = await page.$eval(
    '.record-modal-copy',
    el => el.textContent.trim()
  ).catch(() => '');

  // Click download — it opens a new tab with the PDF URL
  let pdfUrl = null;
  try {
    const [newPage] = await Promise.all([
      browser.waitForTarget(t => t.opener() === page.target(), { timeout: 8000 })
        .then(t => t.page()),
      page.click('.button.arrow.record-modal-download'),
    ]);

    pdfUrl = newPage.url();
    // If the new tab hasn't navigated yet, wait briefly
    if (!pdfUrl || pdfUrl === 'about:blank') {
      await newPage.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 8000 }).catch(() => {});
      pdfUrl = newPage.url();
    }
    await newPage.close();
  } catch (err) {
    console.log(`  row ${index}: could not capture PDF URL — ${err.message}`);
  }

  if (pdfUrl) {
    // Derive a filename from the URL for the filepath field
    const filename = decodeURIComponent(pdfUrl.split('/').pop().split('?')[0]) || `record_${Date.now()}.pdf`;

    const alreadyExists = records.some(r => r.url === pdfUrl);
    if (!alreadyExists) {
      records.push({ filepath: filename, url: pdfUrl, description });
      save(records);
      console.log(`  row ${index}: saved — ${filename}`);
    } else {
      console.log(`  row ${index}: duplicate, skipped — ${filename}`);
    }
  }

  await closeModal(page);
  return true;
}

async function closeModal(page) {
  await page.click('.record-modal-close').catch(() => {});
  await page.waitForSelector('.record-modal-close', { hidden: true, timeout: 3000 }).catch(() => {});
  await waitFor(300);
}

async function main() {
  const records = await loadExisting();
  console.log(`Starting with ${records.length} existing records.`);

  const browser = await puppeteer.launch({
    headless: false, // visible so you can watch / debug
    args: ['--no-sandbox'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });

  console.log(`Navigating to ${TARGET_URL}`);
  await page.goto(TARGET_URL, { waitUntil: 'networkidle2', timeout: 30000 });

  let pageNum = 1;

  while (true) {
    console.log(`\n--- Page ${pageNum} ---`);

    const rowCount = await getRowCount(page);
    console.log(`Found ${rowCount} rows`);

    for (let i = 0; i < rowCount; i++) {
      await processRow(page, browser, i, records);
      await waitFor(500);
    }

    const nextDisabled = await isPaginationNextDisabled(page);
    if (nextDisabled) {
      console.log('\nNo more pages. Done.');
      break;
    }

    console.log('Going to next page...');
    await Promise.all([
      page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 15000 }).catch(() => {}),
      page.click('.pagination-button.pagination-next'),
    ]);
    // Some SPAs don't navigate — just wait for the row list to refresh
    await page.waitForSelector('.record-list .record-row', { timeout: 10000 }).catch(() => {});
    await waitFor(800);
    pageNum++;
  }

  console.log(`\nTotal records saved: ${records.length}`);
  await browser.close();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
