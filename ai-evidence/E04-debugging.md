# E04 — Debugging: layout shift after web fonts load

| Field | Value |
|-------|-------|
| Phase | Debugging (T6/T7) |
| Date | 2026-12-07 |
| Tool | Claude Code CLI (Anthropic), general-purpose sub-agent with file and shell access |
| Model | Claude Opus 5.5 (`claude-opus-5-5`) |
| Context given | Exact measured symptom and the probe script that reproduces it, constraints (CSP, self-hosted fonts, 300 KB budget, per-language font subsets), files involved, requirement NFR-06 |
| Output used | CSS fix in `src/assets/css/site.css`, regression test T-17 in `tests/e2e.spec.mjs`; committed as `fix: remove font-swap layout shift (CLS 0.034 → 0.000), add T-17 (E4)` |
| Raw logs | `docs/evidence/E04-t17-reverted.txt` (T-17 failing before the fix), `docs/evidence/E04-probe-after.txt` |

How the defect was found: E03's suite was green, so I ran independent probes outside the suite (throttled mobile load with `PerformanceObserver`). They showed a CLS of 0.019–0.034. That is below Google's 0.1 "good" threshold, but a static text page should be near zero.

## Exact prompt

```text
Debug a measured performance defect in the static three-language website at /Users/dastan/Documents/TSIS-01 (KBTU TSIS #01). Read `AGENTS.md` first (conventions, CSP rules, commands).

## Symptom (measured, reproducible)
With my probe script `/private/tmp/claude-501/s/289181069407/scratchpad/probe/probe.mjs` (Playwright Chromium, 412×823 viewport, DPR 2, CDP throttling: 150 ms latency, 1.6 Mbps down, 4× CPU slowdown), Cumulative Layout Shift on first load is:

PERF /kk/index.html  {"lcp":528,"cls":"0.034","fcp":528,"bytes":198}
PERF /ru/contact.html {"lcp":496,"cls":"0.028","fcp":496,"bytes":177}
PERF /en/projects.html {"lcp":480,"cls":"0.019","fcp":480,"bytes":123}

These are below the 0.1 "good" threshold, but a static text page should be close to 0. NFR-06 (performance) is in `docs/01-requirements.md`. Start the local server with `node tools/serve.mjs &` (port 8080); run the probe with `node <path>` from the repository root.

## What I want
1. **Find the root cause before changing anything.** Use `PerformanceObserver` `layout-shift` entries with their `sources` (node, previousRect, currentRect) to find which elements shift and when, relative to font loading (`document.fonts` events, resource timing of the `.woff2` files). Do not assume — show the evidence (which nodes, which shift values, at what time).
2. **Fix it in the smallest way that respects the constraints:** CSP `default-src 'self'` with no inline styles or scripts; fonts stay self-hosted (Literata + Golos Text variable woff2 in `src/assets/fonts/`, `@font-face` in `src/assets/css/site.css`, page `<head>` in `src/templates/layout.mjs`); 300 KB page budget; Kazakh, Russian and English pages load different unicode-range subsets, so do not preload subsets a page will not use. Candidate techniques include metric-matched fallback `@font-face` (`size-adjust`, `ascent-override`, `descent-override`, `line-gap-override` on a local system font), `<link rel="preload">` for the critical subset per language, and `font-display` changes — choose based on your evidence and explain the trade-off. Do not touch any visible content text.
3. **Add a regression test** to `tests/e2e.spec.mjs` (new ID T-17, chromium only, same throttling) that fails if CLS on the three pages above is ≥ 0.01. Show that it fails before your fix (stash or revert temporarily) and passes after.
4. Run the whole suite: `npm run build && node tests/static.mjs && npx playwright test`. The static script has 2 known failures caused by the `TODO_HIGH_SCHOOL_*` placeholders; everything else must stay green.

Do not git commit. Do not install packages.

## Final answer
1. Root cause with the measured evidence (numbers, nodes, timing).
2. The fix: files/lines changed and why this technique over the alternatives.
3. Before/after CLS for the three pages (run the probe 3× each, report the median).
4. Regression-test output before and after.
5. Full-suite result.
```

## Complete response

