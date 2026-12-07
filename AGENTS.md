# AGENTS.md — instructions for AI coding agents (and humans)

This repository is Dastan Karbuzov's personal website for KBTU Software Engineering TSIS #01. Read this file before changing anything.

## Scope

- A static, three-language (Kazakh `kk`, Russian `ru`, English `en`) personal website, deployed to InfinityFree over HTTPS.
- Pages: Home, Education, Projects, Activities, Plans, Contact (+ root language chooser and a 404 page).
- **Out of scope:** authentication, databases, server-side code, analytics, cookies, third-party scripts/CDNs, photos of people.
- Requirements live in `docs/01-requirements.md` (FR-xx, NFR-xx, US-xx, AC-xx). Every change must keep those acceptance criteria true.

## Repository map

| Path | What it is |
|------|------------|
| `content/shared.json` | Language-neutral facts: languages, page list, file names, links, technology lists, specimen tokens. |
| `content/{kk,ru,en}.json` | All visible text. The three files must have **identical key structure**. |
| `src/build.mjs` | Zero-dependency static site generator (Node ≥ 20). Writes `dist/`. |
| `src/templates/` | `html.mjs` (escaping), `layout.mjs` (head, rail, nav, switcher, footer), `pages.mjs` (one function per page). |
| `src/assets/` | `css/site.css`, `js/*.js`, `fonts/*.woff2` (+ OFL licences), `img/`. Copied to `dist/assets/`. |
| `tests/` | `static.mjs` (zero-dependency checks on `dist/`), `e2e.spec.mjs` (Playwright + axe-core). |
| `docs/` | Requirements, backlog, privacy, design, UML (`docs/uml/*.mmd`), testing, AI workflow, launch. |
| `ai-evidence/` | Exact prompts and complete responses of the AI exchanges (do not edit past entries). |
| `tools/` | Report/PDF generation for the submission package. |
| `dist/` | Build output, git-ignored. This folder is what gets uploaded to InfinityFree `htdocs/`. |

## Commands

```bash
npm install          # dev tools only (Playwright, axe-core, marked, mermaid); the site itself has no dependencies
npm run build        # content + templates → dist/
npm run serve        # serve dist/ at http://localhost:8080 (Node built-in http server, mimics .htaccess 404)
npm run test:static  # link, translation-parity, lang, alt, privacy and size checks on dist/
npm run test:e2e     # Playwright (Chromium, Firefox, WebKit) + axe-core against the local server
npm test             # build + all tests
npm run docs         # build submission PDFs into submission/
```

## Conventions

- **Content never lives in templates.** Any visible string goes into all three `content/*.json` files under the same key. Proper names (KBTU, Codeforces, technology names) may stay untranslated.
- **No invented facts.** Every claim must come from Dastan's resume or from him directly. If information is missing, use a `TODO_…` marker; the static test fails while any `TODO_` remains in `dist/`.
- **Escape everything.** Templates insert content only through the `html` tagged template / `esc()` from `src/templates/html.mjs`. Never build HTML from user input in the browser; use `textContent`.
- **CSP-compatible:** no inline `<script>`, no inline `style=""`, no `on*=` attributes, no external origins. JSON data for scripts goes in `<script type="application/json">`.
- **Semantic HTML:** one `<h1>` per page, ordered headings, `<nav aria-label>`, `<main id="main">`, lists for lists, `<dl>` for label/value pairs, labels for every input.
- **Accessibility:** WCAG 2.2 AA target, contrast ≥ 4.5:1 in both themes, visible `:focus-visible`, touch targets ≥ 44 px on mobile, `prefers-reduced-motion` respected.
- **CSS:** design tokens as custom properties at the top of `site.css`; class names describe roles (`.rail`, `.specimen`, `.timeline`), low specificity, no `!important` except the reduced-motion reset.
- **JavaScript:** plain ES modules / IIFEs, no frameworks, wrap `localStorage` in `try/catch`, everything must degrade gracefully without JS.
- **Commits:** small and meaningful, imperative mood, prefix with the area: `content:`, `build:`, `style:`, `a11y:`, `test:`, `docs:`, `deploy:`.

## Acceptance checklist before every commit to `main`

1. `npm test` passes (static + e2e).
2. No `TODO_`, `lorem`, `placeholder` or English leftovers in KK/RU pages (except proper names).
3. No secrets, passwords, phone numbers or private data anywhere in the repo.
4. New or changed requirements are reflected in `docs/05-testing.md` (traceability table).
