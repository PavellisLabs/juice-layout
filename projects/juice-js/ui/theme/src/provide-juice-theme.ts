import { EnvironmentProviders, inject, makeEnvironmentProviders, provideAppInitializer } from '@angular/core';
import { JUICE_THEME_OPTIONS, JuiceThemeOptions } from './theme.types';
import { ThemeService } from './theme.service';

/** Configures the theme and applies the stored state before the first render. */
export function provideJuiceTheme(options: JuiceThemeOptions = {}): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: JUICE_THEME_OPTIONS, useValue: options },
    provideAppInitializer(() => {
      inject(ThemeService);
    }),
  ]);
}