```markdown
## Result
CLS on the three pages is now 0.0005, 0.0000 and 0.0000 (was 0.034, 0.028 and 0.019). The cause was not one bug but three: two kinds of font-swap shift, plus one shift unrelated to fonts (contact page only). The fix is CSS-only, all in `src/assets/css/site.css`. T-17 failed before the fix and passes after it. The full suite is green apart from the 2 known `TODO_HIGH_SCHOOL_*` failures.

## 1. Root cause and evidence
I logged `layout-shift` entries with their `sources`, the `document.fonts` events and resource timing, using your probe's settings (script: `/private/tmp/claude-501/s/289181069407/scratchpad/diag/diag.mjs`). FCP is about 480 ms. The `.woff2` files are only requested after `site.css` is parsed (about 455 ms) and finish between 970 and 1520 ms. Every shift except one happens within about 10 ms of a font file finishing.

**A. Fallback vertical metrics (small, many nodes).** Literata's ascent + descent is 1.177 + 0.308 em; Georgia's is about 0.92 + 0.22 em. When Literata arrives, every serif text node moves inside its line box by about 0.17 em:
- en/projects at 1109 ms (literata-latin done at 1101): h1 moves 94→88, h2 309→305, h3 379→376. Value 0.0014.
- ru/contact at 1198 ms (literata-cyrillic at 1192): h1 and h2s move up 4–6 px. Value 0.0011.
- kk/index at 991 ms (literata-cyrillic-ext at 972): `h1.display`, `h2#specimen-title` and specimen tokens move up 4–8 px. Value 0.0033.
I read the vertical metrics from the woff2 tables: Literata 1177/−308, Golos Text 980/−220, line gap 0, USE_TYPO_METRICS set, so the values are the same on every platform.

**B. Golos Text re-wrapping paragraphs (most of the CLS).** The real body fallback was `system-ui`, which Golos is 12–16% wider than. When Golos arrives, paragraphs gain or lose a line (about 29 px) and everything below moves:
- en/projects at 1025 ms (golos-latin at 1017): `li` items reflow, 86→115 px. Value 0.018.
- ru/contact at 1114 ms (golos-cyrillic at 1107): the links section moves 295→323. Value 0.0196.
- kk/index at 1192 ms (golos-cyrillic-ext at 1174): `section.section` moves 592→621. Value 0.0091.
- kk/index at 1359 ms (literata-cyrillic at 1347): `p.specimen__text` and its tokens re-wrap. Value 0.0219.

**C. Not fonts: the e-mail reveal (ru/contact only).** At 520 ms, before any font had arrived, `div.facts__row` ×2 and `.contact-form-block` move down 15 px (429→444). Value 0.0073, about 26% of that page's CLS. `main.js` `revealEmail()` replaces the placeholder text with an `<a>`, and the mobile rule `.facts a { min-height: 44px }` makes the row taller (28.8 → 44 px).

## 2. The fix (all in `src/assets/css/site.css`; no template, content or JS changes; no preload links)
- Lines 18–19: the font stacks now include `"Literata Fallback"` and `"Golos Text Fallback"`.
- Lines 101, 109, 117: the three Golos Text `@font-face` rules change from `font-display: swap` to `optional`. Literata stays on `swap`.
- Lines about 122–163: four metric-matched fallback faces, each `src: local()` with `size-adjust` and ascent/descent/line-gap overrides (each override = real font metric ÷ `size-adjust`):
  - Literata 400 → Georgia, 105.9%; Literata 700 (also used for 600) → Georgia Bold, 95.4%.
  - Golos 400 → Arial, then Liberation Sans, 106.6%; Golos 700 (also for 600) → Arial Bold, then Liberation Sans Bold, 100.7%.
  - The `size-adjust` values are average width ratios measured on all the site's KK/RU/EN text in Chromium. In the browser, the fallbacks' ascent and descent now equal the real fonts' exactly (1177/308 and 980/220).
- About line 1001: `.facts .email` joins the existing 44 px touch-target rule, so the placeholder is already as tall as the link that replaces it.

Why this combination:
- **Metric-matched fallbacks alone** removed all of A but not B. I swept every local candidate (Arial, Helvetica, Helvetica Neue, Verdana, Tahoma, Trebuchet MS) and every `size-adjust` from 90% to 120%. The best still left 7–13 paragraphs across the 18 pages that wrap differently, shifting in both directions, so no single value fixes them. CLS with fallbacks alone: 0.016 / 0.020 / 0.009.
- **Preloading the subsets each page uses** (6, 4 and 2 files) did not help. FCP went from about 490 ms to 1284 / 1000 / 800 ms because fonts compete with the render-blocking CSS for 1.6 Mbps. It still did not land the fonts before first paint, and en/projects still shifted 0.009. Rejected.
- **`optional` for everything** gives exactly 0, but the Literata headings would then stay in Georgia on a slow first visit.
- **Chosen: `optional` for body text, `swap` for headings.** With matched metrics, headings swap without a measurable shift on these pages, so the display font still shows on first load; body text never swaps mid-view.
- Trade-off: on a slow first visit, body text stays in the width-matched Arial fallback for that page. Production caches fonts for 30 days, so Golos appears from the next page on.
- Known residual risk: comparing full fallback with full web fonts at 6 widths, about 5 long Literata headings re-wrap at certain widths (e.g. `kk/activities` h2 at 320 px). None are on the three tested pages at 412 px.
- Not tested: WebKit/Safari support for the ascent/descent overrides. The page still works and T-15 passes there.
- Budget unaffected: heaviest page 201.2 → 203.0 KB worst case (CSS only). No subsets preloaded, CSP unchanged (`local()` fonts are not fetched).

