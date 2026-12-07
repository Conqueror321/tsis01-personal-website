#!/usr/bin/env node
// Zero-dependency static checks on dist/ (run after `npm run build`).
// One PASS/FAIL line per check, prefixed with the test ID from ai-evidence/E01-planning.md §4
// and the AC/NFR it covers (docs/01-requirements.md §8). Exit code 1 if any check fails.
import { readFile, readdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, posix, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const CONTENT = join(ROOT, 'content');
const BUDGET = 300 * 1024;

let failures = 0;
let passes = 0;

/** Record one check. `problems` is an array of strings; empty means PASS. */
function check(id, covers, name, problems) {
  const list = problems.filter(Boolean);
  if (list.length === 0) {
    passes += 1;
    console.log(`PASS ${id} [${covers}] ${name}`);
  } else {
    failures += 1;
    console.log(`FAIL ${id} [${covers}] ${name}`);
    const shown = list.slice(0, 15);
    for (const p of shown) console.log(`       - ${p}`);
    if (list.length > shown.length) console.log(`       … and ${list.length - shown.length} more`);
  }
}

const rel = (abs) => relative(DIST, abs).split(sep).join('/');

async function listFiles(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await listFiles(full)));
    else out.push(full);
  }
  return out;
}

const readJson = async (file) => JSON.parse(await readFile(file, 'utf8'));

/** Minimal attribute parser for one start tag's attribute string. */
function parseAttrs(text) {
  const attrs = {};
  const re = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(text))) attrs[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? '';
  return attrs;
}

/** All start tags of a given name (or every tag when name is null) with parsed attributes. */
function tags(htmlText, name = null) {
  const re = name ? new RegExp(`<${name}(?=[\\s>/])([^>]*)>`, 'gi') : /<([a-zA-Z][a-zA-Z0-9-]*)(\s[^>]*)?>/g;
  const out = [];
  let m;
  while ((m = re.exec(htmlText))) {
    if (name) out.push({ tag: name.toLowerCase(), attrs: parseAttrs(m[1] || ''), raw: m[0], index: m.index });
    else out.push({ tag: m[1].toLowerCase(), attrs: parseAttrs(m[2] || ''), raw: m[0], index: m.index });
  }
  return out;
}

const decode = (s) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');

