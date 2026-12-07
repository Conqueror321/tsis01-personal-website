// Builds the submission PDFs from the Markdown sources.
//   submission/01_Report.pdf       ← docs/0*.md (+ UML, wireframes, screenshots)
//   submission/03_AI_Evidence.pdf  ← ai-evidence/*.md
// Markdown extensions understood here:
//   {{mermaid docs/uml/file.mmd}}   render a Mermaid diagram
//   {{svg docs/wireframes/file.svg}} inline an SVG image
//   {{img docs/evidence/file.png | caption}} embed a raster image
import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { marked } from 'marked';
import { chromium } from '@playwright/test';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'submission');

const escapeHtml = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Included HTML is swapped for a placeholder before Markdown parsing and restored after it,
// because blank lines inside diagram sources would otherwise end marked's HTML block.
async function expandIncludes(md, stash) {
  const lines = md.split('\n');
  const result = [];
  const keep = (htmlChunk) => {
    stash.push(htmlChunk);
    return `<div data-stash="${stash.length - 1}"></div>`;
  };
  for (const line of lines) {
    const m = line.match(/^\{\{(mermaid|svg|img) ([^|}]+?)(?:\s*\|\s*([^}]*))?\}\}\s*$/);
    if (!m) { result.push(line); continue; }
    const [, kind, file, caption = ''] = m;
    const abs = path.join(root, file.trim());
    if (!existsSync(abs)) { result.push(`> Missing file: ${file}`); continue; }
    const cap = caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : `<figcaption>${escapeHtml(file.trim())}</figcaption>`;
    if (kind === 'mermaid') {
      const src = await readFile(abs, 'utf8');
      result.push(keep(`<figure class="diagram"><pre class="mermaid">${escapeHtml(src)}</pre>${cap}</figure>`));
    } else if (kind === 'svg') {
      const src = (await readFile(abs, 'utf8')).replace(/<\?xml[^>]*>/, '');
      result.push(keep(`<figure class="diagram">${src}${cap}</figure>`));
    } else {
      const data = (await readFile(abs)).toString('base64');
      const ext = path.extname(abs).slice(1).replace('jpg', 'jpeg');
      result.push(keep(`<figure class="shot"><img src="data:image/${ext};base64,${data}" alt="${escapeHtml(caption || file)}">${cap}</figure>`));
    }
    result.push('');
  }
  return result.join('\n');
}

