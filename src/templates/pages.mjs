// One render function per page. Each turns content into semantic HTML and wraps it with the layout.
// No visible text lives here: everything comes from content/*.json (AGENTS.md).
import { html, raw, jsonForScript } from './html.mjs';
import { page, externalLink } from './layout.mjs';

// The `lang` attribute for each specimen script; Latin-script Kazakh is still Kazakh.
const SCRIPT_LANG = { kk: 'kk', ru: 'ru', en: 'en', lat: 'kk' };

/** A label/value definition list with hairline rules. */
function facts(rows, className = 'facts') {
  return html`<dl class="${className}">
${rows.map(([dt, dd]) => html`<div class="facts__row"><dt>${dt}</dt><dd>${dd}</dd></div>\n`)}</dl>`;
}

/** First part on its own line (role or degree), the rest joined with commas below it. */
function meta(parts) {
  const [first, ...rest] = parts.filter(Boolean);
  return html`<p class="entry__meta"><span class="entry__primary">${first}</span>${
    rest.length ? html`<span class="entry__secondary">${rest.join(', ')}</span>` : ''
  }</p>`;
}

function pageHeader(p) {
  return html`<h1 class="page-title">${p.heading}</h1>
${p.intro ? html`<p class="lede">${p.intro}</p>` : ''}`;
}

function bulletList(points) {
  return html`<ul class="entry__points">${points.map((point) => html`<li>${point}</li>`)}</ul>`;
}

function stackLine(label, stack) {
  if (!stack) throw new Error(`Missing shared.stacks entry for label "${label}"`);
  return html`<p class="entry__stack"><span class="entry__label">${label}:</span> ${stack.join(', ')}</p>`;
}

/** Last four-digit year in a period string, used as the timeline's date label. */
function yearOf(text) {
  const years = String(text).match(/\d{4}/g);
  return years ? years[years.length - 1] : null;
}

/** "https://www.linkedin.com/in/x" → "linkedin.com/in/x" (language-neutral display text). */
function displayUrl(url) {
  return url.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '');
}

export function home(ctx) {
  const { t, shared } = ctx;
  const p = t.pages.home;
  const tokens = shared.specimen.map(
    (tok) => html`<span class="tok tok--${tok.script}" lang="${SCRIPT_LANG[tok.script]}">${tok.text}</span>`,
  );
  const legend = Object.entries(p.specimenLegend).map(
    ([script, label]) =>
      html`<li class="legend__item legend__item--${script}"><span class="legend__sample" aria-hidden="true"></span>${label}</li>`,
  );
  const body = html`<div class="intro">
<h1 class="display">${p.heading}</h1>
<p class="role">${p.role}</p>
<p class="lede">${p.summary}</p>
</div>
<section class="section" aria-labelledby="specimen-title">
<h2 id="specimen-title">${p.specimenHeading}</h2>
<figure class="specimen">
<p class="specimen__text">${tokens.map((tok, i) => (i ? html` ${tok}` : tok))}</p>
<ul class="legend">${legend}</ul>
<figcaption class="specimen__caption">${p.specimenCaption}</figcaption>
</figure>
</section>
<section class="section" aria-labelledby="now-title">
<h2 id="now-title">${p.nowHeading}</h2>
${facts(p.now.map((row) => [row.label, row.text]))}
</section>
<p class="actions">
<a class="button button--primary" href="${shared.files.projects}">${p.ctaProjects}</a>
<a class="button button--secondary" href="${shared.files.contact}">${p.ctaContact}</a>
</p>`;
  return page(ctx, body);
}

