# T6 — Testing, security and quality

## 1. Test strategy

| Level | Tool | What it covers | When it runs |
|-------|------|----------------|--------------|
| Build-time validation | `src/build.mjs` `validate()` | Identical key structure in KK/RU/EN, no empty strings, every page has a title and nav label; rendering fails on `undefined` | Every build |
| Static checks | `tests/static.mjs` (zero dependencies) | Files exist, links, `lang`/charset/title/description, CSP rules, privacy scan, required content, page weight, placeholders, `.htaccess` | `npm test` |
| End-to-end | Playwright 1.65 (`tests/e2e.spec.mjs`) | Navigation, switching, root redirect, layout at 4 widths, menu, form, keyboard, 404, theme, smoke, CLS | `npm test`, 4 projects: Chromium, Firefox, WebKit, iPhone 13 (WebKit) |
| Accessibility | axe-core 4.x via `@axe-core/playwright` | WCAG 2.0/2.1/2.2 A and AA rules on 20 pages × 2 themes | `npm test` (Chromium) |
| Independent probes | Playwright scripts outside the suite | Throttled LCP/CLS, no-JS rendering, keyboard order, print | Before E04 |
| Manual | Me, real browsers, one other person | Translation quality, visual check, live deployed site, mail client hand-off | Iteration 2 and after deployment |

## 2. Test cases and results

Results of the automated run on 2026-12-07 (`npx playwright test`, 41.8 s before T-17 was added; C = Chromium, F = Firefox, W = WebKit, M = iPhone 13).

| ID | Test | Type | Covers | Result |
|----|------|------|--------|--------|
| T-01 | Six nav links on all 18 pages, `aria-current`, one-click tour in every language | Auto | AC-02, FR-11, NFR-02 | Pass C/F/W/M |
| T-02 | Name, role and summary inside the 1440×900 first screen in 3 languages | Auto | AC-01, FR-01 | Pass C/F/W (desktop criterion) |
| T-03 | Switcher opens the same page in the other language; `lang` updates; saved language | Auto + manual translation review | AC-03, AC-05, FR-08, NFR-08 | Pass C/F/W/M; manual review: see §5 |
| T-04 | Identical key paths (274) in all three content files; translated title and description per page; no placeholders | Static + manual | AC-05, NFR-08 | Keys and head pass; **placeholder check fails** until the high-school name is filled in (D-01) |
| T-05 | Required content: KBTU, degree, 2028, high school, 9 subjects with descriptions, projects with stack, Codeforces/ICPC, ≥ 3 ordered plan steps | Static | AC-06–AC-09, AC-18 | **Fails on the high-school placeholder only** (D-01); all other content passes |
| T-06 | Root redirect: saved `ru` → `/ru/`; `ru-RU` → `/ru/`; `de-DE` → `/kk/`; blocked storage → browser language; JS off → 3 plain links | Auto | AC-04, FR-09 | Pass C/F/W/M |
| T-07 | No horizontal scroll at 320/360/768/1440 px; menu opens/closes; Escape closes and returns focus; switcher reachable | Auto | AC-13, AC-14, NFR-01 | Pass C/W/M (F: menu tests only) |
| T-08 | Empty submit → translated errors, focus on first invalid field; invalid e-mail and short message errors; exact `mailto:` URL; no network request | Auto + manual (mail client opens) | AC-10, AC-11, FR-10 | Pass C/W/M; F 9/12 (exact `mailto:` not observable in Firefox) |
| T-09 | Privacy scan (phone, e-mail, third-party URLs) and privacy statement content | Static + manual | AC-12, AC-21, NFR-04 | Pass |
| T-10 | First Tab → skip link; Enter → focus on `main`; one h1, `main#main`, alt text | Auto + manual walk-through | AC-15, NFR-03 | Pass C/F/W/M; manual keyboard order checked (§4) |
| T-11 | axe-core on 20 pages in light and dark (40 scans) | Auto | AC-16, AC-22, NFR-03 | Pass: 0 serious/critical violations |
| T-12 | Unknown URL → HTTP 404, three-language page, three working home links | Auto + live | AC-17, FR-12 | Pass C/F/W/M locally; live: see `07-launch.md` |
| T-13 | 317 internal references resolve; 27 external links HTTPS with `noopener noreferrer` | Static | FR-04, AC-08 | Pass |
| T-14 | Dark theme from OS preference; toggle; persists across reload and pages | Auto | AC-22, FR-13 | Pass C/F/W/M |
| T-15 | Smoke: 18 pages 200 with CSP header, assets load, no console/CSP errors, Kazakh letters render in both site fonts | Auto + manual browsers | NFR-09, AC-23 (local) | Pass C/F/W/M |
| T-16 | Page weight < 300 KB (heaviest 201.2 KB); `.htaccess` redirect, 404 and all NFR-05 headers; no inline script/style | Static + live | AC-19, AC-20, NFR-05, NFR-06 | Pass locally; live headers: see `07-launch.md` |
| T-17 | CLS < 0.01 on three pages under mobile throttling (regression test for D-02) | Auto | NFR-06, AC-20 | Pass C (failed before the E04 fix: 0.0195 / 0.0281 / 0.0343) |

