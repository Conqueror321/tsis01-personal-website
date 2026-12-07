// End-to-end and accessibility tests (Playwright + axe-core) against the built site served by tools/serve.mjs.
// Test IDs come from ai-evidence/E01-planning.md §4; every title names the AC/NFR IDs it covers
// (docs/01-requirements.md §8). Visible strings are read from content/*.json, never hard-coded.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (name) => JSON.parse(readFileSync(join(ROOT, 'content', name), 'utf8'));
const shared = readJson('shared.json');
const LANGS = shared.languages.map((l) => l.code);
const T = Object.fromEntries(LANGS.map((l) => [l, readJson(`${l}.json`)]));
const PAGES = shared.pages;
const FILES = shared.files;
const LANG_NAME = Object.fromEntries(shared.languages.map((l) => [l.code, l.name]));
const PUBLIC_EMAIL = `${shared.links.email.user}@${shared.links.email.domain}`;
const urlOf = (lang, id) => `/${lang}/${FILES[id]}`;
const BASE_URL = 'http://localhost:8080';

// ---------- helpers ----------

/** WebKit (like Safari) only moves focus to links with Option+Tab. */
const tabKey = (browserName) => (browserName === 'webkit' ? 'Alt+Tab' : 'Tab');

const menuButton = (page, lang) => page.getByRole('button', { name: T[lang].ui.menuOpen, exact: true });
const mainNav = (page, lang) => page.getByRole('navigation', { name: T[lang].ui.navLabel, exact: true });
const switcherNav = (page, lang) => page.getByRole('navigation', { name: T[lang].ui.languageLabel, exact: true });

/** On narrow screens the navigation lives in a collapsed panel; open it if needed. */
async function openMenuIfCollapsed(page, lang) {
  const button = menuButton(page, lang);
  if (await button.isVisible()) {
    if ((await button.getAttribute('aria-expanded')) !== 'true') await button.click();
    await expect(page.getByRole('button', { name: T[lang].ui.menuClose, exact: true })).toHaveAttribute('aria-expanded', 'true');
  }
}

async function horizontalOverflow(page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    return { scrollWidth: doc.scrollWidth, clientWidth: doc.clientWidth, bodyScrollWidth: document.body.scrollWidth };
  });
}

async function expectNoHorizontalScroll(page, label) {
  await page.evaluate(() => document.fonts.ready);
  const m = await horizontalOverflow(page);
  expect(m.scrollWidth, `${label}: document is ${m.scrollWidth}px wide in a ${m.clientWidth}px viewport`).toBeLessThanOrEqual(m.clientWidth);
  expect(m.bodyScrollWidth, `${label}: body is ${m.bodyScrollWidth}px wide in a ${m.clientWidth}px viewport`).toBeLessThanOrEqual(m.clientWidth);
}