export function education(ctx) {
  const p = ctx.t.pages.education;
  const institutions = [p.kbtu, p.school].map((inst) => {
    const year = yearOf(inst.period);
    return html`<li class="timeline__item">
${year ? html`<p class="timeline__when" aria-hidden="true">${year}</p>` : ''}
<div class="timeline__body">
<h3>${inst.name}</h3>
${meta([inst.degree, inst.place, inst.period])}
<p>${inst.text}</p>
</div>
</li>`;
  });
  const body = html`${pageHeader(p)}
<section class="section" aria-labelledby="path-title">
<h2 id="path-title">${p.timelineHeading}</h2>
<ol class="timeline">
${institutions}
</ol>
</section>
<section class="section" aria-labelledby="subjects-title">
<h2 id="subjects-title">${p.subjectsHeading}</h2>
<p>${p.subjectsIntro}</p>
${facts(p.subjects.map((s) => [s.name, s.text]), 'facts facts--wide')}
</section>
<section class="section" aria-labelledby="current-title">
<h2 id="current-title">${p.currentHeading}</h2>
<p>${p.current}</p>
</section>`;
  return page(ctx, body);
}

export function projects(ctx) {
  const { t, shared } = ctx;
  const p = t.pages.projects;
  const experience = p.experience.map(
    (job) => html`<article class="entry" aria-labelledby="entry-${job.id}">
<h3 id="entry-${job.id}">${job.org}</h3>
${meta([job.role, job.period, job.place])}
${bulletList(job.points)}
${stackLine(p.stackLabel, shared.stacks[job.id])}
</article>`,
  );
  const projectEntries = p.projects.map(
    (proj) => html`<article class="entry" aria-labelledby="entry-${proj.id}">
<h3 id="entry-${proj.id}">${proj.name}</h3>
${meta([proj.kind])}
${bulletList(proj.points)}
${stackLine(p.stackLabel, shared.stacks[proj.id])}
${proj.id === 'site' ? html`<p class="entry__link">${externalLink(shared.links.repository, proj.linkText, t.ui)}</p>` : ''}
</article>`,
  );
  const skills = Object.entries(p.skills).map(([key, label]) => {
    const list = shared.skills[key];
    if (!list) throw new Error(`Missing shared.skills.${key}`);
    return [label, list.join(', ')];
  });
  const body = html`${pageHeader(p)}
<section class="section" aria-labelledby="experience-title">
<h2 id="experience-title">${p.experienceHeading}</h2>
${experience}
</section>
<section class="section" aria-labelledby="projects-title">
<h2 id="projects-title">${p.projectsHeading}</h2>
${projectEntries}
</section>
<section class="section" aria-labelledby="skills-title">
<h2 id="skills-title">${p.skillsHeading}</h2>
${facts(skills)}
</section>`;
  return page(ctx, body);
}

export function activities(ctx) {
  const p = ctx.t.pages.activities;
  const group = (id, heading, items) => html`<section class="section" aria-labelledby="${id}-title">
<h2 id="${id}-title">${heading}</h2>
${facts(items.map((item) => [item.title, item.detail]))}
</section>`;
  const body = html`${pageHeader(p)}
${group('achievements', p.achievementsHeading, p.achievements)}
${group('extra', p.extraHeading, p.extra)}
${group('hobbies', p.hobbiesHeading, p.hobbies)}`;
  return page(ctx, body);
}

export function plans(ctx) {
  const p = ctx.t.pages.plans;
  const steps = p.steps.map(
    (step) => html`<li class="timeline__item">
<p class="timeline__when">${step.when}</p>
<div class="timeline__body">
<h2>${step.title}</h2>
<p>${step.text}</p>
</div>
</li>`,
  );
  const body = html`${pageHeader(p)}
<ol class="timeline timeline--plans">
${steps}
</ol>`;
  return page(ctx, body);
}

function field({ id, label, control }) {
  return html`<div class="field">
<label for="cf-${id}">${label}</label>
${control}
<p class="field__error" id="cf-${id}-error"></p>
</div>`;
}

