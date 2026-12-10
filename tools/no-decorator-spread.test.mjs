// The packages are published in partial compilation, which drops a spread inside a component's decorator: the six feedback components
// shipped without their styles or OnPush that way (3.2.0-alpha.1). Decorators spell their properties out.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? (e.name === 'node_modules' ? [] : files(join(dir, e.name))) : e.name.endsWith('.ts') && !e.name.endsWith('.spec.ts') ? [join(dir, e.name)] : []);

test('no_spread_in_component_or_directive_decorators', () => {
  const found = [];
  for (const file of files('projects/juice-js')) {
    const src = readFileSync(file, 'utf8');
    for (const m of src.matchAll(/@(Component|Directive)\(\{([\s\S]*?)\n\}\)/g)) {
      if (/^\s*\.\.\./m.test(m[2])) found.push(file);
    }
  }
  assert.deepEqual(found, []);
});
