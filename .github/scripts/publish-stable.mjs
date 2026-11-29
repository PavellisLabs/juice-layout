// Publishes the six @juice-js packages from ./dist/juice-js at exactly one stable version.
// usage: node publish-stable.mjs <X.Y.Z> [--dry-run] [--pack-to=<dir>] [--dist=<dir>]
//   (default)      npm publish --tag latest for each package
//   --dry-run      npm publish --dry-run (nothing is uploaded)
//   --pack-to=DIR  npm pack into DIR instead of publishing (offline check of the tarballs)
// The version is written to each package.json and to every dependency that names another
// package in the set (peerDependencies / dependencies / devDependencies), as semantic-release-npm did.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';

// Publish order: a package is published after the ones it depends on.
const packages = ['core', 'localize', 'layout', 'auth', 'tenant', 'notifications'];
const scope = '@juice-js/';

const args = process.argv.slice(2);
const version = args.find((a) => !a.startsWith('--'));
const opt = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const dryRun = args.includes('--dry-run');
const packTo = opt('pack-to');
const dist = path.resolve(opt('dist') ?? 'dist/juice-js');

if (!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version ?? '')) {
  console.error(`Expected a plain X.Y.Z version, got '${version}'.`);
  process.exit(2);
}

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const run = (cmdArgs, opts = {}) =>
  execFileSync(npm, cmdArgs, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], shell: process.platform === 'win32', ...opts });

const names = new Set(packages.map((p) => scope + p));
const prepared = packages.map((p) => {
  const dir = path.join(dist, p);
  const file = path.join(dir, 'package.json');
  const pkg = JSON.parse(readFileSync(file, 'utf8'));
  if (pkg.name !== scope + p) throw new Error(`${file} is ${pkg.name}, expected ${scope + p}`);
  pkg.version = version;
  for (const field of ['peerDependencies', 'dependencies', 'devDependencies']) {
    for (const dep of Object.keys(pkg[field] ?? {})) {
      if (names.has(dep)) pkg[field][dep] = version;
    }
  }
  writeFileSync(file, JSON.stringify(pkg, null, 2) + '\n');
  return { dir, pkg };
});

if (packTo) mkdirSync(packTo, { recursive: true });

for (const { dir, pkg } of prepared) {
  const id = `${pkg.name}@${version}`;
  if (packTo) {
    console.log(`pack ${id}: ${run(['pack', dir, '--pack-destination', path.resolve(packTo)]).trim()}`);
    continue;
  }
  // Makes a re-run after a partial failure resume instead of failing with E403.
  const isPublished = () => {
    try {
      return run(['view', id, 'version'], { stdio: ['ignore', 'pipe', 'ignore'] }).trim() === version;
    } catch {
      return false; // E404: not published yet
    }
  };
  if (isPublished()) {
    console.log(`skip ${id}: already on the registry`);
    continue;
  }
  console.log(`${dryRun ? 'dry-run publish' : 'publish'} ${id} (dist-tag latest)`);
  try {
    run(['publish', dir, '--tag', 'latest', ...(dryRun ? ['--dry-run'] : [])], { stdio: 'inherit' });
  } catch (error) {
    // A concurrent or slow-registry second run can miss the version in `npm view` and then get E403
    // from publish. If the registry now confirms the version exists, that is a skip, not a failure.
    if (!dryRun && isPublished()) {
      console.log(`skip ${id}: published by another run (registry confirms ${version})`);
      continue;
    }
    throw error;
  }
}