export function contact(ctx) {
  const { t, shared } = ctx;
  const p = t.pages.contact;
  const { email } = shared.links;
  const i18n = { errors: p.errors, subjectPrefix: p.subjectPrefix, success: p.success };
  const body = html`${pageHeader(p)}
<section class="section" aria-labelledby="links-title">
<h2 id="links-title">${p.linksHeading}</h2>
${facts([
  [p.emailLabel, html`<span class="email" data-user="${email.user}" data-domain="${email.domain}">${p.emailFallback}</span>`],
  [p.githubLabel, externalLink(shared.links.github, displayUrl(shared.links.github), t.ui)],
  [p.linkedinLabel, externalLink(shared.links.linkedin, displayUrl(shared.links.linkedin), t.ui)],
])}
</section>
<section class="section contact-form-block" aria-labelledby="form-title">
<h2 id="form-title">${p.formHeading}</h2>
<p>${p.formIntro}</p>
<form class="contact-form" id="contact-form" method="post" novalidate>
<div class="form-summary" id="form-summary" role="alert" tabindex="-1"></div>
${field({
  id: 'name',
  label: p.fields.name,
  control: html`<input id="cf-name" name="name" type="text" autocomplete="name" maxlength="80" required aria-describedby="cf-name-error">`,
})}
${field({
  id: 'email',
  label: p.fields.email,
  control: html`<input id="cf-email" name="email" type="email" autocomplete="email" maxlength="254" spellcheck="false" autocapitalize="off" required aria-describedby="cf-email-error">`,
})}
${field({
  id: 'message',
  label: p.fields.message,
  control: html`<textarea id="cf-message" name="message" rows="7" maxlength="2000" required aria-describedby="cf-message-error"></textarea>`,
})}
<button class="button button--primary" type="submit">${p.submit}</button>
<p class="form-status" id="form-status" role="status"></p>
</form>
<script type="application/json" id="contact-i18n">${jsonForScript(i18n)}</script>
</section>
<section class="section" id="privacy" aria-labelledby="privacy-title">
<h2 id="privacy-title">${p.privacyHeading}</h2>
<ul class="plain-list">${p.privacy.map((item) => html`<li>${item}</li>`)}</ul>
</section>`;
  return page({ ...ctx, scripts: ['contact.js'] }, body);
}

/** One language block of the 404 page; `homeHref` is root-relative because 404.html is served at any path. */
export function notFound(t, lang, homeHref) {
  const p = t.pages.notFound;
  return html`<section class="bare__block" lang="${lang}" aria-labelledby="nf-${lang}">
<h2 id="nf-${lang}">${p.heading}</h2>
<p>${p.text}</p>
<p><a class="button button--secondary" href="${homeHref}" hreflang="${lang}" data-save-lang="${lang}">${p.back}</a></p>
</section>`;
}

/** The root language chooser: three plain links, one per language, each in its own language. */
export function rootChooser(all, shared) {
  const items = shared.languages.map(
    (l) => html`<li><a class="button button--secondary" href="${l.code}/${shared.files.home}" hreflang="${l.code}" lang="${l.code}" data-save-lang="${l.code}">${l.name}</a></li>`,
  );
  const prompts = shared.languages.map(
    (l, i) => html`${i ? raw(' <span aria-hidden="true">·</span> ') : ''}<span lang="${l.code}">${all[l.code].ui.chooseLanguage}</span>`,
  );
  // The name in each distinct spelling (Cyrillic, Latin), tagged with the first language that uses it.
  const names = new Map();
  for (const l of shared.languages) {
    const name = all[l.code].meta.siteName;
    if (!names.has(name)) names.set(name, l.code);
  }
  const heading = [...names].map(
    ([name, code], i) => html`${i ? ' ' : ''}<span class="${i ? 'bare__alt' : 'bare__name'}" lang="${code}">${name}</span>`,
  );
  return html`<h1 class="display">${heading}</h1>
<p class="bare__prompt">${prompts}</p>
<ul class="bare__choices">${items}</ul>`;
}

export const pages = { home, education, projects, activities, plans, contact };
