// `node --test <dir>` runs the directory itself as a file (Node 22+ treats arguments as globs), and Node resolves a directory to its index.js.
// This entry loads every *.test.mjs here (read from the folder, so a new file can't be left out) so the documented command
// `node --test projects/juice-js/design-tokens/test/` works.
const { readdirSync } = require('node:fs');
const { pathToFileURL } = require('node:url');
const { join } = require('node:path');
Promise.all(readdirSync(__dirname).filter((f) => f.endsWith('.test.mjs')).sort().map((f) => import(pathToFileURL(join(__dirname, f)).href))).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
