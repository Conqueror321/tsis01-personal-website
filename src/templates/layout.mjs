// Shared page frame: <head>, skip link, rail (desktop) / top bar + panel (mobile),
// navigation, language switcher, theme toggle and footer. One DOM, restyled by CSS.
import { html, raw } from './html.mjs';

/** External link: HTTPS only, rel="noopener noreferrer", hidden hint for screen readers. */
export function externalLink(href, text, ui, className = '') {
  if (!/^https:\/\//.test(href)) throw new Error(`External link must use HTTPS: ${href}`);
  return html`<a${className ? html` class="${className}"` : ''} href="${href}" rel="noopener noreferrer">${text}<span class="visually-hidden">, ${ui.external}</span></a>`;
}

function absoluteUrl(shared, lang, file) {
  return `${shared.siteUrl.replace(/\/$/, '')}/${lang}/${file}`;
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
<meta name="color-scheme" content="light dark">
<link rel="canonical" href="${absoluteUrl(shared, lang, file)}">
${alternates}<link rel="alternate" hreflang="x-default" href="${shared.siteUrl.replace(/\/$/, '')}/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${t.meta.siteName}">
<meta property="og:title" content="${p.title}">
<meta property="og:description" content="${p.description}">
<meta property="og:url" content="${absoluteUrl(shared, lang, file)}">
<meta property="og:locale" content="${t.meta.ogLocale}">
${ogAlternates}<link rel="icon" href="${assets}/img/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${assets}/css/site.css">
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
<p class="rail__label" id="switcher-label">${t.ui.languageLabel}</p>
<ul class="switcher__list">${items}</ul>
</nav>`;
}

export function rail(ctx) {
  const { shared, t, pageId } = ctx;
  const links = shared.pages.map((id) => {
    const current = id === pageId;
    return html`<li><a href="${shared.files[id]}"${current ? raw(' aria-current="page"') : ''}>${t.nav[id]}</a></li>`;
  });
  return html`<header class="rail">
<div class="rail__bar">
<a class="rail__name" href="${shared.files.home}">${t.meta.siteName}</a>
<button class="menu-button" type="button" aria-expanded="false" aria-controls="site-panel" data-label-open="${t.ui.menuOpen}" data-label-close="${t.ui.menuClose}">${t.ui.menuOpen}</button>
</div>
<div class="rail__panel" id="site-panel">
<nav class="site-nav" aria-label="${t.ui.navLabel}">
<ul class="site-nav__list">${links}</ul>
</nav>
${languageSwitcher(ctx)}
<button class="theme-toggle" type="button" data-label-dark="${t.ui.themeToDark}" data-label-light="${t.ui.themeToLight}">${t.ui.themeToDark}</button>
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

/** A full language page: head + skip link + rail + main + footer. */
export function page(ctx, body) {
  return html`<!doctype html>
<html lang="${ctx.lang}">
<head>
${head(ctx)}</head>
<body>
<a class="skip-link" href="#main">${ctx.t.ui.skip}</a>
<div class="shell">
${rail(ctx)}
<div class="column">
<main id="main" tabindex="-1">
${body}
</main>
${footer(ctx)}
</div>
</div>
</body>
</html>
`;
}

/**
 * A standalone page without the rail (root language chooser, 404).
 * `assets` is the URL prefix of the assets folder ("assets" or "/assets").
 */
export function bareDocument({ lang, title, description, assets, headScripts = [], deferScripts = [], bodyClass, body }) {
  return html`<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
${description ? html`<meta name="description" content="${description}">\n` : ''}<meta name="color-scheme" content="light dark">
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
