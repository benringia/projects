class SafeHtml {
  constructor(markup) {
    this.markup = markup;
  }

  toString() {
    return this.markup;
  }
}

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (char) => ESCAPES[char]);

export const raw = (markup) => new SafeHtml(markup);

const render = (value) => {
  if (value === null || value === undefined || value === false) return '';
  if (value instanceof SafeHtml) return value.markup;
  if (Array.isArray(value)) return value.map(render).join('');
  return escapeHtml(value);
};

export const html = (strings, ...values) =>
  new SafeHtml(strings.reduce((markup, part, i) => markup + part + (i < values.length ? render(values[i]) : ''), ''));

const SCHEME = /^[a-z][a-z0-9+.-]*:/i;
const ALLOWED_SCHEMES = ['https:', 'mailto:'];

export const safeUrl = (url) => {
  const shown = typeof url === 'string' && /^mailto:/i.test(url) ? 'mailto:(hidden)' : url;
  const unsafe = () => new Error(`Unsafe URL: ${JSON.stringify(shown)}`);
  if (typeof url !== 'string' || url === '' || url.startsWith('//')) throw unsafe();
  if (/[\u0000- \\]/.test(url)) throw unsafe();
  const scheme = url.match(SCHEME)?.[0].toLowerCase();
  if (scheme && !ALLOWED_SCHEMES.includes(scheme)) throw unsafe();
  return url;
};
