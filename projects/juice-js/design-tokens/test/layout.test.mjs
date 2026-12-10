// The layout frame's tokens (layout README "Layout"): the detail layout's split step and the page, detail and callout values.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { CONTAINER_BREAKPOINTS } from '../src/tokens.mjs';
import { tokensCss } from '../src/generate.mjs';
import { parseRules, pkgDir } from './helpers.mjs';

const out = mkdtempSync(join(tmpdir(), 'juice-layout-tokens-'));
const built = spawnSync(process.execPath, [join(pkgDir, 'build.mjs'), '--out', out], { encoding: 'utf8' });

test('container_lg_960_generated_to_css_scss_ts', async () => {
  assert.equal(CONTAINER_BREAKPOINTS.lg, 960);
  assert.equal(built.status, 0, built.stderr);
  const js = await import(pathToFileURL(join(out, 'js/breakpoints.mjs')).href);
  assert.equal(js.JUICE_CONTAINER_BREAKPOINTS.lg, 960);
  assert.ok(readFileSync(join(out, 'js/breakpoints.d.ts'), 'utf8').includes('readonly lg: 960'));
  assert.match(readFileSync(join(out, 'scss', '_breakpoints.scss'), 'utf8'), /lg:\s*60em/);
  assert.match(readFileSync(resolve(pkgDir, '../ui/src/lib/responsive/breakpoints.ts'), 'utf8'), /lg: 960/);
});

test('container_detail_split_900_generated_quoted_where_ts_needs_it', async () => {
  assert.equal(CONTAINER_BREAKPOINTS['detail-split'], 900);
  const js = await import(pathToFileURL(join(out, 'js/breakpoints.mjs')).href);
  assert.equal(js.JUICE_CONTAINER_BREAKPOINTS['detail-split'], 900);
  assert.ok(readFileSync(join(out, 'js/breakpoints.d.ts'), 'utf8').includes("readonly 'detail-split': 900"));
  assert.match(readFileSync(join(out, 'scss', '_breakpoints.scss'), 'utf8'), /detail-split:\s*56\.25em/);
  assert.match(readFileSync(resolve(pkgDir, '../ui/src/lib/responsive/breakpoints.ts'), 'utf8'), /'detail-split': 900/);
});

test('page_detail_callout_tokens_resolve', () => {
  const root = Object.fromEntries(parseRules(tokensCss()).filter((r) => r.selector === ':root' && !r.media).flatMap((r) => [...r.decls]));
  const expected = {
    'juice-page-padding-block-start': 'var(--juice-space-3)', 'juice-page-padding-inline': 'var(--juice-space-5)',
    'juice-page-padding-block-end': 'var(--juice-space-10)', 'juice-page-gap': 'var(--juice-space-3)', 'juice-page-header-bg': 'var(--juice-color-bg)',
    'juice-detail-width': 'clamp(20rem, 35%, 30rem)', 'juice-detail-gap': 'var(--juice-space-3)', 'juice-detail-pane-min-block-size': '20rem',
    'juice-callout-max-block-size': 'min(40cqb, 20rem)', 'juice-callout-bg': 'var(--juice-color-surface)', 'juice-callout-border': 'var(--juice-color-border)',
    'juice-callout-radius': 'var(--juice-radius-lg)',
  };
  for (const [name, value] of Object.entries(expected)) assert.equal(root[`--${name}`], value, name);
  // Every var() they use is itself defined.
  for (const value of Object.values(expected)) for (const [, ref] of value.matchAll(/var\(--([a-z0-9-]+)\)/g)) assert.ok(root[`--${ref}`], ref);
});