**Totals:** 17 test IDs; 372 Playwright test executions (230 passed, 142 skipped on purpose for browser-specific reasons, 0 failed, 43.2 s); 12 static checks (10 passed, 2 failed on D-01).

## 3. Requirements traceability

Every acceptance criterion maps to at least one test with a recorded result.

| AC | Requirement(s) | Test(s) | Result |
|----|----------------|---------|--------|
| AC-01 | FR-01 | T-02 | Pass |
| AC-02 | FR-11, NFR-02 | T-01 | Pass |
| AC-03 | FR-08, NFR-08 | T-03 | Pass |
| AC-04 | FR-09 | T-06 | Pass |
| AC-05 | FR-08, NFR-08 | T-03, T-04 | Pass except placeholder (D-01) |
| AC-06 | FR-02 | T-05 | **Open — D-01** (high-school name pending) |
| AC-07 | FR-03 | T-05 | Pass |
| AC-08 | FR-04 | T-05, T-13 | Pass |
| AC-09 | FR-05 | T-05 | Pass |
| AC-10 | FR-10 | T-08 | Pass |
| AC-11 | FR-10 | T-08 (auto + manual) | Pass (auto); manual mail-client check in §4 |
| AC-12 | FR-07, NFR-04 | T-09 | Pass |
| AC-13 | NFR-01, FR-11 | T-07 | Pass |
| AC-14 | NFR-01, FR-11 | T-07 | Pass |
| AC-15 | NFR-03 | T-10 | Pass |
| AC-16 | NFR-03 | T-11 | Pass |
| AC-17 | FR-12 | T-12 | Pass (local) |
| AC-18 | FR-06 | T-05 | Pass |
| AC-19 | NFR-05 | T-16 (static), live check in `07-launch.md` | Static pass; live pending deployment |
| AC-20 | NFR-06 | T-16, T-17 | Pass |
| AC-21 | NFR-04 | T-09 | Pass |
| AC-22 | FR-13, NFR-03 | T-11, T-14 | Pass |
| AC-23 | NFR-08, NFR-09 | T-15 (local), live check in `07-launch.md` | Local pass; live pending deployment |
| NFR-07 | Maintainability | Build `validate()`; review E06 | Pass (key parity enforced at build) |
| NFR-09 | Compatibility | T-15 on Chromium, Firefox, WebKit, iPhone 13 | Pass |

## 4. Manual and exploratory checks (performed on 2026-12-07)

| Check | How | Result |
|-------|-----|--------|
| Keyboard order (desktop, `/en/`) | 14 Tab presses, recording `document.activeElement` | Skip link → name → 6 nav links → ҚАЗ/РУС/ENG → theme → two CTAs. Logical, matches visual order. |
| No-JavaScript rendering | Playwright with `javaScriptEnabled: false`, 360 px | Navigation visible, e-mail shown as "dastan.k06g (at) gmail.com", form hidden (cannot work without JS), all content readable. |
| Print | `emulateMedia('print')` → PDF | One clean page for Home, navigation hidden, specimen readable. |
| Throttled performance | 412×823, 150 ms latency, 1.6 Mbps, 4× CPU | LCP 480–528 ms, transfer 123–198 KB; CLS 0.019–0.034 → defect D-02. |
| Visual review | Screenshots at 1440/768/360, light/dark | Six refinements, see `04-design.md` §8. |
| Mail client hand-off | Valid form on macOS Chrome | **To be done by me on a real device** before launch (Playwright cannot open a mail app). |