/** Relative luminance of the first non-transparent background from <body> up to <html>. */
async function backgroundLuminance(page) {
  return page.evaluate(() => {
    const parse = (c) => (c.match(/[\d.]+/g) || []).map(Number);
    for (const el of [document.body, document.documentElement]) {
      const [r, g, b, a = 1] = parse(getComputedStyle(el).backgroundColor);
      if (a === 0) continue;
      const lin = (v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    }
    return 1; // transparent canvas renders white
  });
}

// ---------- T-01: navigation (AC-02, NFR-02, FR-11) ----------

test.describe('T-01 navigation', () => {
  for (const lang of LANGS) {
    test(`T-01 [AC-02, NFR-02, FR-11] ${lang}: 6 nav links with aria-current on every page`, async ({ page }) => {
      for (const id of PAGES) {
        await page.goto(urlOf(lang, id));
        await openMenuIfCollapsed(page, lang); // AC-02: the links must be visible, on phones after one tap
        const nav = mainNav(page, lang);
        const links = nav.getByRole('link');
        await expect(links, `${lang}/${id}`).toHaveCount(PAGES.length);
        for (let i = 0; i < PAGES.length; i += 1) await expect(links.nth(i)).toBeVisible();
        for (const [i, target] of PAGES.entries()) {
          const link = links.nth(i);
          await expect(link).toHaveAccessibleName(T[lang].nav[target]);
          await expect(link).toHaveAttribute('href', FILES[target]);
          if (target === id) await expect(link, `${lang}/${id}: active link`).toHaveAttribute('aria-current', 'page');
          else await expect(link, `${lang}/${id}: ${target} must not be current`).not.toHaveAttribute('aria-current', /.*/);
        }
        await expect(nav.locator('[aria-current]')).toHaveCount(1);
      }
    });

    test(`T-01 [AC-02, NFR-02, FR-11] ${lang}: every page is one click away (click-through)`, async ({ page }) => {
      await page.goto(urlOf(lang, 'home'));
      const order = [...PAGES.slice(1), PAGES[0]]; // home → education → … → contact → home
      for (const target of order) {
        await openMenuIfCollapsed(page, lang);
        const link = mainNav(page, lang).getByRole('link', { name: T[lang].nav[target], exact: true });
        await expect(link).toBeVisible();
        await link.click();
        await expect(page).toHaveURL(new RegExp(`/${lang}/${FILES[target].replace('.', '\\.')}$`));
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(T[lang].pages[target].heading);
      }
    });
  }
});

// ---------- T-02: first screen (AC-01, FR-01) ----------

test.describe('T-02 first screen', () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  for (const lang of LANGS) {
    test(`T-02 [AC-01, FR-01] ${lang}: name, role and summary fit in a 1440×900 viewport`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name === 'mobile', 'AC-01 is defined for a 1440×900 desktop screen; covered by the desktop projects');
      await page.goto(urlOf(lang, 'home'));
      await page.evaluate(() => document.fonts.ready);
      const p = T[lang].pages.home;
      const main = page.getByRole('main');
      const name = main.getByRole('heading', { level: 1, name: p.heading });
      const role = main.getByText(p.role, { exact: true });
      const summary = main.getByText(p.summary, { exact: true });
      for (const [label, loc] of [['name', name], ['role', role], ['summary', summary]]) {
        await expect(loc, `${lang}: ${label}`).toBeVisible();
        await expect(loc, `${lang}: ${label} must be fully inside the first screen`).toBeInViewport({ ratio: 1 });
      }
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      // FR-01: a clearly visible language selector on the first screen.
      await expect(switcherNav(page, lang)).toBeInViewport();
    });
  }
});

// ---------- T-03: language switcher (AC-03, AC-05, FR-08, NFR-08) ----------

test.describe('T-03 language switcher', () => {
  test('T-03 [AC-03, FR-08] en/projects → "Қазақша" opens /kk/projects.html with lang="kk"', async ({ page }) => {
    await page.goto(urlOf('en', 'projects'));
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await openMenuIfCollapsed(page, 'en');
    await switcherNav(page, 'en').getByRole('link', { name: 'Қазақша', exact: true }).click();
    await expect(page).toHaveURL(/\/kk\/projects\.html$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'kk');
    await expect(page).toHaveTitle(T.kk.pages.projects.title);
  });

  for (const lang of LANGS) {
    test(`T-03 [AC-03, AC-05, FR-08, FR-09, NFR-08] ${lang}: switcher opens the same page in the other languages`, async ({ page }) => {
      const others = LANGS.filter((l) => l !== lang);
      for (const [i, id] of PAGES.entries()) {
        const target = others[i % others.length];
        await page.goto(urlOf(lang, id));
        await openMenuIfCollapsed(page, lang);
        const switcher = switcherNav(page, lang);
        await expect(switcher.getByRole('link')).toHaveCount(LANGS.length);
        await expect(switcher.getByRole('link', { name: LANG_NAME[lang], exact: true })).toHaveAttribute('aria-current', 'true');
        await switcher.getByRole('link', { name: LANG_NAME[target], exact: true }).click();
        await expect(page, `${lang}/${id} → ${target}`).toHaveURL(new RegExp(`/${target}/${FILES[id].replace('.', '\\.')}$`));
        await expect(page.locator('html')).toHaveAttribute('lang', target);
        await expect(page).toHaveTitle(T[target].pages[id].title);
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(T[target].pages[id].heading);
        // FR-09: the choice is remembered for the root redirect.
        expect(await page.evaluate(() => localStorage.getItem('lang'))).toBe(target);
      }
    });
  }
});

