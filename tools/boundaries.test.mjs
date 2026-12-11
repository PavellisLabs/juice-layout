// Acceptance tests for the module boundaries (UI-M1 slice A). Run: node --test tools/
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const nxBin = join(root, 'node_modules', 'nx', 'dist', 'bin', 'nx.js');
const env = { ...process.env, NX_DAEMON: 'false', NX_NO_CLOUD: 'true' };

function nx(...args) {
  return execFileSync(process.execPath, [nxBin, ...args], { cwd: root, env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}

let eslint;
before(() => {
  // The boundary rule silently skips itself without a cached project graph, so build one first.
  nx('show', 'projects');
  eslint = new ESLint({ cwd: root });
});

async function lint(file, code) {
  const [result] = await eslint.lintText(code, { filePath: join(root, file) });
  return result.messages.map((m) => `${m.ruleId}: ${m.message}`);
}

const boundary = '@nx/enforce-module-boundaries';

test('ui importing layout fails', async () => {
  const msgs = await lint('projects/juice-js/ui/src/lib/x.ts', "import { PageComponent } from '@juice-js/layout';\nexport const x = PageComponent;\n");
  assert.ok(msgs.some((m) => m.startsWith(boundary)), msgs.join('\n'));
});

test('shared (core) importing notifications fails', async () => {
  const msgs = await lint('projects/juice-js/core/src/lib/x.ts', "import { NotificationsRoutingModule } from '@juice-js/notifications';\nexport const x = NotificationsRoutingModule;\n");
  assert.ok(msgs.some((m) => m.startsWith(boundary)), msgs.join('\n'));
});

test('layout importing ui passes', async () => {
  const msgs = await lint('projects/juice-js/layout/src/lib/x.ts', "import * as ui from '@juice-js/ui';\nexport const x = ui;\n");
  assert.deepEqual(msgs, []);
});

test('layout importing the ui theme entry point passes', async () => {
  const msgs = await lint('projects/juice-js/layout/src/lib/x.ts', "import * as t from '@juice-js/ui/theme';\nexport const x = t;\n");
  assert.deepEqual(msgs, []);
});

test('tokens and icons depend on nothing', async () => {
  const a = await lint('projects/juice-js/icons/src/lib/x.ts', "import * as u from '@juice-js/ui';\nexport const x = u;\n");
  assert.ok(a.some((m) => m.startsWith(boundary)), a.join('\n'));
  const b = await lint('projects/juice-js/ui/src/lib/y.ts', "import * as i from '@juice-js/icons';\nexport const y = i;\n");
  assert.deepEqual(b, []);
});

test('util (core) cannot depend on layout; layout may depend on core', async () => {
  const a = await lint('projects/juice-js/core/src/lib/x.ts', "import * as l from '@juice-js/layout';\nexport const x = l;\n");
  assert.ok(a.some((m) => m.startsWith(boundary)), a.join('\n'));
  const b = await lint('projects/juice-js/layout/src/lib/y.ts', "import * as c from '@juice-js/core';\nexport const y = c;\n");
  assert.deepEqual(b, []);
});

test('product features may use shared packages; apps may use product packages', async () => {
  const a = await lint('projects/juice-js/notifications/src/lib/x.ts', "import * as l from '@juice-js/layout';\nexport const x = l;\n");
  assert.deepEqual(a, []);
  const b = await lint('projects/app/src/app/x.ts', "import * as n from '@juice-js/notifications';\nexport const x = n;\n");
  assert.deepEqual(b, []);
});

test('existing code lints clean', async () => {
  const results = await eslint.lintFiles(['projects/**/*.ts']);
  const problems = results.flatMap((r) => r.messages.map((m) => `${r.filePath}: ${m.message}`));
  assert.deepEqual(problems, []);
  assert.ok(results.length > 100, `expected to lint the whole workspace, got ${results.length} files`);
});

test('nx lists every project with its tags', () => {
  const expected = {
    '@juice-js/design-tokens': ['scope:shared', 'type:tokens'],
    '@juice-js/icons': ['scope:shared', 'type:icons'],
    '@juice-js/ui': ['scope:shared', 'type:ui'],
    '@juice-js/layout': ['scope:shared', 'type:layout'],
    '@juice-js/core': ['scope:shared', 'type:util'],
    '@juice-js/localize': ['scope:shared', 'type:feature'],
    '@juice-js/auth': ['scope:shared', 'type:feature'],
    '@juice-js/tenant': ['scope:shared', 'type:feature'],
    '@juice-js/notifications': ['scope:product', 'type:feature'],
    app: ['scope:app', 'type:app'],
    storybook: ['scope:app', 'type:app'], // it shows the notifications inbox too (a product package), like the playground
  };
  const names = JSON.parse(nx('show', 'projects', '--json')).sort();
  assert.deepEqual(names, Object.keys(expected).sort());
  for (const [name, tags] of Object.entries(expected)) {
    const project = JSON.parse(nx('show', 'project', name, '--json'));
    // Nx adds its own npm:* tags to publishable packages; only ours matter here.
    const ours = project.tags.filter((t) => t.startsWith('scope:') || t.startsWith('type:'));
    assert.deepEqual(ours.sort(), [...tags].sort(), name);
  }
});

test('a tokens change affects tokens and its dependants only', () => {
  const affected = nx('show', 'projects', '--affected', '--files=projects/juice-js/design-tokens/package.json', '--json');
  const names = JSON.parse(affected);
  assert.ok(names.includes('@juice-js/design-tokens'));
  assert.ok(names.includes('@juice-js/ui'), 'ui depends on tokens');
  assert.ok(!names.includes('@juice-js/core'));
  assert.ok(!names.includes('@juice-js/icons'));
});

test('nx.json carries no Nx Cloud id', () => {
  const nxJson = JSON.parse(readFileSync(join(root, 'nx.json'), 'utf8'));
  assert.equal(nxJson.nxCloudId, undefined);
  assert.equal(nxJson.nxCloudAccessToken, undefined);
});
