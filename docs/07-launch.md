# T8 — Deployment and launch

## 1. Release record

| Item | Value |
|------|-------|
| Hosting | InfinityFree free plan (no paid host, no paid domain) |
| Public URL | `https://<subdomain>.free.nf` — recorded in `submission/04_Demo.txt` after the account is created |
| Release tag | `v1.0.0` on GitHub (`github.com/Conqueror321/tsis01-personal-website/releases/tag/v1.0.0`) |
| Release archive | `release/dastan-karbuzov-site-v1.0.0.zip` (contents of `dist/`), attached to the GitHub release |
| Final commit | recorded in `submission/04_Demo.txt` (`git rev-parse --short HEAD` of the tagged commit) |
| Launch date | recorded in `submission/04_Demo.txt` |
| Test credentials | none — the site has no login |

## 2. Deployment procedure

1. `npm test` — every check must pass (the static check blocks release while any `TODO_` placeholder remains).
2. `npm run release` — rebuilds `dist/` and writes the ZIP archive to `release/`.
3. InfinityFree:
   1. Create a free account at infinityfree.com (own e-mail, unique password stored only in a password manager, two-factor authentication if offered).
   2. **Create account → free subdomain** (for example `dastan-karbuzov.free.nf`). Wait until the account status is *Active*.
   3. **Control panel → SSL/TLS → Free SSL certificate** for the subdomain; wait until it is issued and installed.
   4. **File Manager** → open `htdocs/` → delete the default `index2.html` → upload the ZIP → **Extract** it into `htdocs/` (or upload the folder contents by FTP with the credentials shown in the panel). Make sure the hidden `.htaccess` file is present in `htdocs/`.
4. Update `content/shared.json` → `siteUrl` with the real subdomain, rebuild, and re-upload `sitemap.xml` and the HTML files if the URL changed.
5. Run the live checks in §3 in a real browser and save screenshots with `node tools/screenshots.mjs https://<subdomain>.free.nf docs/evidence live`.
6. `git tag -a v1.0.0 -m "Launch"`, `git push --tags`, `gh release create v1.0.0 release/*.zip`.

## 3. Live-site checklist (AC-19, AC-23, T-12, T-15, T-16)

Checked in Chrome and on a phone after deployment. The anti-bot challenge of InfinityFree blocks `curl` and headless test runners, so these checks are done in a real browser (DevTools → Network for headers).

| # | Check | Expected | Result |
|---|-------|----------|--------|
| L-01 | `http://<subdomain>/` | 301 → `https://…`, padlock shown | |
| L-02 | Root `/` | Redirects to the language matching the browser | |
| L-03 | All 18 pages in KK, RU, EN | HTTP 200, no missing assets in DevTools | |
| L-04 | Kazakh letters ә ғ қ ң ө ұ ү һ і | Rendered in Literata / Golos Text, not a fallback font | |
| L-05 | Response headers on an HTML page | CSP, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, HSTS present | |
| L-06 | `/does-not-exist` | 404 status with the three-language error page | |
| L-07 | Language switcher on every page | Same page, other language | |
| L-08 | Contact form | Errors in each language; valid input opens the mail app | |
| L-09 | Phone (360–414 px) | Menu works, no horizontal scrolling | |
| L-10 | Page weight on first visit | < 300 KB excluding the host's challenge script | |

## 4. Hosting limitations (InfinityFree free plan)

- **Anti-bot JavaScript challenge** on the first visit: the host serves an intermediate page that sets the `__test` cookie. Visitors without JavaScript, `curl` and automated test tools cannot get past it, which is why live checks are manual. The cookie is disclosed in the privacy statement.
- **No outgoing mail** (`mail()` disabled) — the contact form uses `mailto:` by design (D2 in `04-design.md`).
- **`.htaccess` headers**: InfinityFree runs Apache with `mod_rewrite`; whether every `Header` directive is honoured is verified in L-05. Headers that the host drops are recorded here.
- **Daily hit and inode limits** of the free plan; fine for a personal site, but a traffic spike could suspend the site temporarily.
- **Free subdomain** (`*.free.nf`): shared domain reputation; some corporate filters may block free-hosting domains.
- **Slow first visit:** body text may stay in the metric-matched fallback font (Arial) for the first page view (`font-display: optional`, E04); fonts are cached for later pages.
- **SSL** certificate is the free one issued through the panel and must be renewed when InfinityFree asks.

## 5. Launch screenshots

Local release screenshots (identical build to the uploaded files):

{{img docs/evidence/local-education-ru-desktop.png | Education page, Russian, desktop (full page)}}

{{img docs/evidence/local-menu-ru-mobile.png | Mobile menu open, Russian, 360 px}}

{{img docs/evidence/local-contact-en-mobile-errors.png | Contact form validation errors, English, 360 px}}

{{img docs/evidence/local-plans-en-tablet.png | Plans page, English, tablet 768 px}}

{{img docs/evidence/local-404.png | 404 page in three languages}}

Live screenshots are added here as `docs/evidence/live-*.png` after deployment.
