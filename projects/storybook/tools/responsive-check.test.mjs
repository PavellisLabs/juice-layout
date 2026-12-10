// The responsive check's plan and its refusal without a build, without a browser: run in a scratch folder with a stand-in index.json.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const script = resolve('projects/storybook/tools/responsive-check.mjs');
const run = (cwd, ...args) => spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8' });

test('runs_all_six_widths_mouse_and_touch', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'responsive-'));
  mkdirSync(join(cwd, 'dist/storybook'), { recursive: true });
  writeFileSync(join(cwd, 'dist/storybook/index.json'), JSON.stringify({ entries: {
    a: { type: 'story', id: 'shell--default' }, b: { type: 'docs', id: 'shell--docs' } } }));
  const r = run(cwd, '--plan');
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(r.stdout.trim().split(/\r?\n/), [
    'shell--default 320 mouse', 'shell--default 320 touch', 'shell--default 375 mouse', 'shell--default 375 touch',
    'shell--default 768 mouse', 'shell--default 768 touch', 'shell--default 1024 mouse', 'shell--default 1280 mouse', 'shell--default 1440 mouse',
  ]);
});

test('missing_storybook_build_fails_clearly', () => {
  const r = run(mkdtempSync(join(tmpdir(), 'responsive-')));
  assert.equal(r.status, 2);
  assert.match(r.stderr, /dist\/storybook is missing .*run "npm run build-storybook" first/);
  assert.doesNotMatch(r.stderr, /at .*\.mjs:\d+/); // a sentence, not a stack trace
});
