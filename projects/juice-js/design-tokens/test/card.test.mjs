// Text readable (4.5:1) on a card, hovered or not, and its focus ring (outside the card) visible (3:1), light and dark, every accent.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ACCENTS } from '../src/tokens.mjs';
import { tokensCss } from '../src/generate.mjs';
import { color, contrast } from './helpers.mjs';

const css = tokensCss();

for (const mode of ['light', 'dark']) {
  for (const accent of ACCENTS) {
    test(`card, ${mode} / ${accent}`, () => {
      const at = (name) => color(css, name, { mode, accent });
      for (const bg of ['--juice-card-bg', '--juice-card-hover-bg']) {
        for (const fg of ['--juice-color-text', '--juice-color-text-muted']) assert.ok(contrast(at(fg), at(bg)) >= 4.5, `${fg} on ${bg}`);
      }
      for (const bg of ['--juice-color-bg', '--juice-color-surface']) {
        assert.ok(contrast(at('--juice-card-focus-ring'), at(bg)) >= 3, `focus ring on ${bg}`); // it sits outside the card
      }
    });
  }
}
