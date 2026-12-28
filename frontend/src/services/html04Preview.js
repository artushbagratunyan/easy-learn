import entities from './html04Entities.json' with { type: 'json' };

export const HTML04_ASSET = Object.freeze({
  src: '/learning-assets/html-04/island-map-v1.svg',
  alt: 'Карта острова: тропа от берега к маяку.',
  href: '/worlds/html',
  link: 'Открыть HTML Island',
  heading: 'Путеводитель',
  sha256: '0e7633e8a01cdab826e1c8272d301c9a7da532c674c84f1369490cf2af117aa4',
});
const normalize = value => value.normalize('NFC').replace(/[\s\u0085]+/gu, ' ').trim();

function decode(value) {
  let valid = true;
  const result = value.replace(/&([^;&\s]+);/gu, (whole, name) => {
    if (Object.hasOwn(entities, name)) return entities[name];
    if (/^#(?:[0-9]+|x[\da-f]+)$/i.test(name)) {
      const number = name[1]?.toLowerCase() === 'x' ? parseInt(name.slice(2), 16) : Number(name.slice(1));
      if (Number.isInteger(number) && number <= 0x10ffff && number > 0 &&
          !(number >= 0xd800 && number <= 0xdfff) && !(number >= 0x7f && number <= 0x9f) &&
          (number >= 32 || [9, 10, 13].includes(number))) {
        return String.fromCodePoint(number);
      }
    }
    valid = false;
    return whole;
  });
  // Every accepted target is fixed text without a literal ampersand.
  return valid && !result.includes('&') ? result : null;
}

// A bounded data lexer, not DOMParser/innerHTML. Nothing here creates DOM or fetches URLs.
export function html04PreviewModel(source) {
  if (new TextEncoder().encode(source).length > 32768 || /[\u0000-\u0008\u000b\u000e-\u001f\u007f]/u.test(source)) return null;
  const roots = [], stack = [];
  const allowed = { h1: [], p: [], a: ['href'], img: ['src', 'alt'] };
  let position = 0, count = 0;
  const append = value => (stack.length ? stack.at(-1).children : roots).push(value);
  while (position < source.length) {
    if (source.startsWith('<!--', position)) {
      const end = source.indexOf('-->', position + 4);
      if (end < 0 || source.slice(position + 4, end).includes('--')) return null;
      position = end + 3;
      continue;
    }
    if (source[position] !== '<') {
      const end = source.indexOf('<', position);
      const raw = source.slice(position, end < 0 ? source.length : end);
      const value = decode(raw);
      if (value === null) return null;
      if (value.trim() || stack.length) append(value);
      position = end < 0 ? source.length : end;
      continue;
    }
    const closing = /^<\/([a-z][a-z0-9]*)\s*>/i.exec(source.slice(position));
    if (closing) {
      if (!stack.length || stack.pop().tag !== closing[1].toLowerCase()) return null;
      position += closing[0].length;
      continue;
    }
    const opening = /^<([a-z][a-z0-9]*)/i.exec(source.slice(position));
    if (!opening) return null;
    const tag = opening[1].toLowerCase();
    if (!Object.hasOwn(allowed, tag) || ++count > 128 || stack.length >= 4) return null;
    position += opening[0].length;
    const attrs = Object.create(null);
    let ended = false;
    while (position < source.length) {
      const whitespace = /^[\t\n\f\r ]*/.exec(source.slice(position))[0];
      position += whitespace.length;
      if (source[position] === '>') { position++; ended = true; break; }
      if (source.startsWith('/>', position)) {
        if (tag !== 'img') return null;
        position += 2; ended = true; break;
      }
      if (!whitespace) return null;
      const attr = /^([a-z][a-z0-9-]*)[\t\n\f\r ]*=[\t\n\f\r ]*/i.exec(source.slice(position));
      if (!attr) return null;
      const name = attr[1].toLowerCase();
      if (!allowed[tag].includes(name) || Object.hasOwn(attrs, name)) return null;
      position += attr[0].length;
      const quote = source[position];
      let raw;
      if (quote === '"' || quote === "'") {
        const end = source.indexOf(quote, ++position);
        if (end < 0 || source.slice(position, end).includes('<')) return null;
        raw = source.slice(position, end); position = end + 1;
      } else {
        const value = /^[^\t\n\f\r "'`=<>]+/.exec(source.slice(position));
        if (!value) return null;
        raw = value[0]; position += raw.length;
      }
      attrs[name] = decode(raw);
      if (attrs[name] === null) return null;
    }
    if (!ended) return null;
    const node = { tag, attrs, children: [] };
    append(node);
    if (tag !== 'img') stack.push(node);
  }
  if (stack.length || roots.length !== 3 || roots.some(value => typeof value === 'string')) return null;
  const [heading, link, image] = roots;
  const onlyText = node => node.children.every(value => typeof value === 'string');
  if (heading.tag !== 'h1' || link.tag !== 'a' || image.tag !== 'img' ||
      !onlyText(heading) || !onlyText(link) || image.children.length ||
      normalize(heading.children.join('')) !== HTML04_ASSET.heading ||
      normalize(link.children.join('')) !== HTML04_ASSET.link || link.attrs.href !== HTML04_ASSET.href ||
      image.attrs.src !== HTML04_ASSET.src || typeof image.attrs.alt !== 'string' ||
      normalize(image.attrs.alt) !== HTML04_ASSET.alt) return null;
  return HTML04_ASSET;
}
