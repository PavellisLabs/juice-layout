// Breakpoints (one source, every output agrees) and the pointer/density layers (touch sizing, regions).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { BREAKPOINTS, COMPONENTS, CONTAINER_BREAKPOINTS, DENSITIES, POINTER } from '../src/tokens.mjs';
import { breakpointsTs, mediaQueries, tailwindTheme, tokensCss } from '../src/generate.mjs';
import { parseRules, pkgDir, requireFromRepo } from './helpers.mjs';

const css = tokensCss();
const rules = parseRules(css);
const out = mkdtempSync(join(tmpdir(), 'juice-bp-'));
const built = spawnSync(process.execPath, [join(pkgDir, 'build.mjs'), '--out', out], { encoding: 'utf8' });
const sass = requireFromRepo('sass');
const scss = (src) =>
  sass.compileString(src, {
    importers: [{ findFileUrl: (u) => (u === 'index' ? pathToFileURL(join(out, 'scss', '_index.scss')) : null) }],
  }).css;

test('the committed TypeScript copy in @juice-js/ui is the generator output (one source, no drift)', () => {
  const committed = readFileSync(resolve(pkgDir, '../ui/src/lib/responsive/breakpoints.ts'), 'utf8').replace(/\r\n/g, '\n');
  assert.equal(committed, breakpointsTs(), 'run node projects/juice-js/design-tokens/build.mjs and commit ui/src/lib/responsive/breakpoints.ts');
});

test('the JS module, the TS copy and the queries carry the same numbers', async () => {
  assert.equal(built.status, 0, built.stderr);
  const js = await import(pathToFileURL(join(out, 'js/breakpoints.mjs')).href);
  assert.deepEqual(js.JUICE_BREAKPOINTS, BREAKPOINTS);
  assert.deepEqual(js.JUICE_CONTAINER_BREAKPOINTS, CONTAINER_BREAKPOINTS);
  assert.deepEqual(js.JUICE_MEDIA, mediaQueries());
  const q = mediaQueries();
  assert.equal(q.mobile, `(width < ${BREAKPOINTS.tablet / 16}em)`);
  assert.equal(q.tablet, `(${BREAKPOINTS.tablet / 16}em <= width < ${BREAKPOINTS.desktop / 16}em)`);
  assert.equal(q.desktop, `(width >= ${BREAKPOINTS.desktop / 16}em)`);
  const dts = readFileSync(join(out, 'js/breakpoints.d.ts'), 'utf8');
  for (const [k, v] of Object.entries(BREAKPOINTS)) assert.ok(dts.includes(`readonly ${k}: ${v}`), k);
  const pkg = JSON.parse(readFileSync(join(out, 'package.json'), 'utf8'));
  assert.equal(pkg.exports['./breakpoints'].default, './js/breakpoints.mjs');
});

