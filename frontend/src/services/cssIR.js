import parse from 'css-tree/parser';
import walk from 'css-tree/walker';
import manifest from './cssManifest.json' with { type: 'json' };

function freeze(value) { if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); } return value; }
freeze(manifest);
const reject = () => { throw new Error('Unsupported CSS data'); };
export const cssProfile = (id, version) => version === 1 && Object.hasOwn(manifest, id) ? manifest[id] : null;
export const cssProfiles = Object.freeze(Object.values(manifest));
const list = value => value?.children ? value.children.toArray() : [];

// Presentation-only diagnostic. Never used for grading or deciding what can be rendered.
export function cssSyntaxStatus(code) {
  if (typeof code !== 'string' || new TextEncoder().encode(code).length > 32768) return 'unknown';
  // Apply the same complexity bounds before invoking the parser; rejected input
  // may still be valid CSS outside this exercise, so do not call it invalid.
  try { preflight(code); } catch (error) { return error instanceof SyntaxError ? 'invalid' : 'unknown'; }
  try {
    const ast = parse(code, { onParseError: () => { throw new Error('syntax'); } });
    let raw = false;
    walk(ast, node => { if (node.type === 'Raw') raw = true; });
    return raw ? 'invalid' : 'parsed';
  } catch { return 'invalid'; }
}

function preflight(code) {
  if (typeof code !== 'string') reject();
  for (const c of code) {
    const n = c.codePointAt(0);
    if (c === '\\' || c === '<' || n === 127 || (n >= 0xd800 && n <= 0xdfff) || (n < 32 && !'\t\n\r\f'.includes(c))) reject();
  }
  if (new TextEncoder().encode(code).length > 32768) reject();
  let pos = 0, comments = 0, tokens = 0;
  const stack = [], group = c => c !== undefined && /^[a-z0-9_-]$/i.test(c);
  while (pos < code.length) {
    const c = code[pos];
    if (code.startsWith('-->', pos)) reject();
    if (code.startsWith('/*', pos)) {
      const end = code.indexOf('*/', pos + 2);
      if (end < 0) throw new SyntaxError('Unclosed CSS comment');
      comments += new TextEncoder().encode(code.slice(pos, end + 2)).length;
      if (comments > 2048) reject();
      pos = end + 2; continue;
    }
    if (' \t\n\r\f'.includes(c)) { pos++; continue; }
    if (c.charCodeAt(0) > 126 || c === '"' || c === "'") reject();
    if (++tokens > 2048) reject();
    if ('{(['.includes(c)) { stack.push(c); if (stack.length > 4) reject(); }
    else if ('})]'.includes(c) && (!stack.length || stack.pop() !== { '}': '{', ')': '(', ']': '[' }[c])) throw new SyntaxError('Unbalanced CSS delimiter');
    if ('+-'.includes(c) && code[pos + 1] && (/[0-9]/.test(code[pos + 1]) || code[pos + 1] === '.')) reject();
    if (/[0-9]/.test(c) || (c === '.' && code[pos + 1] && /[0-9]/.test(code[pos + 1]))) {
      const start = pos;
      while (code[pos] && '0123456789.'.includes(code[pos])) pos++;
      if (pos - start > 8 || (code[pos] && 'eE'.includes(code[pos]))) reject();
    } else if (group(c)) { pos++; while (group(code[pos])) pos++; } else pos++;
  }
  if (stack.length) throw new SyntaxError('Unclosed CSS delimiter');
}

