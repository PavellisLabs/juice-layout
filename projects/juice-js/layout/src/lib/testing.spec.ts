/** Test helpers shared by the layout's specs (a .spec.ts file, so it is never built into the package). */

const THEME_KEYS = ['juice.theme', 'IS_DARK_MODE', 'JUICE_PALETTE', 'IS_MENU_OPEN'];

/** Forgets every stored theme and menu choice and clears the attributes the theme writes on `<html>` and `<body>`. */
export function resetTheme(): void {
  for (const key of THEME_KEYS) localStorage.removeItem(key);
  const root = document.documentElement;
  for (const attr of ['data-theme', 'data-accent', 'data-density', 'data-juice-palette']) root.removeAttribute(attr);
  document.body.classList.remove('dark');
}

/** A keydown on the target, bubbling, as the browser sends it. */
export function key(target: EventTarget, key: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  // The CDK overlay still reads keyCode, which a synthetic event leaves at 0.
  const codes: Record<string, number> = { Escape: 27, Tab: 9, Enter: 13, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };
  if (codes[key]) Object.defineProperty(event, 'keyCode', { get: () => codes[key] });
  target.dispatchEvent(event);
  return event;
}
