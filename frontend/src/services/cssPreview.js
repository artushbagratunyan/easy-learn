import { cssProfile } from './cssIR.js';
const verified = new WeakSet(), pending = new Map();
const escape = value => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function verifyCssProfile(id, version) {
  const p = cssProfile(id, version);
  if (!p) return Promise.resolve(false);
  if (!pending.has(p)) pending.set(p, (async () => {
    try {
      if (!globalThis.crypto?.subtle) return false;
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(p.preview.stylesheet_css));
      const hash = btoa(String.fromCharCode(...new Uint8Array(digest)));
      if (hash !== p.preview.stylesheet_sha256_base64 || !p.preview.csp.includes(`'sha256-${hash}'`)) return false;
      verified.add(p); return true;
    } catch { return false; }
  })());
  return pending.get(p);
}

export function cssPreviewDocument(id, version, ir, theme) {
  const p = cssProfile(id, version);
  if (!p || !verified.has(p) || !ir || !['light', 'dark'].includes(theme) || Object.keys(ir).sort().join(',') !== 'base,media') return null;
  const attrs = [];
  function slots(data, domains, prefix) {
    if (!data || typeof data !== 'object' || Object.keys(data).sort().join(',') !== Object.keys(domains).sort().join(',')) return false;
    for (const [property, domain] of Object.entries(domains)) {
      if (!domain.canonical_values.includes(data[property])) return false;
      const name = prefix + property;
      const maps = prefix === 'data-v-' ? p.preview.state_attributes : p.preview.media_state_attributes;
      const index = Object.keys(maps[name]).find(key => maps[name][key] === data[property]);
      if (index === undefined || !/^[0-9]+$/.test(index)) return false;
      attrs.push(`${name}="${index}"`);
    }
    return true;
  }
  if (!slots(ir.base, p.grammar.base_properties, 'data-v-')) return null;
  if (id === 'css-07') {
    if (!ir.media || Object.keys(ir.media).sort().join(',') !== 'condition,declarations' ||
        ir.media.condition !== 'max-width:600px' || !slots(ir.media.declarations, p.grammar.media_properties, 'data-m-')) return null;
  } else if (ir.media !== null) return null;
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${escape(p.preview.csp)}"><style>${p.preview.stylesheet_css}</style></head><body><div class="css-preview-root" data-theme="${theme}" ${attrs.join(' ')}>${p.html}</div></body></html>`;
}
