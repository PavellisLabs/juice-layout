import { EnvironmentProviders, ModuleWithProviders, NgModule, Provider, makeEnvironmentProviders } from '@angular/core';
import { RouterModule } from '@angular/router';
import { DialogModule } from '@angular/cdk/dialog';
import { provideJuiceIcons } from '@juice-js/icons';
import { JUICE_THEME_OPTIONS, JuiceThemeMode, JuiceThemeOptions } from '@juice-js/ui/theme';

import { ILayoutConfig, IS_PRODUCTION, LayoutConfig, ThemeMode } from './layout.config';
import { LayoutService } from './layout.service';
import { LAYOUT_ICONS } from './layout.icons';
import { PageComponent } from './page/page.component';

const MODES: Record<ThemeMode, JuiceThemeMode> = { [ThemeMode.Light]: 'light', [ThemeMode.Dark]: 'dark', [ThemeMode.Auto]: 'system' };

/** The theme options that follow the layout's config: its palettes as the accents, its defaults as the theme's. */
export function layoutThemeOptions(config: LayoutConfig): JuiceThemeOptions {
  return {
    defaultMode: MODES[config.defaultThemeMode] ?? 'system',
    defaultAccent: config.defaultPalette,
    accents: config.palettes?.length ? config.palettes.map(p => ({ ...p })) : undefined,
    legacy: true,
  };
}

function layoutProviders(production: boolean, options: ILayoutConfig): Provider[] {
  const config = new LayoutConfig(options);
  return [
    LayoutService,
    { provide: IS_PRODUCTION, useValue: production },
    { provide: LayoutConfig, useValue: config },
    // The theme (ThemeService) follows the layout's config, unless the app configures it itself with provideJuiceTheme().
    { provide: JUICE_THEME_OPTIONS, useValue: layoutThemeOptions(config) },
  ];
}

/**
 * The layout for a standalone app: `bootstrapApplication(App, { providers: [provideJuiceLayout(production, { brand: 'Acme' })] })`.
 * Registers the shell's icons; register your menu's icons with `provideJuiceIcons()`.
 */
export function provideJuiceLayout(production: boolean, options: ILayoutConfig): EnvironmentProviders {
  return makeEnvironmentProviders([...layoutProviders(production, options), provideJuiceIcons(LAYOUT_ICONS)]);
}

@NgModule({
  imports: [
    RouterModule,
    DialogModule,
    PageComponent,
  ],
  exports: [
    PageComponent,
    RouterModule
  ]
})
export class LayoutModule {

  public static forRoot(production: boolean, options: ILayoutConfig): ModuleWithProviders<LayoutModule> {
    return {
      ngModule: LayoutModule,
      providers: [
        ...layoutProviders(production, options),
        provideJuiceIcons(LAYOUT_ICONS),
      ]
    }
  }

}
