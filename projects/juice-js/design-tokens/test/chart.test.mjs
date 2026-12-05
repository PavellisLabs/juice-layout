// Chart series: each at least 3:1 on bg, surface and surface-raised, and adjacent slots far apart (OKLab ×100 >= 15), light and dark.
// The full dataviz validation (colour-blind separation, lightness band) was run on these values; this keeps them from drifting.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tokensCss } from '../src/generate.mjs';
import { color, contrast } from './helpers.mjs';

const css = tokensCss();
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
  test(`chart series, ${mode}`, () => {
    const series = [1, 2, 3, 4, 5].map((i) => color(css, `--juice-color-chart-${i}`, { mode }));
    for (const s of ['bg', 'surface', 'surface-raised']) {
      const bg = color(css, `--juice-color-${s}`, { mode });
      series.forEach((c, i) => assert.ok(contrast(c, bg) >= 3, `chart-${i + 1} on ${s}: ${contrast(c, bg).toFixed(2)}`));
    }
    for (let i = 1; i < series.length; i++) assert.ok(distance(series[i - 1], series[i]) >= 15, `chart-${i} vs chart-${i + 1}`);
  });

  test(`chart furniture, ${mode}`, () => {
    const band = color(css, '--juice-color-chart-band', { mode });
    for (const s of ['bg', 'surface', 'surface-raised']) {
      const bg = color(css, `--juice-color-${s}`, { mode });
      for (const t of ['band-edge', 'reference', 'marker', 'crosshair']) {
        const c = color(css, `--juice-color-chart-${t}`, { mode });
        assert.ok(contrast(c, bg) >= 3, `chart-${t} on ${s}: ${contrast(c, bg).toFixed(2)}`);
      }
    }
    for (let i = 1; i <= 5; i++) {
      const c = color(css, `--juice-color-chart-${i}`, { mode });
      assert.ok(contrast(c, band) >= 3, `chart-${i} on the band: ${contrast(c, band).toFixed(2)}`);
    }
  });
}
