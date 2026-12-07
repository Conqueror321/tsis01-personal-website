#!/usr/bin/env node
// Zero-dependency static site generator (Node >= 20): content/*.json + src/templates → dist/.
import { readFile, writeFile, mkdir, rm, cp, readdir, stat } from 'node:fs/promises';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { html } from './templates/html.mjs';
import { bareDocument, barePrompt } from './templates/layout.mjs';
import { pages, notFound, rootChooser } from './templates/pages.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT = join(ROOT, 'content');
const ASSETS = join(ROOT, 'src', 'assets');
const DIST = join(ROOT, 'dist');

export const CSP = [
  "default-src 'self'",
  "img-src 'self' data:",
  "style-src 'self'",
  "script-src 'self'",
  "font-src 'self'",
  "form-action 'self' mailto:",
  "frame-ancestors 'none'",
  "base-uri 'self'",
].join('; ');

async function readJson(file) {
  const text = await readFile(file, 'utf8');
  try {
    return JSON.parse(text);
  } catch (err) {
    throw new Error(`${relative(ROOT, file)} is not valid JSON: ${err.message}`);
  }
}

/** Load shared.json once and one language file. */
export async function loadContent(lang) {
  return readJson(join(CONTENT, `${lang}.json`));
}

/** Every key path of a JSON value; arrays contribute their indices, so lengths must match too. */
function keyPaths(value, prefix = '', out = new Map()) {
  if (Array.isArray(value)) {
    out.set(prefix, 'array');
    value.forEach((item, i) => keyPaths(item, `${prefix}[${i}]`, out));
  } else if (value !== null && typeof value === 'object') {
    out.set(prefix || '(root)', 'object');
    for (const [key, child] of Object.entries(value)) keyPaths(child, prefix ? `${prefix}.${key}` : key, out);
  } else {
    out.set(prefix, typeof value);
  }
  return out;
}

function emptyStrings(value, prefix = '', out = []) {
  if (typeof value === 'string') {
    if (value.trim() === '') out.push(prefix);
  } else if (Array.isArray(value)) {
    value.forEach((item, i) => emptyStrings(item, `${prefix}[${i}]`, out));
  } else if (value !== null && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) emptyStrings(child, prefix ? `${prefix}.${key}` : key, out);
  }
  return out;
}

/** Fail with a clear message unless all languages have exactly the same key structure. */
export function validate(all, shared) {
  const problems = [];
  const codes = shared.languages.map((l) => l.code);
  const [base, ...others] = codes;
  const basePaths = keyPaths(all[base]);
  for (const code of others) {
    const paths = keyPaths(all[code]);
    for (const [path, type] of basePaths) {
      if (!paths.has(path)) problems.push(`"${path}" is in ${base}.json but missing in ${code}.json`);
      else if (paths.get(path) !== type) problems.push(`"${path}" is ${type} in ${base}.json but ${paths.get(path)} in ${code}.json`);
    }
    for (const path of paths.keys()) {
      if (!basePaths.has(path)) problems.push(`"${path}" is in ${code}.json but missing in ${base}.json`);
    }
  }
  for (const code of codes) {
    const t = all[code];
    if (t.meta?.lang !== code) problems.push(`${code}.json: meta.lang is "${t.meta?.lang}", expected "${code}"`);
    for (const path of emptyStrings(t)) problems.push(`${code}.json: "${path}" is empty`);
    for (const id of shared.pages) {
      if (!t.nav?.[id]) problems.push(`${code}.json: nav.${id} is missing`);
      if (!t.pages?.[id]?.title || !t.pages?.[id]?.description) problems.push(`${code}.json: pages.${id}.title/description missing`);
    }
  }
  for (const id of shared.pages) {
    if (!shared.files[id]) problems.push(`shared.json: files.${id} is missing`);
  }
  if (problems.length) {
    throw new Error(`Content validation failed (${problems.length} problem${problems.length > 1 ? 's' : ''}):\n  - ${problems.join('\n  - ')}`);
  }
}

async function write(path, data) {
  const full = join(DIST, path);
  await mkdir(dirname(full), { recursive: true });
  await writeFile(full, String(data), 'utf8');
}

/** Every language × page → dist/{lang}/{file}. */
export async function renderAll(all, shared) {
  let count = 0;
  for (const { code } of shared.languages) {
    for (const id of shared.pages) {
      const file = shared.files[id];
      const ctx = { lang: code, t: all[code], all, shared, pageId: id, file };
      await write(join(code, file), pages[id](ctx));
      count += 1;
    }
  }
  return count;
}

/** dist/index.html: language chooser; root.js redirects (saved → browser language → kk). */
export async function writeRoot(all, shared) {
  const kk = all[shared.defaultLanguage];
  const names = [...new Set(shared.languages.map((l) => all[l.code].meta.siteName))].join(' · ');
  const prompts = shared.languages.map((l) => all[l.code].ui.chooseLanguage).join(' / ');
  const doc = bareDocument({
    lang: shared.defaultLanguage,
    title: `${names} — ${prompts}`,
    description: kk.pages.home.description,
    assets: 'assets',
    headScripts: ['root.js'],
    bodyClass: 'bare-page',
    body: rootChooser(all, shared),
  });
  await write('index.html', doc);
}