// ---------- T-06: root redirect (AC-04, FR-09) ----------

test.describe('T-06 root redirect', () => {
  test('T-06 [AC-04, FR-09] saved lang=ru in localStorage → /ru/ (beats browser language)', async ({ browser }) => {
    const context = await browser.newContext({ baseURL: BASE_URL, locale: 'en-US' });
    const page = await context.newPage();
    await page.goto('/kk/index.html');
    await page.evaluate(() => localStorage.setItem('lang', 'ru'));
    await page.goto('/');
    await expect(page).toHaveURL(/\/ru\/index\.html$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
    await context.close();
  });

  test('T-06 [AC-04, FR-09] first visit with Accept-Language / locale ru-RU → /ru/', async ({ browser }) => {
    const context = await browser.newContext({ baseURL: BASE_URL, locale: 'ru-RU', extraHTTPHeaders: { 'Accept-Language': 'ru-RU,ru;q=0.9' } });
    const page = await context.newPage();
    expect(await page.evaluate(() => navigator.language)).toMatch(/^ru/);
    await page.goto('/');
    await expect(page).toHaveURL(/\/ru\/index\.html$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
    await context.close();
  });

  test('T-06 [AC-04, FR-09] unsupported browser language (de-DE) → /kk/ fallback', async ({ browser }) => {
    const context = await browser.newContext({ baseURL: BASE_URL, locale: 'de-DE', extraHTTPHeaders: { 'Accept-Language': 'de-DE,de;q=0.9' } });
    const page = await context.newPage();
    await page.goto('/');
    await expect(page).toHaveURL(/\/kk\/index\.html$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'kk');
    await context.close();
  });

  test('T-06 [AC-04, FR-09] storage blocked → browser language (en-US) is used', async ({ browser }) => {
    const context = await browser.newContext({ baseURL: BASE_URL, locale: 'en-US' });
    await context.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        get() {
          throw new DOMException('Storage is blocked', 'SecurityError');
        },
      });
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    await expect(page).toHaveURL(/\/en\/index\.html$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(T.en.pages.home.heading);
    expect(errors, 'scripts must survive blocked storage').toEqual([]);
    await context.close();
  });

  test('T-06 [AC-04, FR-09] JavaScript disabled → root shows three plain language links', async ({ browser }) => {
    const context = await browser.newContext({ baseURL: BASE_URL, javaScriptEnabled: false, locale: 'ru-RU' });
    const page = await context.newPage();
    const response = await page.goto('/');
    expect(response.status()).toBe(200);
    await page.waitForTimeout(300); // give a (non-)redirect the chance to happen
    await expect(page).toHaveURL(`${BASE_URL}/`);
    const main = page.getByRole('main');
    await expect(main.getByRole('link')).toHaveCount(LANGS.length);
    for (const lang of LANGS) {
      const link = main.getByRole('link', { name: LANG_NAME[lang], exact: true });
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute('href', `${lang}/index.html`);
    }
    await context.close();
  });
});

// ---------- T-07: responsive layout and menu (AC-13, AC-14, NFR-01) ----------

const WIDTHS = [320, 360, 768, 1440];

test.describe('T-07 responsive layout', () => {
  const layoutLang = shared.defaultLanguage; // every page in one language …
  for (const id of PAGES) {
    test(`T-07 [AC-13, NFR-01] ${layoutLang}/${id}: no horizontal scroll at ${WIDTHS.join('/')} px`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name === 'firefox', 'Layout loop runs in chromium, webkit and mobile to keep the run short');
      if (testInfo.project.name === 'mobile') {
        await page.goto(urlOf(layoutLang, id));
        await expectNoHorizontalScroll(page, `${layoutLang}/${id} @ device ${page.viewportSize().width}px`);
        return;
      }
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(urlOf(layoutLang, id));
        await expectNoHorizontalScroll(page, `${layoutLang}/${id} @ ${width}px`);
      }
    });
  }

  // … plus a spot check in the other two languages, the root page and the 404 page.
  const spot = LANGS.filter((l) => l !== layoutLang).flatMap((l) => ['home', 'projects', 'contact'].map((id) => urlOf(l, id)));
  test(`T-07 [AC-13, NFR-01] spot check ${LANGS.filter((l) => l !== layoutLang).join('/')} + 404: no horizontal scroll at 320/360 px`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'firefox', 'Layout loop runs in chromium, webkit and mobile to keep the run short');
    const widths = testInfo.project.name === 'mobile' ? [page.viewportSize().width] : [320, 360];
    for (const width of widths) {
      await page.setViewportSize({ width, height: 800 });
      for (const url of [...spot, '/404-check-layout']) {
        await page.goto(url);
        await expectNoHorizontalScroll(page, `${url} @ ${width}px`);
      }
    }
  });

  for (const lang of LANGS) {
    test(`T-07 [AC-13, AC-14, NFR-01, NFR-03] ${lang}: menu toggle opens/closes, Escape closes and returns focus, switcher reachable`, async ({ page, browserName }, testInfo) => {
      if (testInfo.project.name !== 'mobile') await page.setViewportSize({ width: 360, height: 740 });
      await page.goto(urlOf(lang, 'education'));
      const t = T[lang].ui;
      const button = menuButton(page, lang);
      const nav = mainNav(page, lang);
      const switcher = switcherNav(page, lang);

      await expect(button).toBeVisible();
      await expect(button).toHaveAttribute('aria-expanded', 'false');
      await expect(nav).toBeHidden();
      await expect(switcher).toBeHidden();

      // Open with a click.
      await button.click();
      const closeButton = page.getByRole('button', { name: t.menuClose, exact: true });
      await expect(closeButton).toHaveAttribute('aria-expanded', 'true');
      await expect(nav).toBeVisible();
      await expect(nav.getByRole('link')).toHaveCount(PAGES.length);
      await expectNoHorizontalScroll(page, `${lang} menu open`);

      // AC-14: the language switcher is reachable in the open menu, by keyboard as well.
      const target = LANGS.find((l) => l !== lang);
      const switchLink = switcher.getByRole('link', { name: LANG_NAME[target], exact: true });
      await switchLink.scrollIntoViewIfNeeded();
      await expect(switchLink).toBeVisible();
      await expect(switchLink).toBeInViewport();
      await closeButton.focus();
      let reached = false;
      for (let i = 0; i < 20 && !reached; i += 1) {
        await page.keyboard.press(tabKey(browserName));
        reached = await switchLink.evaluate((el) => el === document.activeElement);
      }
      expect(reached, 'switcher link reachable with the keyboard from the menu button').toBe(true);

      // Escape closes and returns focus to the toggle.
      await page.keyboard.press('Escape');
      await expect(button).toHaveAttribute('aria-expanded', 'false');
      await expect(button).toBeFocused();
      await expect(nav).toBeHidden();

      // Toggle again: open and close with clicks.
      await button.click();
      await expect(closeButton).toHaveAttribute('aria-expanded', 'true');
      await closeButton.click();
      await expect(button).toHaveAttribute('aria-expanded', 'false');
      await expect(nav).toBeHidden();
    });
  }
});