const css = `
@page { size: A4; margin: 18mm 16mm 20mm; }
* { box-sizing: border-box; }
body { font-family: "Golos Text", "Helvetica Neue", Arial, sans-serif; font-size: 10.5pt; line-height: 1.5; color: #1B1E2B; }
@font-face { font-family: "Golos Text"; src: url("${pathToFileUrl('src/assets/fonts/golos-text-latin-wght-normal.woff2')}") format("woff2"); font-weight: 400 700; unicode-range: U+0000-00FF,U+2000-206F; }
@font-face { font-family: "Golos Text"; src: url("${pathToFileUrl('src/assets/fonts/golos-text-cyrillic-wght-normal.woff2')}") format("woff2"); font-weight: 400 700; unicode-range: U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116; }
@font-face { font-family: "Golos Text"; src: url("${pathToFileUrl('src/assets/fonts/golos-text-cyrillic-ext-wght-normal.woff2')}") format("woff2"); font-weight: 400 700; unicode-range: U+0460-052F; }
@font-face { font-family: "Fira Code"; src: url("${pathToFileUrl('src/assets/fonts/fira-code-latin-wght-normal.woff2')}") format("woff2"); font-weight: 300 700; unicode-range: U+0000-00FF,U+2000-206F; }
@font-face { font-family: "Fira Code"; src: url("${pathToFileUrl('src/assets/fonts/fira-code-cyrillic-wght-normal.woff2')}") format("woff2"); font-weight: 300 700; unicode-range: U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116; }
@font-face { font-family: "Fira Code"; src: url("${pathToFileUrl('src/assets/fonts/fira-code-cyrillic-ext-wght-normal.woff2')}") format("woff2"); font-weight: 300 700; unicode-range: U+0460-052F; }
h1, h2, h3 { font-family: "Fira Code", Menlo, "Courier New", monospace; font-variant-ligatures: none; font-weight: 600; line-height: 1.2; color: #1B1E2B; break-after: avoid; }
h1 { font-size: 20pt; margin: 0 0 8pt; color: #7B2D8E; }
h2 { font-size: 14pt; margin: 18pt 0 6pt; border-bottom: 1px solid #E2E4EB; padding-bottom: 3pt; }
h3 { font-size: 11.5pt; margin: 12pt 0 4pt; }
.chapter { break-before: page; }
.chapter:first-of-type { break-before: auto; }
table { border-collapse: collapse; width: 100%; margin: 6pt 0 10pt; font-size: 9pt; break-inside: auto; }
tr { break-inside: avoid; }
th, td { border: 1px solid #D5D8E0; padding: 3pt 5pt; vertical-align: top; text-align: left; }
th { background: #F3EAF6; }
code { font-family: "SF Mono", Menlo, Consolas, monospace; font-size: 8.5pt; background: #F4F5F8; padding: 0 2pt; border-radius: 2px; }
pre { background: #F4F5F8; padding: 6pt 8pt; border-radius: 3px; white-space: pre-wrap; word-break: break-word; font-size: 8pt; line-height: 1.35; }
pre code { background: none; padding: 0; }
pre:has(> code:not([class])) { white-space: pre; font-size: 6.3pt; line-height: 1.25; overflow: hidden; }
pre.mermaid { background: none; text-align: center; }
figure { margin: 8pt 0 12pt; break-inside: avoid; text-align: center; }
figure svg { max-width: 100%; height: auto; max-height: 200mm; }
figure img { max-width: 100%; max-height: 120mm; border: 1px solid #E2E4EB; }
figcaption { font-size: 8.5pt; color: #565C70; margin-top: 3pt; }
blockquote { border-left: 3px solid #7B2D8E; margin: 6pt 0; padding: 2pt 10pt; color: #3a3f52; background: #FAF6FB; }
a { color: #7B2D8E; text-decoration: none; }
.cover { height: 250mm; display: flex; flex-direction: column; justify-content: center; }
.cover h1 { font-size: 30pt; color: #1B1E2B; }
.cover .sub { font-size: 14pt; color: #565C70; margin-bottom: 24pt; }
.cover dl { display: grid; grid-template-columns: 45mm 1fr; gap: 4pt 10pt; font-size: 11pt; }
.cover dt { color: #565C70; }
.cover dd { margin: 0; }
.toc ol { line-height: 1.9; font-size: 11pt; }
`;

function pathToFileUrl(rel) { return 'file://' + path.join(root, rel); }

function cover({ title, subtitle, rows }) {
  return `<section class="cover"><h1>${escapeHtml(title)}</h1><p class="sub">${escapeHtml(subtitle)}</p><dl>${rows
    .map(([k, v]) => `<dt>${escapeHtml(k)}</dt><dd>${v}</dd>`)
    .join('')}</dl></section>`;
}

