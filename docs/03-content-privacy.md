# T2 — Content inventory, privacy and ethical review

## 1. Content inventory (all three languages)

Every text item exists in `content/kk.json`, `content/ru.json` and `content/en.json` under the same key; language-neutral facts (links, technology names) are in `content/shared.json`. The automated parity test (T-04) fails the build if a key is missing in any language.

| Page | Content item (key) | KK | RU | EN | Source | Owner |
|------|--------------------|----|----|----|--------|-------|
| All | Navigation, skip link, menu, theme and language labels (`ui`, `nav`) | ✓ | ✓ | ✓ | Written by me | Me |
| All | Page titles and meta descriptions (`pages.*.title`, `.description`) | ✓ | ✓ | ✓ | Written by me | Me |
| Home | Name, role, summary | ✓ | ✓ | ✓ | My resume | Me |
| Home | Code-switching specimen sentence | — (deliberately mixed-language, identical in all versions) | | | Invented example, contains no real customer data | Me |
| Home | Specimen caption and legend | ✓ | ✓ | ✓ | Written by me | Me |
| Home | "Right now" list | ✓ | ✓ | ✓ | My resume | Me |
| Education | KBTU, degree, expected graduation | ✓ | ✓ | ✓ | My resume | Me |
| Education | Previous high school | ✓ | ✓ | ✓ | Me (name to be filled in before launch) | Me |
| Education | Completed subjects with descriptions | ✓ | ✓ | ✓ | KBTU CS curriculum, verified by me against my own transcript (transcript itself not published) | Me |
| Projects | Freedom AI Labs and National Bank internships | ✓ | ✓ | ✓ | My resume; only publicly shareable, non-confidential descriptions | Me |
| Projects | AL140, Zyvera, this website | ✓ | ✓ | ✓ | My resume | Me |
| Projects | Skills lists | shared | shared | shared | My resume | Me |
| Activities | Achievements (Codeforces, ICPC, LeetCode, Proggy-Buggy) | ✓ | ✓ | ✓ | My resume; verifiable on public profiles | Me |
| Activities | Extracurricular activities and hobbies | ✓ | ✓ | ✓ | Me | Me |
| Plans | Five future steps | ✓ | ✓ | ✓ | Me | Me |
| Contact | Links, form labels, validation messages, success message | ✓ | ✓ | ✓ | Written by me | Me |
| Contact | Privacy statement (5 points) | ✓ | ✓ | ✓ | Written by me from this review | Me |
| 404 | Heading, text, link | ✓ | ✓ | ✓ | Written by me | Me |

### External items, assets and their licences

| Item | Where used | Source | Owner / licence |
|------|-----------|--------|-----------------|
| Photographs | none | — | No photographs are published (EX-3). |
| Certificates / documents | none | — | Not published (brief: no documents). Achievements are stated in text only. |
| Logos of KBTU, employers, Codeforces | none | — | Not used, to avoid trademark issues. Names appear as plain text. |
| Literata variable font (latin, cyrillic, cyrillic-ext subsets) | headings, specimen | Google Fonts via Fontsource, `@fontsource-variable/literata` | The Literata Project Authors, SIL Open Font License 1.1 (`src/assets/fonts/OFL-Literata.txt`) |
| Golos Text variable font (same subsets) | body text | Google Fonts via Fontsource, `@fontsource-variable/golos-text` | The Golos Text Project Authors, SIL OFL 1.1 (`src/assets/fonts/OFL-Golos-Text.txt`) |
| Icons (menu, theme, external link) | interface | Drawn by me as inline SVG paths | Me, MIT with the code |
| Favicon / monogram "DK" | browser tab | Drawn by me (SVG) | Me |
| Playwright, axe-core, marked, mermaid | development and docs only, never deployed | npm | Apache-2.0, MPL-2.0, MIT, MIT |

## 2. Personal data classification

