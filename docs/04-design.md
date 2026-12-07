# T3 — Software design

## 1. Sitemap

Six main pages exist in three languages, under one folder per language. Every page links to every other page (one click, NFR-02) and to the same page in the other two languages (FR-08).

```
/                      root: picks a language (saved choice → browser language → kk), plain links without JS
├── kk/  index.html  education.html  projects.html  activities.html  plans.html  contact.html
├── ru/  index.html  education.html  projects.html  activities.html  plans.html  contact.html
├── en/  index.html  education.html  projects.html  activities.html  plans.html  contact.html
├── 404.html           three-language error page (Apache ErrorDocument)
├── assets/            css/site.css, js/*.js, fonts/*.woff2, img/favicon.svg
├── robots.txt, sitemap.xml, .htaccess
```

Editable source: `docs/uml/sitemap.mmd`.

## 2. Low-fidelity wireframes

Desktop (≥ 1024 px) uses a fixed left rail for identity, navigation and settings, and one reading column. Mobile (< 1024 px) uses a top bar; the rail content moves into a panel opened by the "Menu" button.

{{svg docs/wireframes/desktop.svg | Wireframe: desktop Home (docs/wireframes/desktop.svg)}}

{{svg docs/wireframes/mobile.svg | Wireframe: mobile Home and open menu (docs/wireframes/mobile.svg)}}

ASCII versions, including the Education/Plans layout:

```
DESKTOP — Home                                   MOBILE — Home            MOBILE — menu open
┌────────────┬──────────────────────────────┐    ┌──────────────────┐     ┌──────────────────┐
│ Dastan     │                              │    │ Dastan K.  [Menu]│     │ Dastan K. [Close]│
│ Karbuzov   │  Dastan Karbuzov  (display)  │    ├──────────────────┤     ├──────────────────┤
│            │  role line                   │    │ Dastan           │     │ Home      ●      │
│ Home     ● │  summary paragraph (≤66ch)   │    │ Karbuzov         │     │ Education        │
│ Education  │                              │    │ role line        │     │ Projects         │
│ Projects   │  ┌ The text I work with ───┐ │    │ summary…         │     │ Activities       │
│ Activities │  │ Сәлеметсіз бе, карта    │ │    │ ┌ specimen ────┐ │     │ Plans            │
│ Plans      │  │ заблокирована болып     │ │    │ │ mixed-script │ │     │ Contact          │
│ Contact    │  │ қалды, can you help pls │ │    │ │ sentence     │ │     │──────────────────│
│            │  │ ─kk ═ru ┄en ∿lat        │ │    │ └──────────────┘ │     │ Language         │
│ Language   │  └─────────────────────────┘ │    │ Right now        │     │ [ҚАЗ][РУС][ENG]  │
│ ҚАЗ РУС ENG│  Right now                   │    │  Studying …      │     │ [Dark theme]     │
│ [Theme]    │   Studying | BSc CS KBTU     │    │  Working  …      │     └──────────────────┘
│            │   Working  | Freedom AI Labs │    │ [See projects]   │
│            │  [See my projects] [Contact] │    │ [Get in touch]   │
│            │  footer                      │    │ footer           │
└────────────┴──────────────────────────────┘    └──────────────────┘

DESKTOP — Education / Plans (timeline is a real sequence, so it is numbered by date)
┌────────────┬──────────────────────────────┐
│ rail       │ Education                    │
│            │ 2028 ┃ KBTU — BSc CS          │
│            │      ┃ text                   │
│            │ 2024 ┃ High school            │
│            │ Completed subjects           │
│            │ Name ........ one sentence   │
│            │ Name ........ one sentence   │
└────────────┴──────────────────────────────┘
```

## 3. Architecture

A **static site generator** written for this project. Content is data; templates are pure functions; the browser receives plain HTML, one CSS file and three small scripts.

```
content/shared.json ─┐
content/kk.json ─────┤        src/build.mjs                       dist/  (uploaded by FTP)
content/ru.json ─────┼──► loadContent → validate → for each   ──►  kk/*.html ru/*.html en/*.html
content/en.json ─────┘    language × page: render(template)        index.html 404.html
src/templates/*.mjs ──────────────────────────────────────────►     assets/ .htaccess sitemap.xml
src/assets/** ──────────────────────── copy ──────────────────►
```

