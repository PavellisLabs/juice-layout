// The workflows build the libraries one way: `npm run build:libs`, in the Nx graph's dependency order. A hand-written list of
// `ng build` steps ran localize before ui once localize came to use ui (#69), and the alpha publish failed while every PR
// passed. Each PR builds every library from an empty dist with the same command, so such a break fails the PR instead.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';

const dir = new URL('../.github/workflows/', import.meta.url);
const workflows = readdirSync(dir).filter((f) => f.endsWith('.yml'));
const text = (f) => readFileSync(new URL(f, dir), 'utf8');

test('no workflow builds a library on its own, outside the Nx order', () => {
  for (const f of workflows) {
    const steps = text(f).split('\n').filter((l) => /run:\s*(npm run build @juice-js|npx ng build|ng build) /.test(l));
    assert.deepEqual(steps, [], `${f} builds libraries by hand`);
  }
});

test('the publishes and every pull request build all libraries with build:libs', () => {
  for (const f of ['alpha-publish.yml', 'release-publish.yml', 'pull-request.yml']) {
    assert.match(text(f), /run: npm run build:libs/, `${f} does not run build:libs`);
  }
});

test('a package publishes with every workspace package it peers as a local package', () => {
  const pkg = (name) => JSON.parse(readFileSync(new URL(`../projects/juice-js/${name}/package.json`, import.meta.url), 'utf8'));
  for (const f of ['alpha-publish.yml', 'release-publish.yml']) {
    for (const line of text(f).split('\n')) {
      const m = line.match(/--pkgRoot=\.\/dist\/juice-js\/([a-z-]+)(?:\s+--localPackages=(\S+))?/);
      if (!m) continue;
      const local = new Set((m[2] ?? '').split(',').filter(Boolean));
      const peers = Object.keys(pkg(m[1]).peerDependencies ?? {}).filter((p) => p.startsWith('@juice-js/'));
      for (const peer of peers) assert.ok(local.has(peer), `${f}: ${m[1]} peers ${peer} but does not list it in --localPackages`);
    }
  }
});

test('every publish step goes through publish-retry.sh', () => {
  for (const f of ['alpha-publish.yml', 'release-publish.yml']) {
    const steps = text(f).split('\n').filter((l) => /--pkgRoot=/.test(l));
    assert.ok(steps.length > 0, `${f} has no publish step`);
    for (const s of steps) assert.match(s, /run: bash tools\/publish-retry\.sh npx /, `${f}: ${s.trim()} publishes without the retry`);
  }
});