## 3. CLS before and after (median of 3 probe runs)
| Page | Before | After |
|---|---|---|
| /kk/index.html | 0.034 | 0.0005 (probe prints "0.000") |
| /ru/contact.html | 0.028 | 0.0000 |
| /en/projects.html | 0.019 | 0.0000 |
The probe printed the same CLS in all 3 runs, before and after. FCP/LCP unchanged at 480–508 ms. The kk residual is one sub-pixel move of the specimen tokens (`span.tok`) when literata-cyrillic arrives.

## 4. Regression test T-17
Appended to `tests/e2e.spec.mjs` as three tests (one per page), Chromium only, 412×823 at DPR 2, same CDP throttling. Each fails with CLS ≥ 0.01 and prints every shift's time, value and nodes.

Before the fix (CSS reverted temporarily, then restored):
Error: en/projects: CLS 0.0195; shifts [{"t":1042,"value":0.0180,"nodes":["li","li","li"]},{"t":1116,"value":0.0014,"nodes":["h1.page-title","h2","h3"]}]
Error: ru/contact: CLS 0.0281; shifts [{"t":515,"value":0.0073,"nodes":["section.section.contact-form-block","div.facts__row","div.facts__row"]},{"t":1120,"value":0.0196,...},{"t":1209,"value":0.0011,...}]
Error: kk/home: CLS 0.0343; shifts [{"t":998,"value":0.0033,...},{"t":1197,"value":0.0091,"nodes":["section.section"]},{"t":1363,"value":0.0219,...}]
  3 failed

After the fix: `3 passed (3.6s)`.

## 5. Full suite
- `npm run build`: worst-case page 205.6 KB (budget 300 KB).
- `node tests/static.mjs`: 10 passed, 2 failed — only the known `TODO_HIGH_SCHOOL_*` failures (T-05, T-04).
- `npx playwright test`: 230 passed, 142 skipped, 0 failed of 372 (was 227 passed / 133 skipped; the difference is the new T-17 tests, which pass in Chromium and are skipped in the other three projects).

No commits, nothing installed. `docs/05-testing.md` already has a T-17 row marked "See §3", but its totals and the D-02 status aren't updated yet; AGENTS.md's checklist asks for that.

Diagnostic scripts in `/private/tmp/claude-501/s/289181069407/scratchpad/diag/`: `diag.mjs` (shift sources with font/resource timing), `cls.mjs` (CLS median over N runs), `woff2tables.mjs` (font vertical metrics), `ratios.mjs` (width ratios for `size-adjust`), `sweep.mjs` (`size-adjust` sweep per fallback), `wrapdiff2.mjs` (line wrapping with and without web fonts); saved outputs `t17-before.txt`, `t17-reverted.txt`, `probe-after.txt`.
```

## My evaluation

| Point | Decision | Reason / evidence |
|-------|----------|-------------------|
| Root-cause analysis | **Accepted** | Evidence ties every shift to a specific font file finishing (±10 ms), except one that it correctly traced to `revealEmail()` — a cause I had not suspected. |
| Metric-matched fallback faces | **Accepted** | Standard technique, no network cost, CSP unchanged. |
| `font-display: optional` for body text | **Accepted with a noted trade-off** | On a slow first visit body text may stay in the metric-matched Arial for that page view. I accept this: the text is readable and no longer jumps; fonts are cached (30 days) for every later page. Recorded as a known limitation in `07-launch.md`. |
| Rejecting font preload | **Accepted** | Measured: preload delayed first paint by 300–800 ms on slow networks — worse than the shift it fixes. |
| `.facts .email` min-height | **Accepted** | Fixes cause C at the source (placeholder and link now have the same height). |
| Verification | **Re-run by me** | Probe after fix: CLS 0.000 / 0.000 / 0.000, LCP 480–532 ms; `npx playwright test`: 230 passed, 142 skipped, 0 failed (43.2 s). |
| Residual: some long headings re-wrap at 320 px when Literata swaps | **Accepted as known limitation** | Not on first screen of the tested pages; logged in `05-testing.md` D-02. |
