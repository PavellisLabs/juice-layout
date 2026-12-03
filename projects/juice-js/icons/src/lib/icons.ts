import { EnvironmentProviders, InjectionToken, makeEnvironmentProviders } from '@angular/core';
import type { IconNode } from 'lucide';

export type { IconNode } from 'lucide';

/** A registry of icon data, keyed by the name used in `<juice-icon name>`. */
export type JuiceIconSet = Readonly<Record<string, IconNode>>;

/** Multi token: every `provideJuiceIcons` call contributes one set; later sets win on a name clash. */
export const JUICE_ICONS = new InjectionToken<JuiceIconSet[]>('JUICE_ICONS');

/**
 * The icon drawn for a name nobody registered (a module's menu entry may send any Material name). Default: a dashed circle,
 * neutral and clearly a placeholder. `provideJuiceIconFallback(null)` draws nothing instead; a dev-mode warning names the icon either way.
 */
export const JUICE_ICON_FALLBACK = new InjectionToken<IconNode | null>('JUICE_ICON_FALLBACK', {
  providedIn: 'root',
  // lucide's circle-dashed, inlined so the fallback needs no registration.
  factory: () => [
    ['path', { d: 'M10.1 2.182a10 10 0 0 1 3.8 0' }],
    ['path', { d: 'M13.9 21.818a10 10 0 0 1-3.8 0' }],
    ['path', { d: 'M17.609 3.721a10 10 0 0 1 2.69 2.7' }],
    ['path', { d: 'M2.182 13.9a10 10 0 0 1 0-3.8' }],
    ['path', { d: 'M20.279 17.609a10 10 0 0 1-2.7 2.69' }],
    ['path', { d: 'M21.818 10.1a10 10 0 0 1 0 3.8' }],
    ['path', { d: 'M3.721 6.391a10 10 0 0 1 2.7-2.69' }],
    ['path', { d: 'M6.391 20.279a10 10 0 0 1-2.69-2.7' }],
  ] as unknown as IconNode,
});

/** Replaces the fallback icon for unregistered names, or turns it off (`null`: draw nothing). */
export function provideJuiceIconFallback(icon: IconNode | null): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: JUICE_ICON_FALLBACK, useValue: icon }]);
}

/**
 * Registers icons for `<juice-icon>`. Pass only the icons the app uses so the rest tree-shake away:
 * `provideJuiceIcons({ search: Search, 'chevron-down': ChevronDown })`, with the nodes imported from `lucide`.
 */
export function provideJuiceIcons(icons: Record<string, IconNode>): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: JUICE_ICONS, useValue: icons, multi: true }]);
}
