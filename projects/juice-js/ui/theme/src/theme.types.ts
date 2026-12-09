import { InjectionToken } from '@angular/core';

export type JuiceThemeMode = 'light' | 'dark' | 'system';
export type JuiceDensity = 'compact' | 'default' | 'comfortable';

export interface JuiceAccent {
  id: string;
  name: string;
  /** The swatch in the palette menu, any CSS background (Pavellis shows the brand gradient); the stylesheet picks the AA-safe steps. */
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
  { id: 'pavellis', name: 'Pavellis', color: 'linear-gradient(110deg, #43e5f5 0%, #438bff 52%, #9651f4 100%)' },
  { id: 'indigo', name: 'Indigo', color: '#4f46e5' },
  { id: 'teal', name: 'Teal', color: '#25b9a7' },
  { id: 'violet', name: 'Violet', color: '#7c3aed' },
];

export const JUICE_THEME_MODES: readonly JuiceThemeMode[] = ['light', 'dark', 'system'];
export const JUICE_DENSITIES: readonly JuiceDensity[] = ['compact', 'default', 'comfortable'];

export const JUICE_THEME_OPTIONS = new InjectionToken<JuiceThemeOptions>('JUICE_THEME_OPTIONS');
