// juice-delta's text, in every tone, reads at 4.5:1 on the surfaces a figure sits on, light and dark; the popover's text on its panel too.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tokensCss } from '../src/generate.mjs';
import { color, contrast } from './helpers.mjs';

const css = tokensCss();

for (const mode of ['light', 'dark']) {
  test(`delta and popover text, ${mode}`, () => {
    for (const s of ['bg', 'surface', 'surface-raised']) {
      const bg = color(css, `--juice-color-${s}`, { mode });
      for (const t of ['', 'ok-', 'warn-', 'bad-']) {
        const fg = color(css, `--juice-delta-${t}fg`, { mode });
        assert.ok(contrast(fg, bg) >= 4.5, `delta ${t || 'neutral-'}fg on ${s}: ${contrast(fg, bg).toFixed(2)}`);
      }
    }
    const panel = color(css, '--juice-popover-bg', { mode });
    assert.ok(contrast(color(css, '--juice-popover-fg', { mode }), panel) >= 4.5, 'popover text');
  });
}
