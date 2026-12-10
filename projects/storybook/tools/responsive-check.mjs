#!/usr/bin/env node
// Responsive check over the static Storybook build (dist/storybook): every story at 320, 375, 768, 1024, 1280 and 1440px, with a mouse and
// (up to 1023px) with touch emulation. Fails when
//   - the layout contract breaks (layoutViolations: the page or the shell content scrolls sideways, an unmarked box overflows sideways,
//     a box scrolls on y without being a named scroll region, a control is cut by its container), or
//   - a visible control's target is under 24x24 with a mouse or 44x44 with touch (WCAG 2.5.8 / the touch layer), counting the
//     invisible hit area the controls draw (::before/::after) and a wrapping <label>. Links inside running text are exempt.
// Self-tests: an injected 2000px-wide block must be reported, and an injected 16px button as a small target.
// Usage: node projects/storybook/tools/responsive-check.mjs [--widths 320,375,768,1024,1280,1440] [--stories <id-substring>] [--plan]
//   --plan lists the runs (story, width, pointer) without a browser.
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { layoutViolations } from '../../juice-js/layout/testing/layout-check.mjs';

const root = resolve('dist/storybook');
const arg = (name, dflt) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : dflt;
};
const widths = arg('widths', '320,375,768,1024,1280,1440').split(',').map(Number);
const filter = arg('stories', '');
if (!existsSync(join(root, 'index.json'))) {
  console.error(`dist/storybook is missing (no ${join(root, 'index.json')}): run "npm run build-storybook" first`);
  process.exit(2);
}
const index = JSON.parse(readFileSync(join(root, 'index.json'), 'utf8'));
const stories = Object.values(index.entries).filter((e) => e.type === 'story' && e.id.includes(filter));
const plan = stories.flatMap((s) => widths.flatMap((width) => (width < 1024 ? [false, true] : [false]).map((touch) => ({ id: s.id, width, touch }))));
if (process.argv.includes('--plan')) {
  for (const r of plan) console.log(`${r.id} ${r.width} ${r.touch ? 'touch' : 'mouse'}`);
  process.exit(0);
}
const { default: puppeteer } = await import('puppeteer-core');
const CHROME = [
  process.env.CHROME_BIN,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
].find((p) => p && existsSync(p));
if (!CHROME) throw new Error('No Chrome found: set CHROME_BIN');

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  const p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^[\\/]+/, '');
  const file = join(root, p || 'index.html');
  if (!file.startsWith(root) || !existsSync(file)) return void res.writeHead(404).end();
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}`;

// Docs-only foundations (swatch tables, the interaction grid) are reference sheets, not layouts: they are exempt from the target
// check, never from the overflow check.
const REFERENCE = /^foundations-|--docs$/;
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--force-prefers-no-reduced-motion'] });

/** Controls under the minimum target, as the page is. */
function measure(min) {
  const sel = 'button, a[href], input:not([type=hidden]), textarea, select, [role=button], [role=option], [role=menuitem], [role=menuitemradio], [role=tab], [role=switch], [role=checkbox]';
  const small = [];
  for (const el of document.querySelectorAll(sel)) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden') continue;
    if (el.closest('[aria-hidden="true"], [inert]')) continue;
    // A link inside running text is exempt (WCAG 2.5.8 "inline").
    if (el.matches('a') && el.parentElement && /^(P|LI|SPAN|TD|DD)$/.test(el.parentElement.tagName) && el.parentElement.textContent.trim().length > el.textContent.trim().length + 10) continue;
    let w = r.width;
    let h = r.height;
    for (const pseudo of ['::before', '::after']) {
      const cs = getComputedStyle(el, pseudo);
      if (cs.content === 'none' || cs.position !== 'absolute') continue;
      w = Math.max(w, parseFloat(cs.width) || 0);
      h = Math.max(h, parseFloat(cs.height) || 0);
    }
    const label = el.closest('label');
    if (label) {
      const lr = label.getBoundingClientRect();
      w = Math.max(w, lr.width);
      h = Math.max(h, lr.height);
    }
    if (w + 0.5 < min || h + 0.5 < min) {
      const name = (el.getAttribute('aria-label') || el.textContent || el.getAttribute('name') || el.tagName).trim().slice(0, 30);
      small.push(`${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''} "${name}" ${Math.round(w)}x${Math.round(h)}`);
    }
  }
  return small;
}

async function check(id, width, touch, inject) {
  const page = await browser.newPage();
  await page.setViewport({ width, height: 900, deviceScaleFactor: 1, isMobile: touch, hasTouch: touch });
  if (touch) await (await page.createCDPSession()).send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  // The viewport global would resize the iframe's own content; the page itself is the device here.
  await page.goto(`${base}/iframe.html?id=${id}&viewMode=story&globals=mode:light;viewport:`, { waitUntil: 'networkidle0' });
  await page.waitForSelector('#storybook-root > *', { timeout: 15000 });
  await page.evaluate(() => document.fonts.ready);
  await new Promise((r) => setTimeout(r, 300));
  if (inject) {
    await page.evaluate(() => {
      const wide = document.createElement('div');
      wide.style.cssText = 'width: 2000px; height: 4px';
      const tiny = document.createElement('button');
      tiny.textContent = 'x';
      tiny.style.cssText = 'all: unset; display: inline-block; width: 16px; height: 16px';
      document.getElementById('storybook-root').append(wide, tiny);
    });
  }
  const small = await page.evaluate(measure, touch ? 44 : 24);
  // The function's own source, run in the page (page.evaluate sends only that).
  const violations = await page.evaluate(`(${layoutViolations})(document)`);
  await page.close();
  return { small, violations };
}

let failures = 0;
let runs = 0;
const self = await check(stories[0].id, 375, true, true);
if (!self.violations.some((v) => v.kind === 'doc-x') || !self.small.some((s) => s.includes('16x16'))) {
  console.error('SELF-TEST FAILED: an injected overflow or a 16px target was not reported', JSON.stringify(self));
  failures++;
}
for (const { id, width, touch } of plan) {
  runs++;
  const { small, violations } = await check(id, width, touch, false);
  const problems = violations.slice(0, 6).map((v) => `${v.kind} ${v.selector} (${v.px}px)`);
  if (violations.length > 6) problems.push(`(+${violations.length - 6} more)`);
  if (!REFERENCE.test(id) && small.length) problems.push(`targets under ${touch ? 44 : 24}px: ${small.slice(0, 6).join('; ')}${small.length > 6 ? ` (+${small.length - 6})` : ''}`);
  if (problems.length) {
    failures++;
    console.error(`FAIL ${id} [${width}px, ${touch ? 'touch' : 'mouse'}]\n  ${problems.join('\n  ')}`);
  }
}
await browser.close();
server.close();
console.log(`responsive: ${stories.length} stories, ${runs} runs (widths ${widths.join('/')}; touch below 1024), ${failures} failing`);
process.exit(failures ? 1 : 0);
