// Badge semantic colours: every tone readable (4.5:1) and visible on every surface, in light and dark, for every accent;
// tones that must never be confused (Degraded / Failing, Neutral / Info, Info / Accent) stay apart.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ACCENTS, PALETTES } from '../src/tokens.mjs';
import { tokensCss } from '../src/generate.mjs';
import { color, contrast } from './helpers.mjs';

const css = tokensCss();
const TONES = ['neutral', 'accent', 'ok', 'warn', 'bad', 'info'];
const SURFACES = ['bg', 'surface', 'surface-raised'];
const pair = (tone, mode, accent) => ({
  bg: color(css, `--juice-badge-${tone}-bg`, { mode, accent }),
  fg: color(css, `--juice-badge-${tone}-fg`, { mode, accent }),
});

// OKLab distance (x100): how different two colours look, hue and lightness together.
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const oklab = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
};
const distance = (x, y) => Math.hypot(...oklab(x).map((v, i) => v - oklab(y)[i])) * 100;

for (const mode of ['light', 'dark']) {
  for (const accent of ACCENTS) {
    test(`badges, ${mode} / ${accent}: text at least 4.5:1 on its own background`, () => {
      for (const tone of TONES) {
        const { bg, fg } = pair(tone, mode, accent);
        assert.ok(contrast(fg, bg) >= 4.5, `${tone}: ${fg} on ${bg} = ${contrast(fg, bg).toFixed(2)}`);
      }
    });
  }

  test(`badges, ${mode}: every background shows against bg, surface and surface-raised`, () => {
    // Light tints are pale by design (hue carries them); dark tints must not sink into the near-black surfaces.
    const min = mode === 'dark' ? 1.3 : 1.05;
    for (const tone of TONES) {
      for (const s of SURFACES) {
        const { bg } = pair(tone, mode, 'indigo');
        const r = contrast(bg, color(css, `--juice-color-${s}`, { mode }));
        assert.ok(r >= min, `${tone} on ${s}: ${r.toFixed(2)} < ${min}`);
      }
    }
  });

  test(`badges, ${mode}: Degraded and Failing, Neutral and Info, Info and Accent never look alike`, () => {
    const apart = (a, b, min) => {
      const [x, y] = [pair(a, mode, 'indigo'), pair(b, mode, 'indigo')];
      // Together, background and text must differ clearly; each alone may be close (pale light tints).
      const d = distance(x.bg, y.bg) + distance(x.fg, y.fg);
      assert.ok(d >= min, `${a} vs ${b}: ${d.toFixed(1)} < ${min}`);
    };
    apart('warn', 'bad', 13);
    apart('neutral', 'info', 13);
    apart('info', 'accent', 13);
  });
}

test('semantic tones do not follow the accent within a palette; only the accent badge does', () => {
  for (const mode of ['light', 'dark']) {
    for (const tone of TONES.filter((t) => t !== 'accent')) {
      const values = new Set(ACCENTS.filter((a) => !PALETTES[a]).map((accent) => JSON.stringify(pair(tone, mode, accent))));
      assert.equal(values.size, 1, `${tone} (${mode}) changes with the accent`);
    }
    assert.equal(new Set(ACCENTS.map((accent) => pair('accent', mode, accent).bg)).size, ACCENTS.length);
  }
});