async function renderPdf(htmlBody, file, headerTitle) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(headerTitle)}</title><style>${css}</style></head><body>${htmlBody}</body></html>`;
  const tmp = path.join(out, `.${path.basename(file, '.pdf')}.html`);
  await writeFile(tmp, html);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('file://' + tmp, { waitUntil: 'load' });
  if (await page.$('pre.mermaid')) {
    await page.addScriptTag({ path: path.join(root, 'node_modules/mermaid/dist/mermaid.min.js') });
    const errors = await page.evaluate(async () => {
      /* global mermaid */
      mermaid.initialize({ startOnLoad: false, theme: 'neutral', securityLevel: 'strict', fontFamily: 'Golos Text, Arial, sans-serif' });
      const problems = [];
      for (const el of document.querySelectorAll('pre.mermaid')) {
        try {
          await mermaid.run({ nodes: [el] });
        } catch (e) {
          problems.push(`${el.parentElement.querySelector('figcaption')?.textContent}: ${e?.message || e?.str || JSON.stringify(e)}`);
        }
      }
      return problems;
    });
    if (errors.length) throw new Error('Mermaid failed:\n' + errors.join('\n'));
  }
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({
    path: file,
    format: 'A4',
    printBackground: true,
    displayHeaderFooter: true,
    headerTemplate: `<div style="font-size:7pt;color:#888;width:100%;padding:0 16mm;">${escapeHtml(headerTitle)}</div>`,
    footerTemplate: '<div style="font-size:7pt;color:#888;width:100%;text-align:right;padding:0 16mm;"><span class="pageNumber"></span> / <span class="totalPages"></span></div>',
    margin: { top: '18mm', bottom: '18mm', left: '16mm', right: '16mm' },
  });
  await browser.close();
}

async function mdFile(rel) {
  const md = await readFile(path.join(root, rel), 'utf8');
  const stash = [];
  const html = marked.parse(await expandIncludes(md, stash));
  return html.replace(/<div data-stash="(\d+)"><\/div>/g, (_, i) => stash[Number(i)]);
}

async function buildReport() {
  const chapters = [
    'docs/01-requirements.md',
    'docs/02-backlog.md',
    'docs/03-content-privacy.md',
    'docs/04-design.md',
    'docs/05-testing.md',
    'docs/06-ai-workflow.md',
    'docs/07-launch.md',
    'docs/08-reflection.md',
  ].filter((f) => existsSync(path.join(root, f)));
  const titles = [];
  let body = '';
  for (const ch of chapters) {
    const html = await mdFile(ch);
    titles.push((html.match(/<h1[^>]*>(.*?)<\/h1>/) || [, ch])[1]);
    body += `<section class="chapter">${html}</section>`;
  }
  const head =
    cover({
      title: 'Vibe-Coded Personal Website',
      subtitle: 'Software Engineering — TSIS #01 — 01_Report',
      rows: [
        ['Student', 'Dastan Karbuzov'],
        ['University', 'Kazakh-British Technical University (KBTU), BSc Computer Science'],
        ['AI coding assistant', 'Claude Code CLI (Anthropic), model Claude Opus 5.5 — used as the vibe-coding platform'],
        ['Repository', '<a href="https://github.com/Conqueror321/tsis01-personal-website">github.com/Conqueror321/tsis01-personal-website</a>'],
        ['Report generated', new Date().toISOString().slice(0, 10)],
      ],
    }) + `<section class="toc chapter"><h1>Contents</h1><ol>${titles.map((t) => `<li>${t}</li>`).join('')}</ol></section>`;
  await renderPdf(head + body, path.join(out, '01_Report.pdf'), 'Dastan Karbuzov — TSIS #01 — 01_Report');
}

async function buildEvidence() {
  const dir = path.join(root, 'ai-evidence');
  const files = (await readdir(dir)).filter((f) => f.endsWith('.md')).sort();
  let body = cover({
    title: 'AI Evidence',
    subtitle: 'Software Engineering — TSIS #01 — 03_AI_Evidence',
    rows: [
      ['Student', 'Dastan Karbuzov'],
      ['Tool', 'Claude Code CLI (Anthropic) with sub-agents'],
      ['Model', 'Claude Opus 5.5 (claude-opus-5-5)'],
      ['Exchanges', String(files.filter((f) => /^E\d/.test(f)).length)],
      ['Generated', new Date().toISOString().slice(0, 10)],
    ],
  });
  for (const f of files) body += `<section class="chapter">${await mdFile('ai-evidence/' + f)}</section>`;
  await renderPdf(body, path.join(out, '03_AI_Evidence.pdf'), 'Dastan Karbuzov — TSIS #01 — 03_AI_Evidence');
}

await mkdir(out, { recursive: true });
const which = process.argv[2];
if (!which || which === 'report') await buildReport();
if (!which || which === 'evidence') await buildEvidence();
console.log('PDFs written to', path.relative(process.cwd(), out) || out);
