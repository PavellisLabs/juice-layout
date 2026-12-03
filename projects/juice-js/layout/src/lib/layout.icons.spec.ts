import { MATERIAL_ICON_ALIASES } from './layout.icons';

/**
 * The Material icon names the Consoles use: templates, client menus and the server's ConsoleMenuEntry.Icon manifests
 * (.handoff/reports/layout-icon-names.md, 3 Dec 2026: 42 names). Each must draw a real icon under MATERIAL_ICON_ALIASES; a name a
 * third-party module sends that is not here draws the fallback icon instead (JUICE_ICON_FALLBACK, @juice-js/icons).
 */
const NAMES_IN_USE = [
  'account_tree', 'alt_route', 'approval', 'cable', 'campaign', 'category', 'close', 'dashboard', 'delete', 'dns', 'emergency', 'error',
  'escalator_warning', 'explore', 'extension', 'group', 'history', 'hub', 'info', 'link', 'notes', 'notifications',
  'notifications_paused', 'outbox', 'person', 'person_search', 'precision_manufacturing', 'remove', 'rule', 'schedule', 'search',
  'settings', 'shield', 'show_chart', 'smart_toy', 'speed', 'tab', 'thunderstorm', 'timeline', 'track_changes', 'tune', 'warning',
];

describe('MATERIAL_ICON_ALIASES', () => {
  it('covers all 42 Material names the Consoles use', () => {
    expect(NAMES_IN_USE.length).toBe(42);
    const missing = NAMES_IN_USE.filter((n) => !Object.prototype.hasOwnProperty.call(MATERIAL_ICON_ALIASES, n));
    expect(missing).toEqual([]);
  });

  it('maps every alias to drawable lucide data (graphic primitives only)', () => {
    for (const [name, node] of Object.entries(MATERIAL_ICON_ALIASES)) {
      expect(Array.isArray(node) && node.length > 0).withContext(name).toBeTrue();
      for (const [tag] of node) expect(/^[a-z]+$/.test(tag)).withContext(`${name}: ${tag}`).toBeTrue();
    }
  });

  it('keeps the severity badge icons distinct (error, warning, info, remove)', () => {
    const nodes = ['error', 'warning', 'info', 'remove'].map((n) => JSON.stringify(MATERIAL_ICON_ALIASES[n]));
    expect(new Set(nodes).size).toBe(4);
  });
});
