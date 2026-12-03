// Selection controls (checkbox now; switch, radio and segmented control next) read one shared set, --juice-selection-*, so they
// cannot drift apart: same edge, checked fill, hover, press, disabled, focus and label type, at the contrast the interaction tests
// already check on bg, surface and surface-raised.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ACCENTS, COMPONENTS } from '../src/tokens.mjs';
import { tokensCss } from '../src/generate.mjs';
import { color, contrast } from './helpers.mjs';

const css = tokensCss();
const SELECTION_CONTROLS = Object.keys(COMPONENTS).filter((g) => ['checkbox', 'switch', 'radio', 'segmented'].includes(g));
const STATE_NAMES = Object.keys(COMPONENTS.selection).filter((n) => !/^(label-|duration|ease)/.test(n));

test('every selection control reads each shared state from --juice-selection-*, not its own copy', () => {
  assert.ok(SELECTION_CONTROLS.includes('checkbox'));
  for (const control of SELECTION_CONTROLS) {
    for (const name of Object.keys(COMPONENTS.selection)) {
      if (!(name in COMPONENTS[control])) continue;
      assert.equal(COMPONENTS[control][name], `var(--juice-selection-${name})`, `${control}-${name}`);
    }
    for (const name of STATE_NAMES) assert.ok(name in COMPONENTS[control], `${control} lacks ${name}`);
  }
});

test('selection: the checked mark is readable on the checked fill (4.5:1), and the unchecked edge shows on every surface (3:1)', () => {
  for (const mode of ['light', 'dark']) {
    for (const accent of ACCENTS) {
      const v = (n) => color(css, `--juice-selection-${n}`, { mode, accent });
      for (const fill of ['checked-bg', 'checked-hover-bg', 'checked-active-bg']) {
        assert.ok(contrast(v('checked-fg'), v(fill)) >= 4.5, `${mode}/${accent} checked-fg on ${fill}`);
      }
      for (const s of ['bg', 'surface', 'surface-raised']) {
        const surface = color(css, `--juice-color-${s}`, { mode });
        assert.ok(contrast(v('border'), surface) >= 3, `${mode}/${accent} border on ${s}`);
      }
    }
  }
});
