// Shared page frame: <head>, skip link, sticky top bar (prompt, problem tabs, language switcher,
// theme toggle; on phones the last three live in a menu panel) and footer. One DOM, restyled by CSS.
import { html, raw } from './html.mjs';

/** External link: HTTPS only, rel="noopener noreferrer", hidden hint for screen readers. */
export function externalLink(href, text, ui, className = '') {
  if (!/^https:\/\//.test(href)) throw new Error(`External link must use HTTPS: ${href}`);
  return html`<a${className ? html` class="${className}"` : ''} href="${href}" rel="noopener noreferrer">${text}<span class="visually-hidden">, ${ui.external}</span></a>`;
}

function absoluteUrl(shared, lang, file) {
  return `${shared.siteUrl.replace(/\/$/, '')}/${lang}/${file}`;
}

/**
 * Fonts this page certainly renders, preloaded so they arrive with the CSS. Golos Text uses
 * font-display: optional (E04): without a preload its files are discovered too late and a first visit
 * keeps the fallback for the whole page. Fira Code (tabs, switcher "ҚАЗ | РУС") needs all three subsets
 * on every page; Golos Text needs Cyrillic only for kk/ru and Cyrillic Extended only for kk.
 */
function fontPreloads(lang, assets) {
  const files = ['fira-code-latin', 'fira-code-cyrillic', 'fira-code-cyrillic-ext', 'golos-text-latin'];
  if (lang === 'kk' || lang === 'ru') files.push('golos-text-cyrillic');
  if (lang === 'kk') files.push('golos-text-cyrillic-ext');
  return files.map((f) => html`<link rel="preload" href="${assets}/fonts/${f}-wght-normal.woff2" as="font" type="font/woff2" crossorigin>\n`);
}

export function head(ctx) {
  const { shared, t, lang, file, pageId, all } = ctx;
  const p = t.pages[pageId];
  const assets = '../assets';
  const alternates = shared.languages.map(
    (l) => html`<link rel="alternate" hreflang="${l.code}" href="${absoluteUrl(shared, l.code, file)}">\n`,
  );
  const ogAlternates = shared.languages
    .filter((l) => l.code !== lang)
    .map((l) => html`<meta property="og:locale:alternate" content="${all[l.code].meta.ogLocale}">\n`);
  const extraScripts = (ctx.scripts || []).map(
    (name) => html`<script src="${assets}/js/${name}" defer></script>\n`,
  );
  return html`<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${p.title}</title>
<meta name="description" content="${p.description}">
<meta name="color-scheme" content="dark light">
<link rel="canonical" href="${absoluteUrl(shared, lang, file)}">
${alternates}<link rel="alternate" hreflang="x-default" href="${shared.siteUrl.replace(/\/$/, '')}/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${t.meta.siteName}">
<meta property="og:title" content="${p.title}">
<meta property="og:description" content="${p.description}">
<meta property="og:url" content="${absoluteUrl(shared, lang, file)}">
<meta property="og:locale" content="${t.meta.ogLocale}">
${ogAlternates}<link rel="icon" href="${assets}/img/favicon.svg" type="image/svg+xml">
${fontPreloads(lang, assets)}<link rel="stylesheet" href="${assets}/css/site.css">
<script src="${assets}/js/theme-init.js"></script>
<script src="${assets}/js/main.js" defer></script>
${extraScripts}`;
}

/** Three links to the same file in the other language folders (relative, works from file://). */
export function languageSwitcher(ctx, { prefix = '../', file = ctx.file } = {}) {
  const { shared, t, lang } = ctx;
  const items = shared.languages.map((l) => {
    const current = l.code === lang;
    return html`<li><a href="${prefix}${l.code}/${file}" hreflang="${l.code}" lang="${l.code}" data-save-lang="${l.code}"${current ? raw(' aria-current="true"') : ''}><span class="switcher__short" aria-hidden="true">${l.short}</span><span class="visually-hidden">${l.name}</span></a></li>`;
  });
  return html`<nav class="switcher" aria-labelledby="switcher-label">
<p class="switcher__label" id="switcher-label">${t.ui.languageLabel}</p>
<ul class="switcher__list">${items}</ul>
</nav>`;
}

/** Problem letter of a page: home is the star, the others are A, B, C… in the order of shared.pages. */
export function problemKey(shared, pageId) {
  const i = shared.pages.indexOf(pageId);
  return i <= 0 ? '' : String.fromCharCode(64 + i);
}

/** Five-point star drawn inline (the glyph is not in the Fira Code subsets). */
export const STAR = raw('<svg class="icon icon--star" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M8 1.2l2 4.3 4.7.6-3.5 3.2.9 4.6L8 11.6l-4.1 2.3.9-4.6L1.3 6.1 6 5.5z"/></svg>');

/** Terminal prompt: language-neutral data, decorative (aria-hidden). The home page shows ~/{lang}. */
export function prompt(ctx) {
  const { lang, pageId, file } = ctx;
  const path = pageId === 'home' ? `~/${lang}` : `~/${lang}/${file.replace(/\.html$/, '')}`;
  return html`<p class="prompt" aria-hidden="true"><span class="prompt__host">dastan@kbtu:</span><span class="prompt__path">${path}</span><span class="prompt__sign">$</span><span class="prompt__caret"></span></p>`;
}

/** The same prompt on the pages without a top bar (root chooser, 404). */
export function barePrompt() {
  return raw('<p class="prompt prompt--bare" aria-hidden="true"><span class="prompt__host">dastan@kbtu:</span><span class="prompt__path">~</span><span class="prompt__sign">$</span><span class="prompt__caret"></span></p>');
}

export function topbar(ctx) {
  const { shared, t, pageId } = ctx;
  const links = shared.pages.map((id) => {
    const current = id === pageId;
    const key = id === 'home' ? STAR : problemKey(shared, id);
    return html`<li><a href="${shared.files[id]}"${current ? raw(' aria-current="page"') : ''}><span class="tabs__key" aria-hidden="true">${key}</span><span class="tabs__label">${t.nav[id]}</span></a></li>`;
  });
  return html`<header class="topbar">
<div class="topbar__inner">
${prompt(ctx)}
<button class="menu-button" type="button" aria-expanded="false" aria-controls="site-panel" data-label-open="${t.ui.menuOpen}" data-label-close="${t.ui.menuClose}">${t.ui.menuOpen}</button>
<div class="topbar__panel" id="site-panel">
<nav class="tabs" aria-label="${t.ui.navLabel}">
<ul class="tabs__list">${links}</ul>
</nav>
${languageSwitcher(ctx)}
<button class="theme-toggle" type="button" data-label-dark="${t.ui.themeToDark}" data-label-light="${t.ui.themeToLight}">${t.ui.themeToLight}</button>
</div>
</div>
</header>`;
}

export function footer(ctx) {
  const { shared, t } = ctx;
  return html`<footer class="site-footer">
<p>${t.ui.footerNote}</p>
<ul class="site-footer__links">
<li>${externalLink(shared.links.repository, t.ui.footerSource, t.ui)}</li>
<li><a href="${shared.files.contact}#privacy">${t.ui.footerPrivacy}</a></li>
</ul>
<p class="site-footer__updated">${t.ui.updated}</p>
</footer>`;
}

/** A full language page: head + skip link + top bar + main + footer. */
export function page(ctx, body) {
  return html`<!doctype html>
<html lang="${ctx.lang}">
<head>
${head(ctx)}</head>
<body>
<a class="skip-link" href="#main">${ctx.t.ui.skip}</a>
${topbar(ctx)}
<div class="container">
<main id="main" tabindex="-1">
${body}
</main>
${footer(ctx)}
</div>
</body>
</html>
`;
}

/**
 * A standalone page without the top bar (root language chooser, 404).
 * `assets` is the URL prefix of the assets folder ("assets" or "/assets").
 */
export function bareDocument({ lang, title, description, assets, headScripts = [], deferScripts = [], bodyClass, body }) {
  return html`<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
${description ? html`<meta name="description" content="${description}">\n` : ''}<meta name="color-scheme" content="dark light">
<link rel="icon" href="${assets}/img/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${assets}/css/site.css">
<script src="${assets}/js/theme-init.js"></script>
${headScripts.map((s) => html`<script src="${assets}/js/${s}"></script>\n`)}${deferScripts.map((s) => html`<script src="${assets}/js/${s}" defer></script>\n`)}</head>
<body class="${bodyClass}">
<main id="main" class="bare">
${body}
</main>
</body>
</html>
`;
}
