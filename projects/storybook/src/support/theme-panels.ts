/**
 * Renders the same markup side by side in a light and a dark panel (data-theme on each panel; the tokens follow it through
 * light-dark()), so a story shows both themes at once. Accent and density stay on the toolbar. Panels stack on a narrow screen.
 *
 * `{theme}` in the markup becomes "Light" or "Dark" in each panel: names that must be unique on a page (a landmark's label)
 * stay unique.
 *
 * ```ts
 * render: () => ({ template: themePanels('<juice-switch>Notify</juice-switch>') })
 * ```
 */
export function themePanels(markup: string, options: { minWidth?: number } = {}): string {
  const min = options.minWidth ?? 360;
  const panel = (theme: 'light' | 'dark') =>
    `<section class="tp-panel" data-theme="${theme}" aria-label="${theme === 'light' ? 'Light' : 'Dark'} theme">` +
    `<h3 class="tp-title">${theme === 'light' ? 'Light' : 'Dark'}</h3>${markup.replaceAll('{theme}', theme === 'light' ? 'Light' : 'Dark')}</section>`;
  return `<div class="tp" style="--tp-min: ${min}px">${panel('light')}${panel('dark')}</div>
    <style>
      .tp { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, var(--tp-min)), 1fr)); gap: 16px; font-family: var(--juice-font-sans); }
      .tp-panel { min-width: 0; padding: 16px 20px 20px; border: 1px solid var(--juice-color-border); border-radius: var(--juice-radius-lg);
        background: var(--juice-color-bg); color: var(--juice-color-text); }
      .tp-title { margin: 0 0 12px; font-size: 12px; font-weight: 500; color: var(--juice-color-text-muted); }
    </style>`;
}
