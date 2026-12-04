// Table text readable (4.5:1) on its background and on a hovered row, and the region's focus ring visible (3:1), light and dark.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tokensCss } from '../src/generate.mjs';
import { color, contrast } from './helpers.mjs';

const css = tokensCss();

for (const mode of ['light', 'dark']) {
  test(`table, ${mode}`, () => {
    const at = (name) => color(css, name, { mode });
    for (const bg of ['--juice-table-bg', '--juice-table-hover-bg']) {
      for (const fg of ['--juice-color-text', '--juice-table-header-fg']) assert.ok(contrast(at(fg), at(bg)) >= 4.5, `${fg} on ${bg}`);
    }
    assert.ok(contrast(at('--juice-table-focus-ring'), at('--juice-color-bg')) >= 3, 'focus ring');
  });
}