| Part | Responsibility |
|------|----------------|
| `content/*.json` | All visible text, one file per language, plus `shared.json` for language-neutral facts. |
| `src/build.mjs` | Loads and validates content, renders every language × page, writes root/404/sitemap/.htaccess, copies assets. Zero dependencies (Node ≥ 20 built-ins only). |
| `src/templates/layout.mjs` | Shared `<head>` (lang, charset, title, description, hreflang alternates, CSP-friendly asset links), skip link, rail/top bar, navigation, language switcher, footer. |
| `src/templates/pages.mjs` | One render function per page that turns content into semantic HTML (`<main>`, `<section>`, `<h1>`–`<h3>`, `<dl>`, `<ol>`, `<form>`). |
| `src/templates/html.mjs` | `esc()` for HTML escaping and the `html` tagged template, so content can never inject markup. |
| `src/assets/js/theme-init.js` | Runs in `<head>` before paint: applies the saved theme to avoid a flash. |
| `src/assets/js/main.js` | Menu toggle, theme toggle, saves the language when a switcher link is clicked, assembles the e-mail link. |
| `src/assets/js/contact.js` | Contact form validation with messages read from a JSON block on the page; builds the `mailto:` URL. |
| `src/assets/js/root.js` | Root page language choice and redirect. |
| `src/assets/css/site.css` | Design tokens (custom properties), layout, components, dark theme, reduced motion, print. |

### Navigation

The navigation is a `<nav aria-label>` list with six links in a fixed order. The current page has `aria-current="page"` and a visible marker. On mobile the list is inside a panel controlled by a `<button aria-expanded aria-controls>`; Escape closes it and returns focus to the button.

### Language switching mechanism

1. Each language has its own URL folder (`/kk/`, `/ru/`, `/en/`), so the language is part of the address and pages can be shared and bookmarked.
2. The switcher on every page is three ordinary links to the **same file name** in the other folders (`/ru/projects.html` → `/kk/projects.html`). It works without JavaScript.
3. Each link carries `hreflang` and `lang` attributes; the current language has `aria-current="true"`. `<head>` also lists `<link rel="alternate" hreflang>` for search engines.
4. When a switcher link is clicked, `main.js` stores the language in `localStorage.lang`.
5. The root `/index.html` runs `root.js`: saved language → first supported browser language (`navigator.languages`) → `kk`, then `location.replace()`. With JavaScript off or storage blocked, the visitor sees three plain links.

Sequence diagram source: `docs/uml/sequence-language-switch.mmd`.

### Storage approach

There is no server-side storage. Content is stored in version-controlled JSON files in the repository. In the browser, only two `localStorage` keys are used: `lang` (`kk` | `ru` | `en`) and `theme` (`light` | `dark`). All access is wrapped in `try/catch`, so the site still works when storage is blocked. No cookies are set by the site.

### Contact form flow

The form validates on submit, shows messages in the page language next to each field plus a summary, focuses the first invalid field, and when everything is valid builds `mailto:<address>?subject=…&body=…` with `encodeURIComponent` and opens it. Sequence diagram: `docs/uml/sequence-contact-form.mmd`.

## 4. UML models (editable Mermaid sources in `docs/uml/`)

### 4.1 Sequence diagram — language switching and root redirect

{{mermaid docs/uml/sequence-language-switch.mmd | Sequence diagram: root redirect and same-page language switching (source: docs/uml/sequence-language-switch.mmd)}}

### 4.2 Sequence diagram — contact form

{{mermaid docs/uml/sequence-contact-form.mmd | Sequence diagram: contact form validation and mailto hand-off (source: docs/uml/sequence-contact-form.mmd)}}

### 4.3 Class / component diagram — build pipeline and browser modules

{{mermaid docs/uml/class-components.mmd | Class/component diagram (source: docs/uml/class-components.mmd)}}

### 4.4 Sitemap diagram

{{mermaid docs/uml/sitemap.mmd | Sitemap (source: docs/uml/sitemap.mmd)}}

## 5. Visual design

The design follows the subject: Dastan works on text that mixes Kazakh, Russian and Latin script, and the site itself must be trilingual. The one memorable element is a **code-switching specimen** on the Home page: a sentence that mixes scripts, each word underlined with a colour and a line style for its language. Everything else stays quiet.

| Token | Light | Dark | Use |
|-------|-------|------|-----|
| `--paper` | `#FBFBFD` | `#13141C` | background |
| `--ink` | `#1B1E2B` | `#E8E8F0` | text |
| `--slate` | `#565C70` | `#A3A7B8` | secondary text |
| `--rule` | `#E2E4EB` | `#2A2C3A` | hairlines, borders |
| `--violet` | `#7B2D8E` | `#CFA3E0` | accent, links, focus ring (Codeforces "Candidate Master" violet) |
| `--violet-tint` | `#F3EAF6` | `#2A2035` | active nav background, specimen panel |
| `--script-kk/ru/en/lat` | violet `#7B2D8E` / blue `#1F57B8` / teal `#0B7480` / orange `#A9500B` | lighter tints | specimen underlines (each also has its own line style, so colour is never the only cue) |

