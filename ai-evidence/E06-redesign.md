# E06 — Implementation, iteration 2: "contest scoreboard" redesign

| Field | Value |
|-------|-------|
| Phase | Implementation (T4) and design (T3), iteration 2 |
| Date | 2026-12-07 |
| Tool | Claude Code CLI (Anthropic), general-purpose sub-agent with file and shell access; the agent loaded the `frontend-design` skill before writing CSS |
| Model | Claude Opus 5.5 (`claude-opus-5-5`) |
| Context given | My rejection of v1 and the chosen direction (from E05), a full design spec (tokens, type, layout, one motion moment), 20 new content keys with my translations in all three languages, the requirement change (FR-13 dark by default), the rule that the existing test suite must stay green |
| Output used | Commit `style: contest-scoreboard redesign (E6)`; v1 kept in git history (`a6d76a4`) |

## Exact prompt (abridged only where it repeats tables that are reproduced in `docs/04-design.md` §5)

```text
Redesign the visual layer of the static three-language (kk/ru/en) personal website at /Users/dastan/Documents/TSIS-01 (KBTU TSIS #01). The student rejected the current calm serif design and chose a **"contest scoreboard (dark)"** direction inspired by portfolios on onepagelove.com, and **no photo**. Before writing CSS, load the `frontend-design:frontend-design` skill with the Skill tool and follow its quality floor (responsive to 320 px, visible focus, reduced motion, contrast, low-specificity CSS).

## Read first
- `AGENTS.md` (conventions: all visible text in `content/*.json`; CSP — no inline script/style, no `style=`, no `on*=`; escape via `src/templates/html.mjs`; zero runtime dependencies).
- `docs/01-requirements.md` (FR/NFR/AC still apply).
- `src/templates/layout.mjs`, `src/templates/pages.mjs`, `src/build.mjs`, `src/assets/css/site.css`, `src/assets/js/*.js`, `content/*.json`.
- `tests/static.mjs`, `tests/e2e.spec.mjs`, `playwright.config.mjs` — the suite must stay green; locators are role/label based and read strings from the content files.

## Who he is (context for the metaphor)
Codeforces Candidate Master (peak 1991), ICPC 2026 Kazakhstan Regional honourable mention, ML engineering intern classifying Kazakh/Russian/code-switched text, BSc CS at KBTU graduating 2028.

## Design spec
Colour tokens — dark is now the **default** theme; light is opt-in via the toggle and saved in `localStorage.theme`. Check every text/background pair ≥ 4.5:1 and adjust lightness if needed.
[token table: --ground #0E1422/#F6F7FA, --panel #151C2E/#FFFFFF, --panel-2 #1B2439/#EEF1F6, --line #283350/#D9DEE8, --text #E7EAF3/#141A2A, --muted #94A0B8/#556079, --accept #43D17F/#137A43 (ONLY "Accepted"), --pending #F3B94D/#8A5B00 (ONLY "Running"/"Testing…"), --cm #CB86E6/#8A2BA6 (rating badge, links, focus ring, primary button — Codeforces Candidate Master violet), --error #FF8A80/#B3261E]
Keep the four specimen script colours (kk/ru/en/lat underline colour + line style), retuned for the dark ground.

Type: **Fira Code** variable (wght 300–700; files already in `src/assets/fonts/`, OFL licence `OFL-Fira-Code.txt`, unicode-ranges as in Fontsource [ranges listed]) for the name, headings, the header prompt, nav tabs, the standings table, labels, meta lines, buttons and tags — set `font-variant-ligatures: none`. **Golos Text** (existing) stays for paragraphs and list item bodies (17–18 px, line-height 1.6). **Remove Literata** (delete its files and licence; update every `@font-face`). Keep the E04 fix: a metric-matched fallback for Golos with `font-display: optional`; add an equivalent metric-matched fallback for Fira Code (Menlo / Courier New are plausible locals; read the woff2 vertical metrics yourself like E04 did). Characters like ✓ ★ ▸ → are not in the Fira Code subsets — check they render acceptably or draw marks with inline SVG/CSS.

Layout (centred container max ≈ 1080 px, content left-aligned):
- Header (sticky, every page): left — a terminal prompt `dastan@kbtu:~/{lang}/{page}$` (data, not translated; `aria-hidden`; home shows `~/{lang}$`) with a static caret (no endless blinking); right — the language switcher as a segmented control (ҚАЗ | РУС | ENG) then the theme toggle. Below it: **problem tabs** as the primary `<nav>`: `★ Home`, `A Education`, `B Projects`, `C Activities`, `D Plans`, `E Contact` — letter in a small badge, labels from `nav.*`, current tab with `--panel-2` + `--cm` underline, keep 6 links with `aria-current="page"`. Mobile (< 768 px): prompt shortens; tabs + switcher + theme move into the existing menu panel opened by the Menu button (keep `main.js` behaviour: aria-expanded, Escape, focus return; update selectors if markup changes).
- Home: hero = name in large Fira Code (≈ 56–64 px desktop, 36 px mobile, weight 600, uppercase), role line, a rating line `rating 1991 (max)` with a "Candidate Master" badge in --cm, then the summary (Golos). Then **Standings**: a real `<table>` with `<caption>`, columns #, Problem, Verdict, Details; rows A–E = education, projects, activities, plans, contact; the problem name is the link; verdicts: Accepted (--accept, with a check mark) for A–C, Running (--pending) for D, Submit for E (styled as a --cm link-like label). Must work at 320 px (drop the Details column below 480 px or let it wrap). Then the **specimen as a test case**: a panel titled "Test 1" with two blocks "Input" (the mixed-script sentence with its script underlines, as now) and "Output" (`card_support` in mono with an arrow), legend and caption below. Then "Right now" as mono `dl` rows and the two CTA buttons (primary filled --cm, secondary outlined).
- Inner pages: page header like a Codeforces problem statement — big mono title `A. Education` (letter from page order in `shared.pages`), the page's verdict chip next to it, then the intro. Section h2s mono with a bottom hairline. Subjects, achievements, extracurricular, hobbies, skills: a ruled table-like list (name | description), like a problemset table. Timelines (education, plans): mono time column on the left. Projects/experience: "submission" panels — header row (name, kind/role, period), Golos bullets, stack as small mono tags.
- Contact: form styled like a "submit solution" panel; e-mail fallback and privacy list stay.
- 404: heading becomes "Wrong answer on test 404" (each language), keep the three-language structure and home links. Root chooser styled to match.
- Motion — exactly one orchestrated moment: on Home, the verdict cells "get judged" in sequence: each first shows the translated "Testing…" (via a `data-testing` attribute + absolutely positioned pseudo-element so layout never shifts — T-17 checks CLS < 0.01), then reveals the final verdict, staggered ≈ 150 ms, total < 1.5 s; off under `prefers-reduced-motion`; final verdict text must be in the DOM from the start. The menu panel may animate open. No other entrance animations, no glow, gradients, scanlines or perpetual animation.

## New content keys (add to all three files under the same keys; build `validate()` enforces parity)
[20 keys with en / ru / kk values: standingsHeading, standingsCaption, colProblem, colVerdict, colDetails, rating, badge, testLabel, inputLabel, outputLabel, details.{education,projects,activities,plans,contact}, ui.verdict{Accepted,Running,Submit,Testing}, notFound.heading]
Put `specimenOutput: "card_support"` in `content/shared.json`. Do not change any other existing text.

## Behaviour change / requirements
FR-13 changes from "default follows OS" to "**dark by default**, light on request, choice saved". Update T-14 in `tests/e2e.spec.mjs` to assert the new default (dark even when the OS is light), the toggle, and persistence. Do not edit `docs/` (I will update the requirement text). Otherwise only change tests if a locator is tied to markup you intentionally changed — keep the test's intent and IDs.

## Verify
1. `npm run build && node tests/static.mjs && npx playwright test` — the 2 known static failures (`TODO_HIGH_SCHOOL_*`) stay; everything else must pass, including T-11 axe in both themes and T-17 CLS.
2. Screenshots: `node tools/serve.mjs &` then `node tools/screenshots.mjs http://localhost:8080 /private/tmp/claude-501/s/289181069407/scratchpad/redesign v4`; look at every PNG yourself (Read tool), critique against this spec and the frontend-design skill, fix, and repeat at least once. Kazakh letters must render in Fira Code and Golos (not fallback); nothing may overflow at 320 px.

Do not git commit. Do not install packages.

## Final answer
1. Files changed. 2. Every deviation from the spec and why. 3. The contrast table you measured. 4. Your screenshot critique rounds (what you saw, what you changed). 5. Full test output summary. 6. Worst-case page weight.
```

## Complete response

```markdown
## Redesign report: "contest scoreboard (dark)"

The redesign is done and the suite is green: `npm run build && node tests/static.mjs && npx playwright test` gives 10 static checks passed and 2 failed (the two known `TODO_HIGH_SCHOOL_*` failures, T-05 and T-04), and Playwright 230 passed, 0 failed, 142 skipped (the suite's own per-project skips). T-11 axe passes in both themes on all 20 targets and T-17 CLS passes. I loaded `frontend-design:frontend-design` before writing any CSS. Nothing committed, no packages installed.

### 1. Files changed
- content/en.json, ru.json, kk.json: the 20 new keys (pages.home.* — standings, rating, badge, test/input/output labels, details.* — and ui.verdict*); pages.notFound.heading changed to "Wrong answer on test 404" and translations. Inserted as text so existing formatting is untouched.
- content/shared.json: specimenOutput: "card_support".
- src/templates/layout.mjs: new sticky topbar (aria-hidden prompt, Menu button, #site-panel with the tabs <nav>, segmented switcher, theme toggle); helpers problemKey(), STAR (inline SVG), barePrompt(); per-language font preloads; <meta name="color-scheme" content="dark light">.
- src/templates/pages.mjs: home (hero, standings <table> with <caption>, "Test 1" panel, "Right now" mono dl rows); inner pages with a problem-statement header (letter generated by CSS from data-problem) and verdict chip; submission panels with stack tags on Projects; inline SVG marks (check, clock, upload, arrow).
- src/build.mjs: the 404 body gets the prompt line.
- src/assets/css/site.css: fully rewritten. Tokens at the top, low specificity, !important only in the reduced-motion reset.
- src/assets/js/main.js: menu breakpoint is now (min-width: 48em); theme logic is "dark unless data-theme="light"", no longer listens to the OS setting.
- src/assets/js/theme-init.js: comments only.
- tests/e2e.spec.mjs: T-14 asserts dark by default under OS light, dark and no-preference, then toggle and persistence (toggle test starts with OS light); T-11's light run saves theme=light via addInitScript (otherwise both runs would scan the dark theme); T-15 checks that Kazakh letters load in "Fira Code" instead of Literata. All test IDs and intent kept.
- Deleted: the three literata-*.woff2 files and OFL-Literata.txt.
- tools/build-docs.mjs: its @font-face rules pointed at Literata; they now use Fira Code (otherwise the PDF build references deleted files).
- README.md: fonts line now says Fira Code and Golos Text.
- Not touched by me: docs/01-requirements.md, docs/04-design.md (modified), untracked ai-evidence/E05… and submission/ — already there before I started.

### 2. Deviations from the spec, with reasons
1. Font preloads added. With font-display: optional and no preload, a first visit never used Golos Text: through CDP I got Arial on every first load (also true before the redesign). The preloads list the Fira subsets on every page, Golos Cyrillic on kk/ru, Golos Cyrillic Extended on kk only. Golos now renders on first load; CLS stays 0.0000.
2. Fira Code uses font-display: swap, not optional. It is monospaced and its metric-matched fallback has the same advance, so a swap cannot re-wrap text. Measured CLS 0.
3. Only rows A–D get judged. E ("Submit") shows at once — a submit link has nothing to judge.
4. "Running" has a static clock icon and "Submit" a static upload icon, so all verdict texts line up behind the check mark.
5. The contact page chip "Submit" is a link to #form-title; a non-interactive "Submit" label would look like a broken button.
6. On mobile the current tab gets a 3 px left --cm bar instead of an underline (reads better in a vertical list). Desktop has the underline as specified.
7. The "Wrong answer on test 404" headings use --error (WA is red in contest tradition). The 404 <h1> stays "404" because T-12 checks it.
8. New token --line-strong (dark #66728F, light #7D869B) for input and control borders, to meet the 3:1 boundary contrast that --line cannot.
9. The "#" column header is a literal in the template; the spec gave no content key for it.
10. <meta color-scheme> changed to "dark light".
11. The root and 404 pages show a static dastan@kbtu:~$ prompt.

### 3. Contrast (measured, WCAG formula)
| pair | dark | light |
|---|---|---|
| text / ground, panel, panel-2 | 15.29 / 14.11 / 12.86 | 16.19 / 17.34 / 15.32 |
| muted / ground, panel, panel-2 | 6.99 / 6.45 / 5.88 | 5.88 / 6.30 / 5.56 |
| accept / ground, panel, panel-2 | 9.34 / 8.62 / 7.85 | 5.04 / 5.39 / 4.77 |
| pending / ground, panel, panel-2 | 10.38 / 9.58 / 8.73 | 5.48 / 5.87 / 5.19 |
| cm / ground, panel, panel-2 | 7.09 / 6.54 / 5.96 | 6.59 / 7.05 / 6.23 |
| error / ground, panel, panel-2 | 8.06 / 7.43 / 6.77 | 6.10 / 6.54 / 5.77 |
| primary button text (ground on cm) | 7.09 | 6.59 |
| script underlines kk/ru/en/lat on panel (needs 3:1) | 8.16 / 7.19 / 8.45 / 7.67 | 8.05 / 6.74 / 5.49 / 5.47 |
| line-strong on panel / ground (needs 3:1) | 3.53 / 3.83 | 3.65 / 3.41 |
No token had to change. Retuned dark script colours: kk #E99BD3, ru #7FA9F5, en #4FC7D4, lat #F09A5F.
Fallback metrics read from the woff2/ttf tables with my own zero-dependency parser: Fira Code ascent 1980, descent 644 per 2000 units, every glyph 1200 wide; Menlo glyphs 1233/2048 wide, so size-adjust 99.66%, ascent-override 99.34%, descent-override 32.31%. Fallback chain: Menlo, DejaVu Sans Mono, Courier New, Liberation Mono. Menlo covers all Kazakh letters.

### 4. Screenshot critique rounds (I looked at every PNG)
1. Round 1: "Test 1"/"Input"/"Output" headers stopped at 66ch → max-width: none on those labels. Education meta lines ran together ("…Science)Алматы") and timeline rules stopped at 66ch → scoped display: contents to the submission header, reset timeline item width. Double rule under h2 + timeline → removed. Mono dt and Golos dd baselines misaligned → nudged dt down. Mid-animation crossfade looked muddy → instant clear, then fade-in.
2. Round 2: Row D stayed on "Testing…" forever — a Chrome float-rounding issue with step-end at currentTime 1000.9999 → both keyframes hidden; a probe confirmed all four rows resolve by about 1.15 s. Golos falling back on first load → preloads. Verdict text 1 px off the link baseline → baseline alignment.
3. Round 3: baseline alignment pushed "Submit" to the top of its 44 px box → centred. Timeline secondary meta right-aligned → scoped the submission-header grid rules. Re-checked kk/ru/en at 320, 360, 768, 1440, light theme, open menu, contact errors, 404 and root.
Final: Kazakh renders in Fira Code (confirmed via CDP and visually) and Golos Text; nothing overflows at 320 px (scrollWidth equals clientWidth on every shot).

### 5. Test output
Static: 10 passed, 2 failed (only the TODO_HIGH_SCHOOL failures). Playwright: 230 passed, 142 skipped, 0 failed, about 45 s. T-17, T-02 and T-14 run three more times with --repeat-each=3: 30/30 passed. Manual CLS (412×823, 150 ms, 1.6 Mbps, 4× CPU, three runs each): 0.0000 on kk/home, ru/contact, en/projects and en/home.

### 6. Worst-case page weight
Build summary 199.0 KB (largest HTML kk/projects 14.6 KB plus CSS, JS and every font file); static T-16 heaviest kk/contact 195.7 KB. Budget 300 KB (276.2 KB before, while the Literata files were still there).
```

## My evaluation

| Point | Decision | Reason / evidence |
|-------|----------|-------------------|
| Overall redesign | **Accepted** | I re-ran the build (199.0 KB worst case) and the suites (static 10/12 with the 2 known TODO failures; Playwright 230 passed, 0 failed) and reviewed the screenshots myself (Kazakh home dark, Kazakh projects, 404, mobile). |
| Font preloads (deviation 1) | **Accepted** | It found that with `optional` and no preload, Golos *never* rendered on a first visit — a side effect of my E04 decision I had not measured. Preloading only the subsets each language uses fixes it without CLS. |
| Dropping Literata, Fira Code with `swap` | **Accepted** | Same-advance metric fallback makes the swap shift-free (measured 0). |
| 404 `<h1>` stays "404" | **Accepted** | Keeps T-12 intact; the contest joke lives in the per-language h2s. |
| "#" column header as a template literal | **Accepted** | "#" is a symbol, not language text. |
| Updating `tools/build-docs.mjs` fonts | **Accepted** | Outside the brief but necessary; otherwise the report PDF would break. |
| Row D animation bug found by its own screenshot review | **Noted** | Good example of why I asked for visual critique rounds: tests alone would not have caught a cell stuck on "Testing…". |
