import puppeteer from 'puppeteer';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(root, 'temporary screenshots');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

const url = process.argv[2] || 'http://localhost:3000';
const label = process.argv[3] || '';
const width = Number(process.argv[4]) || 430;
const height = Number(process.argv[5]) || 932;

let n = 1;
while (fs.existsSync(path.join(outDir, `screenshot-${n}${label ? '-' + label : ''}.png`))) n++;
const outFile = path.join(outDir, `screenshot-${n}${label ? '-' + label : ''}.png`);

const browser = await puppeteer.launch();
const page = await browser.newPage();
await page.setViewport({ width, height });
await page.goto(url, { waitUntil: 'networkidle0' });

// Scroll through the full page first so IntersectionObserver-based reveals fire before capture.
// scroll-behavior:smooth on the page would otherwise animate behind a fast scripted scroll,
// so force instant scrolling for this pass only.
await page.evaluate(async () => {
  const prev = document.documentElement.style.scrollBehavior;
  document.documentElement.style.scrollBehavior = 'auto';
  const distance = 400;
  const delay = 80;
  let total = 0;
  const scrollHeight = document.body.scrollHeight;
  while (total < scrollHeight) {
    window.scrollTo(0, total);
    total += distance;
    await new Promise((r) => setTimeout(r, delay));
  }
  window.scrollTo(0, scrollHeight);
  await new Promise((r) => setTimeout(r, 200));
  window.scrollTo(0, 0);
  document.documentElement.style.scrollBehavior = prev;
  await new Promise((r) => setTimeout(r, 300));
});

await page.screenshot({ path: outFile, fullPage: true });
await browser.close();

console.log(`Saved ${outFile}`);
