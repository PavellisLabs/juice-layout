// The count chip (unread items): readable (4.5:1) and its edge visible on every surface (3:1) in every tone, light and dark, for every accent; never the Failing pair
// by default (a count is news, not a fault).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ACCENTS } from '../src/tokens.mjs';
import { tokensCss } from '../src/generate.mjs';
import { color, contrast } from './helpers.mjs';

const css = tokensCss();
const TONES = [['', 'accent'], ['neutral-', 'neutral'], ['bad-', 'bad']];

for (const mode of ['light', 'dark']) {
  for (const accent of ACCENTS) {
    test(`count, ${mode} / ${accent}: text at least 4.5:1 on its chip, in every tone`, () => {
      for (const [prefix, tone] of TONES) {
        const bg = color(css, `--juice-count-${prefix}bg`, { mode, accent });
        const fg = color(css, `--juice-count-${prefix}fg`, { mode, accent });
        assert.ok(contrast(fg, bg) >= 4.5, `${tone}: ${fg} on ${bg} = ${contrast(fg, bg).toFixed(2)}`);
        // The chip's edge is its text colour: it must stand out on whatever the control sits on (#72).
        for (const s of ['bg', 'surface', 'surface-raised', 'surface-sunken']) {
          const surface = color(css, `--juice-color-${s}`, { mode });
          assert.ok(contrast(fg, surface) >= 3, `${tone} edge on ${s}: ${contrast(fg, surface).toFixed(2)}`);
        }
      }
    });
  }

  test(`count, ${mode}: the default is the accent pair, not Failing`, () => {
    const at = (name) => color(css, name, { mode, accent: 'indigo' });
    assert.equal(at('--juice-count-bg'), at('--juice-badge-accent-bg'));
    assert.equal(at('--juice-count-fg'), at('--juice-badge-accent-fg'));
    assert.notEqual(at('--juice-count-bg'), at('--juice-badge-bad-bg'));
  });
}
