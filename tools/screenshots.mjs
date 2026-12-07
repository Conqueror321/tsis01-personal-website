// Captures evidence screenshots of the built site.
// Usage: node tools/screenshots.mjs [baseUrl] [outDir] [prefix]
//   baseUrl defaults to http://localhost:8080 (run `npm run serve` first)
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const base = (process.argv[2] || 'http://localhost:8080').replace(/\/$/, '');
const outDir = process.argv[3] || 'docs/evidence';
const prefix = process.argv[4] || 'local';

const shots = [
  { name: 'home-en-desktop', path: '/en/index.html', width: 1440, height: 900 },
  { name: 'home-kk-desktop-dark', path: '/kk/index.html', width: 1440, height: 900, dark: true },
  { name: 'education-ru-desktop', path: '/ru/education.html', width: 1440, height: 900, full: true },
  { name: 'projects-kk-desktop', path: '/kk/projects.html', width: 1440, height: 900 },
  { name: 'home-kk-mobile', path: '/kk/index.html', width: 360, height: 780, full: true },
  { name: 'menu-ru-mobile', path: '/ru/plans.html', width: 360, height: 780, menu: true },
  { name: 'contact-en-mobile-errors', path: '/en/contact.html', width: 360, height: 780, submitEmpty: true },
  { name: 'plans-en-tablet', path: '/en/plans.html', width: 768, height: 1024 },
  { name: '404', path: '/no-such-page.html', width: 1440, height: 900 },
];

await mkdir(outDir, { recursive: true });
const browser = await chromium.launch();
for (const s of shots) {
  const ctx = await browser.newContext({
    viewport: { width: s.width, height: s.height },
    colorScheme: s.dark ? 'dark' : 'light',
    deviceScaleFactor: 1,
  });
  const page = await ctx.newPage();
  await page.goto(base + s.path, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  if (s.menu) await page.getByRole('button', { name: /меню|menu|мәзір/i }).first().click();
  if (s.submitEmpty) {
    await page.locator('form button[type="submit"]').click();
    await page.locator('form').scrollIntoViewIfNeeded();
  }
  await page.waitForTimeout(1200); // let the one load animation finish
  await page.screenshot({ path: `${outDir}/${prefix}-${s.name}.png`, fullPage: !!s.full });
  await ctx.close();
  console.log('captured', s.name);
}
await browser.close();
