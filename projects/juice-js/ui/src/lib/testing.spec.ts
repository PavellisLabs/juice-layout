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
export const ACCENTS = ['indigo', 'teal', 'violet'];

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

describe('testing helpers', () => {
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
