// publish-retry.sh: a publish step that fails on npm's TLOG_CREATE_ENTRY_ERROR is published again, same version, from its
// pkgRoot; any other failure fails at once. A fake `npm` on PATH records its calls.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

const script = new URL('./publish-retry.sh', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const bash = process.platform === 'win32' ? execFileSync('where', ['bash']).toString().split(/\r?\n/).find((p) => /Git/i.test(p)) ?? 'bash' : 'bash';

function run({ step, onNpm = false, publishFails = false, version = '3.2.0-alpha.12' }) {
  const dir = mkdtempSync(join(tmpdir(), 'publish-retry-'));
  mkdirSync(join(dir, 'dist/juice-js/core'), { recursive: true });
  writeFileSync(join(dir, 'dist/juice-js/core/package.json'), JSON.stringify({ name: '@juice-js/core', version }));
  mkdirSync(join(dir, 'bin'));
  // npm view answers with the version only when it is "on npm"; npm publish succeeds unless publishFails. Every call is logged.
  writeFileSync(join(dir, 'bin/npm'), `#!/usr/bin/env bash\necho "$*" >> "${dir.replace(/\\/g, '/')}/calls"\n[ "$1" = view ] && ${onNpm ? 'echo "$2" | sed "s/.*@//"' : 'true'}\n${publishFails ? '[ "$1" = publish ] && { echo TLOG_CREATE_ENTRY_ERROR; exit 1; }\n' : ''}exit 0\n`, { mode: 0o755 });
  const r = spawnSync(bash, [script, 'bash', '-c', step, '_', '--pkgRoot=./dist/juice-js/core'], {
    cwd: dir, encoding: 'utf8', env: { ...process.env, PATH: `${join(dir, 'bin')}${process.platform === 'win32' ? ';' : ':'}${process.env.PATH}`, PUBLISH_RETRY_WAITS: '0 0', NPM_TOKEN: 'x' },
  });
  const calls = existsSync(join(dir, 'calls')) ? readFileSync(join(dir, 'calls'), 'utf8').trim().split('\n') : [];
  return { status: r.status, calls };
}

test('a step that succeeds is not retried', () => {
  assert.deepEqual(run({ step: 'exit 0' }), { status: 0, calls: [] });
});

test('another failure fails at once', () => {
  assert.deepEqual(run({ step: 'echo "npm ERR! code E403"; exit 1' }), { status: 1, calls: [] });
});

test('TLOG_CREATE_ENTRY_ERROR publishes the same version again, on its prerelease dist-tag', () => {
  const { status, calls } = run({ step: 'echo "npm ERR! code TLOG_CREATE_ENTRY_ERROR"; exit 1' });
  assert.equal(status, 0);
  assert.equal(calls[0], 'view @juice-js/core@3.2.0-alpha.12 version');
  assert.match(calls[1], /^publish \.\/\.\/dist\/juice-js\/core --tag alpha --userconfig /);
  assert.equal(calls.length, 2);
});

test('a stable version goes to latest', () => {
  const { calls } = run({ step: 'echo TLOG_CREATE_ENTRY_ERROR; exit 1', version: '3.2.0' });
  assert.match(calls[1], / --tag latest /);
});

test('a version already on npm is not published again', () => {
  const { status, calls } = run({ step: 'echo TLOG_CREATE_ENTRY_ERROR; exit 1', onNpm: true });
  assert.equal(status, 0);
  assert.deepEqual(calls, ['view @juice-js/core@3.2.0-alpha.12 version']);
});

test('it gives up after two more attempts', () => {
  const { status, calls } = run({ step: 'echo TLOG_CREATE_ENTRY_ERROR; exit 1', publishFails: true });
  assert.equal(status, 1);
  assert.deepEqual(calls.map((c) => c.split(' ')[0]), ['view', 'publish', 'view', 'publish']);
});
