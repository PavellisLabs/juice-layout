// Test support: a tiny CSS reader for the generated token CSS (rules, var() chains, light-dark()) and WCAG contrast.
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const here = dirname(fileURLToPath(import.meta.url));
export const pkgDir = resolve(here, '..');
export const repoRoot = resolve(pkgDir, '../../..');
export const requireFromRepo = createRequire(resolve(repoRoot, 'package.json'));

/** Splits CSS into [{ selector, decls: Map, media }]; understands one level of @media nesting and /* comments *\/. */
export function parseRules(css) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [];
  const walk = (src, media) => {
    let i = 0;
    while (i < src.length) {
      const open = src.indexOf('{', i);
      if (open < 0) break;
      const head = src.slice(i, open).trim();
      let depth = 1;
      let j = open + 1;
      while (depth > 0 && j < src.length) {
        if (src[j] === '{') depth++;
        else if (src[j] === '}') depth--;
        j++;
      }
      const body = src.slice(open + 1, j - 1);
      if (head.startsWith('@media')) walk(body, head);
      else {
        const decls = new Map();
        for (const m of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);|(color-scheme)\s*:\s*([^;]+);/g)) {
          if (m[1]) decls.set(m[1], m[2].trim());
          else decls.set('color-scheme', m[4].trim());
        }
        rules.push({ selector: head.replace(/\s+/g, ' '), decls, media });
      }
      i = j;
    }
  };
  walk(text, null);
  return rules;
}

export function declaredNames(css) {
  const names = new Set();
  for (const r of parseRules(css)) for (const k of r.decls.keys()) names.add(k);
  return names;
}

function splitTop(s) {
  const parts = [];
  let depth = 0;
  let cur = '';
  for (const ch of s) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) {
      parts.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  parts.push(cur.trim());
  return parts;
}

/** Declarations in effect on <html> for an accent, as a Map. */
export function declsFor(css, { accent = 'indigo', attr = 'data-accent' } = {}) {
  const map = new Map();
  for (const r of parseRules(css)) {
    if (r.media) continue;
    const sels = r.selector.split(',').map((s) => s.trim());
    const applies = sels.some((s) => s === ':root' || s === `:root[${attr}="${accent}"]`);
    if (applies) for (const [k, v] of r.decls) map.set(k, v);
  }
  return map;
}

/** Resolves var() chains and light-dark() for a mode. */
export function resolveValue(value, decls, mode, depth = 0) {
  if (depth > 20) throw new Error(`var() cycle near ${value}`);
  let v = value;
  const varRe = /var\(\s*(--[\w-]+)\s*(?:,[^()]*)?\)/;
  for (let m = varRe.exec(v); m; m = varRe.exec(v)) {
    if (!decls.has(m[1])) throw new Error(`dangling var ${m[1]}`);
    v = v.replace(m[0], resolveValue(decls.get(m[1]), decls, mode, depth + 1));
  }
  const ld = /light-dark\(/.exec(v);
  if (ld) {
    let d = 0;
    let end = -1;
    for (let i = ld.index + 'light-dark'.length; i < v.length; i++) {
      if (v[i] === '(') d++;
      if (v[i] === ')' && --d === 0) {
        end = i;
        break;
      }
    }
    const [light, dark] = splitTop(v.slice(ld.index + 'light-dark('.length, end));
    return resolveValue(v.slice(0, ld.index) + (mode === 'dark' ? dark : light) + v.slice(end + 1), decls, mode, depth + 1);
  }
  return v;
}

export function color(css, name, { mode, accent = 'indigo', attr } = {}) {
  const decls = declsFor(css, { accent, attr });
  return resolveValue(decls.get(name) ?? `var(${name})`, decls, mode);
}

const lin = (v) => {
  v /= 255;
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const lum = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
};
export function contrast(a, b) {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export function varsUsed(css) {
  const used = new Set();
  for (const m of css.matchAll(/var\(\s*(--[\w-]+)/g)) used.add(m[1]);
  return used;
}
