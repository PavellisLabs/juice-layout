// The layout contract, checked in a live page (layout README "Layout"): the shell content is the one page scroll. It flags
//   doc-x           the document or the shell content scrolling sideways;
//   region-x        any other box overflowing sideways that isn't marked data-juice-scroll="x" (or "both");
//   unnamed-y       a box scrolling on y that isn't the page and isn't a named scroll region (data-juice-scroll="y" or "both", plus an accessible name);
//   clipped-control a visible control cut by an ancestor whose overflow hides it.
// Anything under aria-hidden or inert is skipped. Self-contained on purpose: test tools pass it to page.evaluate, which sends only its source.
// Usage: import { layoutViolations } from '@juice-js/layout/testing/layout-check.mjs'; await page.evaluate(layoutViolations);

/** @returns {{ kind: 'doc-x' | 'region-x' | 'unnamed-y' | 'clipped-control', selector: string, px: number }[]} */
export function layoutViolations(doc = document) {
  const win = doc.defaultView;
  const page = doc.querySelector('.juice-shell__content');
  const out = [];
  const hidden = (el) => !!el.closest('[aria-hidden="true"], [inert]');
  const path = (el) => {
    const parts = [];
    for (let e = el; e && e.nodeType === 1 && parts.length < 4; e = e.parentElement) {
      parts.unshift(e.tagName.toLowerCase() + (e.id ? `#${e.id}` : '') + [...e.classList].slice(0, 2).map((c) => `.${c}`).join(''));
      if (e.id) break;
    }
    return parts.join(' > ');
  };
  const axes = (el) => {
    const tokens = (el.getAttribute('data-juice-scroll') ?? '').split(/\s+/);
    return { x: tokens.includes('x') || tokens.includes('both'), y: tokens.includes('y') || tokens.includes('both') };
  };
  const named = (el) => !!(el.getAttribute('aria-label')?.trim() || el.getAttribute('aria-labelledby')?.trim());
  const scrolls = (value) => value === 'auto' || value === 'scroll';
  const root = doc.scrollingElement ?? doc.documentElement;

  for (const box of [root, page].filter(Boolean)) {
    const px = box.scrollWidth - box.clientWidth;
    if (px > 0) out.push({ kind: 'doc-x', selector: box === root ? 'document' : path(box), px });
  }

  for (const el of doc.body.querySelectorAll('*')) {
    if (el === page || hidden(el)) continue;
    const cs = win.getComputedStyle(el);
    const x = el.scrollWidth - el.clientWidth;
    const y = el.scrollHeight - el.clientHeight;
    if (x > 1 && scrolls(cs.overflowX) && !axes(el).x) out.push({ kind: 'region-x', selector: path(el), px: x });
    // A textarea or a list box scrolls its own value: a labelled control, not a region.
    if (y > 1 && scrolls(cs.overflowY) && !el.matches('textarea, select') && !(axes(el).y && named(el))) out.push({ kind: 'unnamed-y', selector: path(el), px: y });
  }

  const controls = 'button, a[href], input:not([type=hidden]), textarea, select, [role=button], [role=tab], [role=checkbox], [role=switch], [role=option], [role=menuitem]';
  for (const el of doc.body.querySelectorAll(controls)) {
    const r = el.getBoundingClientRect();
    // Zero-size or 1px (visually hidden) controls aren't on screen to be cut.
    if (r.width <= 1 || r.height <= 1 || hidden(el) || win.getComputedStyle(el).visibility === 'hidden') continue;
    for (let a = el.parentElement; a && a !== doc.body; a = a.parentElement) {
      const cs = win.getComputedStyle(a);
      if (!/hidden|clip/.test(cs.overflowX + cs.overflowY)) continue;
      const c = a.getBoundingClientRect();
      // A 1px clip is the visually-hidden pattern: its control is for screen readers, not cut.
      if (c.width <= 1 || c.height <= 1) break;
      const visible = Math.max(0, Math.min(r.right, c.right) - Math.max(r.left, c.left)) * Math.max(0, Math.min(r.bottom, c.bottom) - Math.max(r.top, c.top));
      const cut = r.width * r.height - visible;
      // Part-cut only: a control scrolled or slid fully out of its clip (a closed drawer) isn't on screen to be read.
      if (visible > 0 && cut > 1) { out.push({ kind: 'clipped-control', selector: path(el), px: Math.round(cut / Math.max(r.height, 1)) }); break; }
    }
  }
  return out;
}