// ---------- T-08: contact form (AC-10, AC-11, FR-10) ----------

/** Record mailto: navigations through the Navigation API (Chromium, WebKit). */
async function captureMailto(page) {
  await page.addInitScript(() => {
    window.__mailto = [];
    if (!window.navigation) return;
    window.navigation.addEventListener('navigate', (event) => {
      const url = event.destination.url;
      if (url.startsWith('mailto:')) {
        window.__mailto.push(url);
        if (event.cancelable) event.preventDefault();
      }
    });
  });
}

function formControls(page, lang) {
  const f = T[lang].pages.contact.fields;
  return {
    name: page.getByRole('textbox', { name: f.name, exact: true }),
    email: page.getByRole('textbox', { name: f.email, exact: true }),
    message: page.getByRole('textbox', { name: f.message, exact: true }),
    submit: page.getByRole('button', { name: T[lang].pages.contact.submit, exact: true }),
  };
}

/** The error text sits in the same .field block as the control and is its accessible description. */
async function expectFieldError(page, control, message) {
  await expect(control).toHaveAttribute('aria-invalid', 'true');
  await expect(control).toHaveAccessibleDescription(message);
  const field = page.locator('.field').filter({ has: control });
  await expect(field.getByText(message, { exact: true })).toBeVisible();
}

