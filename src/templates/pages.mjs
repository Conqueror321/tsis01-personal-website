// One render function per page. Each turns content into semantic HTML and wraps it with the layout.
// No visible text lives here: everything comes from content/*.json (AGENTS.md).
import { html, raw, jsonForScript } from './html.mjs';
import { page, externalLink, problemKey, barePrompt } from './layout.mjs';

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

// Marks drawn inline: ✓, → and friends are not in the Fira Code subsets. Decorative, hidden from assistive tech.
const CHECK = raw('<svg class="icon icon--check" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M2.5 8.5l3.5 3.5 7.5-8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>');
const CLOCK = raw('<svg class="icon icon--clock" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><circle cx="8" cy="8" r="5.75" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 4.75V8l2.25 1.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>');
const UPLOAD = raw('<svg class="icon icon--upload" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M8 10.5V2.75M4.75 6L8 2.75 11.25 6M2.75 13.25h10.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>');
const ARROW = raw('<svg class="icon icon--arrow" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>');

/** Each page is a problem of the contest; its verdict says how far it has come. */
const VERDICTS = { education: 'accepted', projects: 'accepted', activities: 'accepted', plans: 'running', contact: 'submit' };

function verdictLabel(ui, kind) {
  return { accepted: ui.verdictAccepted, running: ui.verdictRunning, submit: ui.verdictSubmit }[kind];
}

/** The verdict as a small inline label; "Submit" is a link (to the contact page or to its form). */
function verdict(ui, kind, className, submitHref) {
  const label = verdictLabel(ui, kind);
  if (kind === 'submit') return html`<a class="${className} ${className}--submit" href="${submitHref}">${UPLOAD}${label}</a>`;
  return html`<span class="${className} ${className}--${kind}">${kind === 'accepted' ? CHECK : CLOCK}${label}</span>`;
}

/** Problem statement header: "A. Education" (the letter is CSS-generated from data-problem) + verdict chip. */
function pageHeader(ctx, p) {
  const { shared, t, pageId } = ctx;
  const kind = VERDICTS[pageId];
  return html`<div class="statement">
<div class="statement__head">
<h1 class="page-title" data-problem="${problemKey(shared, pageId)}">${p.heading}</h1>
${kind ? html`<p class="statement__verdict">${verdict(t.ui, kind, 'chip', '#form-title')}</p>` : ''}
</div>
${p.intro ? html`<p class="lede">${p.intro}</p>` : ''}
</div>`;
}

function bulletList(points) {
  return html`<ul class="entry__points">${points.map((point) => html`<li>${point}</li>`)}</ul>`;
}

function stackLine(label, stack) {
  if (!stack) throw new Error(`Missing shared.stacks entry for label "${label}"`);
  return html`<div class="entry__stack"><p class="entry__label">${label}</p><ul class="tags">${stack.map((item) => html`<li>${item}</li>`)}</ul></div>`;
}

/** Submission panel header: name, then role or kind, then period and place. */
function entryHead(id, name, parts) {
  return html`<header class="entry__head">
<h3 id="entry-${id}">${name}</h3>
${meta(parts)}
</header>`;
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
  // Standings: one row per page after Home, lettered A, B, C… like contest problems.
  const rows = shared.pages.slice(1).map((id) => {
    const kind = VERDICTS[id];
    const judged = kind !== 'submit';
    return html`<tr>
<td class="standings__key">${problemKey(shared, id)}</td>
<th class="standings__problem" scope="row"><a href="${shared.files[id]}">${t.nav[id]}</a></th>
<td class="standings__verdict"${judged ? html` data-testing="${t.ui.verdictTesting}"` : ''}>${verdict(t.ui, kind, 'verdict', shared.files.contact)}</td>
<td class="standings__details">${p.details[id]}</td>
</tr>`;
  });
  const body = html`<div class="hero">
<h1 class="hero__name">${p.heading}</h1>
<p class="role">${p.role}</p>
<p class="rating"><span class="rating__value">${p.rating}</span> <span class="badge">${p.badge}</span></p>
<p class="lede">${p.summary}</p>
</div>
<section class="section" aria-labelledby="standings-title">
<h2 id="standings-title">${p.standingsHeading}</h2>
<table class="standings">
<caption>${p.standingsCaption}</caption>
<thead>
<tr><th class="standings__key" scope="col">#</th><th scope="col">${p.colProblem}</th><th scope="col">${p.colVerdict}</th><th class="standings__details" scope="col">${p.colDetails}</th></tr>
</thead>
<tbody>
${rows}
</tbody>
</table>
</section>
<section class="section" aria-labelledby="specimen-title">
<h2 id="specimen-title">${p.specimenHeading}</h2>
<figure class="testcase">
<p class="testcase__title">${p.testLabel}</p>
<div class="testcase__block">
<p class="testcase__label">${p.inputLabel}</p>
<p class="specimen__text">${tokens.map((tok, i) => (i ? html` ${tok}` : tok))}</p>
</div>
<div class="testcase__block">
<p class="testcase__label">${p.outputLabel}</p>
<p class="testcase__output">${ARROW}<code>${shared.specimenOutput}</code></p>
</div>
<ul class="legend">${legend}</ul>
<figcaption class="specimen__caption">${p.specimenCaption}</figcaption>
</figure>
</section>
<section class="section" aria-labelledby="now-title">
<h2 id="now-title">${p.nowHeading}</h2>
${facts(p.now.map((row) => [row.label, row.text]), 'facts facts--now')}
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
  const body = html`${pageHeader(ctx, p)}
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
${entryHead(job.id, job.org, [job.role, job.period, job.place])}
<div class="entry__body">
${bulletList(job.points)}
${stackLine(p.stackLabel, shared.stacks[job.id])}
</div>
</article>`,
  );
  const projectEntries = p.projects.map(
    (proj) => html`<article class="entry" aria-labelledby="entry-${proj.id}">
${entryHead(proj.id, proj.name, [proj.kind])}
<div class="entry__body">
${bulletList(proj.points)}
${stackLine(p.stackLabel, shared.stacks[proj.id])}
${proj.id === 'site' ? html`<p class="entry__link">${externalLink(shared.links.repository, proj.linkText, t.ui)}</p>` : ''}
</div>
</article>`,
  );
  const skills = Object.entries(p.skills).map(([key, label]) => {
    const list = shared.skills[key];
    if (!list) throw new Error(`Missing shared.skills.${key}`);
    return [label, list.join(', ')];
  });
  const body = html`${pageHeader(ctx, p)}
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
  const body = html`${pageHeader(ctx, p)}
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
  const body = html`${pageHeader(ctx, p)}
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
  const body = html`${pageHeader(ctx, p)}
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
  return html`${barePrompt()}
<h1 class="display">${heading}</h1>
<p class="bare__prompt">${prompts}</p>
<ul class="bare__choices">${items}</ul>`;
}

export const pages = { home, education, projects, activities, plans, contact };
