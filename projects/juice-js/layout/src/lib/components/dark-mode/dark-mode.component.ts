import { Component, ChangeDetectionStrategy, computed, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { JuiceIcon } from '@juice-js/icons';
import { JuiceIconButton } from '@juice-js/ui';
import { ThemeService } from '@juice-js/ui/theme';
import { LayoutService } from '../../layout.service';
import { ThemeMode } from '../../layout.config';

const ICONS: Record<ThemeMode, string> = { [ThemeMode.Light]: 'sun', [ThemeMode.Dark]: 'moon', [ThemeMode.Auto]: 'sun-moon' };
const NAMES: Record<ThemeMode, string> = { [ThemeMode.Light]: 'Light', [ThemeMode.Dark]: 'Dark', [ThemeMode.Auto]: 'Adaptive' };

/** The theme button: Adaptive (follows the system), Light, Dark, in turn. ThemeService applies it to the page. */
@Component({
    selector: 'juice-dark-mode',
    templateUrl: './dark-mode.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [TranslatePipe, JuiceIcon, JuiceIconButton],
})
export class DarkModeComponent{
  private readonly service = inject(LayoutService);
  private readonly theme = inject(ThemeService);
  ThemeMode: typeof ThemeMode = ThemeMode;

  readonly mode = computed(() => { this.theme.mode(); return this.service.getThemeMode(); });
  readonly icon = computed(() => ICONS[this.mode()] ?? 'sun-moon');
  readonly name = computed(() => NAMES[this.mode()] ?? '');

  toggleDarkMode(){
    this.service.toggleDarkMode();
  }
}
