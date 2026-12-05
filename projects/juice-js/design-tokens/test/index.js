// `node --test <dir>` runs the directory itself as a file (Node 22+ treats arguments as globs), and Node resolves a directory to its index.js.
// This entry loads every *.test.mjs here so the documented command `node --test projects/juice-js/design-tokens/test/` works.
Promise.all([import('./badges.test.mjs'), import('./bridge-tailwind.test.mjs'), import('./card.test.mjs'), import('./chart.test.mjs'), import('./count.test.mjs'), import('./delta.test.mjs'), import('./responsive.test.mjs'), import('./selection.test.mjs'), import('./table.test.mjs'), import('./tabs.test.mjs'), import('./tokens.test.mjs')]).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
