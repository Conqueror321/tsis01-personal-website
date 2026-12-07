# T1 — Requirements baseline

Project: **Vibe-coded personal website of Dastan Karbuzov** (TSIS #01, Software Engineering, KBTU)
Baseline version: 1.1. v1.0 was reviewed by an AI planning agent (exchange E1, `ai-evidence/E01-planning.md`); the accepted changes are listed in §10 and in `02-backlog.md`.
Author: Dastan Karbuzov. AI assistance: Claude Code (model Claude Opus 5.5), see `ai-evidence/`.

## 1. Target audience

| ID | Audience | What they need |
|----|----------|----------------|
| AUD-1 | Course teacher and teaching assistants | Find every required section (education, subjects, achievements, plans, contact) quickly and check it against the brief. |
| AUD-2 | Recruiters and internship hiring managers in Kazakhstan | Understand in under a minute who I am, what I have built and how to reach me professionally. |
| AUD-3 | Fellow students and competitive programmers | See projects, contest results and links to GitHub / LinkedIn. |
| AUD-4 | Kazakh-, Russian- and English-speaking visitors | Read the whole site in their own language on a phone or a laptop. |

## 2. User goals

- G-1 Learn who Dastan is and what he studies in one screen.
- G-2 Verify education: KBTU, major, previous high school, completed subjects.
- G-3 Evaluate skills through projects, achievements and work experience.
- G-4 Contact Dastan through a professional channel without him exposing private data.
- G-5 Use the site in Kazakh, Russian or English and switch at any time without losing their place.

## 3. Scope

**In scope:** a static, multi-page, three-language website (KK/RU/EN) with pages Home, Education, Projects, Activities (achievements, hobbies, extracurricular), Plans and Contact; a 404 page; a client-side validated contact form; light/dark theme; deployment to an InfinityFree free subdomain over HTTPS; the full engineering evidence (requirements, design, UML, tests, AI record, reflection).

**Exclusions (deliberately out of scope):**
- EX-1 No authentication and no private area. There is no private content to protect, and a cosmetic login would earn no credit and add attack surface. (The optional requirement is consciously not taken.)
- EX-2 No database, no server-side storage of visitor messages, no analytics and no cookies set by the site itself. (The host's anti-bot cookie `__test` and the browser `localStorage` keys `lang` and `theme` are disclosed in the privacy statement.)
- EX-3 No photographs of me or of other people. A typographic monogram is used instead.
- EX-4 No grades, transcripts, ID numbers, phone number, home address or documents (brief requirement).
- EX-5 No paid hosting, domain or vibe-coding subscription.

## 4. Constraints

- C-1 Hosting: InfinityFree free plan (Apache, PHP available but `mail()` disabled, `.htaccess` supported, file manager / FTP upload, free SSL on the subdomain, anti-bot JavaScript challenge on first visit).
- C-2 Budget: zero. Only free tools and free tiers.
- C-3 Individual work; every claim must be truthful and match my resume.
- C-4 Must work without a build server: the deployed artefact is plain HTML/CSS/JS produced locally by a Node.js build script.
- C-5 Deadline-driven, five teacher checkpoints.

## 5. Risks

| ID | Risk | Likelihood | Impact | Mitigation |
|----|------|-----------|--------|------------|
| R-1 | Machine-translated Kazakh reads unnaturally or is wrong | Medium | High | I review every string myself; a translation-parity test fails on missing keys; native-speaker check during user testing. |
| R-2 | AI-generated text invents achievements | Medium | High | Content lives only in `content/*.json`, written from my resume; review step checks each claim against the resume. |
| R-3 | Oversharing personal data | Low | High | Privacy classification table (`03-content-privacy.md`); automated test greps for phone-number patterns. |
| R-4 | InfinityFree anti-bot challenge breaks automated deployed-site checks | High | Medium | Run automated suite against local build; check deployed site manually in a real browser and record screenshots. |
| R-5 | Kazakh letters (ә ғ қ ң ө ұ ү һ і) render as fallback glyphs | Medium | Medium | Choose fonts with verified Kazakh coverage (glyph-table check); UTF-8 everywhere; visual check on deployed site. |
| R-6 | Lost source files | Low | High | Git + GitHub remote + tagged release archive. |

## 6. Functional requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-01 | The Home page shows a short introduction (name, role, one-paragraph summary) and a clearly visible language selector. | Must |
| FR-02 | The Education page shows KBTU, the major (BSc Computer Science, expected 2028) and the previous high school. | Must |
| FR-03 | The Education page lists completed subjects with a one-sentence accurate description each. | Must |
| FR-04 | The Projects page presents projects and work experience as evidence of skills, linking out only to safe public URLs. | Must |
| FR-05 | The Activities page lists achievements, hobbies and extracurricular activities. | Must |
| FR-06 | The Plans page describes future study and career plans. | Must |
| FR-07 | The Contact page provides professional links (GitHub, LinkedIn, e-mail) and a short privacy statement. | Must |
| FR-08 | Every page offers a language switcher (Қазақша / Русский / English) that opens the **same page** in the chosen language. | Must |
| FR-09 | The site remembers the visitor's chosen language and the root URL sends returning visitors to it; first-time visitors are matched by browser language (kk → ru → en), defaulting to Kazakh. If storage is blocked, the browser language is used; without JavaScript the root page shows three plain language links. | Should |
| FR-10 | The contact form validates name (1–80 chars), e-mail (`local@domain.tld`, no spaces, ≤ 254 chars) and message (10–2000 chars) in the current language and, when valid, opens the visitor's mail client with a pre-filled `mailto:` message. The e-mail address stays visible as a fallback for visitors without a mail client. | Should |
| FR-11 | A primary navigation menu reaches every main page from every page; on narrow screens it collapses into a toggle button. | Must |
| FR-12 | Unknown URLs show a three-language 404 page with links back to each home page. | Should |
| FR-13 | The visitor can switch between the dark (default) and light themes; the choice is saved. | Could |

## 7. Non-functional requirements

| ID | Category | Requirement and measurable target |
|----|----------|-----------------------------------|
| NFR-01 | Responsiveness | No horizontal scrolling from 320 px to 1920 px wide; tested automatically at 320, 360, 768 and 1440 px. |
| NFR-02 | Usability | Every main page is reachable in **one** click/tap from every other page; the active page is marked with `aria-current="page"`. At least one other person completes 5 tasks during user testing with ≥ 90 % success. |
| NFR-03 | Accessibility | Targets WCAG 2.2 AA: zero serious/critical axe-core violations in **both themes**, text contrast ≥ 4.5:1, visible keyboard focus, skip link, alt text on every image, `prefers-reduced-motion` respected; plus a manual keyboard-only walk-through. |
| NFR-04 | Privacy | No phone number, address, grades, ID numbers or photos of other people are published (automated pattern scan); the site sets no cookies of its own and makes no third-party requests (fonts are self-hosted). |
| NFR-05 | Security | HTTPS only (HTTP → HTTPS 301 redirect); headers `Content-Security-Policy: default-src 'self'` (no inline script), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `frame-ancestors 'none'`, `Permissions-Policy`, and HSTS; no secrets in the repository; user input is validated and never inserted as HTML; external links use HTTPS and `rel="noopener noreferrer"`. |
| NFR-06 | Performance | Each page transfers under 300 KB on first load **including self-hosted fonts** (excluding the host's injected challenge script); no JavaScript framework; Lighthouse performance ≥ 90 with the mobile preset on the local build. |
| NFR-07 | Maintainability | Content is stored separately from presentation (`content/*.json`); adding a page or a language requires no change to the CSS; the build has zero runtime dependencies; README and AGENTS.md describe commands and conventions. |
| NFR-08 | Internationalisation | Each page declares the correct `lang` (`kk`, `ru`, `en`) and UTF-8; all three translations contain exactly the same set of keys; page titles and meta descriptions are translated; the Kazakh text is reviewed by a native speaker. |
| NFR-09 | Compatibility | Works in the stable versions of Chrome, Firefox, Safari (desktop and iOS) and Edge current in December 2026; automated runs cover the Chromium, Firefox and WebKit engines. |

## 8. User stories and acceptance criteria

**US-01 — First impression (AUD-2)**
As a recruiter, I want to understand who Dastan is from the first screen, so that I can decide whether to read further.
- AC-01 Given I open the Home page in any language, when it loads, then I see the name, the translated role line (`pages.home.role` in the content file) and a summary paragraph without scrolling on a 1440×900 screen.
- AC-02 Given I am on the Home page, when I look for other sections, then links to Education, Projects, Activities, Plans and Contact are visible in the navigation.

**US-02 — Switch language (AUD-4)**
As a Kazakh-speaking visitor, I want to switch the site into Kazakh on any page, so that I can read in my native language without starting over.
- AC-03 Given I am on the English Projects page, when I choose "Қазақша", then the Kazakh Projects page opens (`/kk/projects.html`) and `<html lang="kk">` is set.
- AC-04 Given I selected Russian earlier, when I open the root URL again, then I am taken to the Russian Home page; given a first visit with browser language `ru-RU`, I am taken to `/ru/`; given an unsupported browser language, I am taken to `/kk/`.
- AC-05 Given any page in any language, when I compare it to the other two languages, then navigation labels, buttons, headings, page title and meta description are translated (no English left in KK/RU pages apart from proper names).

**US-03 — Verify education (AUD-1)**
As the teacher, I want to see KBTU, the major, the previous high school and completed subjects, so that I can grade the required content.
- AC-06 Given I open Education, when it loads, then KBTU, "BSc Computer Science", expected graduation 2028 and the previous high school are shown.
- AC-07 Given I open Education, when I read the subjects list, then each subject has a name and a one-sentence description.

**US-04 — Evaluate skills (AUD-2, AUD-3)**
As a hiring manager, I want to see concrete projects and achievements, so that I can judge Dastan's skills.
- AC-08 Given I open Projects, when I read an entry, then I see what was built, with which technologies, and a public link only if one is safe to publish.
- AC-09 Given I open Activities, when it loads, then the Codeforces Candidate Master rating and the ICPC 2026 Kazakhstan Regional honourable mention are listed alongside hobbies and extracurricular activities.

**US-05 — Contact safely (AUD-2)**
As a recruiter, I want to send Dastan a message, so that I can offer an interview.
- AC-10 Given I open Contact, when I submit the form with an empty name, an invalid e-mail or an empty/too short message, then an error message in the page's language appears next to each invalid field and focus moves to the first invalid field.
- AC-11 Given I fill in all fields correctly, when I press "Write e-mail", then a correctly encoded `mailto:` link with subject and body is generated (automated check), my mail client opens (manual check), and no network request is made.
- AC-12 Given I am on Contact, when I read the privacy statement, then it says what is (and is not) collected, including the host's anti-bot cookie and the `localStorage` keys.

**US-06 — Mobile use (AUD-3, AUD-4)**
As a student on a phone, I want the site to be readable and navigable on a small screen, so that I can browse it on the go.
- AC-13 Given a 360 px wide screen, when I open any page, then there is no horizontal scrolling and the menu opens with a toggle button.
- AC-14 Given a 360 px wide screen, when I open the menu, then the language switcher is reachable.

**US-07 — Accessible navigation (AUD-1, AUD-4)**
As a keyboard or screen-reader user, I want to navigate the site without a mouse, so that I get the same information.
- AC-15 Given any page, when I press Tab first, then a "Skip to content" link appears, and when I press Enter, focus moves to the main content.
- AC-16 Given any page, when an automated axe-core scan runs, then there are no serious or critical violations.

**US-08 — Lost visitor (AUD-4)**
As a visitor following a broken link, I want a helpful error page, so that I can find my way back.
- AC-17 Given I open a URL that does not exist, when the server responds, then a 404 page in all three languages links to each Home page.

**US-09 — Plans and trust (AUD-1, AUD-2)**
As a visitor, I want to know where Dastan is heading and to trust that the site is safe, so that I can judge fit and browse without worry.
- AC-18 Given I open Plans, when it loads, then at least three dated future steps (study and career) are listed in order.
- AC-19 Given the deployed site, when I open `http://` or `https://` URLs, then HTTP redirects to HTTPS and the security headers listed in NFR-05 are present (checked in browser devtools).
- AC-20 Given any built page, when I measure the transferred bytes including fonts, then the total is below 300 KB.
- AC-21 Given the built site, when the privacy scan runs, then no phone number, e-mail other than the public one, or third-party resource URL is found.
- AC-22 Given a first visit (any OS setting), when I open the site, then the dark theme is used; the theme button switches to light, the choice persists across pages and reloads, and text contrast stays ≥ 4.5:1 in both themes.
- AC-23 Given the deployed site, when I open every page in all three languages, then each returns 200, all assets load and Kazakh letters (ә ғ қ ң ө ұ ү һ і) render in the site font.

## 9. Traceability seed

| Requirement | User stories / AC |
|-------------|-------------------|
| FR-01 | US-01 / AC-01 |
| FR-02, FR-03 | US-03 / AC-06, AC-07 |
| FR-04 | US-04 / AC-08 |
| FR-05 | US-04 / AC-09 |
| FR-06 | US-09 / AC-18 |
| FR-07, FR-10 | US-05 / AC-10, AC-11, AC-12 |
| FR-08, FR-09 | US-02 / AC-03, AC-04, AC-05 |
| FR-11 | US-06 / AC-13, AC-14; US-01 / AC-02 |
| FR-12 | US-08 / AC-17 |
| FR-13 | AC-22 |
| NFR-01 | AC-13, AC-14 |
| NFR-02 | AC-02 |
| NFR-03 | AC-15, AC-16, AC-22 |
| NFR-04 | AC-12, AC-21 |
| NFR-05 | AC-19 |
| NFR-06 | AC-20 |
| NFR-07 | direct test (see `05-testing.md`) |
| NFR-08 | AC-03, AC-05, AC-23 |
| NFR-09 | direct test (cross-engine run) |

The full requirement → test mapping with results is in `05-testing.md`.

## 10. Change log

| Version | Change | Source |
|---------|--------|--------|
| 1.0 | First baseline: 13 FR, 9 NFR, 8 US, 17 AC. | Me |
| 1.1 | Privacy wording fixed (host cookie, localStorage); exact security headers in NFR-05; NFR-01 test widths aligned to 320 px; NFR-02 tightened to 1 click; validation rules for FR-10; first-visit behaviour in FR-09/AC-04; Lighthouse preset and font weight in NFR-06; NFR-03 reworded to "targets AA" and both themes; US-09 with AC-18…AC-23 so every NFR is testable. | AI review E1, accepted by me |
| 1.2 | FR-13 / AC-22: dark theme is now the default (redesign after the student rejected v1's look, see `04-design.md` §9). | Me |
| 1.1 | Rejected from E1: a separate early "test upload" backlog item — merged into BL-14 because the build is static and the risk is covered by AC-19/AC-23. | Me |