- **Type:** Literata (serif, variable) for the name, headings and the specimen; Golos Text (sans, variable) for body and interface. Both verified to contain all Kazakh letters ә ғ қ ң ө ұ ү һ і (a glyph-table check rejected the first candidate, Unbounded). Scale from the classic typographic series: 15 / 18 / 21 / 24 / 36 / 48 / 60 px; body 18 px, line-height 1.6, measure ≤ 66 characters; left-aligned everywhere.
- **Layout:** fixed left rail (identity, nav, language, theme) and one left-aligned reading column on desktop; a top bar and a menu panel on mobile. Lists of facts are definition lists with hairline rules, not cards. Timelines appear only where the content is a real sequence (education path, plans).
- **Motion:** one orchestrated moment — the specimen underlines draw in one after another on page load (disabled under `prefers-reduced-motion`). The mobile menu panel animates open because it answers a tap.

## 6. Design decisions and trade-offs

**D1 — Pre-built pages per language instead of client-side translation.**
Chosen: the build writes 18 separate HTML pages. Alternative: one set of pages that swaps text with JavaScript.
+ Correct `<html lang>`, translated `<title>` and meta description on every URL; works without JavaScript; each language URL can be shared; no flash of the wrong language.
− Needs a build step and uploads 18 HTML files instead of 6; a change to markup must be rebuilt (one command).

**D2 — `mailto:` contact form instead of a server-side form.**
Alternatives: PHP `mail()` (disabled on InfinityFree), SMTP from PHP (needs credentials on the host), a third-party form service (sends visitor data to another company and needs a third-party script).
+ No secrets, no stored personal data, no spam relay, works on free hosting, CSP stays `'self'`.
− Depends on the visitor having a mail client; no delivery confirmation. Mitigation: the address stays visible as a fallback.

**D3 — Self-hosted fonts instead of the Google Fonts CDN.**
+ No third-party requests (privacy, NFR-04), strict CSP, works if Google is blocked.
− About 90–180 KB of fonts per page depending on language (still within the 300 KB budget); updates are manual.

**D4 — Plain CSS with custom properties instead of a CSS framework.**
+ Small (one file, no unused classes), full control over the trilingual typography, no dependency to audit.
− More hand-written CSS to maintain. Mitigation: tokens at the top of the file; components named by role.

**D5 — No authentication.** There is no private content, so a login would only add attack surface; the brief gives no credit for cosmetic logins.

## 7. Reuse and licences

| Reused component | Use | Licence |
|------------------|-----|---------|
| Literata, Golos Text (via Fontsource) | Fonts, deployed | SIL OFL 1.1 — licence files shipped in `assets/fonts/` |
| Playwright | Browser tests (dev only) | Apache-2.0 |
| axe-core / @axe-core/playwright | Accessibility tests (dev only) | MPL-2.0 |
| marked | Markdown → HTML for the report PDFs (dev only) | MIT |
| mermaid | Rendering the UML diagrams for the report (dev only) | MIT |

No third-party code is deployed to the website except the fonts.

## 8. Design iteration log

Recorded during implementation with screenshots in `docs/evidence/`.

| # | Observation | Change |
|---|-------------|--------|
| 1 | Display font candidate Unbounded lacks Kazakh letters (glyph check). | Replaced by Literata before any code was written. |
| 2 | v1 (AI output): entry meta lines joined with middle dots ("role · period · place") read as template chrome. | Role/degree on its own line, period and place on a second line joined by a comma. |
| 3 | v1: the active navigation item had two markers (tint and a dot). | Removed the dot; tint, colour and weight remain. |
| 4 | v1: page title (48 px) too close to section headings (36 px) on desktop. | Page title raised to 60 px on desktop. |
| 5 | v1 at 360 px: "Закрыть меню" button forced the name in the top bar onto two lines; first fix (no-wrap) truncated the name. | Shorter close labels (Жабу / Закрыть / Close); the open/closed state is announced by `aria-expanded`. |
| 6 | Checked: Kazakh letters render in Literata and Golos Text in both themes; specimen readable at 360 px. | No change. |

{{img docs/evidence/local-home-en-desktop.png | Home page, English, desktop 1440 px, light theme}}

{{img docs/evidence/local-home-kk-desktop-dark.png | Home page, Kazakh, desktop, dark theme (follows OS setting)}}

{{img docs/evidence/local-home-kk-mobile.png | Home page, Kazakh, mobile 360 px}}
