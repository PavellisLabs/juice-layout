#!/usr/bin/env node
// Builds @juice-js/design-tokens into dist/juice-js/design-tokens: css/juice.css, scss/*, tailwind/theme.css, MAPPING.md, README.md, package.json.
// No dependencies. Usage: node projects/juice-js/design-tokens/build.mjs [--out <dir>]
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  breakpointsDts, breakpointsJs, breakpointsScss, breakpointsTs, bridgeScss, indexScss, mappingMd, tailwindTheme, tokensCss, tokensScss,
} from './src/generate.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const outArg = process.argv.indexOf('--out');
const out = outArg > 0 ? resolve(process.argv[outArg + 1]) : resolve(here, '../../../dist/juice-js/design-tokens');

function write(rel, content) {
  const file = join(out, rel);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}

const css = tokensCss();
write('css/juice.css', css);
write('scss/_index.scss', indexScss());
write('scss/_tokens.scss', tokensScss(css));
write('scss/_material-bridge.scss', bridgeScss());
write('scss/_breakpoints.scss', breakpointsScss());
write('tailwind/theme.css', tailwindTheme());
write('js/breakpoints.mjs', breakpointsJs());
write('js/breakpoints.d.ts', breakpointsDts());
// The Angular libraries read the breakpoints from a committed copy (no build-time dependency on this package); the tests fail if it drifts.
writeFileSync(resolve(here, '../ui/src/lib/responsive/breakpoints.ts'), breakpointsTs());
const mapping = mappingMd();
write('MAPPING.md', mapping);
writeFileSync(join(here, 'MAPPING.md'), mapping); // committed copy, regenerated on every build
for (const f of ['README.md', 'package.json']) copyFileSync(join(here, f), join(out, f));
console.log(`design-tokens built into ${out}`);
