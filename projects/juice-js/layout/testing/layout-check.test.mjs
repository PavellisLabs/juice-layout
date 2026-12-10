// layoutViolations in a real browser: each kind it flags, injected into a minimal shell, and what it must let through.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import puppeteer from 'puppeteer-core';
import { layoutViolations } from './layout-check.mjs';

const CHROME = [process.env.CHROME_BIN, 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium']
  .find((p) => p && existsSync(p));
let browser;
before(async () => { browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] }); });
after(() => browser?.close());

/** The shell's frame: a 600x400 page whose content box is the one page scroll, holding `body`. */
async function violations(body) {
  const page = await browser.newPage();
  await page.setViewport({ width: 600, height: 400 });
  await page.setContent(`<style>html, body { margin: 0; height: 100%; overflow: hidden }
    .juice-shell__content { height: 100%; overflow: auto; }</style>
    <main class="juice-shell__content">${body}</main>`);
  const found = await page.evaluate(`(${layoutViolations})(document)`);
  await page.close();
  return found;
}
const kinds = (v) => v.map((x) => x.kind);

test('check_flags_injected_wide_block_in_shell_content', async () => {
  const v = await violations('<div style="width: 2000px; height: 4px"></div>');
  assert.deepEqual(kinds(v), ['doc-x']);
  assert.match(v[0].selector, /juice-shell__content/);
  assert.ok(v[0].px > 1000);
});

test('the shell content scrolling on y is the page, not a violation', async () => {
  assert.deepEqual(await violations('<div style="height: 3000px"></div>'), []);
});

test('check_allows_marked_x_region', async () => {
  const wide = '<div style="width: 2000px; height: 4px"></div>';
  assert.deepEqual(await violations(`<div data-juice-scroll="x" style="overflow-x: auto">${wide}</div>`), []);
  assert.deepEqual(await violations(`<div data-juice-scroll="both" aria-label="Rows" style="overflow: auto">${wide}</div>`), []);
  assert.deepEqual(kinds(await violations(`<div style="overflow-x: auto">${wide}</div>`)), ['region-x']);
});

test('check_flags_unnamed_y_scroll', async () => {
  const tall = '<div style="height: 1000px"></div>';
  assert.deepEqual(kinds(await violations(`<div style="height: 100px; overflow-y: auto">${tall}</div>`)), ['unnamed-y']);
  // Marked but nameless, or named but unmarked, still fails: a scroll region is both.
  assert.deepEqual(kinds(await violations(`<div data-juice-scroll="y" style="height: 100px; overflow-y: auto">${tall}</div>`)), ['unnamed-y']);
  assert.deepEqual(kinds(await violations(`<div aria-label="Spans" style="height: 100px; overflow-y: auto">${tall}</div>`)), ['unnamed-y']);
  assert.deepEqual(await violations(`<div data-juice-scroll="y" aria-label="Spans" style="height: 100px; overflow-y: auto">${tall}</div>`), []);
  // A box that could scroll but doesn't overflow is fine.
  assert.deepEqual(await violations('<div style="height: 100px; overflow-y: auto"><p>short</p></div>'), []);
  // A textarea scrolls its own value.
  assert.deepEqual(await violations(`<label>Note <textarea rows="2">${'line\n'.repeat(40)}</textarea></label>`), []);
});

test('check_flags_control_half_clipped', async () => {
  const v = await violations('<div style="width: 100px; overflow: hidden"><button style="width: 200px; height: 40px">Close</button></div>');
  assert.deepEqual(kinds(v), ['clipped-control']);
  assert.match(v[0].selector, /button/);
  // Fully out of its clip (a closed drawer), or 1px visually hidden: not on screen, not cut.
  assert.deepEqual(await violations('<div style="width: 100px; height: 40px; overflow: hidden; position: relative"><button style="position: absolute; left: 300px">Hidden</button></div>'), []);
  assert.deepEqual(await violations('<div style="width: 1px; height: 1px; overflow: hidden"><button>Skip</button></div>'), []);
});

test('check_ignores_aria_hidden', async () => {
  assert.deepEqual(await violations(`<div aria-hidden="true">
    <div style="height: 100px; overflow-y: auto"><div style="height: 1000px"></div></div>
    <div style="width: 50px; overflow: hidden"><button style="width: 200px">x</button></div></div>`), []);
  assert.deepEqual(await violations('<div inert><div style="height: 100px; overflow-y: auto"><div style="height: 1000px"></div></div></div>'), []);
});
