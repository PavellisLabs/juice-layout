// `node --test <dir>` runs the directory itself as a file (Node 22+ treats arguments as globs), and Node resolves a directory to its index.js.
// This entry loads the specs so the documented command `node --test projects/juice-js/design-tokens/test/` works.
Promise.all([import('./tokens.test.mjs'), import('./bridge-tailwind.test.mjs'), import('./responsive.test.mjs'), import('./badges.test.mjs'), import('./selection.test.mjs')]).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
