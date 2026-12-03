import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bridgeScss, indexScss, tailwindTheme, tokensCss, tokensScss } from '../src/generate.mjs';
import { declaredNames, parseRules, pkgDir, repoRoot, requireFromRepo } from './helpers.mjs';

const out = mkdtempSync(join(tmpdir(), 'juice-tokens-'));
const built = spawnSync(process.execPath, [join(pkgDir, 'build.mjs'), '--out', out], { encoding: 'utf8' });

test('build.mjs writes the package layout', () => {
  assert.equal(built.status, 0, built.stderr);
  for (const f of ['css/juice.css', 'scss/_index.scss', 'scss/_material-bridge.scss', 'scss/_tokens.scss', 'tailwind/theme.css', 'MAPPING.md', 'README.md', 'package.json']) {
    assert.ok(existsSync(join(out, f)), f);
  }
  assert.equal(readFileSync(join(out, 'css/juice.css'), 'utf8'), tokensCss());
  const pkg = JSON.parse(readFileSync(join(out, 'package.json'), 'utf8'));
  assert.equal(pkg.exports['.'].sass, './scss/_index.scss');
  assert.ok(!JSON.stringify(pkg).includes('@angular/material'));
});

test('nothing in the built package imports or mentions Material outside the --mat-sys-* names', () => {
  for (const f of readdirSync(join(out, 'scss'))) {
    const src = readFileSync(join(out, 'scss', f), 'utf8');
    assert.ok(!/@use\s+['"]@angular\/material|@import\s+['"]@angular\/material|mat\.theme/.test(src), f);
  }
});

const sass = requireFromRepo('sass');
const loadPaths = [join(repoRoot, 'node_modules')];
const matSys = (cssText) => new Set([...cssText.matchAll(/(--mat-sys-[a-z0-9-]+)\s*:/g)].map((m) => m[1]));

test('the bridge defines every --mat-sys-* that mat.theme() emits (Material only used here, in the test)', () => {
  const material = sass.compileString(
    `@use '@angular/material' as mat; html { @include mat.theme((color: (primary: mat.$azure-palette, tertiary: mat.$blue-palette, theme-type: color-scheme), typography: Roboto, density: 0)); }`,
    { loadPaths, silenceDeprecations: ['import'] },
  ).css;
  const expected = matSys(material);
  assert.ok(expected.size > 150);
  const bridge = sass.compileString(`@use 'index' as tokens; @include tokens.material-bridge();`, {
    importers: [{ findFileUrl: (u) => (u === 'index' ? new URL(`file:///${join(out, 'scss', '_index.scss').replace(/\\/g, '/')}`) : null) }],
  }).css;
  const defined = matSys(bridge);
  const missing = [...expected].filter((n) => !defined.has(n));
  assert.deepEqual(missing, []);
  for (const sel of [':root', ':root[data-juice-palette]', ':root[data-theme]', 'body.dark']) assert.ok(bridge.includes(sel), sel);
  assert.ok(!/@angular\/material/.test(bridge));
});

// G11 (bridge_density): an app that used layout 2.x theme((density: N)) keeps its sizes with material-bridge($density: N).
const importIndex = { findFileUrl: (u) => (u === 'index' ? new URL(`file:///${join(out, 'scss', '_index.scss').replace(/\\/g, '/')}`) : null) };
const customProps = (cssText) => {
  const m = new Map();
  for (const [, k, v] of cssText.matchAll(/(--[\w-]+):\s*([^;]*);/g)) m.set(k, v.trim());
  return m;
};
const materialAt = (density) =>
  customProps(sass.compileString(
    `@use '@angular/material' as mat; html { @include mat.theme((color: mat.$azure-palette, typography: Roboto, density: ${density})); }`,
    { loadPaths, silenceDeprecations: ['import'] },
  ).css);
const bridgeAt = (args) => customProps(sass.compileString(`@use 'index' as t; @include t.material-bridge(${args});`, { importers: [importIndex] }).css);

test('material-bridge($density: N) writes exactly what mat.theme((density: N)) changes from density 0, for N = -1..-5', () => {
  const base = materialAt(0);
  for (const d of [-1, -2, -3, -4, -5]) {
    const changed = [...materialAt(d)].filter(([k, v]) => !k.startsWith('--mat-sys-') && base.get(k) !== v);
    assert.ok(changed.length >= 40, `density ${d}: ${changed.length}`);
    const bridge = bridgeAt(`$density: ${d}`);
    for (const [k, v] of changed) assert.equal(bridge.get(k), v, `density ${d}: ${k}`);
  }
  // Density 0 (the default) adds nothing beyond the colour, shape and type bridge.
  assert.ok(![...bridgeAt('').keys()].some((k) => k.startsWith('--mat-') && !k.startsWith('--mat-sys-')));
});

test('material-bridge rejects a density Material does not have', () => {
  assert.throws(() => bridgeAt('$density: -6'), /density must be 0, -1/);
});

test('every var() the bridge reads is a defined token', () => {
  const defined = declaredNames(tokensCss());
  for (const m of bridgeScss().matchAll(/var\((--[\w-]+)/g)) assert.ok(defined.has(m[1]), m[1]);
});

const spec = (sel) => {
  const ids = (sel.match(/#[\w-]+/g) ?? []).length;
  const cls = (sel.match(/\.[\w-]+|\[[^\]]+\]|:(?!where|root)[\w-]+/g) ?? []).length + (sel.includes(':root') ? 1 : 0);
  const el = (sel.replace(/\[[^\]]+\]|[.#:][\w-]+/g, ' ').match(/(^|[\s>+~])[a-z][\w-]*/gi) ?? []).length;
  return [ids, cls, el];
};
const cmp = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

test('the bridge wins over layout 2.x theme() when included after it', () => {
  // layout 2.x styles as released in v2.4.2 (layout 3 removed them); the bridge must still win over them for 2.x apps.
  const theming = join(repoRoot, 'projects/juice-js/design-tokens/test/fixtures/layout-2.x/_theming.scss');
  const result = sass.compileString(
    `@use 'theming' as layout; @use 'index' as tokens; @include layout.theme(); @include tokens.material-bridge();`,
    {
      loadPaths,
      silenceDeprecations: ['import'],
      importers: [{
        findFileUrl: (u) => {
          if (u === 'theming') return new URL(`file:///${theming.replace(/\\/g, '/')}`);
          if (u === 'index') return new URL(`file:///${join(out, 'scss', '_index.scss').replace(/\\/g, '/')}`);
          return null;
        },
      }],
    },
  ).css;
  const rules = parseRules(result);
  const bridgeStart = rules.findIndex((r) => r.decls.has('--mat-sys-background') && r.selector.includes(':root[data-juice-palette]'));
  assert.ok(bridgeStart > 0);
  const theme = rules.slice(0, bridgeStart).filter((r) => r.decls.has('--mat-sys-primary'));
  assert.ok(theme.length >= 3);
  const bridge = rules[bridgeStart];
  for (const t of theme) {
    // theme() writes on html or on [data-juice-palette]; each must be matched by a bridge selector of >= specificity.
    const target = t.selector.startsWith('html') ? ':root' : ':root[data-juice-palette]';
    assert.ok(bridge.selector.split(',').map((s) => s.trim()).includes(target), `${t.selector} -> ${target}`);
    assert.ok(cmp(spec(target), spec(t.selector)) >= 0, `${target} must not lose to ${t.selector}`);
  }
  for (const k of ['--juice-bg', '--juice-accent']) void k; // compat vars come from juice.css (:root), after theme() when loaded later
});

test('Tailwind compiles bg-surface p-4 rounded-md font-mono text-accent to var(--juice-*)', async () => {
  const { compile } = requireFromRepo('tailwindcss');
  const source = `@theme default inline { --color-white: #fff; }\n${tailwindTheme()}\n@tailwind utilities;`;
  const compiler = await compile(source, { base: pkgDir, loadStylesheet: async () => ({ path: '', base: pkgDir, content: '' }) });
  const cssOut = compiler.build(['bg-surface', 'p-4', 'rounded-md', 'font-mono', 'text-accent', 'shadow-md', 'text-sm']);
  const rule = (cls) => cssOut.match(new RegExp(`\\.${cls}\\s*\\{[^}]*\\}`))?.[0] ?? '';
  assert.match(rule('bg-surface'), /var\(--juice-color-surface\)/);
  assert.match(rule('p-4'), /var\(--juice-space-4\)/);
  assert.match(rule('rounded-md'), /var\(--juice-radius-md\)/);
  assert.match(rule('font-mono'), /var\(--juice-font-mono\)/);
  assert.match(rule('text-accent'), /var\(--juice-color-accent\)/);
  assert.match(rule('text-sm'), /var\(--juice-text-sm\)/);
  assert.ok(!/var\(--(color|spacing|radius|font)-/.test(cssOut.replace(/--tw-[^;]*;/g, '')), 'inline theme leaves no --color-*/--spacing-* indirection');
});

test('tokens.css() mixin emits the same rules as css/juice.css', () => {
  const css = tokensCss();
  const compiled = sass.compileString(`@use 'index' as tokens; @include tokens.css();`, {
    importers: [{ findFileUrl: (u) => (u === 'index' ? new URL(`file:///${join(out, 'scss', '_index.scss').replace(/\\/g, '/')}`) : null) }],
  }).css;
  assert.deepEqual([...declaredNames(compiled)].sort(), [...declaredNames(css)].sort());
  assert.ok(tokensScss(css).includes('@mixin css()'));
  assert.ok(indexScss().includes("@forward 'tokens'"));
  void writeFileSync;
});
