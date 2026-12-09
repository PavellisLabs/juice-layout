import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ACCENTS, COLORS, COMPAT, COMPONENTS, DENSITIES, DURATIONS, RAMPS, STEPS } from '../src/tokens.mjs';
import { mappingMd, tokensCss } from '../src/generate.mjs';
import { color, contrast, declaredNames, declsFor, here, parseRules, pkgDir, resolveValue, varsUsed } from './helpers.mjs';

const css = tokensCss();
const names = declaredNames(css);

test('every Tier 2 colour and compat var is defined and resolves to a colour in light and dark', () => {
  const required = [...COLORS.map(([n]) => `--juice-color-${n}`), ...COMPAT.map(([n]) => `--juice-${n}`)];
  for (const accent of ACCENTS) {
    for (const mode of ['light', 'dark']) {
      for (const name of required) {
        const v = color(css, name, { mode, accent });
        assert.match(v, /^(#[0-9a-f]{6}|rgb\()/, `${name} (${mode}, ${accent}) -> ${v}`);
      }
    }
  }
  assert.match(css, /\[data-theme="dark"\],\nbody\.dark \{\n  color-scheme: dark;/);
});

test('Tier 2 colours are light-dark() pairs so they follow color-scheme through inheritance', () => {
  for (const [n] of COLORS) assert.match(declsFor(css).get(`--juice-color-${n}`), /^light-dark\(/, n);
});

test('every accent defines all 11 steps, and the accent refs follow data-accent and data-juice-palette', () => {
  for (const accent of ACCENTS) {
    for (const attr of ['data-accent', 'data-juice-palette']) {
      const d = declsFor(css, { accent, attr });
      for (const s of STEPS) {
        assert.equal(resolveValue(d.get(`--juice-ref-accent-${s}`), d, 'light'), RAMPS[accent][STEPS.indexOf(s)], `${accent} ${s} via ${attr}`);
      }
    }
  }
  for (const ramp of Object.keys(RAMPS)) for (const s of STEPS) assert.ok(names.has(`--juice-ref-${ramp}-${s}`));
});

test('pavellis is the default accent', () => {
  const d = declsFor(css, { accent: 'none-such' });
  assert.equal(resolveValue(d.get('--juice-ref-accent-600'), d, 'light'), RAMPS.pavellis[6]);
});

test('accent ids are case-sensitive and an unknown accent falls back to pavellis', () => {
  const sels = parseRules(css).map((r) => r.selector).join(' | ');
  assert.ok(sels.includes('[data-accent="teal"]'));
  assert.ok(!/\[data-accent="Teal"\]/i.test(sels.replace(/"teal"/g, '')), 'no case-insensitive match');
  assert.ok(!/ i\]/.test(sels), 'no case-insensitivity flag');
  for (const odd of ['Teal', 'TEAL', 'pink', '<script>']) {
    const d = declsFor(css, { accent: odd });
    assert.equal(resolveValue(d.get('--juice-ref-accent-600'), d, 'light'), RAMPS.pavellis[6], odd);
  }
});

test('every Tier 3 var resolves to a defined var, and no var() dangles anywhere', () => {
  for (const [comp, vars] of Object.entries(COMPONENTS)) {
    for (const k of Object.keys(vars)) assert.ok(names.has(`--juice-${comp}-${k}`));
  }
  for (const u of varsUsed(css)) assert.ok(names.has(u), `dangling ${u}`);
  for (const mode of ['light', 'dark']) {
    const d = declsFor(css);
    for (const [comp, vars] of Object.entries(COMPONENTS)) {
      for (const k of Object.keys(vars)) assert.doesNotThrow(() => resolveValue(d.get(`--juice-${comp}-${k}`), d, mode), `${comp}-${k}`);
    }
  }
  for (const comp of ['button', 'field', 'listbox', 'checkbox', 'badge', 'progress', 'sidebar', 'header', 'panel']) assert.ok(COMPONENTS[comp]);
});

for (const accent of ACCENTS) {
  for (const mode of ['light', 'dark']) {
    test(`WCAG contrast: ${accent} / ${mode}`, () => {
      const c = (n) => color(css, `--juice-color-${n}`, { mode, accent });
      const aa = (fg, bg, min = 4.5) => {
        const r = contrast(c(fg), c(bg));
        assert.ok(r >= min, `${fg} on ${bg}: ${r.toFixed(2)} < ${min} (${c(fg)} on ${c(bg)})`);
      };
      for (const bg of ['bg', 'surface', 'surface-raised', 'surface-sunken']) {
        aa('text', bg);
        aa('text-muted', bg);
      }
      for (const bg of ['accent', 'accent-hover', 'accent-active', 'accent-hover-subtle']) aa('text-on-accent', bg);
      for (const bg of ['bad', 'bad-hover', 'bad-active']) aa('text-on-accent', bg);
      // Filled controls stay visible as shapes (3:1) against the page in every state.
      for (const fill of ['accent', 'accent-hover', 'accent-active', 'accent-hover-subtle']) for (const bg of ['bg', 'surface']) aa(fill, bg, 3);
      // Outlined and ghost controls keep their text readable on the hover and press surfaces.
      for (const bg of ['control-hover-bg', 'control-active-bg']) aa('text', bg);
      // Hover and press stay visible steps on every surface they can sit on (inside dropdowns and dialogs too).
      for (const s of ['bg', 'surface', 'surface-raised']) for (const st of ['control-hover-bg', 'control-active-bg']) aa(st, s, 1.05);
      aa('control-active-bg', 'control-hover-bg', 1.05);
      for (const bg of ['bg', 'surface']) aa('control-border-hover', bg, 3);
      for (const bg of ['bg', 'surface', 'surface-raised']) {
        aa('accent', bg);
        aa('border-strong', bg, 3);
        aa('control-border', bg, 3);
        aa('focus-ring', bg, 3);
        aa('text-subtle', bg);
      }
      aa('disabled-on-fill', 'disabled-fill', 1.5);
      // The accent's brand partner (the spinner's last bar) is a visible shape on every surface.
      for (const bg of ['bg', 'surface', 'surface-raised']) {
        const r = contrast(color(css, '--juice-ref-accent-partner', { mode, accent }), c(bg));
        assert.ok(r >= 3, `accent-partner on ${bg}: ${r.toFixed(2)} < 3`);
      }
      aa('text', 'item-hover');
      aa('text', 'accent-subtle');
      aa('accent-emphasis', 'accent-subtle');
      for (const t of ['ok', 'warn', 'bad', 'info']) {
        aa(t, 'bg');
        aa(t, 'surface');
        aa(t, `${t}-subtle`);
      }
    });
  }
}

test('teal: the light accent is the lightest step that meets AA with white text; #25B9A7 is the dark accent', () => {
  const light = color(css, '--juice-color-accent', { mode: 'light', accent: 'teal' });
  assert.ok(contrast(light, '#ffffff') >= 4.5);
  assert.ok(contrast(RAMPS.teal[5], '#ffffff') < 4.5, 'one step lighter fails');
  assert.equal(color(css, '--juice-color-accent', { mode: 'dark', accent: 'teal' }), '#25b9a7');
  assert.equal(RAMPS.teal[STEPS.indexOf(400)], '#25b9a7');
});

test('reduced motion gives 0ms durations', () => {
  const rm = parseRules(css).filter((r) => r.media?.includes('prefers-reduced-motion: reduce'));
  assert.ok(rm.length);
  for (const k of Object.keys(DURATIONS)) {
    assert.equal(rm[0].decls.get(`--juice-duration-${k}`), '0ms');
    assert.notEqual(declsFor(css).get(`--juice-duration-${k}`), '0ms');
  }
});

test('density blocks override control heights; they apply on <html> or any region', () => {
  for (const d of DENSITIES) assert.ok(parseRules(css).some((r) => r.selector === `[data-density="${d}"]`), d);
  const rules = (s) => parseRules(css).find((r) => r.selector === s).decls;
  assert.notEqual(rules('[data-density="compact"]').get('--juice-control-height-md'), rules('[data-density="comfortable"]').get('--juice-control-height-md'));
});

test('MAPPING.md is current and names every --juice-*, --jc-* and --mat-sys-* it maps', () => {
  const committed = readFileSync(join(pkgDir, 'MAPPING.md'), 'utf8');
  assert.equal(committed.replace(/\r\n/g, '\n'), mappingMd().replace(/\r\n/g, '\n'), 'run node build.mjs and commit MAPPING.md');
  for (const n of names) if (/^--(juice-(?!ref)|jc-)/.test(n)) assert.ok(committed.includes(`\`${n}\``), `${n} missing from MAPPING.md`);
  assert.ok(committed.includes('`--jc-border`') && committed.includes('`--mat-sys-primary`'));
  void here;
});
