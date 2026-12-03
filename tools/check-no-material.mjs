#!/usr/bin/env node
// Fails when a Material-free Juice package pulls in @angular/material.
//
// Checked packages (default): design-tokens, icons, ui, layout, core, localize, auth, tenant, notifications (all of them since M2).
// For each one we read the built dist
//   - package.json: @angular/material must not be a peer, regular or optional dependency
//   - every FESM bundle (fesm2022/*.mjs): no import / dynamic import / export-from of @angular/material[/...]
//   - every @juice-js/* package those bundles import, followed transitively, bundle by bundle.
//     Core ships one FESM file, so a top-level Material import anywhere in core counts for everything that imports core.
//
// Usage: node tools/check-no-material.mjs [--dist dist/juice-js] [pkg ...]
// Exit 0: clean. Exit 1: violations (printed). Exit 2: usage or nothing to check.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const DEFAULT_PACKAGES = ['design-tokens', 'icons', 'ui', 'layout', 'core', 'localize', 'auth', 'tenant', 'notifications'];
const FORBIDDEN = /^@angular\/material(\/|$)/;
const SPECIFIER = /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(['"])([^'"\n]+)\1/g;

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return undefined;
  }
}

function specifiersOf(source) {
  const found = new Set();
  for (const m of source.matchAll(SPECIFIER)) found.add(m[2]);
  return found;
}

function fesmFiles(pkgDir) {
  const dir = join(pkgDir, 'fesm2022');
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.mjs'))
    .map((f) => join(dir, f));
}

/** @juice-js/ui/theme -> { pkg: 'ui', file: 'juice-js-ui-theme.mjs' } */
function juicePackageOf(specifier) {
  const m = /^@juice-js\/([^/]+)(?:\/(.+))?$/.exec(specifier);
  return m ? { pkg: m[1], entry: m[2] } : undefined;
}

export function checkNoMaterial({ distRoot, packages = DEFAULT_PACKAGES }) {
  const violations = [];
  const checkedBundles = new Set();
  const checkedPackages = new Set();
  let scanned = 0;

  function checkPackageJson(pkg, pkgDir) {
    if (checkedPackages.has(pkg)) return;
    checkedPackages.add(pkg);
    const json = readJson(join(pkgDir, 'package.json'));
    if (!json) return;
    for (const field of ['dependencies', 'peerDependencies', 'optionalDependencies']) {
      for (const name of Object.keys(json[field] ?? {})) {
        if (FORBIDDEN.test(name)) violations.push(`${pkg}/package.json: ${field} lists ${name}`);
      }
    }
  }

  function checkBundle(file, via) {
    if (checkedBundles.has(file)) return;
    checkedBundles.add(file);
    scanned++;
    const source = readFileSync(file, 'utf8');
    for (const spec of specifiersOf(source)) {
      if (FORBIDDEN.test(spec)) {
        violations.push(`${file.replace(distRoot, '').replace(/^[\\/]/, '')}: imports ${spec} (reached via ${via})`);
      }
      const dep = juicePackageOf(spec);
      if (dep) {
        const depDir = join(distRoot, dep.pkg);
        if (!existsSync(depDir)) {
          console.warn(`warning: ${spec} is imported but ${depDir} is not built; skipped`);
          continue;
        }
        checkPackageJson(dep.pkg, depDir);
        const name = dep.entry ? `juice-js-${dep.pkg}-${dep.entry.replace(/\//g, '-')}.mjs` : `juice-js-${dep.pkg}.mjs`;
        const bundle = join(depDir, 'fesm2022', name);
        if (existsSync(bundle)) checkBundle(bundle, via);
        else console.warn(`warning: no FESM bundle for ${spec} at ${bundle}`);
      }
    }
  }

  for (const pkg of packages) {
    const pkgDir = join(distRoot, pkg);
    if (!existsSync(pkgDir)) {
      console.warn(`warning: ${pkgDir} is not built; skipped`);
      continue;
    }
    checkPackageJson(pkg, pkgDir);
    for (const file of fesmFiles(pkgDir)) checkBundle(file, `@juice-js/${pkg}`);
  }
  return { violations, scanned };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  let distRoot = 'dist/juice-js';
  const packages = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--dist') distRoot = args[++i];
    else packages.push(args[i]);
  }
  const { violations, scanned } = checkNoMaterial({
    distRoot: resolve(distRoot),
    packages: packages.length ? packages : DEFAULT_PACKAGES,
  });
  if (violations.length) {
    console.error(`check-no-material: ${violations.length} violation(s)`);
    for (const v of violations) console.error(`  ${v}`);
    process.exit(1);
  }
  if (scanned === 0) {
    console.error('check-no-material: no bundles found to check (build the packages first)');
    process.exit(2);
  }
  console.log(`check-no-material: ${scanned} bundle(s) clean`);
}