test('the SCSS mixins compile to the same queries, and an unknown name is an error', () => {
  const q = mediaQueries();
  const outCss = scss(`@use 'index' as t;
    .a { @include t.up(tablet) { color: red; } }
    .b { @include t.down(desktop) { color: red; } }
    .c { @include t.only(tablet) { color: red; } }
    .d { @include t.container-up(sm, juice-x) { color: red; } }
    .e { @include t.touch { color: red; } }
    .f { width: t.breakpoint(wide); }`);
  assert.ok(outCss.includes(`@media ${q.tabletUp}`), outCss);
  assert.ok(outCss.includes(`@media (width < ${BREAKPOINTS.desktop / 16}em)`));
  assert.ok(outCss.includes(`@media ${q.tablet}`));
  assert.ok(outCss.includes(`@container juice-x (width >= ${CONTAINER_BREAKPOINTS.sm / 16}em)`));
  assert.match(outCss, /@media \(pointer: coarse\)\s*\{\s*:root:not\(\[data-pointer=fine\]\) \.e/);
  assert.match(outCss, /\[data-pointer=touch\] \.e/);
  assert.ok(outCss.includes(`width: ${BREAKPOINTS.wide / 16}em`));
  assert.throws(() => scss(`@use 'index' as t; .x { @include t.up(phablet) { color: red; } }`), /Unknown breakpoint "phablet"/);
});

test('Tailwind gets tablet:, desktop: and wide: variants in rem (its own unit), equal to the source', async () => {
  for (const [k, px] of Object.entries(BREAKPOINTS)) assert.ok(tailwindTheme().includes(`--breakpoint-${k}: ${px / 16}rem;`), k);
  const { compile } = requireFromRepo('tailwindcss');
  const compiler = await compile(`@theme default inline { --color-white: #fff; }\n${tailwindTheme()}\n@tailwind utilities;`, {
    base: pkgDir, loadStylesheet: async () => ({ path: '', base: pkgDir, content: '' }),
  });
  const built = compiler.build(['tablet:p-4', 'desktop:p-8']);
  assert.match(built, /@media \(width >= 48rem\)/);
  assert.match(built, /@media \(width >= 64rem\)/);
});

test('no breakpoint is a CSS custom property, and no media query reads var()', () => {
  assert.ok(!/--juice-(bp|breakpoint)/.test(css));
  for (const m of css.matchAll(/@(media|container)[^{]*/g)) assert.ok(!m[0].includes('var('), m[0]);
});

const decls = (selector) => rules.find((r) => r.selector === selector)?.decls;
const touchMedia = rules.find((r) => r.media?.includes('pointer: coarse'));

test('touch sizing: 44px targets and controls and 16px inputs under a coarse pointer, unless data-pointer="fine"', () => {
  assert.ok(touchMedia, 'a (pointer: coarse) block');
  assert.match(touchMedia.selector, /:root:where\(:not\(\[data-pointer="fine"\]\)\)/);
  // A density region inside a fine region stays fine (#52); :where keeps the selector at (0,1,0).
  assert.match(touchMedia.selector, /\[data-density\]:where\(:not\(\[data-pointer="fine"\] \*\)\)/);
  for (const d of [touchMedia.decls, rules.find((r) => r.selector?.startsWith('[data-pointer="touch"]'))?.decls]) {
    assert.ok(d, 'touch block');
    assert.equal(d.get('--juice-target-size'), '44px');
    assert.equal(d.get('--juice-control-height-md'), '2.75rem'); // 44px
    assert.equal(d.get('--juice-input-font-size'), '1rem'); // 16px: iOS zooms on focus below this
  }
  const root = decls(':root');
  assert.equal(root.get('--juice-target-size'), '24px'); // WCAG 2.5.8 minimum with a mouse
  assert.equal(root.get('--juice-input-font-size'), '0.875rem');
  assert.equal(root.get('--juice-field-font-size'), 'var(--juice-input-font-size)');
});

test('a region re-declares the component tokens that read what it changes (density and pointer work on any element)', () => {
  const dependents = (names) => {
    const out = [];
    for (const [comp, vars] of Object.entries(COMPONENTS)) {
      for (const [k, v] of Object.entries(vars)) if (names.some((n) => v.includes(`var(--juice-${n})`))) out.push(`--juice-${comp}-${k}`);
    }
    return out;
  };
  const touchDeps = dependents(Object.keys(POINTER.touch));
  assert.ok(touchDeps.includes('--juice-field-height') && touchDeps.includes('--juice-listbox-option-height'));
  for (const n of touchDeps) assert.ok(touchMedia.decls.has(n), `touch block re-declares ${n}`);
  for (const d of DENSITIES) {
    const block = decls(`[data-density="${d}"]`);
    assert.ok(block, `[data-density="${d}"] applies on any element`);
    for (const n of dependents(['control-height-md', 'control-padding-x'])) assert.ok(block.has(n), `${d} re-declares ${n}`);
  }
});

test('order: on one element touch beats density, and density beats data-pointer="fine"', () => {
  const index = (pred) => rules.findIndex(pred);
  const fine = index((r) => r.selector === '[data-pointer="fine"]');
  const compact = index((r) => r.selector === '[data-density="compact"]');
  const touch = index((r) => r.selector?.startsWith('[data-pointer="touch"]'));
  const media = rules.indexOf(touchMedia);
  assert.ok(fine >= 0 && fine < compact && compact < media && compact < touch, `${fine} ${compact} ${media} ${touch}`);
  // Under a coarse pointer the root rule has (0,2,0) and a density region inside it is re-touched: 44px is a floor.
  assert.match(touchMedia.selector, /:where\(:root:not\(\[data-pointer="fine"\]\)\) \[data-density\]/);
});

/** Specificity of one selector as [ids, classes/attributes/pseudo-classes, types]; :where() counts zero, :not()/:is() their argument. */
function specificity(sel) {
  let s = sel.replace(/:where\((?:[^()]|\([^()]*\))*\)/g, '');
  s = s.replace(/:(not|is)\(((?:[^()]|\([^()]*\))*)\)/g, ' $2');
  const ids = (s.match(/#[\w-]+/g) ?? []).length;
  const cls = (s.match(/\.[\w-]+|\[[^\]]+\]|:(?!:)[\w-]+/g) ?? []).length;
  const types = (s.replace(/\[[^\]]+\]/g, '').match(/(^|[\s>+~])[a-z][\w-]*/gi) ?? []).length;
  return [ids, cls, types];
}

test('density and pointer layers stay at (0,1,0), so an app\'s own :root overrides win on touch devices too (review of #51)', () => {
  const layers = rules.filter((r) => /data-(density|pointer)/.test(r.selector ?? ''));
  assert.ok(layers.length >= 5);
  for (const r of layers) {
    for (const one of r.selector.split(',').map((x) => x.trim())) {
      const [ids, cls] = specificity(one);
      assert.ok(ids === 0 && cls <= 1, `${one} has specificity (${ids},${cls},…), above :root`);
    }
  }
  assert.deepEqual(specificity(':root'), [0, 1, 0]);
  assert.deepEqual(specificity(':root:not([data-pointer="fine"])'), [0, 2, 0], 'the helper counts what :where() would hide');
});
