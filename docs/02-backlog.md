# T1 — Prioritised backlog and Agile plan

Method: lightweight Scrum-style iterations for one developer. Each backlog item (BL) traces to requirements in `01-requirements.md`. Priorities use MoSCoW; sizes S (< 2 h), M (2–5 h), L (> 5 h).

## Backlog

| ID | Item | Requirements | Priority | Size | Iteration | Status |
|----|------|--------------|----------|------|-----------|--------|
| BL-01 | Build script, JSON content layout, page templates | NFR-07, NFR-08 | Must | L | 1 | Done |
| BL-02 | English content written from my resume (all pages) | FR-01…FR-07 | Must | M | 1 | Done |
| BL-03 | Navigation, responsive layout, mobile menu toggle | FR-11, NFR-01, NFR-02 | Must | M | 1 | Done |
| BL-04 | Same-page language switcher and `lang` attributes | FR-08, NFR-08 | Must | M | 1 | Done |
| BL-05 | Kazakh and Russian translations, key-parity check, native review | FR-08, NFR-08 | Must | M | 1 (draft) → 2 (review) | Done; native-speaker sign-off pending (T-04 manual part) |
| BL-06 | Root redirect and saved language preference | FR-09 | Should | S | 1 | Done |
| BL-07 | Contact page, form validation, `mailto:` hand-off | FR-07, FR-10 | Should | M | 1 | Done |
| BL-08 | 404 page and `ErrorDocument` in `.htaccess` | FR-12 | Should | S | 1 | Done |
| BL-09 | Accessibility pass (skip link, focus, contrast, axe) | NFR-03 | Must | M | 2 | Done |
| BL-10 | Security and privacy: headers, HTTPS redirect, privacy statement, self-hosted fonts | NFR-04, NFR-05 | Must | M | 2 | Done |
| BL-11 | Performance budget and Lighthouse | NFR-06 | Should | S | 2 | Done |
| BL-12 | Automated tests (static checks + Playwright/axe) | all | Must | M | 1 → 2 | Done |
| BL-13 | Light/dark theme toggle | FR-13 | Could | S | 2 | Done |
| BL-14 | InfinityFree deployment, live-site and browser checks | NFR-05, NFR-09, AC-19, AC-23 | Must | M | 2 | See `07-launch.md` |

## Iteration 1 — walking skeleton to local prototype

- **Goal:** one command builds all 21 pages (6 pages × 3 languages + root, 404, and the shared assets) from the content files; navigation, language switching and the root redirect work locally.
- **Items:** BL-01…BL-08, BL-12 (static checks).
- **Exit criteria:** `npm run build` succeeds; English content complete; KK/RU drafts pass the key-parity check; T-01, T-03, T-04 (automated part), T-05 and T-13 pass.
- **Checkpoints:** #01 requirements approval before it starts, #02 design approval in the middle, #03 prototype review at the end.

## Iteration 2 — quality, translation review, deployment

- **Goal:** the site meets every NFR, the translations are reviewed, and the release is live on InfinityFree over HTTPS.
- **Items:** BL-05 (review), BL-09, BL-10, BL-11, BL-13, BL-14, BL-12 (Playwright and axe).
- **Exit criteria:** all tests in `05-testing.md` executed with recorded results; zero serious/critical axe violations; Lighthouse ≥ 90; agentic code review triaged; release tagged `v1.0.0`.
- **Checkpoints:** #04 quality review, #05 launch review.

## What changed after each review

| When | Review | What changed |
|------|--------|--------------|
| Before iteration 1 | AI planning review (E1) | Requirements v1.0 → v1.1: privacy wording, exact security headers, 320 px, 1-click navigation, form rules, first-visit language logic, US-09 and AC-18…AC-23. Backlog and iteration split adopted from E1 with my changes (see `ai-evidence/E01-planning.md`). |
| During iteration 1 | Visual self-review with screenshots | See `04-design.md` §8 (design iteration log). |
| End of iteration 1 | Automated tests (E3/E4) | Defects found by the first test run and their fixes are logged in `05-testing.md` §4. |
| Iteration 2 | Agentic code review (E6) | Accepted, corrected and rejected findings in `06-ai-workflow.md`. |

## Teacher supervision checkpoint log

The teacher's feedback is recorded by me after each meeting. Rows without feedback had not taken place when this report was generated.

| # | Checkpoint | What I bring | Date | Teacher feedback | Change made |
|---|-----------|--------------|------|------------------|-------------|
| 01 | Requirements approval | `01-requirements.md`, this backlog, `03-content-privacy.md` | | | |
| 02 | Design approval | `04-design.md`, sitemap, wireframes, UML | | | |
| 03 | Prototype review | local build, repository structure, risk list | | | |
| 04 | Quality review | `05-testing.md`, defects, agentic review | | | |
| 05 | Launch review | public URL, `07-launch.md`, reflection, demo | | | |
