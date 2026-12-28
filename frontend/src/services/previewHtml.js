const CSP = "default-src 'none'; script-src 'none'; style-src 'none'; img-src 'none'; font-src 'none'; connect-src 'none'; media-src 'none'; object-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'; navigate-to 'none'";
import { documentBodyPreview } from './htmlDocumentPreview.js';
const PROFILES = {
  grouping: new Set(['div', 'h2', 'p']),
  landmarks: new Set(['header', 'main', 'footer', 'h1', 'h2', 'p', 'ul', 'li']),
  first_words: new Set(["p", "div"]),
  headings: new Set(["h1", "h2", "p"]),
  lists: new Set(["h1", "h2", "p", "ul", "ol", "li"]),
  // Active learner a/img are never emitted. The fixed schematic is outside this iframe.
  media_links: new Set(['h1', 'p']),
};
const escapeText = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// This scanner never creates DOM nodes from source. Only exact, attribute-free
// allowlisted tags can enter srcdoc; every other source token becomes text.
export function previewDocument(source, profile) {
  if (profile === 'island_document_v1') {
    const body = documentBodyPreview(source);
    return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${CSP}"></head><body>${body}</body></html>`;
  }
  const allowed = PROFILES[profile] || new Set();
  const tokens = source.match(/<!--[\s\S]*?-->|<[^>]*>|[^<]+|</g) || [];
  let body = "";
  let inHead = false;
  let inBody = !/<body(?:\s|>)/i.test(source);
  for (const token of tokens) {
    if (/^<!--/.test(token) || /^<!doctype\b/i.test(token)) continue;
    if (/^<head(?:\s|>)/i.test(token)) { inHead = true; continue; }
    if (/^<\/head\s*>/i.test(token)) { inHead = false; continue; }
    if (/^<body(?:\s|>)/i.test(token)) { inBody = true; continue; }
    if (/^<\/body\s*>/i.test(token)) { inBody = false; continue; }
    if (inHead || !inBody || /^<\/?html(?:\s|>)/i.test(token)) continue;
    const match = /^<(\/)?([a-z][a-z0-9]*)\s*>$/i.exec(token);
    if (match && allowed.has(match[2].toLowerCase())) body += `<${match[1] || ""}${match[2].toLowerCase()}>`;
    else if (!token.startsWith("<")) body += escapeText(token);
  }
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${CSP}"></head><body>${body}</body></html>`;
}
