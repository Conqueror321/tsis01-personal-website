// HTML escaping helpers. Every piece of content reaches the page through `html` or `esc`,
// so text from content/*.json can never inject markup (AGENTS.md, "Escape everything").

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape a value for use in HTML text or in a double-quoted attribute. */
export function esc(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"']/g, (ch) => ENTITIES[ch]);
}

/** Markup that is already safe and must not be escaped again. */
export class SafeHtml {
  constructor(value) {
    this.value = value;
  }
  toString() {
    return this.value;
  }
}

/** Mark a trusted string (never content) as safe HTML. */
export function raw(value) {
  return new SafeHtml(String(value));
}

function renderValue(value, index) {
  if (value instanceof SafeHtml) return value.value;
  if (Array.isArray(value)) return value.map((v) => renderValue(v, index)).join('');
  // `false` and `null` allow conditional parts: ${cond && html`…`}
  if (value === false || value === null) return '';
  if (value === undefined) {
    throw new Error(`html: interpolation #${index} is undefined (missing content key?)`);
  }
  if (typeof value === 'object') {
    throw new Error(`html: interpolation #${index} is a plain object, not text or html`);
  }
  return esc(value);
}

/**
 * Tagged template: interpolations are escaped by default, arrays are joined,
 * nested `html` results (SafeHtml) are inserted as they are.
 */
export function html(strings, ...values) {
  let out = strings[0];
  for (let i = 0; i < values.length; i += 1) {
    out += renderValue(values[i], i) + strings[i + 1];
  }
  return new SafeHtml(out);
}

/** JSON for a <script type="application/json"> block: no "<", ">" or "&" can end the element. */
export function jsonForScript(data) {
  const LS = String.fromCharCode(0x2028);
  const PS = String.fromCharCode(0x2029);
  return raw(
    JSON.stringify(data)
      .replace(/</g, '\\u003c')
      .replace(/>/g, '\\u003e')
      .replace(/&/g, '\\u0026')
      .split(LS)
      .join('\\u2028')
      .split(PS)
      .join('\\u2029'),
  );
}