/** dist/404.html: all three languages on one page, root-relative URLs (served at any path). */
export async function write404(all, shared) {
  const blocks = shared.languages.map((l) => notFound(all[l.code], l.code, `/${l.code}/${shared.files.home}`));
  const doc = bareDocument({
    lang: shared.defaultLanguage,
    title: shared.languages.map((l) => all[l.code].pages.notFound.heading).join(' · '),
    description: all[shared.defaultLanguage].pages.notFound.description,
    assets: '/assets',
    deferScripts: ['main.js'],
    bodyClass: 'bare-page bare-page--404',
    body: html`${barePrompt()}\n<h1 class="display display--404">404</h1>\n${blocks}`,
  });
  await write('404.html', doc);
}

export async function writeHtaccess() {
  const text = `# Apache configuration for InfinityFree (generated by src/build.mjs, do not edit in dist/)
Options -Indexes
DirectoryIndex index.html
AddDefaultCharset UTF-8
ErrorDocument 404 /404.html

<IfModule mod_mime.c>
  AddType image/svg+xml .svg
  AddType font/woff2 .woff2
  AddType application/manifest+json .webmanifest
  AddCharset UTF-8 .html .css .js .json .xml .txt .svg
</IfModule>

# HTTP → HTTPS (301). X-Forwarded-Proto covers TLS terminated at a proxy.
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteCond %{HTTPS} !=on
  RewriteCond %{HTTP:X-Forwarded-Proto} !=https
  RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]
</IfModule>

<IfModule mod_headers.c>
  Header always set Content-Security-Policy "${CSP}"
  Header always set X-Content-Type-Options "nosniff"
  Header always set Referrer-Policy "strict-origin-when-cross-origin"
  Header always set Permissions-Policy "accelerometer=(), camera=(), geolocation=(), gyroscope=(), microphone=(), payment=(), usb=()"
  Header always set Strict-Transport-Security "max-age=31536000"
  Header always set X-Frame-Options "DENY"

  # HTML, sitemap, robots: always revalidate so a new upload shows at once.
  <FilesMatch "\\.(html|xml|txt)$">
    Header set Cache-Control "no-cache"
  </FilesMatch>
  # CSS and JS are not fingerprinted: cache for a day.
  <FilesMatch "\\.(css|js)$">
    Header set Cache-Control "public, max-age=86400"
  </FilesMatch>
  # Fonts and images rarely change.
  <FilesMatch "\\.(woff2|svg)$">
    Header set Cache-Control "public, max-age=2592000"
  </FilesMatch>
</IfModule>
`;
  await write('.htaccess', text);
}

export async function writeRobots(shared) {
  await write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${shared.siteUrl.replace(/\/$/, '')}/sitemap.xml\n`);
}

export async function writeSitemap(shared) {
  const base = shared.siteUrl.replace(/\/$/, '');
  const xmlEsc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const urls = [];
  for (const { code } of shared.languages) {
    for (const id of shared.pages) {
      const file = shared.files[id];
      const alternates = shared.languages
        .map((l) => `    <xhtml:link rel="alternate" hreflang="${l.code}" href="${xmlEsc(`${base}/${l.code}/${file}`)}"/>`)
        .join('\n');
      urls.push(`  <url>\n    <loc>${xmlEsc(`${base}/${code}/${file}`)}</loc>\n${alternates}\n    <xhtml:link rel="alternate" hreflang="x-default" href="${xmlEsc(`${base}/`)}"/>\n  </url>`);
    }
  }
  await write(
    'sitemap.xml',
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`,
  );
}

export async function copyAssets() {
  await cp(ASSETS, join(DIST, 'assets'), { recursive: true });
}

async function listFiles(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await listFiles(full)));
    else out.push(full);
  }
  return out;
}

async function sizeOf(path) {
  return (await stat(path)).size;
}

async function summary(pageCount) {
  const files = await listFiles(DIST);
  let total = 0;
  for (const f of files) total += await sizeOf(f);
  // Worst-case first load of a page: its HTML + CSS + all scripts it could load + every font file.
  const shared = files.filter((f) => /[\\/]assets[\\/](css|fonts)[\\/].*\.(css|woff2)$/.test(f) || /theme-init\.js$|main\.js$|contact\.js$/.test(f));
  let sharedBytes = 0;
  for (const f of shared) sharedBytes += await sizeOf(f);
  const htmlFiles = files.filter((f) => f.endsWith('.html'));
  let largest = { file: '', size: 0 };
  for (const f of htmlFiles) {
    const s = await sizeOf(f);
    if (s > largest.size) largest = { file: relative(DIST, f).split(sep).join('/'), size: s };
  }
  const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
  console.log(`Built ${pageCount} language pages + index.html + 404.html → dist/ (${files.length} files, ${kb(total)})`);
  console.log(`Largest page: ${largest.file} (${kb(largest.size)}); worst-case first load with CSS, JS and all fonts: ${kb(largest.size + sharedBytes)} (budget 300 KB)`);
}

async function main() {
  const shared = await readJson(join(CONTENT, 'shared.json'));
  const all = {};
  for (const { code } of shared.languages) all[code] = await loadContent(code);
  validate(all, shared);

  await rm(DIST, { recursive: true, force: true });
  await mkdir(DIST, { recursive: true });
  const count = await renderAll(all, shared);
  await writeRoot(all, shared);
  await write404(all, shared);
  await writeHtaccess();
  await writeRobots(shared);
  await writeSitemap(shared);
  await copyAssets();
  await summary(count);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((err) => {
    console.error(`Build failed: ${err.message}`);
    process.exit(1);
  });
}