## 5. Manual user testing with another person

Protocol: one KBTU fellow student (not involved in the project) uses the site on their own phone and on a laptop, thinking aloud. Five tasks, success = completed without help.

| # | Task | Requirement |
|---|------|-------------|
| 1 | "Which university and major does Dastan study, and when does he graduate?" | AC-06 |
| 2 | "Open the Projects page and switch it to Russian (or Kazakh)." | AC-03 |
| 3 | "Find Dastan's best Codeforces rating." | AC-09 |
| 4 | "Write Dastan a message through the site." | AC-10, AC-11 |
| 5 | "On your phone, find what Dastan plans to do after graduating." | AC-13, AC-18 |

| Participant | Date | Device | Tasks completed | Observations | Defects / changes |
|-------------|------|--------|-----------------|--------------|-------------------|
| P1 (fellow student, native Kazakh speaker — also reviews the Kazakh text) | | | / 5 | | |

Target (NFR-02): ≥ 90 % task success. This session has to be run in person; the row is filled in by me after the session.

## 6. Defect log

| ID | Found by | Description | Severity | Fix | Verified by |
|----|----------|-------------|----------|-----|-------------|
| D-01 | T-04, T-05 (static) | High-school name and city are `TODO_` placeholders in all three languages. | Medium (AC-06 open) | Content from me before launch — the tests block release until then. | T-04, T-05 |
| D-02 | Independent probe | Layout shift after web fonts load (CLS 0.019–0.034): fallback metrics, body text re-wrapping, and the e-mail link reveal. | Low | Metric-matched fallback faces, `font-display: optional` for body text, fixed e-mail row height (E04). CLS now 0.000. Residual: a few long headings may re-wrap at 320 px when Literata swaps. | T-17, probe |
| D-03 | Screenshot review | Middle-dot meta strings, double nav marker, flat heading scale, wrapped mobile bar (design defects in AI v1). | Low | Commit `style: refine v1 after screenshot review`. | Screenshots, T-07 |
| D-04 | E02 evaluation | FR-09 wording contradicted the better implemented behaviour for blocked storage. | Low | Requirement wording corrected (v1.1). | T-06 |

## 7. Security and dependability review

| Area | Status | Evidence |
|------|--------|----------|
| HTTPS | `.htaccess` redirects HTTP → HTTPS (301), also honours `X-Forwarded-Proto`; HSTS header set. InfinityFree free SSL certificate enabled for the subdomain. | T-16 (static); live check in `07-launch.md` |
| Security headers | CSP `default-src 'self'` without `unsafe-inline`, `frame-ancestors 'none'`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options`. | T-15 checks the CSP header is served; no CSP violations in the console on any page. |
| Input validation | The only input is the contact form. Validated in the browser (length, e-mail pattern), errors written with `textContent`, values only passed through `encodeURIComponent` into a `mailto:` URL. No server-side input exists. | T-08; review E06 |
| Output escaping | All content goes through the `html` tagged template (`esc()`); JSON in `<script type="application/json">` is escaped against `</script>`. | E02 escaping test; review E06 |
| Secret handling | No secrets exist in the project (no API keys, no SMTP, no database). Hosting and FTP passwords are never written to the repository; `.env*` is git-ignored. Repository scanned before publishing. | `git grep` scan before the first push; review E06 |
| Authentication | Not used (EX-1); no private content is published. | `03-content-privacy.md` |
| Graceful failure | Works without JavaScript (links, content, e-mail fallback); storage blocked → browser language; missing translation → build fails instead of broken page; unknown URL → 404 page; no mail client → address is visible. | T-06, T-12, §4 |
| Backup of source files | Git history, GitHub remote (`github.com/Conqueror321/tsis01-personal-website`), tagged release `v1.0.0` with a ZIP of `dist/` attached. | `07-launch.md` |
| Dependencies | The deployed site has zero third-party code apart from OFL fonts. Dev tools (Playwright, axe-core, marked, mermaid) are never uploaded. | `dist/` contents; `package.json` |
