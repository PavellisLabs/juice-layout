import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkNoMaterial } from './check-no-material.mjs';

function fixture(bundles, pkgJsons = {}) {
  const dist = mkdtempSync(join(tmpdir(), 'no-material-'));
  for (const [pkg, files] of Object.entries(bundles)) {
    mkdirSync(join(dist, pkg, 'fesm2022'), { recursive: true });
    for (const [name, source] of Object.entries(files)) writeFileSync(join(dist, pkg, 'fesm2022', name), source);
    writeFileSync(join(dist, pkg, 'package.json'), JSON.stringify(pkgJsons[pkg] ?? { name: `@juice-js/${pkg}` }));
  }
  return dist;
}

test('fails on a bundle importing @angular/material/dialog', () => {
  const dist = fixture({ ui: { 'juice-js-ui.mjs': "import { MatDialog } from '@angular/material/dialog';\nexport const x = MatDialog;\n" } });
  try {
    const { violations } = checkNoMaterial({ distRoot: dist, packages: ['ui'] });
    assert.equal(violations.length, 1);
    assert.match(violations[0], /@angular\/material\/dialog/);
  } finally {
    rmSync(dist, { recursive: true, force: true });
  }
});

test('catches dynamic imports and re-exports', () => {
  const dist = fixture({
    ui: { 'juice-js-ui.mjs': "export * from '@angular/material/button';\nconst m = () => import('@angular/material/core');\n" },
  });
  try {
    assert.equal(checkNoMaterial({ distRoot: dist, packages: ['ui'] }).violations.length, 2);
  } finally {
    rmSync(dist, { recursive: true, force: true });
  }
});

test('follows an imported @juice-js package (core is one FESM file)', () => {
  const dist = fixture({
    layout: { 'juice-js-layout.mjs': "import { AsyncDialog } from '@juice-js/core';\nexport { AsyncDialog };\n" },
    core: { 'juice-js-core.mjs': "import { MatDialog } from '@angular/material/dialog';\nexport class AsyncDialog { m = MatDialog }\n" },
  });
  try {
    const { violations } = checkNoMaterial({ distRoot: dist, packages: ['layout'] });
    assert.equal(violations.length, 1);
    assert.match(violations[0], /core/);
  } finally {
    rmSync(dist, { recursive: true, force: true });
  }
});

test('follows a secondary entry point', () => {
  const dist = fixture({
    layout: { 'juice-js-layout.mjs': "import { ThemeService } from '@juice-js/ui/theme';\nexport { ThemeService };\n" },
    ui: {
      'juice-js-ui.mjs': 'export const ui = 1;\n',
      'juice-js-ui-theme.mjs': "import '@angular/material/core';\nexport class ThemeService {}\n",
    },
  });
  try {
    assert.equal(checkNoMaterial({ distRoot: dist, packages: ['layout'] }).violations.length, 1);
  } finally {
    rmSync(dist, { recursive: true, force: true });
  }
});

test('fails when package.json peers @angular/material', () => {
  const dist = fixture(
    { ui: { 'juice-js-ui.mjs': 'export const ui = 1;\n' } },
    { ui: { name: '@juice-js/ui', peerDependencies: { '@angular/material': '^22.0.0' } } },
  );
  try {
    assert.equal(checkNoMaterial({ distRoot: dist, packages: ['ui'] }).violations.length, 1);
  } finally {
    rmSync(dist, { recursive: true, force: true });
  }
});

test('passes a clean bundle; CDK and strings that mention material are fine', () => {
  const dist = fixture({
    ui: { 'juice-js-ui.mjs': "import { Overlay } from '@angular/cdk/overlay';\nexport const doc = 'see @angular/material docs';\nexport { Overlay };\n" },
  });
  try {
    const { violations, scanned } = checkNoMaterial({ distRoot: dist, packages: ['ui'] });
    assert.deepEqual(violations, []);
    assert.equal(scanned, 1);
  } finally {
    rmSync(dist, { recursive: true, force: true });
  }
});
