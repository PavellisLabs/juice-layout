import { EnvironmentProviders, InjectionToken, makeEnvironmentProviders } from '@angular/core';
import type { IconNode } from 'lucide';

export type { IconNode } from 'lucide';

/** A registry of icon data, keyed by the name used in `<juice-icon name>`. */
export type JuiceIconSet = Readonly<Record<string, IconNode>>;

/** Multi token: every `provideJuiceIcons` call contributes one set; later sets win on a name clash. */
export const JUICE_ICONS = new InjectionToken<JuiceIconSet[]>('JUICE_ICONS');

/**
 * Registers icons for `<juice-icon>`. Pass only the icons the app uses so the rest tree-shake away:
 * `provideJuiceIcons({ search: Search, 'chevron-down': ChevronDown })`, with the nodes imported from `lucide`.
 */
export function provideJuiceIcons(icons: Record<string, IconNode>): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: JUICE_ICONS, useValue: icons, multi: true }]);
}
