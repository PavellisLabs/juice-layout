#!/usr/bin/env node
// Builds @juice-js/design-tokens into dist/juice-js/design-tokens: css/juice.css, scss/*, tailwind/theme.css, MAPPING.md, README.md, package.json.
// No dependencies. Usage: node projects/juice-js/design-tokens/build.mjs [--out <dir>]
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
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
const mapping = mappingMd();
write('MAPPING.md', mapping);
// Committed copies (MAPPING.md, and the breakpoints the Angular libraries read without a build-time dependency on this package)
// are refreshed by the default build only. A build into another directory (--out, as the tests do) never touches the source tree,
// so the drift tests compare the committed files with the generator and can fail. Each copy keeps its line endings.
if (outArg < 0) {
  const sync = (file, text) => {
    const crlf = existsSync(file) && readFileSync(file, 'utf8').includes('\r\n');
    writeFileSync(file, crlf ? text.replace(/\r?\n/g, '\r\n') : text);
  };
  sync(join(here, 'MAPPING.md'), mapping);
  sync(resolve(here, '../ui/src/lib/responsive/breakpoints.ts'), breakpointsTs());
}
for (const f of ['README.md', 'package.json']) copyFileSync(join(here, f), join(out, f));
console.log(`design-tokens built into ${out}`);
