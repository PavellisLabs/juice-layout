// Tab labels readable (4.5:1) and the selected tab's indicator visible (3:1) on every surface, light and dark, every accent.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ACCENTS } from '../src/tokens.mjs';
import { tokensCss } from '../src/generate.mjs';
import { color, contrast } from './helpers.mjs';

const css = tokensCss();

for (const mode of ['light', 'dark']) {
  for (const accent of ACCENTS) {
    test(`tabs, ${mode} / ${accent}`, () => {
      const at = (name) => color(css, name, { mode, accent });
      for (const s of ['bg', 'surface', 'surface-raised']) {
        const bg = at(`--juice-color-${s}`);
        for (const fg of ['--juice-tabs-fg', '--juice-tabs-selected-fg']) assert.ok(contrast(at(fg), bg) >= 4.5, `${fg} on ${s}`);
        assert.ok(contrast(at('--juice-tabs-indicator'), bg) >= 3, `indicator on ${s}`);
      }
    });
  }
}
