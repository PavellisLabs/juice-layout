// Shared spec helpers (not shipped: spec files are excluded from the library build).
// The token values below are a stand-in for @juice-js/design-tokens (built by another slice): they define the same
// `--juice-*` names with light-dark() pairs, so axe checks real contrast per mode and accent.
import axe from 'axe-core';

const TOKENS = `
  :root { color-scheme: light; --a-l: #4338ca; --a-d: #a5b4fc; }
  :root[data-accent='teal'] { --a-l: #0f766e; --a-d: #25b9a7; }
  :root[data-accent='violet'] { --a-l: #6d28d9; --a-d: #c4b5fd; }
  :root[data-theme='dark'] { color-scheme: dark; }
  :root {
    --juice-color-bg: light-dark(#ffffff, #0f1115);
    --juice-color-surface: light-dark(#ffffff, #171a21);
    --juice-color-surface-raised: light-dark(#ffffff, #1d212a);
    --juice-color-surface-sunken: light-dark(#f1f3f6, #0b0d11);
    --juice-color-border: light-dark(#d0d5dd, #2c323d);
    --juice-color-border-strong: light-dark(#767b86, #8a909c);
    --juice-color-text: light-dark(#14171f, #e8eaee);
    --juice-color-text-muted: light-dark(#4a505c, #aab0bc);
    --juice-color-text-subtle: light-dark(#5f6571, #9aa1ad);
    --juice-color-text-on-accent: light-dark(#ffffff, #0b0d11);
    --juice-color-accent: light-dark(var(--a-l), var(--a-d));
    --juice-color-accent-hover: light-dark(var(--a-l), var(--a-d));
    --juice-color-accent-active: light-dark(var(--a-l), var(--a-d));
    --juice-color-accent-subtle: light-dark(#eef2ff, #23263a);
    --juice-color-focus-ring: light-dark(#4338ca, #a5b4fc);
    --juice-color-bad: light-dark(#b42318, #f97066);
    --juice-color-ok-subtle: light-dark(#dcfae6, #12301f);
    --juice-color-warn-subtle: light-dark(#fef0c7, #3a2c0a);
    --juice-color-bad-subtle: light-dark(#fee4e2, #3a1512);
    --juice-color-info-subtle: light-dark(#d1e9ff, #10263d);
    --juice-color-disabled-bg: light-dark(#eceef2, #252a33);
    --juice-color-disabled-text: light-dark(#6b717d, #8e95a1);
    --juice-space-1: 4px; --juice-space-2: 8px; --juice-space-3: 12px; --juice-space-4: 16px; --juice-space-6: 24px; --juice-space-8: 32px;
    --juice-radius-sm: 4px; --juice-radius-md: 6px; --juice-radius-full: 9999px;
    --juice-shadow-overlay: 0 8px 24px rgb(0 0 0 / 0.2);
    --juice-duration-fast: 100ms; --juice-duration-normal: 150ms; --juice-ease-standard: ease;
    --juice-font-sans: sans-serif;
    --juice-text-xs: 12px; --juice-text-sm: 14px; --juice-text-md: 16px; --juice-text-lg: 18px;
    --juice-weight-medium: 500; --juice-weight-semibold: 600;
    --juice-control-height-sm: 28px; --juice-control-height-md: 36px; --juice-control-height-lg: 44px;
  }
  body { background: var(--juice-color-bg); color: var(--juice-color-text); }
`;

let installed = false;
export function installTokens(): void {
  if (installed) return;
  installed = true;
  const style = document.createElement('style');
  style.textContent = TOKENS;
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

/** Runs axe on `root` and returns "rule: target" strings for every violation. */
export async function axeViolations(roots: Element | Element[]): Promise<string[]> {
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
  it('installs tokens once', () => {
    installTokens();
    installTokens();
    expect(getComputedStyle(document.documentElement).getPropertyValue('--juice-space-2').trim()).toBe('8px');
  });
});
