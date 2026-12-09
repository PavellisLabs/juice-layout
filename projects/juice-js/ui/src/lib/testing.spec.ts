// Shared spec helpers (not shipped: spec files are excluded from the library build).
// The tokens are the real built @juice-js/design-tokens: the ui test target loads dist/juice-js/design-tokens/css/juice.css
// and testing/bridge.scss as Karma styles, so axe checks the real contrast per mode and accent.
import axe from 'axe-core';

let installed = false;
/** Gives the page the body colours a real app has (the tokens CSS itself does not style body). */
export function installTokens(): void {
  if (installed) return;
  installed = true;
  const style = document.createElement('style');
  style.textContent = 'body { background: var(--juice-color-bg); color: var(--juice-color-text); }';
  document.head.appendChild(style);
}

export type Mode = 'light' | 'dark';
export const MODES: Mode[] = ['light', 'dark'];
export const ACCENTS = ['pavellis', 'indigo', 'teal', 'violet'];

export function setTheme(mode: Mode, accent = 'indigo'): void {
  installTokens();
  document.documentElement.setAttribute('data-theme', mode);
  document.documentElement.setAttribute('data-accent', accent);
}

export function resetTheme(): void {
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.removeAttribute('data-accent');
}

/**
 * Waits for every finite animation on the page to end. axe measures colours as drawn: a list caught in its open fade (opacity
 * rising from 0) has a lower contrast than at rest. That made the select's axe check fail now and then on a slower runner
 * (the alpha publish of 3 Dec, light/violet). Specs also run without motion (testing/bridge.scss); this is the backstop for
 * an animation started from script. Infinite animations (spinners) are left alone.
 */
export async function animationsSettled(): Promise<void> {
  const finite = document.getAnimations().filter((a) => a.effect?.getComputedTiming().endTime !== Infinity);
  await Promise.all(finite.map((a) => a.finished.catch(() => undefined)));
}

/** Runs axe on `root` once animations have settled, and returns "rule: target" strings for every violation. */
export async function axeViolations(roots: Element | Element[]): Promise<string[]> {
  await animationsSettled();
  const out: string[] = [];
  for (const root of Array.isArray(roots) ? roots : [roots]) {
    const result = await axe.run(root, { rules: { region: { enabled: false } } });
    out.push(...result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')} (${v.help})`));
  }
  return out;
}

type Roots = Element | Element[];

/** Runs `render` (which renders the part and returns the elements to check) for every mode and accent, expecting no violations. */
export async function expectAxeCleanEverywhere(render: () => Promise<Roots> | Roots): Promise<void> {
  for (const mode of MODES) {
    for (const accent of ACCENTS) {
      setTheme(mode, accent);
      const root = await render();
      expect(await axeViolations(root)).withContext(`${mode}/${accent}`).toEqual([]);
    }
  }
  resetTheme();
}

/**
 * A control's target size as a pointer meets it: its box, grown by an absolutely positioned ::before/::after hit area and by a
 * wrapping <label> (the same rule as the Storybook responsive check).
 */
export function targetSize(el: Element): { width: number; height: number } {
  const r = el.getBoundingClientRect();
  let width = r.width;
  let height = r.height;
  for (const pseudo of ['::before', '::after']) {
    const cs = getComputedStyle(el, pseudo);
    if (cs.content === 'none' || cs.position !== 'absolute') continue;
    width = Math.max(width, parseFloat(cs.width) || 0);
    height = Math.max(height, parseFloat(cs.height) || 0);
  }
  const label = el.closest('label');
  if (label) {
    const lr = label.getBoundingClientRect();
    width = Math.max(width, lr.width);
    height = Math.max(height, lr.height);
  }
  return { width, height };
}

/** Runs `fn` with touch or mouse sizing on the page (data-pointer on <html>), then puts it back. */
export async function withPointer<T>(pointer: 'touch' | 'fine', fn: () => T | Promise<T>): Promise<T> {
  const root = document.documentElement;
  const before = root.getAttribute('data-pointer');
  root.setAttribute('data-pointer', pointer);
  try {
    return await fn();
  } finally {
    if (before === null) root.removeAttribute('data-pointer');
    else root.setAttribute('data-pointer', before);
  }
}

const CONTROLS = 'button, a[href], input:not([type=hidden]), textarea, select, [role=button], [role=option], [role=radio], [role=tab], [role=switch], [role=checkbox], [role=menuitem], [role=menuitemradio]';

/** Expects every visible control under `root` to offer at least `min` x `min` px (24 with a mouse, 44 with touch). */
export function expectTargetsAtLeast(root: Element, min: number): void {
  const small: string[] = [];
  for (const el of root.querySelectorAll(CONTROLS)) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || el.closest('[aria-hidden="true"]')) continue;
    const { width, height } = targetSize(el);
    if (width + 0.5 < min || height + 0.5 < min) small.push(`${el.tagName.toLowerCase()} "${(el.textContent ?? '').trim().slice(0, 20)}" ${Math.round(width)}x${Math.round(height)}`);
  }
  expect(small).withContext(`targets under ${min}px`).toEqual([]);
}

describe('testing helpers', () => {
  it('targetSize counts a pseudo-element hit area and a wrapping label; withPointer restores the page', async () => {
    installTokens();
    const host = document.createElement('div');
    host.innerHTML = `<style>.t-hit { position: relative; width: 16px; height: 16px; }
      .t-hit::after { content: ''; position: absolute; width: 44px; height: 44px; }</style>
      <button class="t-hit" type="button"></button><label style="display:inline-block;width:200px;height:30px"><input type="checkbox" /></label>`;
    document.body.appendChild(host);
    try {
      expect(targetSize(host.querySelector('.t-hit')!)).toEqual({ width: 44, height: 44 });
      expect(targetSize(host.querySelector('input')!).width).toBeGreaterThanOrEqual(200);
      const inside = await withPointer('touch', () => document.documentElement.getAttribute('data-pointer'));
      expect(inside).toBe('touch');
      expect(document.documentElement.hasAttribute('data-pointer')).toBeFalse();
      expectTargetsAtLeast(host, 24);
    } finally {
      host.remove();
    }
  });

  it('runs specs without motion, whatever the machine reports (prefers-reduced-motion differs between laptops and CI)', () => {
    const el = document.createElement('div');
    el.style.transition = 'opacity 150ms';
    el.style.animation = 'x 200ms';
    document.body.appendChild(el);
    expect(getComputedStyle(el).transitionDuration).toBe('0s');
    expect(getComputedStyle(el).animationDuration).toBe('0s');
    el.remove();
  });

  it('installs tokens once', () => {
    installTokens();
    installTokens();
    expect(getComputedStyle(document.documentElement).getPropertyValue('--juice-space-2').trim()).toBe('8px');
  });
});