| Detail | Class | Reason |
|--------|-------|--------|
| Full name | Public | Identity of the site; already public on LinkedIn/GitHub. |
| University (KBTU), major, expected graduation year | Public | Required by the brief. |
| Previous high school (name and city) | Public | Required by the brief; no class, year group or teacher names. |
| City (Almaty) | Public | City-level only; no address. |
| Employers and job titles | Public | Already public on my LinkedIn; descriptions contain no confidential data, client data or internal metrics. |
| AL140 launch numbers (30 users, 5 subscribers in first 8 days) | Public | My own product, stated on my resume. |
| Contest results and ratings | Public | Visible on public contest profiles. |
| Professional e-mail | Public, protected | Needed for contact; written to the page by JavaScript from two parts and shown as "name (at) domain" without JS to reduce harvesting by bots. |
| GitHub and LinkedIn URLs | Public | Professional links. |
| Phone number | **Omitted** | Brief forbids it; e-mail and LinkedIn are enough. An automated test scans the build for phone-number patterns. |
| Home address, date of birth, IIN / student ID | **Omitted** | Private identifiers. |
| Grades, GPA, transcripts, certificates | **Omitted** | Brief forbids grades and documents. |
| Photographs of me | **Omitted** | Not needed; reduces face-recognition and misuse risk. |
| Names or photos of other people (teammates, colleagues) | **Omitted** | No permission collected, so nobody else is named. ICPC teammates are referred to only as "my team". |
| Confidential work details (datasets, client names, model scores at Freedom AI Labs / National Bank) | **Private — never published** | Belong to the employers. Only the public-level description from my resume is used. |

## 3. Privacy and ethical risk assessment

| Risk | What could go wrong | Likelihood / impact | Control |
|------|---------------------|--------------------|---------|
| Oversharing | Publishing details that enable identity theft, stalking or social engineering (phone, address, birthday, documents). | Low / High | Classification table above; nothing in the "Omitted" class is in the content files; automated regex scan of `dist/` for phone numbers and extra e-mail addresses (T-09). |
| Employer confidentiality | Describing internal work at Freedom AI Labs or the National Bank in more detail than allowed. | Medium / High | Only resume-level wording; no metrics, datasets or screenshots. The specimen sentence is invented and states so on the page. |
| Copyright | Using fonts, icons, images or text without permission. | Low / Medium | Only OFL fonts (licence files shipped next to them), self-drawn icons, no third-party images, no copied text. Reused components listed in README. |
| False claims | AI assistant inventing achievements or exaggerating results. | Medium / High | Content is written in JSON by me from my resume, not generated freely; review step E6 checks claims against the resume; plans are written as intentions ("I want to"), not as facts. Subjects list verified against my transcript. |
| Bias in generated text | AI translations or descriptions that sound boastful, gendered or culturally off, or treat Kazakh as secondary. | Medium / Medium | Kazakh is the default language; every translation reviewed by me; neutral first-person tone; a native speaker checks the Kazakh text during user testing. |
| Account security | Hosting, GitHub or e-mail account takeover leading to defacement or phishing. | Low / High | Unique passwords and two-factor authentication on GitHub and e-mail; InfinityFree password stored only in my password manager; no credentials in the repository (secret scan in review); FTP password never committed; HTTPS only. |
| Contact misuse | Spam or harvesting of the e-mail address. | Medium / Low | Address assembled by JavaScript; the form has no server endpoint, so it cannot be abused to send mail. |
| Visitor privacy | Tracking visitors without consent. | Low / Medium | No analytics, no third-party requests, self-hosted fonts, privacy statement discloses the host's anti-bot cookie and the `localStorage` keys. |

## 4. Contact method

The Contact page offers e-mail, LinkedIn and GitHub. The form validates input in the browser and then opens the visitor's own mail client with a pre-filled message (`mailto:`). Nothing is transmitted to or stored on the server, so no database, mail credentials or personal data of visitors exist on the hosting account. The phone number is not published anywhere.
