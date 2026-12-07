# E03 — Testing: automated test suite from the requirements

| Field | Value |
|-------|-------|
| Phase | Testing (T6) |
| Date | 2026-12-07 |
| Tool | Claude Code CLI (Anthropic), general-purpose sub-agent with file and shell access |
| Model | Claude Opus 5.5 (`claude-opus-5-5`) |
| Context given | `AGENTS.md`, the acceptance criteria in `docs/01-requirements.md`, the adopted test IDs from E01, the source files so selectors match the markup, installed dev tools |
| Output used | `tests/static.mjs`, `tests/e2e.spec.mjs`, `playwright.config.mjs` — committed as `test: static checks and Playwright/axe suite (E3)` |

## Exact prompt

```text
You are the test engineer for a static three-language (kk/ru/en) personal website in /Users/dastan/Documents/TSIS-01 (KBTU Software Engineering TSIS #01).

## Context to read first
- `AGENTS.md` — repository map, commands, conventions.
- `docs/01-requirements.md` — FR-01…FR-13, NFR-01…NFR-09, AC-01…AC-23 (§8). Every automated test must name the AC/NFR IDs it covers in its title.
- `ai-evidence/E01-planning.md` (section "4. Proposed test list") — the test IDs T-01…T-16 that the project adopted. Keep those IDs and meanings; add T-17+ only if an AC would otherwise be uncovered.
- `src/build.mjs`, `src/templates/*.mjs`, `src/assets/js/*.js` — how pages, ids and classes are produced (read them so selectors match real markup; prefer role/label-based Playwright locators).
- `tools/serve.mjs` — the local server (port 8080, returns 404.html with status 404).
- Dev dependencies already installed: `@playwright/test` 1.65, `@axe-core/playwright`; Chromium, Firefox and WebKit browsers are installed. Do not install anything else.

## Write
1. `tests/static.mjs` — zero-dependency Node script run against `dist/` after `npm run build`. Print one PASS/FAIL line per check with its test ID, exit 1 if any check fails. Checks: all 20 expected HTML files exist; every internal `href`/`src` resolves to a file in `dist/` (handle relative paths, `#fragments`, root-relative 404 assets); external links are `https:` with `rel` containing `noopener` (T-13); each page has the correct `<html lang>`, `<meta charset="utf-8">`, a non-empty translated `<title>` and meta description, and titles differ across the three languages (T-03/T-04); the three content JSON files have identical key paths (T-04); every page has exactly one `<h1>`, a skip link to `#main`, `<main id="main">`, `alt` on every `<img>`; no inline `<script>` without `src` except `type="application/json"`, no `style=` attributes, no `on*=` handlers (CSP, NFR-05); privacy scan: no phone-number patterns, no e-mail address other than the public one (which must not appear in plain HTML at all because it is assembled by JS), no third-party resource URLs in `src=`/`<link href>` (T-09, AC-21); required content present (AC-06…AC-09, AC-18: KBTU, degree, 2028, subjects with descriptions, Codeforces/ICPC, ≥3 plan steps); page weight: HTML+CSS+JS+fonts that a page can load < 300 KB (AC-20); no `TODO_`, `lorem`, `undefined`, `[object Object]` in `dist/`; `.htaccess` contains the HTTPS redirect, `ErrorDocument 404` and each NFR-05 header name.
2. `playwright.config.mjs` — `testDir: 'tests'`, `testMatch: '*.spec.mjs'`, `webServer` running `node tools/serve.mjs` on 8080 (reuse existing), `baseURL`, projects: chromium, firefox, webkit, plus a mobile project (Pixel 7 or iPhone 13 device descriptor); reporter list + json to `test-results/results.json`; retries 0.
3. `tests/e2e.spec.mjs` — tests for: T-01 (6 nav links on every page, `aria-current`, 1 click to every page), T-02 (name/role/summary within the 1440×900 viewport in 3 languages), T-03 (clicking the switcher goes to the same page in the other language, `lang` updates), T-06 (root redirect: saved `lang=ru` in localStorage; `Accept-Language`/locale `ru-RU`; unsupported locale → `kk`; JavaScript disabled → three plain links visible), T-07 (no horizontal scroll at 320/360/768/1440 on every page in one language and a spot check in the other two; menu toggle opens/closes, Escape closes and returns focus, switcher reachable in the open menu), T-08 (empty submit shows translated errors next to fields and focuses the first invalid field, in all 3 languages; invalid e-mail shows the specific error; valid input builds a correct `mailto:` — intercept by stubbing navigation, e.g. listen for the `mailto:` href the script assigns, or expose it through a `data-` attribute only if the code already does; assert no network request is made on submit), T-10 (first Tab focuses the skip link; Enter moves focus to `main`), T-11 (axe-core with `wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa` tags on all 18 pages + root + 404, in light and dark color schemes; fail on serious/critical violations and attach the full result), T-12 (unknown URL → 404 status with the three-language page and three home links), T-14 (dark scheme applied from the OS preference; toggle switches it and persists across reload). Run the axe and layout loops only in chromium and webkit/mobile where sensible to keep the run under ~5 minutes; use `test.skip` with a reason for the other browsers.

## Run
`npm run build && node tests/static.mjs` then `npx playwright test`. Do **not** modify anything under `src/`, `content/` or `tools/`. If a test fails because of a real defect in the site, keep the test as it is and report the defect; if it fails because the test is wrong, fix the test. The `TODO_HIGH_SCHOOL_*` markers are a known, intentional failure of the static TODO check.

## Final answer
Reply with: (1) files written; (2) a table of every test ID with the AC/NFR it covers, automated/manual split, and result (pass/fail, per browser where relevant); (3) for every failure: the exact error, your diagnosis (site defect or environment) and the file/line in `src/` you believe is responsible — do not fix it; (4) total run time.
```

## Complete response

```markdown
The test suite is written and runs: all 227 Playwright tests pass with 0 failures. The static script fails 2 of its 12 checks, both caused by the known `TODO_HIGH_SCHOOL_*` placeholders, so it exits 1 as intended. No other site defects turned up, and nothing under `src/`, `content/` or `tools/` was changed.

## 1. Files written
- `/Users/dastan/Documents/TSIS-01/tests/static.mjs` — zero-dependency script. Prints one PASS/FAIL line per check with the test ID and the AC/NFR it covers; exits 1 on any failure.
- `/Users/dastan/Documents/TSIS-01/playwright.config.mjs` — configured as you specified. The mobile project uses the **iPhone 13** descriptor, so it runs WebKit and doubles as an iOS Safari check.
- `/Users/dastan/Documents/TSIS-01/tests/e2e.spec.mjs` — 90 tests per project. All visible strings come from `content/*.json`; locators are role/label based.

Checking the checks: I broke copies of pages in `dist/` on purpose and confirmed the tests catch it, then rebuilt. The static script caught a phone number, a stray e-mail, the public address in plain HTML, an inline script, a `style=` attribute, an `onclick=` handler, a broken link, a missing `#fragment`, a link without `noopener`, a second `<h1>` and an `<img>` without `alt`. The E2E tests (T-01/T-07/T-10/T-12) caught horizontal overflow, a broken skip link, a missing `aria-current` and a broken 404 home link.

## 2. Coverage and results
Projects: C = chromium, F = firefox, W = webkit, M = mobile (iPhone 13).

| ID | Covers | Automated / manual | Result |
|---|---|---|---|
| T-01 | AC-02, NFR-02, FR-11 | Auto: 6 nav links on all 18 pages, `aria-current`, one-click tour in each language | Pass C/F/W/M |
| T-02 | AC-01, FR-01 | Auto: name, role, summary and switcher on the 1440×900 first screen, 3 languages | Pass C/F/W; skipped on M (AC-01 is a desktop criterion) |
| T-03 | AC-03, AC-05, FR-08, FR-09, NFR-08 | Auto (en/projects → Қазақша → /kk/projects.html, lang=kk; all 18 pages, title, h1, saved `lang`). Native-speaker review stays manual | Pass C/F/W/M |
| T-04 | AC-05, NFR-08 | Static: same key paths in all 3 JSON files (274); lang/charset/title/description. Leftover-English review stays manual | Key paths and head checks pass. **Leftover check FAILS** (TODO_, see §3) |
| T-05 | AC-06, AC-07, AC-08, AC-09, AC-18, FR-02…FR-06 | Static | **FAIL** only on the high-school placeholder. Everything else passes: KBTU, degree, 2028, 9 one-sentence subjects, projects with technologies, Codeforces/ICPC 2026, 5 ordered plan steps |
| T-06 | AC-04, FR-09 | Auto: saved `ru` wins over en-US; ru-RU → /ru/; de-DE → /kk/; blocked storage → en; JavaScript off → 3 plain links | Pass C/F/W/M |
| T-07 | AC-13, AC-14, NFR-01 | Auto: no horizontal scroll on all 6 kk pages at 320/360/768/1440 (M at its own width); spot check ru/en home, projects, contact, 404 at 320/360; menu opens/closes, Escape closes and returns focus, switcher reachable by keyboard | Pass C/W/M. F runs only the menu tests (layout loop skipped to save time) |
| T-08 | AC-10, AC-11, FR-10, NFR-04 | Auto: translated errors tied to each field, focus on first invalid field, specific errors for bad e-mail and short message, exact `mailto:` string, fallback address assembled by JS, no network request on submit. Mail client actually opening stays manual | Pass C/W/M. F passes 9 of 12; the exact-`mailto:` test is skipped (reason below) |
| T-09 | AC-21, AC-12, NFR-04 | Static: phone patterns, e-mail addresses, third-party URLs; privacy text names the cookie, InfinityFree and the `lang`/`theme` keys. Accuracy review stays manual | Pass |
| T-10 | AC-15, NFR-03 | Static (one `<h1>`, skip link, `<main id="main">`, `alt`) plus auto (first Tab → skip link, Enter → focus on main, all 18 pages). Visible-focus walkthrough stays manual | Pass static and C/F/W/M |
| T-11 | AC-16, AC-22, NFR-03 | Auto: axe with the 4 tags you listed, 18 pages + root + 404, light and dark (40 scans), full result attached per scan | Pass C (40/40, 0 serious/critical). Skipped on F/W/M on purpose |
| T-12 | AC-17, FR-12 | Auto: 404 status, three language blocks, three working home links, assets load from a nested path. Live-host check stays manual | Pass C/F/W/M |
| T-13 | FR-04, AC-08, AC-23, NFR-05 | Static: all 20 HTML files exist; 317 internal references resolve (fragments too); 27 external links use https with `noopener noreferrer` | Pass |
| T-14 | AC-22, FR-13 | Auto: follows the OS dark setting, toggle switches, choice survives a reload and carries to other pages | Pass C/F/W/M |
| T-15 | NFR-09, AC-23 (local), NFR-05 | Auto smoke test: 18 pages return 200 with a CSP header, assets load, no console or CSP errors, Kazakh letters render in Golos Text and Literata. Real Chrome, Safari, iOS and Edge stay manual | Pass C/F/W/M |
| T-16 | AC-19, AC-20, NFR-05, NFR-06 | Static: no inline script, `style=` or `on*=`; `.htaccess` has HTTPS 301, `ErrorDocument 404` and all NFR-05 headers; heaviest page 201.2 KB (ru/contact). Live headers, live redirect and Lighthouse stay manual | Pass |

No T-17 was needed; T-01…T-16 cover every AC.

Decisions that affect what the results mean:
- **Firefox and `mailto:`:** Firefox fires no event when the page navigates to `mailto:` (checked the navigate event, request, framenavigated and popup events, and a protocol-handler preference), so the exact-string test is skipped there with that reason. Firefox still runs the error tests and the no-network test.
- **Capturing the `mailto:` link:** the contact page sets `window.location.href`, which a test can't intercept directly, so the test reads it through the browser's Navigation API `navigate` event.
- **WebKit keyboard:** WebKit, like Safari, only moves focus to links with Option+Tab, so the keyboard tests press `Alt+Tab` there and `Tab` elsewhere.
- **Example e-mail address:** the privacy scan allows reserved example domains (RFC 2606); the e-mail error message in all three languages contains `name@example.com`, which is a format example, not personal data.
- **No-network check:** allows same-origin GET requests for fonts only, because WebKit loads Cyrillic font files lazily during submit. Any other request fails the test.
- **Smoke test (T-15):** ignores requests WebKit cancels when the test moves to the next page (lazy font loads). A real missing file still shows up as an HTTP error status.

## 3. Failures
Both are the known, intentional TODO markers, not new defects.

1. `FAIL T-04 [AC-05, AC-06] no TODO_, lorem, undefined or [object Object] in dist/` — `en/kk/ru/education.html: TODO_HIGH_SCHOOL_NAME` and `TODO_HIGH_SCHOOL_CITY`.
2. `FAIL T-05 [AC-06, …] required content` — `{kk,ru,en}/education: previous high school is still a placeholder ("TODO_HIGH_SCHOOL_NAME", "TODO_HIGH_SCHOOL_CITY") (AC-06)`. I made this its own check so AC-06 doesn't show as passing while the school is missing. Same cause as failure 1.

Diagnosis: a content gap, not a code or environment problem. The school name and city are missing at `content/{en,kk,ru}.json` lines 68–69 (`pages.education.school.name` / `.place`); `src/templates/pages.mjs:84` (`education()`, `[p.kbtu, p.school]`) renders them as they are. Fix: fill in the real school name and city from Dastan. Not touched.

## 4. Run time
- `npm run build && node tests/static.mjs`: under 1 s, exit 1 with the 2 known failures.
- `npx playwright test`: 41.8 s for 360 tests across 4 projects (227 passed, 133 skipped on purpose, 0 failed, 0 flaky). Playwright started and stopped the server itself.
- Total about 42 s. JSON report: `/Users/dastan/Documents/TSIS-01/test-results/results.json`; per-page axe results are attached in the T-11 folders under `test-results/`.
```

## My evaluation

| Point | Decision | Reason / evidence |
|-------|----------|-------------------|
| Test suite overall | **Accepted** | I re-ran `npm run build && node tests/static.mjs` (10 passed, 2 failed — the TODO markers) and `npx playwright test` (227 passed, 133 skipped, 0 failed, 41.8 s) myself. |
| Mutation check (breaking pages on purpose) | **Accepted** | Shows the checks can fail; a suite that never fails proves nothing. |
| Separate AC-06 placeholder check | **Accepted** | Prevents AC-06 from being reported as passing while the high-school name is missing. |
| Skipping exact-`mailto:` test in Firefox | **Accepted with manual follow-up** | Firefox exposes no event for `mailto:` navigation; the same logic is covered in Chromium and WebKit, and the mail client opening is checked manually (T-08 manual). |
| Allowing `name@example.com` in the privacy scan | **Accepted** | RFC 2606 reserved domain, shown as a format example in the validation message, not personal data. |
| "No other site defects turned up" | **Not taken at face value** | I ran independent checks the suite does not contain (throttled LCP/CLS, no-JS screenshots, keyboard order, print). They found a font-swap layout shift (CLS 0.019–0.034), which became the debugging exchange E04. |