test.describe('T-08 contact form', () => {
  for (const lang of LANGS) {
    test(`T-08 [AC-10, FR-10] ${lang}: empty submit shows translated errors next to each field and focuses the first`, async ({ page }) => {
      await page.goto(urlOf(lang, 'contact'));
      const e = T[lang].pages.contact.errors;
      const c = formControls(page, lang);
      await c.submit.click();
      await expectFieldError(page, c.name, e.nameRequired);
      await expectFieldError(page, c.email, e.emailRequired);
      await expectFieldError(page, c.message, e.messageRequired);
      await expect(c.name).toBeFocused();
      await expect(page.getByRole('alert')).toContainText(e.summary);
    });

    test(`T-08 [AC-10, FR-10] ${lang}: invalid e-mail and too-short message show the specific errors`, async ({ page }) => {
      await page.goto(urlOf(lang, 'contact'));
      const e = T[lang].pages.contact.errors;
      const c = formControls(page, lang);
      await c.name.fill('Test');
      await c.email.fill('name@domain');
      await c.message.fill('Long enough message text.');
      await c.submit.click();
      await expectFieldError(page, c.email, e.emailInvalid);
      await expect(c.email).toBeFocused();
      await expect(c.name).not.toHaveAttribute('aria-invalid', /.*/);
      await expect(c.message).not.toHaveAttribute('aria-invalid', /.*/);

      await c.email.fill('has space@example.com');
      await c.message.fill('short');
      await c.submit.click();
      await expectFieldError(page, c.email, e.emailInvalid);
      await expectFieldError(page, c.message, e.messageShort);
      await expect(c.email).toBeFocused();
    });

    test(`T-08 [AC-11, FR-10] ${lang}: valid input builds a correctly encoded mailto: link`, async ({ page, browserName }) => {
      test.skip(browserName === 'firefox', 'Firefox exposes no event for external-protocol (mailto:) navigations; the no-network part still runs in Firefox');
      await captureMailto(page);
      await page.goto(urlOf(lang, 'contact'));
      const p = T[lang].pages.contact;
      const c = formControls(page, lang);
      // FR-10: the address stays visible as a fallback; it is assembled by JS (not in the HTML source).
      const emailLink = page.getByRole('link', { name: PUBLIC_EMAIL, exact: true });
      await expect(emailLink).toBeVisible();
      await expect(emailLink).toHaveAttribute('href', `mailto:${PUBLIC_EMAIL}`);

      const input = { name: 'Әлия & Co?', email: 'test.user@example.kz', message: 'Сәлеметсіз бе! Hello & 100% "test" #1?' };
      await c.name.fill(input.name);
      await c.email.fill(input.email);
      await c.message.fill(input.message);
      await c.submit.click();
      await expect(page.getByRole('status')).toHaveText(p.success);
      await expect.poll(() => page.evaluate(() => window.__mailto.length)).toBe(1);
      const mailto = await page.evaluate(() => window.__mailto[0]);

      const expected =
        `mailto:${PUBLIC_EMAIL}?subject=${encodeURIComponent(`${p.subjectPrefix}: ${input.name}`)}` +
        `&body=${encodeURIComponent(`${input.message}\r\n\r\n${input.name} <${input.email}>`)}`;
      expect(mailto).toBe(expected);
      // Structural check of the encoding: one ?, one &, no raw spaces or reserved characters in the values.
      const [address, query] = mailto.slice('mailto:'.length).split('?');
      expect(address).toBe(PUBLIC_EMAIL);
      const params = query.split('&');
      expect(params.map((s) => s.split('=')[0])).toEqual(['subject', 'body']);
      for (const s of params) expect(s.split('=')[1]).not.toMatch(/[\s&?#"<>]/);
      expect(decodeURIComponent(params[0].split('=')[1])).toBe(`${p.subjectPrefix}: ${input.name}`);
      await expect(page).toHaveURL(new RegExp(`${urlOf(lang, 'contact').replace('.', '\\.')}$`));
    });

    test(`T-08 [AC-11, NFR-04] ${lang}: submitting the form makes no network request`, async ({ page }) => {
      await captureMailto(page);
      await page.goto(urlOf(lang, 'contact'));
      await page.evaluate(() => document.fonts.ready);
      await page.waitForLoadState('networkidle');
      const c = formControls(page, lang);
      await c.name.fill('Test User');
      await c.email.fill('test.user@example.kz');
      await c.message.fill('A perfectly valid message.');

      const requests = [];
      page.on('request', (r) => requests.push(r));
      await c.submit.click();
      await expect(page.getByRole('status')).toHaveText(T[lang].pages.contact.success);
      await page.waitForTimeout(1000);
      // Lazily loaded same-origin font files are rendering, not data transfer; anything else is a failure.
      const offending = requests
        .filter((r) => !(r.method() === 'GET' && r.resourceType() === 'font' && new URL(r.url()).origin === BASE_URL))
        .map((r) => `${r.method()} ${r.resourceType()} ${r.url()}`);
      expect(offending).toEqual([]);
    });
  }
});

// ---------- T-10: skip link (AC-15, NFR-03) ----------

test.describe('T-10 skip link', () => {
  for (const lang of LANGS) {
    test(`T-10 [AC-15, NFR-03] ${lang}: first Tab focuses the skip link, Enter moves focus to main`, async ({ page, browserName }) => {
      for (const id of PAGES) {
        await page.goto(urlOf(lang, id));
        await page.keyboard.press(tabKey(browserName));
        const skip = page.getByRole('link', { name: T[lang].ui.skip, exact: true });
        await expect(skip, `${lang}/${id}`).toBeFocused();
        await expect(skip).toBeInViewport();
        await page.keyboard.press('Enter');
        await expect(page.getByRole('main'), `${lang}/${id}: focus after Enter`).toBeFocused();
        await expect(page).toHaveURL(/#main$/);
      }
    });
  }
});

// ---------- T-11: axe-core (AC-16, AC-22, NFR-03) ----------

const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];
const AXE_TARGETS = [
  ...LANGS.flatMap((lang) => PAGES.map((id) => ({ label: `${lang}/${id}`, url: urlOf(lang, id) }))),
  { label: 'root', url: '/', root: true },
  { label: '404', url: '/this-page-does-not-exist', status: 404 },
];

test.describe('T-11 axe-core', () => {
  for (const scheme of ['light', 'dark']) {
    for (const target of AXE_TARGETS) {
      test(`T-11 [AC-16, AC-22, NFR-03] axe ${target.label} (${scheme}): no serious/critical violations`, async ({ page }, testInfo) => {
        test.skip(testInfo.project.name !== 'chromium', 'axe loop runs in chromium only; results are DOM/CSS based and the run stays short');
        await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
        // Dark is the default theme (FR-13); the light run uses the saved choice, as after a toggle.
        if (scheme === 'light') await page.addInitScript(() => localStorage.setItem('theme', 'light'));
        // The root page redirects with JS; stub only root.js so the chooser itself can be scanned.
        if (target.root) await page.route('**/assets/js/root.js', (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
        const response = await page.goto(target.url);
        expect(response.status()).toBe(target.status || 200);
        await page.evaluate(() => document.fonts.ready);
        const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
        const file = testInfo.outputPath(`axe-${target.label.replace(/\W+/g, '_')}-${scheme}.json`);
        writeFileSync(file, JSON.stringify(results, null, 2));
        await testInfo.attach(`axe-${target.label}-${scheme}`, { path: file, contentType: 'application/json' });
        const serious = results.violations
          .filter((v) => v.impact === 'serious' || v.impact === 'critical')
          .map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.map((n) => `${n.target.join(' ')} — ${n.failureSummary?.split('\n').slice(1).join(' ').trim()}`) }));
        expect(serious, `${target.label} (${scheme})`).toEqual([]);
      });
    }
  }
});

// ---------- T-12: 404 page (AC-17, FR-12) ----------

test.describe('T-12 404 page', () => {
  test('T-12 [AC-17, FR-12] unknown URL returns 404 with a three-language page and three home links', async ({ page }) => {
    const failed = [];
    page.on('response', (r) => {
      if (r.status() >= 400 && !r.url().includes('/no/such/page')) failed.push(`${r.status()} ${r.url()}`);
    });
    const response = await page.goto('/no/such/page.html');
    expect(response.status()).toBe(404);
    expect(failed, 'root-relative assets load from a nested path').toEqual([]);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('404');
    const main = page.getByRole('main');
    for (const lang of LANGS) {
      const nf = T[lang].pages.notFound;
      const block = main.locator(`section[lang="${lang}"]`);
      await expect(block.getByRole('heading', { level: 2 })).toHaveText(nf.heading);
      await expect(block.getByText(nf.text, { exact: true })).toBeVisible();
      const home = block.getByRole('link', { name: nf.back, exact: true });
      await expect(home).toBeVisible();
      await expect(home).toHaveAttribute('href', `/${lang}/index.html`);
    }
    await expect(main.getByRole('link')).toHaveCount(LANGS.length);

    // Each link leads to a working home page.
    await main.locator('section[lang="ru"]').getByRole('link').click();
    await expect(page).toHaveURL(/\/ru\/index\.html$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  });

  test('T-12 [AC-17, FR-12] 404 status for unknown files inside language folders', async ({ request }) => {
    for (const url of ['/kk/missing.html', '/en/projects.htm', '/assets/missing.css']) {
      const r = await request.get(url);
      expect(r.status(), url).toBe(404);
      expect(await r.text()).toContain(T.en.pages.notFound.heading);
    }
  });
});

// ---------- T-14: theme (AC-22, FR-13, NFR-03) ----------

test.describe('T-14 theme', () => {
  test('T-14 [AC-22, FR-13] dark is the default, whatever the OS prefers', async ({ page }) => {
    for (const scheme of ['light', 'dark', 'no-preference']) {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(urlOf('en', 'home'));
      await expect(page.locator('html'), `OS ${scheme}`).not.toHaveAttribute('data-theme', /.*/);
      expect(await backgroundLuminance(page), `OS ${scheme}: dark background`).toBeLessThan(0.1);
    }
  });

  for (const lang of LANGS) {
    test(`T-14 [AC-22, FR-13] ${lang}: theme toggle switches and the choice persists across a reload`, async ({ page }) => {
      const t = T[lang].ui;
      // A light OS must not matter: the page starts dark and offers the light theme.
      await page.emulateMedia({ colorScheme: 'light' });
      await page.goto(urlOf(lang, 'plans'));
      expect(await backgroundLuminance(page)).toBeLessThan(0.1);
      await openMenuIfCollapsed(page, lang);
      const toLight = page.getByRole('button', { name: t.themeToLight, exact: true });
      await expect(toLight).toBeVisible();
      await toLight.click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
      expect(await backgroundLuminance(page)).toBeGreaterThan(0.8);
      await expect(page.getByRole('button', { name: t.themeToDark, exact: true })).toBeVisible();

      await page.reload();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
      expect(await backgroundLuminance(page)).toBeGreaterThan(0.8);
      expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe('light');

      // And back to dark, persisted on another page.
      await openMenuIfCollapsed(page, lang);
      await page.getByRole('button', { name: t.themeToDark, exact: true }).click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe('dark');
      await page.goto(urlOf(lang, 'contact'));
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      expect(await backgroundLuminance(page)).toBeLessThan(0.1);
    });
  }
});

// ---------- T-15: cross-engine smoke test (NFR-09, AC-23 locally) ----------

test.describe('T-15 smoke', () => {
  test('T-15 [NFR-09, AC-23, NFR-05] every page returns 200, all assets load, no console/CSP errors, Kazakh letters use the site font', async ({ page }) => {
    const problems = [];
    page.on('console', (m) => {
      if (m.type() === 'error') problems.push(`console: ${m.text()}`);
    });
    page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
    page.on('requestfailed', (r) => {
      // Moving to the next page cancels lazily loaded fonts in WebKit; real failures still show as HTTP status.
      const reason = r.failure()?.errorText || '';
      if (!/cancel|abort/i.test(reason)) problems.push(`failed: ${r.url()} ${reason}`);
    });
    page.on('response', (r) => {
      if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`);
    });
    for (const lang of LANGS) {
      for (const id of PAGES) {
        const response = await page.goto(urlOf(lang, id));
        expect(response.status(), `${lang}/${id}`).toBe(200);
        expect(response.headers()['content-security-policy']).toContain("default-src 'self'");
        await page.evaluate(() => document.fonts.ready);
      }
    }
    await page.goto(urlOf('kk', 'home'));
    const glyphs = await page.evaluate(async () => {
      await document.fonts.ready;
      const letters = 'әғқңөұүһі ӘҒҚҢӨҰҮҺІ';
      await Promise.all([document.fonts.load(`16px "Golos Text"`, letters), document.fonts.load(`16px "Fira Code"`, letters)]);
      return {
        sans: document.fonts.check(`16px "Golos Text"`, letters),
        mono: document.fonts.check(`16px "Fira Code"`, letters),
        loaded: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family),
      };
    });
    expect(glyphs.sans && glyphs.mono, `Kazakh letters in site fonts: ${JSON.stringify(glyphs)}`).toBe(true);
    expect(problems).toEqual([]);
  });
});

// ---------- T-17: layout stability under mobile throttling (NFR-06, AC-20; regression test for D-02) ----------

const CLS_PAGES = [
  ['kk', 'home'],
  ['ru', 'contact'],
  ['en', 'projects'],
];

test.describe('T-17 layout shift', () => {
  for (const [lang, id] of CLS_PAGES) {
    test(`T-17 [NFR-06, AC-20] ${lang}/${id}: CLS < 0.01 on first load (412×823, 150 ms, 1.6 Mbps, 4× CPU)`, async ({ browser }, testInfo) => {
      test.skip(testInfo.project.name !== 'chromium', 'CDP network/CPU throttling and the layout-shift API are Chromium-only');
      const context = await browser.newContext({ viewport: { width: 412, height: 823 }, deviceScaleFactor: 2 });
      try {
        const page = await context.newPage();
        const cdp = await context.newCDPSession(page);
        await cdp.send('Network.enable');
        await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
        await page.addInitScript(() => {
          window.__shifts = [];
          new PerformanceObserver((list) => {
            for (const e of list.getEntries()) {
              if (e.hadRecentInput) continue;
              const nodes = e.sources.map((s) => (s.node ? (s.node.nodeType === 3 ? s.node.parentElement : s.node) : null))
                .map((n) => (n ? `${n.tagName.toLowerCase()}${n.className ? `.${String(n.className).trim().replace(/\s+/g, '.')}` : ''}` : '(removed)'));
              window.__shifts.push({ t: Math.round(e.startTime), value: e.value, nodes });
            }
          }).observe({ type: 'layout-shift', buffered: true });
        });
        await page.goto(urlOf(lang, id), { waitUntil: 'networkidle' });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(1000);
        const shifts = await page.evaluate(() => window.__shifts);
        const cls = shifts.reduce((sum, s) => sum + s.value, 0);
        expect(cls, `${lang}/${id}: CLS ${cls.toFixed(4)}; shifts ${JSON.stringify(shifts)}`).toBeLessThan(0.01);
      } finally {
        await context.close();
      }
    });
  }
});
