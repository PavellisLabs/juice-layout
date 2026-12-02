#!/usr/bin/env node
// Runs `node <script> [args]` (or `node --test <dir>` with --test) only when the target exists.
// Skeleton packages (design-tokens) get their build/test files in later slices; until then the
// Nx targets are a no-op instead of a failure.
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const [mode, target, ...rest] = process.argv.slice(2);
if (!mode || !target) {
  console.error('usage: run-if-exists.mjs <run|test> <path> [args]');
  process.exit(2);
}
if (!existsSync(target)) {
  console.log(`[run-if-exists] ${target} not present yet, skipping`);
  process.exit(0);
}
const args = mode === 'test' ? ['--test', target, ...rest] : [target, ...rest];
const r = spawnSync(process.execPath, args, { stdio: 'inherit' });
process.exit(r.status ?? 1);
