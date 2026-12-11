#!/usr/bin/env node
// Axe run over the static Storybook build (dist/storybook): every component story in light and dark, for each accent.
// Storybook 11's test runner (addon-vitest) does not support @storybook/angular, so this drives Chrome directly.
// Self-test: a story with an injected contrast violation must be reported, otherwise the run fails.
// Usage: node projects/storybook/tools/a11y-check.mjs [--modes light,dark] [--accents indigo,teal,violet]
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { createRequire } from 'node:module';
import puppeteer from 'puppeteer-core';

const require = createRequire(import.meta.url);
const root = resolve('dist/storybook');
const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const arg = (name, dflt) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1].split(',') : dflt;
};
const modes = arg('modes', ['light', 'dark']);
const accents = arg('accents', ['pavellis', 'indigo', 'teal', 'violet']);

const CHROME = [
  process.env.CHROME_BIN,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
].find((p) => p && existsSync(p));
if (!CHROME) throw new Error('No Chrome found: set CHROME_BIN');
if (!existsSync(join(root, 'index.json'))) throw new Error('dist/storybook is missing: run build-storybook first');

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.map': 'application/json' };
const server = createServer((req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '');
  const file = join(root, path || 'index.html');
  if (!file.startsWith(root) || !existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}`;

const index = JSON.parse(readFileSync(join(root, 'index.json'), 'utf8'));
const stories = Object.values(index.entries).filter((e) => e.type === 'story');
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage();
// A story's console errors: a play function that throws is reported only there.
let consoleErrors = [];
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });

async function check(id, mode, accent, inject) {
  consoleErrors = [];
  await page.goto(`${base}/iframe.html?id=${id}&viewMode=story&globals=mode:${mode};accent:${accent}`, { waitUntil: 'networkidle0' });
  await page.waitForSelector('#storybook-root > *, #storybook-root:not(:empty)', { timeout: 15000 });
  await page.evaluate(() => document.fonts.ready);
  if (inject) {
    await page.evaluate(() => {
      const el = document.createElement('p');
      el.textContent = 'low contrast text';
      el.setAttribute('style', 'color:#bbbbbb;background:#ffffff');
      document.getElementById('storybook-root').appendChild(el);
    });
  }
  await page.evaluate(axeSource);
  // Storybook's a11y addon runs axe in the preview after a story renders (and after its play function), and axe refuses
  // a second concurrent run. Wait for that run to finish instead of failing the story on a race.
  const violations = await page.evaluate(async () => {
    for (let attempt = 0; ; attempt++) {
      try {
        // A dialog, drawer or menu a story opens renders in the CDK overlay container, outside the story root: check it too.
        const overlay = document.querySelector('.cdk-overlay-container')?.childElementCount;
        const context = overlay ? { include: [['#storybook-root'], ['.cdk-overlay-container']] } : '#storybook-root';
        const r = await axe.run(context, { rules: { region: { enabled: false } } });
        return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')} (${v.help})`);
      } catch (e) {
        if (attempt >= 100 || !/already running/i.test(String(e))) throw e;
        await new Promise((r) => setTimeout(r, 100));
      }
    }
  });
  return [...consoleErrors.map((e) => `console error: ${e}`), ...violations];
}

// Findings owned by another slice, reported as warnings until fixed (remove the entry with the fix).
const KNOWN = {};

let failures = 0;
let known = 0;
let runs = 0;
const injected = await check(stories[0].id, 'light', 'indigo', true);
if (!injected.some((v) => v.startsWith('color-contrast'))) {
  console.error('SELF-TEST FAILED: an injected contrast violation was not reported');
  failures++;
}
for (const s of stories) {
  for (const mode of modes) {
    for (const accent of accents) {
      runs++;
      let violations = await check(s.id, mode, accent, false);
      const k = KNOWN[s.id];
      if (k && violations.length && violations.every((v) => v.startsWith(k))) {
        known++;
        violations = [];
      }
      if (violations.length) {
        failures++;
        console.error(`FAIL ${s.id} [${mode}/${accent}]\n  ${violations.join('\n  ')}`);
      }
    }
  }
}
await browser.close();
server.close();
console.log(`a11y: ${stories.length} stories x ${modes.length} modes x ${accents.length} accents = ${runs} runs, ${failures} failing, ${known} known (see KNOWN)`);
process.exit(failures ? 1 : 0);
