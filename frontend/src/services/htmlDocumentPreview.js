import entities from './html04Entities.json' with { type: 'json' };
import { HTML04_ASSET } from './html04Preview.js';

const attrsFor = { html: ['lang'], head: [], meta: ['charset'], title: [], body: [],
  header: [], main: [], footer: [], h1: [], h2: [], p: [], ul: [], li: [], div: [],
  a: ['href'], img: ['src', 'alt'] };
const parents = { html: ['head', 'body'], head: ['meta', 'title'], body: ['header', 'main', 'footer'],
  header: ['h1'], main: ['h2', 'p', 'ul', 'div', 'a', 'img'], footer: ['p'], ul: ['li'], div: ['h2', 'p'] };
const normalize = value => value.normalize('NFC').replace(/[\s\u0085]+/gu, ' ').trim();
const escape = value => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function decode(raw) {
  let valid = true;
  const result = raw.replace(/&([^;&\s]+);/gu, (whole, name) => {
    if (Object.hasOwn(entities, name)) return entities[name];
    if (/^#(?:\d+|x[\da-f]+)$/i.test(name)) {
      const n = name[1].toLowerCase() === 'x' ? parseInt(name.slice(2), 16) : Number(name.slice(1));
      if (Number.isInteger(n) && n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) &&
          !(n >= 0x7f && n <= 0x9f) && !(n >= 0xfdd0 && n <= 0xfdef) && (n & 0xffff) < 0xfffe &&
          (n >= 32 || [9, 10, 13].includes(n))) return String.fromCodePoint(n);
    }
    valid = false; return whole;
  });
  return valid && !result.includes('&') ? result : null;
}

// Bounded data tokenizer. No DOMParser, innerHTML or learner-controlled URL sinks.
export function documentPreviewModel(source) {
  if (typeof source !== 'string' || new TextEncoder().encode(source).length > 32768 ||
      /[\u0000-\u0008\u000b\u000e-\u001f\u007f]/u.test(source)) return null;
  const roots = [], stack = [];
  let pos = 0, count = 0, doctype = false, closed = false;
  const append = node => (stack.length ? stack.at(-1).children : roots).push(node);
  while (pos < source.length) {
    if (source.startsWith('<!--', pos)) {
      const end = source.indexOf('-->', pos + 4);
      if (end < 0 || source.slice(pos + 4, end).includes('--')) return null;
      pos = end + 3; continue;
    }
    const type = /^<!doctype[\t\n\f\r ]+html[\t\n\f\r ]*>/i.exec(source.slice(pos));
    if (type) {
      if (doctype || roots.length) return null;
      doctype = true; pos += type[0].length; continue;
    }
    if (source[pos] !== '<') {
      const end = source.indexOf('<', pos);
      const value = decode(source.slice(pos, end < 0 ? source.length : end));
      if (value === null) return null;
      if (stack.length && !Object.hasOwn(parents, stack.at(-1).tag)) append(value);
      else if (value.trim()) return null;
      pos = end < 0 ? source.length : end; continue;
    }
    const close = /^<\/([a-z][a-z0-9]*)[\t\n\f\r ]*>/i.exec(source.slice(pos));
    if (close) {
      if (!stack.length || stack.pop().tag !== close[1].toLowerCase()) return null;
      if (!stack.length) closed = true;
      pos += close[0].length; continue;
    }
    const open = /^<([a-z][a-z0-9]*)/i.exec(source.slice(pos));
    if (!open || !doctype || closed) return null;
    const tag = open[1].toLowerCase();
    if (!Object.hasOwn(attrsFor, tag) || ++count > 128 || stack.length >= 8 ||
        (!stack.length ? tag !== 'html' || roots.length : !parents[stack.at(-1).tag]?.includes(tag))) return null;
    pos += open[0].length;
    const attrs = Object.create(null);
    let ended = false;
    while (pos < source.length) {
      const ws = /^[\t\n\f\r ]*/.exec(source.slice(pos))[0]; pos += ws.length;
      if (source[pos] === '>') { pos++; ended = true; break; }
      if (source.startsWith('/>', pos)) {
        if (!['meta', 'img'].includes(tag)) return null;
        pos += 2; ended = true; break;
      }
      if (!ws) return null;
      const attr = /^([a-z][a-z0-9-]*)[\t\n\f\r ]*=[\t\n\f\r ]*/i.exec(source.slice(pos));
      if (!attr) return null;
      const name = attr[1].toLowerCase();
      if (!attrsFor[tag].includes(name) || Object.hasOwn(attrs, name)) return null;
      pos += attr[0].length;
      const quote = source[pos]; let raw;
      if (quote === '"' || quote === "'") {
        const end = source.indexOf(quote, ++pos);
        if (end < 0 || source.slice(pos, end).includes('<')) return null;
        raw = source.slice(pos, end); pos = end + 1;
      } else {
        const value = /^[^\t\n\f\r "'`=<>]+/.exec(source.slice(pos));
        if (!value) return null;
        raw = value[0]; pos += raw.length;
      }
      attrs[name] = decode(raw);
      if (attrs[name] === null) return null;
    }
    if (!ended) return null;
    const node = { tag, attrs, children: [] }; append(node);
    if (!['meta', 'img'].includes(tag)) stack.push(node);
  }
  if (stack.length || !closed || roots.length !== 1) return null;
  const root = roots[0], [head, body] = root.children;
  if (root.attrs.lang !== 'ru' || root.children.length !== 2 || head?.tag !== 'head' || body?.tag !== 'body' ||
      head.children.length !== 2 || head.children[0].tag !== 'meta' || head.children[1].tag !== 'title' ||
      head.children[0].attrs.charset?.toLowerCase() !== 'utf-8') return null;
  const mains = body.children.filter(node => node.tag === 'main');
  const links = mains.flatMap(node => node.children.filter(child => child.tag === 'a'));
  const images = mains.flatMap(node => node.children.filter(child => child.tag === 'img'));
  const media = mains.length === 1 && links.length === 1 && images.length === 1 &&
    links[0].attrs.href === HTML04_ASSET.href && normalize(links[0].children.join('')) === HTML04_ASSET.link &&
    images[0].attrs.src === HTML04_ASSET.src && normalize(images[0].attrs.alt || '') === HTML04_ASSET.alt;
  return { body: body.children, title: head.children[1].children.join(''), media: media ? HTML04_ASSET : null };
}

export function documentBodyPreview(source) {
  const model = documentPreviewModel(source);
  if (!model) return '<p>Ограниченный preview: проверь оболочку документа и разрешённые элементы.</p>';
  const serialize = node => {
    if (typeof node === 'string') return escape(node);
    if (node.tag === 'img') return '';
    const content = node.children.map(serialize).join('');
    if (node.tag === 'a') return content;
    return `<${node.tag}>${content}</${node.tag}>`;
  };
  return model.body.map(serialize).join('');
}