function number(raw) {
  // Numeric token only; not a stylesheet regex parser.
  if (raw.length > 8 || !/^(?:[0-9]+(?:\.[0-9]{1,2})?|\.[0-9]{1,2})$/.test(raw)) reject();
  let [whole, fraction = ''] = raw.split('.');
  whole = whole.replace(/^0+/, '') || '0'; fraction = fraction.replace(/0+$/, '');
  return whole + (fraction ? '.' + fraction : '');
}
function numeric(token, unit = null) {
  if (unit === null ? token?.type !== 'Number' : token?.type !== 'Dimension' || token.unit.toLowerCase() !== unit) reject();
  return number(token.value);
}
function px(token) {
  if (token?.type === 'Number') { if (numeric(token) !== '0') reject(); return '0'; }
  const n = numeric(token, 'px'); return n === '0' ? '0' : n + 'px';
}
function value(t, grammar) {
  if (grammar.startsWith('px_number') && t.length === 1) return px(t[0]);
  if (grammar.startsWith('unitless_') && t.length === 1) {
    const n = numeric(t[0]); if (grammar === 'unitless_integer' && n.includes('.')) reject(); return n;
  }
  if (grammar === 'keyword' && t.length === 1 && t[0].type === 'Identifier') return t[0].name.toLowerCase();
  if (grammar === 'hex6' && t.length === 1 && t[0].type === 'Hash' && /^[a-f0-9]{6}$/i.test(t[0].value)) return '#' + t[0].value.toLowerCase();
  if (grammar === 'px_number + solid + hex6' && t.length === 3) {
    if (t[1].type !== 'Identifier' || t[1].name.toLowerCase() !== 'solid') reject();
    return px(t[0]) + ' solid ' + value([t[2]], 'hex6');
  }
  if (grammar === 'repeat_equal_fr_or_explicit_equal_fr') {
    let count;
    if (t.length === 1 && t[0].type === 'Function' && t[0].name.toLowerCase() === 'repeat') {
      const args = list(t[0]);
      if (args.length !== 3 || args[1].type !== 'Operator' || args[1].value !== ',' || numeric(args[2], 'fr') !== '1') reject();
      count = numeric(args[0]);
    } else { if (!t.length || t.length > 3 || t.some(token => numeric(token, 'fr') !== '1')) reject(); count = String(t.length); }
    if (!['1', '2', '3'].includes(count)) reject();
    return `repeat(${count},1fr)`;
  }
  reject();
}

// Result is complete finite data or null. It never grades, renders source or creates Completion.
export function parseCssIR(id, version, code) {
  const profile = cssProfile(id, version);
  if (!profile) return null;
  try {
    preflight(code);
    const ast = parse(code, { positions: true, onParseError: reject });
    let declarations = 0;
    walk(ast, node => { if (node.type === 'Raw') reject(); if (node.type === 'Declaration' && ++declarations > 16) reject(); });
    function rule(node, scope) {
      const selectors = list(node?.prelude), parts = list(selectors[0]);
      if (node?.type !== 'Rule' || selectors.length !== 1 || selectors[0].type !== 'Selector' || parts.length !== 1 ||
          parts[0].type !== 'ClassSelector' || '.' + parts[0].name !== profile.grammar.selectors[0] ||
          code.slice(parts[0].loc.start.offset, parts[0].loc.end.offset) !== '.' + parts[0].name) reject();
      const allowed = scope === 'base' ? profile.grammar.base_properties : profile.grammar.media_properties;
      const result = {};
      for (const declaration of list(node.block)) {
        if (declaration.type !== 'Declaration' || declaration.important || declaration.value.type !== 'Value') reject();
        const name = declaration.property.toLowerCase(), key = profile.grammar.aliases[name] || name;
        if (!Object.hasOwn(allowed, key) || Object.hasOwn(result, key)) reject();
        const normalized = value(list(declaration.value), allowed[key].value_grammar);
        if (!allowed[key].canonical_values.includes(normalized)) reject();
        result[key] = normalized;
      }
      if (Object.keys(result).length !== Object.keys(allowed).length) reject();
      return Object.fromEntries(Object.entries(result).sort(([a], [b]) => a.localeCompare(b)));
    }
    const rules = list(ast);
    if (id !== 'css-07') { if (rules.length !== 1 || rules[0].type !== 'Rule') reject(); return { base: rule(rules[0], 'base'), media: null }; }
    if (rules.length !== 2 || rules[0].type !== 'Rule' || rules[1].type !== 'Atrule' || rules[1].name.toLowerCase() !== 'media') reject();
    const queryLists = list(rules[1].prelude), queries = list(queryLists[0]);
    const query = queries[0], features = list(query?.condition), feature = features[0];
    if (queryLists.length !== 1 || queryLists[0].type !== 'MediaQueryList' || queries.length !== 1 ||
        query.type !== 'MediaQuery' || query.modifier || query.mediaType || query.condition?.kind !== 'media' ||
        features.length !== 1 || feature.type !== 'Feature' || feature.name.toLowerCase() !== 'max-width' || numeric(feature.value, 'px') !== '600') reject();
    const nested = list(rules[1].block); if (nested.length !== 1) reject();
    return { base: rule(rules[0], 'base'), media: { condition: 'max-width:600px', declarations: rule(nested[0], 'media') } };
  } catch { return null; }
}
