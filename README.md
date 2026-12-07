# Dastan Karbuzov — personal website (KBTU Software Engineering, TSIS #01)

A static personal website in **Kazakh, Russian and English**, built through a documented vibe-coding workflow. It is generated from one content file per language by a small, dependency-free Node.js script, and hosted on InfinityFree.

- **Live site:** see `submission/04_Demo.txt` (InfinityFree subdomain, HTTPS)
- **AI coding assistant (vibe-coding platform):** Claude Code CLI by Anthropic, model Claude Opus 5.5. Every AI exchange is recorded in `ai-evidence/`.
- **Report:** `submission/01_Report.pdf`. **AI evidence:** `submission/03_AI_Evidence.pdf`.

## Quick start

```bash
npm install            # dev tools only — the website itself has no runtime dependencies
npm run build          # content/*.json + src/templates → dist/
npm run serve          # http://localhost:8080
npm test               # build + static checks + Playwright/axe tests (Chromium, Firefox, WebKit, mobile)
npm run docs           # regenerate submission PDFs
```

Requires Node.js 20 or newer.

## How it works

```
content/{kk,ru,en}.json + content/shared.json
        │
        ▼
src/build.mjs ── src/templates/{html,layout,pages}.mjs
        │
        ▼
dist/{kk,ru,en}/*.html, dist/index.html (language chooser), dist/404.html,
dist/assets/, dist/.htaccess, robots.txt, sitemap.xml
```

- One folder per language; the switcher on every page links to the same page in the other languages.
- The root page chooses a language: saved choice → browser language → Kazakh.
- The contact form validates in the browser and opens the visitor's mail app (`mailto:`); nothing is sent to or stored on the server.
- Strict Content-Security-Policy: no inline scripts or styles, no third-party requests (fonts are self-hosted).

Design, UML diagrams and decisions: `docs/04-design.md`, diagram sources in `docs/uml/*.mmd` (Mermaid).

## Repository layout

| Path | Purpose |
|------|---------|
| `content/` | All text (KK/RU/EN) and language-neutral facts |
| `src/` | Build script, templates, CSS, JS, fonts, favicon |
| `tests/` | `static.mjs` (zero-dependency checks), `e2e.spec.mjs` (Playwright + axe-core) |
| `tools/` | Local server, screenshot capture, PDF generation |
| `docs/` | Requirements, backlog, privacy, design, UML, testing, AI workflow, launch, reflection |
| `ai-evidence/` | Exact prompts and complete responses of the AI exchanges |
| `submission/` | Generated submission package |
| `AGENTS.md` | Instructions for AI agents and humans: scope, commands, conventions, acceptance checklist |

## Deployment (InfinityFree)

1. `npm test` must pass.
2. Upload the **contents** of `dist/` (including the hidden `.htaccess`) to the `htdocs/` folder of the InfinityFree account via the File Manager or FTP.
3. Enable the free SSL certificate for the subdomain in the InfinityFree control panel, then open the `https://` URL.
4. Check the live site with the checklist in `docs/07-launch.md`.

No passwords or FTP credentials are stored in this repository.

## Licences

- **Code** (`src/`, `tests/`, `tools/`): MIT — see `LICENSE`.
- **Text content** (`content/`, `docs/`): © 2026 Dastan Karbuzov, all rights reserved.
- **Fonts:** Fira Code and Golos Text, SIL Open Font License 1.1 (`src/assets/fonts/OFL-*.txt`), obtained via Fontsource.
- **Development tools (not deployed):** Playwright (Apache-2.0), axe-core (MPL-2.0), marked (MIT), mermaid (MIT).