/** Visible-ish text: scripts and styles removed, tags stripped, entities decoded. */
const textOf = (htmlText) =>
  decode(htmlText.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();

/** Inner HTML of the first element matching an opening-tag regex (balanced for the same tag name). */
function innerOf(htmlText, openRe, tagName) {
  const m = openRe.exec(htmlText);
  if (!m) return null;
  const start = m.index + m[0].length;
  const re = new RegExp(`<(/?)${tagName}(?=[\\s>])[^>]*>`, 'gi');
  re.lastIndex = start;
  let depth = 1;
  let t;
  while ((t = re.exec(htmlText))) {
    depth += t[1] ? -1 : 1;
    if (depth === 0) return htmlText.slice(start, t.index);
  }
  return null;
}

function keyPaths(value, prefix = '', out = new Set()) {
  if (Array.isArray(value)) {
    out.add(`${prefix}:array`);
    value.forEach((v, i) => keyPaths(v, `${prefix}[${i}]`, out));
  } else if (value !== null && typeof value === 'object') {
    out.add(`${prefix || '(root)'}:object`);
    for (const [k, v] of Object.entries(value)) keyPaths(v, prefix ? `${prefix}.${k}` : k, out);
  } else {
    out.add(`${prefix}:${typeof value}`);
  }
  return out;
}

async function main() {
  if (!existsSync(DIST)) {
    console.log('FAIL dist/ does not exist — run `npm run build` first');
    process.exit(1);
  }
  const shared = await readJson(join(CONTENT, 'shared.json'));
  const langs = shared.languages.map((l) => l.code);
  const content = {};
  for (const l of langs) content[l] = await readJson(join(CONTENT, `${l}.json`));

  const files = await listFiles(DIST);
  const textFiles = files.filter((f) => /\.(html|css|js|json|xml|txt|svg)$|\.htaccess$/.test(f) && !/OFL-/.test(f));
  const htmlCache = new Map();
  const readText = async (abs) => {
    if (!htmlCache.has(abs)) htmlCache.set(abs, await readFile(abs, 'utf8'));
    return htmlCache.get(abs);
  };

  // ---- T-13: all 20 HTML files exist (AC-23) ------------------------------------------------
  const expected = ['index.html', '404.html'];
  for (const l of langs) for (const id of shared.pages) expected.push(`${l}/${shared.files[id]}`);
  check('T-13', 'AC-23, FR-11', `all ${expected.length} expected HTML files exist`, expected.map((f) => (existsSync(join(DIST, f)) ? null : `missing dist/${f}`)));
  const htmlFiles = expected.filter((f) => existsSync(join(DIST, f))).map((f) => join(DIST, f));
  const langPages = [];
  for (const l of langs) for (const id of shared.pages) langPages.push({ lang: l, id, abs: join(DIST, l, shared.files[id]) });

  // ---- T-13: internal href/src resolve (FR-04, AC-08, AC-23) --------------------------------
  const idsCache = new Map();
  const idsOf = async (abs) => {
    if (!idsCache.has(abs)) {
      const set = new Set(tags(await readText(abs)).map((t) => t.attrs.id).filter(Boolean));
      idsCache.set(abs, set);
    }
    return idsCache.get(abs);
  };
  const siteHost = new URL(shared.siteUrl).host;
  const linkProblems = [];
  const resolveLocal = (fromAbs, url) => {
    const [pathPart] = url.split(/[?#]/);
    let target;
    if (pathPart === '') target = fromAbs;
    else if (pathPart.startsWith('/')) target = join(DIST, pathPart);
    else target = resolve(dirname(fromAbs), pathPart);
    if (pathPart.endsWith('/') || (existsSync(target) && !target.endsWith('.html') && !/\.[a-z0-9]+$/i.test(target))) target = join(target, 'index.html');
    return target;
  };
  let linkCount = 0;
  for (const abs of htmlFiles) {
    const text = await readText(abs);
    for (const t of tags(text)) {
      for (const attr of ['href', 'src']) {
        const url = t.attrs[attr];
        if (url === undefined) continue;
        if (/^(https?:|mailto:|tel:|data:|\/\/)/i.test(url)) continue;
        linkCount += 1;
        const target = resolveLocal(abs, url);
        if (!target.startsWith(DIST)) {
          linkProblems.push(`${rel(abs)}: ${attr}="${url}" points outside dist/`);
          continue;
        }
        if (!existsSync(target) || !(await stat(target)).isFile()) {
          linkProblems.push(`${rel(abs)}: ${attr}="${url}" → ${rel(target)} does not exist`);
          continue;
        }
        const hash = url.includes('#') ? url.slice(url.indexOf('#') + 1) : '';
        if (hash && target.endsWith('.html') && !(await idsOf(target)).has(decodeURIComponent(hash))) {
          linkProblems.push(`${rel(abs)}: ${attr}="${url}" → no id="${hash}" in ${rel(target)}`);
        }
      }
    }
  }
  // url(...) references inside CSS
  for (const abs of files.filter((f) => f.endsWith('.css'))) {
    const css = await readText(abs);
    for (const m of css.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)) {
      const url = m[2];
      if (/^(data:|#)/.test(url)) continue;
      if (/^(https?:)?\/\//.test(url)) {
        linkProblems.push(`${rel(abs)}: external url(${url})`);
        continue;
      }
      linkCount += 1;
      const target = resolveLocal(abs, url);
      if (!existsSync(target)) linkProblems.push(`${rel(abs)}: url(${url}) → ${rel(target)} does not exist`);
    }
  }
  check('T-13', 'FR-04, AC-08, AC-23', `every internal href/src/url() resolves to a file in dist/ (${linkCount} references)`, linkProblems);

  // ---- T-13: external links HTTPS + rel noopener (NFR-05) -----------------------------------
  const extProblems = [];
  let extCount = 0;
  for (const abs of htmlFiles) {
    for (const a of tags(await readText(abs), 'a')) {
      const href = a.attrs.href || '';
      if (/^mailto:/i.test(href) || !/^[a-z]+:|^\/\//i.test(href)) continue;
      extCount += 1;
      if (!/^https:\/\//i.test(href)) extProblems.push(`${rel(abs)}: ${href} is not https:`);
      const relTokens = (a.attrs.rel || '').toLowerCase().split(/\s+/);
      if (!relTokens.includes('noopener')) extProblems.push(`${rel(abs)}: ${href} lacks rel="noopener"`);
      if (!relTokens.includes('noreferrer')) extProblems.push(`${rel(abs)}: ${href} lacks rel="noreferrer" (NFR-05)`);
    }
  }
  check('T-13', 'NFR-05, FR-04', `external links use https: and rel="noopener noreferrer" (${extCount} links)`, extProblems);

  // ---- T-03/T-04: lang, charset, title, description (AC-03, AC-05, NFR-08) -------------------
  const headProblems = [];
  const titles = {};
  const descriptions = {};
  const headInfo = (text) => ({
    lang: (/<html\b[^>]*\blang="([^"]*)"/i.exec(text) || [])[1],
    charset: /<meta\s+charset="utf-8"\s*\/?>/i.test(text),
    charsetFirst: /<head>\s*<meta\s+charset="utf-8"/i.test(text),
    title: decode(((/<title>([\s\S]*?)<\/title>/i.exec(text) || [])[1] || '').trim()),
    description: decode((tags(text, 'meta').find((m) => m.attrs.name === 'description')?.attrs.content || '').trim()),
  });
  for (const p of langPages) {
    if (!existsSync(p.abs)) continue;
    const h = headInfo(await readText(p.abs));
    const where = rel(p.abs);
    if (h.lang !== p.lang) headProblems.push(`${where}: <html lang="${h.lang}">, expected "${p.lang}"`);
    if (!h.charset) headProblems.push(`${where}: no <meta charset="utf-8">`);
    else if (!h.charsetFirst) headProblems.push(`${where}: <meta charset> is not the first element in <head>`);
    if (!h.title) headProblems.push(`${where}: empty <title>`);
    else if (h.title !== content[p.lang].pages[p.id].title) headProblems.push(`${where}: <title> "${h.title}" ≠ ${p.lang}.json pages.${p.id}.title`);
    if (!h.description) headProblems.push(`${where}: empty meta description`);
    else if (h.description !== content[p.lang].pages[p.id].description) headProblems.push(`${where}: meta description ≠ ${p.lang}.json pages.${p.id}.description`);
    (titles[p.id] ||= {})[p.lang] = h.title;
    (descriptions[p.id] ||= {})[p.lang] = h.description;
  }
  for (const id of shared.pages) {
    const tset = new Set(Object.values(titles[id] || {}));
    const dset = new Set(Object.values(descriptions[id] || {}));
    if (tset.size !== langs.length) headProblems.push(`${id}: titles are not distinct across ${langs.join('/')}: ${JSON.stringify(titles[id])}`);
    if (dset.size !== langs.length) headProblems.push(`${id}: meta descriptions are not distinct across ${langs.join('/')}`);
  }
  for (const f of ['index.html', '404.html']) {
    const abs = join(DIST, f);
    if (!existsSync(abs)) continue;
    const h = headInfo(await readText(abs));
    if (!h.lang || !langs.includes(h.lang)) headProblems.push(`${f}: <html lang="${h.lang}"> is not one of ${langs.join('/')}`);
    if (!h.charset) headProblems.push(`${f}: no <meta charset="utf-8">`);
    if (!h.title) headProblems.push(`${f}: empty <title>`);
    if (!h.description) headProblems.push(`${f}: empty meta description`);
  }
  check('T-03/T-04', 'AC-03, AC-05, NFR-08', 'correct <html lang>, <meta charset="utf-8">, translated non-empty <title> and meta description, distinct across languages', headProblems);

  // ---- T-04: identical key paths in kk/ru/en (AC-05, NFR-08) ---------------------------------
  const parity = [];
  const [base, ...others] = langs;
  const basePaths = keyPaths(content[base]);
  for (const l of others) {
    const paths = keyPaths(content[l]);
    for (const k of basePaths) if (!paths.has(k)) parity.push(`${k} in ${base}.json but not in ${l}.json`);
    for (const k of paths) if (!basePaths.has(k)) parity.push(`${k} in ${l}.json but not in ${base}.json`);
  }
  check('T-04', 'AC-05, NFR-08', `content/${langs.join('|')}.json have identical key paths (${basePaths.size} paths)`, parity);

  // ---- T-10: one h1, skip link, <main id="main">, img alt (AC-15, NFR-03) --------------------
  const structure = [];
  for (const abs of htmlFiles) {
    const text = await readText(abs);
    const where = rel(abs);
    const h1 = (text.match(/<h1[\s>]/gi) || []).length;
    if (h1 !== 1) structure.push(`${where}: ${h1} <h1> elements`);
    const mains = tags(text, 'main');
    if (mains.length !== 1 || mains[0].attrs.id !== 'main') structure.push(`${where}: expected exactly one <main id="main">`);
    for (const img of tags(text, 'img')) if (!('alt' in img.attrs)) structure.push(`${where}: <img src="${img.attrs.src}"> has no alt`);
    // Language pages carry the skip link; bare pages (root, 404) have <main> as the first content.
    const isBare = /class="[^"]*\bbare-page\b/.test(text);
    if (!isBare) {
      const firstLink = tags(text.slice(text.indexOf('<body')), 'a')[0];
      if (!firstLink || firstLink.attrs.href !== '#main') structure.push(`${where}: first link in <body> is not a skip link to #main`);
    }
  }
  check('T-10', 'AC-15, NFR-03', 'every page: exactly one <h1>, <main id="main">, alt on every <img>; language pages start with a skip link to #main', structure);

  // ---- T-16: CSP-compatible markup (NFR-05, AC-19) -------------------------------------------
  const csp = [];
  for (const abs of htmlFiles) {
    const text = await readText(abs);
    const where = rel(abs);
    for (const m of text.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      const a = parseAttrs(m[1]);
      if (!a.src && (a.type || '').toLowerCase() !== 'application/json') csp.push(`${where}: inline <script> without src`);
      if (a.src && m[2].trim()) csp.push(`${where}: <script src> with inline content`);
      if (a.src && /^(https?:)?\/\//.test(a.src)) csp.push(`${where}: external script ${a.src}`);
    }
    if (/<style[\s>]/i.test(text)) csp.push(`${where}: inline <style> element`);
    for (const t of tags(text)) {
      if ('style' in t.attrs) csp.push(`${where}: style= attribute on <${t.tag}>`);
      for (const k of Object.keys(t.attrs)) if (/^on[a-z]+$/.test(k)) csp.push(`${where}: ${k}= handler on <${t.tag}>`);
      if (/^javascript:/i.test(t.attrs.href || '')) csp.push(`${where}: javascript: URL`);
    }
  }
  check('T-16', 'NFR-05, AC-19', 'no inline <script> (except type="application/json"), no style= attributes, no on*= handlers', csp);

  // ---- T-09: privacy scan (AC-21, NFR-04) and privacy statement (AC-12) ----------------------
  const privacy = [];
  const publicEmail = `${shared.links.email.user}@${shared.links.email.domain}`.toLowerCase();
  // RFC 2606 / RFC 6761 reserved documentation domains are format examples, not personal data.
  const exampleDomain = /@(?:[a-z0-9-]+\.)*example(?:\.(?:com|org|net))?$/i;
  const emailRe = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;
  const phonePatterns = [
    /\+\d{1,3}[\s.\-()]*\d{2,4}[\s.\-()]*\d{2,4}[\s.\-]*\d{2,4}(?:[\s.\-]*\d{2,4})?/g, // international
    /(?<![\d.,])8[\s\-(]*7\d{2}[\s\-)]*\d{3}[\s\-]*\d{2}[\s\-]*\d{2}(?![\d])/g, // KZ/RU domestic 8 7xx xxx xx xx
    /(?<![\d.,:/-])\(?\d{3}\)?[\s.\-]\d{3}[\s.\-]\d{2}[\s.\-]?\d{2}(?![\d])/g, // (7xx) xxx-xx-xx
    /(?<![\d.,])\d{10,12}(?![\d.,])/g, // bare 10–12 digit runs
  ];
  for (const abs of textFiles) {
    const raw = await readText(abs);
    const where = rel(abs);
    for (const m of raw.matchAll(emailRe)) {
      const addr = m[0].toLowerCase();
      if (exampleDomain.test(addr)) continue;
      if (addr === publicEmail) {
        if (abs.endsWith('.html')) privacy.push(`${where}: public e-mail ${addr} appears in plain HTML (it must be assembled by JS)`);
        continue;
      }
      privacy.push(`${where}: unexpected e-mail address ${m[0]}`);
    }
    if (abs.endsWith('.html')) {
      const scanText = `${textOf(raw)} ${tags(raw).flatMap((t) => Object.entries(t.attrs).filter(([k]) => !['href', 'src', 'd', 'viewbox'].includes(k)).map(([, v]) => decode(v))).join(' ')}`;
      for (const re of phonePatterns) for (const m of scanText.matchAll(re)) privacy.push(`${where}: phone-number-like text "${m[0].trim()}"`);
      if (/href="tel:/i.test(raw)) privacy.push(`${where}: tel: link`);
      // Third-party resources: src= anywhere, <link href> for loaded resources
      for (const t of tags(raw)) {
        if (t.attrs.src && /^(https?:)?\/\//i.test(t.attrs.src)) privacy.push(`${where}: third-party resource src="${t.attrs.src}"`);
        if (t.tag === 'link' && t.attrs.href && /^(https?:)?\/\//i.test(t.attrs.href)) {
          const relv = (t.attrs.rel || '').toLowerCase();
          const host = (() => {
            try {
              return new URL(t.attrs.href, 'https://x.invalid').host;
            } catch {
              return '';
            }
          })();
          const navOnly = /\b(canonical|alternate)\b/.test(relv) && host === siteHost;
          if (!navOnly) privacy.push(`${where}: third-party <link rel="${relv}" href="${t.attrs.href}">`);
        }
      }
    }
  }
  for (const l of langs) {
    const abs = join(DIST, l, shared.files.contact);
    if (!existsSync(abs)) continue;
    const section = innerOf(await readText(abs), /<section\b[^>]*\bid="privacy"[^>]*>/i, 'section');
    if (!section) {
      privacy.push(`${l}/contact.html: no #privacy section`);
      continue;
    }
    const t = textOf(section);
    for (const needle of ['cookie', 'lang', 'theme', 'InfinityFree']) {
      if (!t.includes(needle)) privacy.push(`${l}/contact.html #privacy does not mention "${needle}" (AC-12)`);
    }
  }
  check('T-09', 'AC-21, AC-12, NFR-04', 'privacy scan: no phone numbers, no e-mail but the public one (never in plain HTML), no third-party resource URLs; privacy statement names cookie + localStorage keys', privacy);

  // ---- T-05: required content (AC-06…AC-09, AC-18, FR-02…FR-06) ------------------------------
  const contentProblems = [];
  const kbtuRe = /KBTU|ҚБТУ|КБТУ/;
  for (const l of langs) {
    const t = content[l].pages;
    const read = async (id) => {
      const abs = join(DIST, l, shared.files[id]);
      return existsSync(abs) ? readText(abs) : '';
    };
    // AC-06
    const edu = await read('education');
    const eduText = textOf(edu);
    if (!kbtuRe.test(eduText)) contentProblems.push(`${l}/education: KBTU not found`);
    if (!eduText.includes(t.education.kbtu.degree)) contentProblems.push(`${l}/education: degree "${t.education.kbtu.degree}" not shown`);
    if (!/Computer Science/.test(t.education.kbtu.degree)) contentProblems.push(`${l}/education: degree does not name "Computer Science"`);
    if (!/2028/.test(t.education.kbtu.period) || !eduText.includes(t.education.kbtu.period)) contentProblems.push(`${l}/education: expected graduation 2028 not shown`);
    const school = t.education.school;
    if (!eduText.includes(school.name)) contentProblems.push(`${l}/education: previous high school not shown`);
    else if (/TODO_/.test(school.name) || /TODO_/.test(school.place)) contentProblems.push(`${l}/education: previous high school is still a placeholder ("${school.name}", "${school.place}") (AC-06)`);
    // AC-07
    const subj = innerOf(edu, /<dl\b[^>]*class="facts facts--wide"[^>]*>/i, 'dl') || '';
    const rows = [...subj.matchAll(/<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/gi)].map((m) => [textOf(m[1]), textOf(m[2])]);
    if (rows.length < 3) contentProblems.push(`${l}/education: only ${rows.length} subjects listed`);
    if (rows.length !== t.education.subjects.length) contentProblems.push(`${l}/education: ${rows.length} subjects rendered, ${t.education.subjects.length} in content`);
    for (const [name, desc] of rows) {
      if (!name) contentProblems.push(`${l}/education: subject without a name`);
      if (desc.length < 10) contentProblems.push(`${l}/education: subject "${name}" has no description`);
      else if ((desc.match(/[.!?](\s|$)/g) || []).length !== 1) contentProblems.push(`${l}/education: description of "${name}" is not one sentence`);
    }
    // AC-08
    const proj = await read('projects');
    const articles = [...proj.matchAll(/<article\b[^>]*class="entry"[^>]*>([\s\S]*?)<\/article>/gi)].map((m) => m[1]);
    if (articles.length < 2) contentProblems.push(`${l}/projects: fewer than 2 entries`);
    articles.forEach((a, i) => {
      if (!/<h3[\s>]/.test(a)) contentProblems.push(`${l}/projects: entry ${i + 1} has no heading (what was built)`);
      if (!/<ul class="entry__points">\s*<li>/.test(a)) contentProblems.push(`${l}/projects: entry ${i + 1} has no description points`);
      if (!/class="entry__stack"/.test(a)) contentProblems.push(`${l}/projects: entry ${i + 1} has no technologies line`);
    });
    // AC-09
    const actText = textOf(await read('activities'));
    for (const needle of ['Codeforces', 'Candidate Master', 'ICPC', '2026']) if (!actText.includes(needle)) contentProblems.push(`${l}/activities: "${needle}" not found`);
    if (t.activities.hobbies.length < 1 || !actText.includes(t.activities.hobbiesHeading)) contentProblems.push(`${l}/activities: hobbies missing`);
    if (t.activities.extra.length < 1 || !actText.includes(t.activities.extraHeading)) contentProblems.push(`${l}/activities: extracurricular activities missing`);
    // AC-18
    const plans = await read('plans');
    const planList = innerOf(plans, /<ol\b[^>]*class="timeline timeline--plans"[^>]*>/i, 'ol') || '';
    const whens = [...planList.matchAll(/<p class="timeline__when">([\s\S]*?)<\/p>/g)].map((m) => textOf(m[1]));
    if (whens.length < 3) contentProblems.push(`${l}/plans: ${whens.length} dated steps (need ≥ 3)`);
    const years = whens.map((w) => {
      const ys = w.match(/\d{4}/g);
      return ys ? Number(ys[ys.length - 1]) : NaN;
    });
    if (years.some(Number.isNaN)) contentProblems.push(`${l}/plans: a step has no year: ${JSON.stringify(whens)}`);
    for (let i = 1; i < years.length; i += 1) if (years[i] < years[i - 1]) contentProblems.push(`${l}/plans: steps not in order: ${JSON.stringify(whens)}`);
  }
  check('T-05', 'AC-06, AC-07, AC-08, AC-09, AC-18', 'required content: KBTU, degree, 2028, high school, subjects with one-sentence descriptions, projects with stack, Codeforces/ICPC, ≥ 3 ordered plan steps', contentProblems);

  // ---- T-16: page weight < 300 KB incl. fonts (AC-20, NFR-06) --------------------------------
  const weight = [];
  const sizeOf = async (abs) => (existsSync(abs) ? (await stat(abs)).size : 0);
  const cssFonts = new Map();
  let heaviest = { page: '', bytes: 0 };
  for (const abs of htmlFiles) {
    const text = await readText(abs);
    const deps = new Set();
    for (const t of tags(text)) {
      if (t.tag === 'script' && t.attrs.src) deps.add(resolveLocal(abs, t.attrs.src));
      if (t.tag === 'link' && /\b(stylesheet|icon|preload)\b/.test(t.attrs.rel || '') && t.attrs.href && !/^https?:/.test(t.attrs.href)) deps.add(resolveLocal(abs, t.attrs.href));
      if (t.tag === 'img' && t.attrs.src && !/^data:/.test(t.attrs.src)) deps.add(resolveLocal(abs, t.attrs.src));
    }
    for (const d of [...deps]) {
      if (!d.endsWith('.css')) continue;
      if (!cssFonts.has(d)) {
        const css = existsSync(d) ? await readText(d) : '';
        cssFonts.set(d, [...css.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)].filter((m) => !/^data:/.test(m[2])).map((m) => resolveLocal(d, m[2])));
      }
      for (const f of cssFonts.get(d)) deps.add(f);
    }
    let bytes = await sizeOf(abs);
    for (const d of deps) bytes += await sizeOf(d);
    if (bytes > heaviest.bytes) heaviest = { page: rel(abs), bytes };
    if (bytes >= BUDGET) weight.push(`${rel(abs)}: ${(bytes / 1024).toFixed(1)} KB ≥ 300 KB`);
  }
  check('T-16', 'AC-20, NFR-06', `worst-case page weight (HTML+CSS+JS+all fonts) < 300 KB — heaviest ${heaviest.page} ${(heaviest.bytes / 1024).toFixed(1)} KB`, weight);

  // ---- T-04: no leftovers (AC-05) ------------------------------------------------------------
  const leftovers = [];
  for (const abs of textFiles) {
    const raw = await readText(abs);
    for (const [re, label] of [
      [/TODO_[A-Z0-9_]*/g, 'TODO_'],
      [/lorem/gi, 'lorem'],
      [/\bundefined\b/g, 'undefined'],
      [/\[object Object\]/g, '[object Object]'],
    ]) {
      // `undefined` is legitimate inside JavaScript source; only flag it in generated documents.
      if (label === 'undefined' && abs.endsWith('.js')) continue;
      const hits = [...new Set(raw.match(re) || [])];
      for (const h of hits) leftovers.push(`${rel(abs)}: ${h}`);
    }
  }
  check('T-04', 'AC-05, AC-06', 'no TODO_, lorem, undefined or [object Object] in dist/', leftovers);

  // ---- T-16: .htaccess (AC-19, NFR-05, FR-12) ------------------------------------------------
  const ht = [];
  const htPath = join(DIST, '.htaccess');
  if (!existsSync(htPath)) ht.push('dist/.htaccess missing');
  else {
    const text = await readText(htPath);
    if (!/RewriteCond\s+%\{HTTPS\}\s+!=on/i.test(text) || !/RewriteRule\s+\^?\S*\s+https:\/\/%\{HTTP_HOST\}%\{REQUEST_URI\}\s+\[[^\]]*R=301/i.test(text)) ht.push('no HTTP → HTTPS 301 redirect');
    if (!/^\s*ErrorDocument\s+404\s+\/404\.html/im.test(text)) ht.push('no "ErrorDocument 404 /404.html"');
    const headers = {
      'Content-Security-Policy': /Content-Security-Policy\s+"[^"]*default-src 'self'[^"]*frame-ancestors 'none'/,
      'X-Content-Type-Options': /X-Content-Type-Options\s+"nosniff"/,
      'Referrer-Policy': /Referrer-Policy\s+"strict-origin-when-cross-origin"/,
      'Permissions-Policy': /Permissions-Policy\s+"/,
      'Strict-Transport-Security': /Strict-Transport-Security\s+"max-age=\d+/,
    };
    for (const [name, re] of Object.entries(headers)) {
      if (!new RegExp(`Header\\s+(always\\s+)?set\\s+${name}\\b`, 'i').test(text)) ht.push(`header ${name} not set`);
      else if (!re.test(text)) ht.push(`header ${name} has an unexpected value`);
    }
    if (/script-src[^;"]*'unsafe-inline'/.test(text)) ht.push("CSP allows 'unsafe-inline' scripts");
  }
  check('T-16', 'AC-19, NFR-05, FR-12', '.htaccess: HTTPS 301 redirect, ErrorDocument 404, CSP / nosniff / Referrer-Policy / Permissions-Policy / HSTS', ht);

  console.log(`\n${passes} passed, ${failures} failed`);
  process.exit(failures ? 1 : 0);
}

main().catch((err) => {
  console.log(`FAIL static test crashed: ${err.stack || err}`);
  process.exit(1);
});
