import { InjectionToken } from '@angular/core';

export type JuiceThemeMode = 'light' | 'dark' | 'system';
export type JuiceDensity = 'compact' | 'default' | 'comfortable';

export interface JuiceAccent {
  id: string;
  name: string;
  /** The brand swatch (also the dark-mode accent); the stylesheet picks the AA-safe light-mode step. */
  color: string;
}

export interface JuiceThemeOptions {
  defaultMode?: JuiceThemeMode;
  defaultAccent?: string;
  defaultDensity?: JuiceDensity;
  accents?: JuiceAccent[];
  /** Storage key of the persisted state. Default `juice.theme`. */
  storageKey?: string;
  /** Mirror `body.dark` and `data-juice-palette`, and read and write `IS_DARK_MODE` and `JUICE_PALETTE`. Default true. */
  legacy?: boolean;
}

export const JUICE_ACCENTS: readonly JuiceAccent[] = [
  { id: 'indigo', name: 'Indigo', color: '#4f46e5' },
  { id: 'teal', name: 'Teal', color: '#25b9a7' },
  { id: 'violet', name: 'Violet', color: '#7c3aed' },
];

export const JUICE_THEME_MODES: readonly JuiceThemeMode[] = ['light', 'dark', 'system'];
export const JUICE_DENSITIES: readonly JuiceDensity[] = ['compact', 'default', 'comfortable'];

export const JUICE_THEME_OPTIONS = new InjectionToken<JuiceThemeOptions>('JUICE_THEME_OPTIONS');
