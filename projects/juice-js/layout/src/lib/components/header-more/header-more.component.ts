import { ChangeDetectionStrategy, Component, booleanAttribute, computed, inject, input, output } from '@angular/core';
import { CdkMenu, CdkMenuGroup, CdkMenuItem, CdkMenuItemRadio, CdkMenuTrigger } from '@angular/cdk/menu';
import { TranslatePipe } from '@ngx-translate/core';
import { JuiceIcon } from '@juice-js/icons';
import { JuiceIconButton } from '@juice-js/ui';
import { LayoutService } from '../../layout.service';
import { ThemeMode } from '../../layout.config';

const MODES: { mode: ThemeMode; name: string; icon: string }[] = [
  { mode: ThemeMode.Auto, name: 'Adaptive', icon: 'sun-moon' },
  { mode: ThemeMode.Light, name: 'Light', icon: 'sun' },
  { mode: ThemeMode.Dark, name: 'Dark', icon: 'moon' },
];

/**
 * The header's "More" menu on tablets and phones: the actions that leave the toolbar there (go to page on a phone, theme and
 * accent). A CDK menu: arrow keys, Escape, focus back to the button; theme and accent are radio groups (`menuitemradio`).
 */
@Component({
  selector: 'juice-header-more',
  templateUrl: './header-more.component.html',
  styleUrl: '../palette-switch/palette-switch.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CdkMenu, CdkMenuGroup, CdkMenuItem, CdkMenuItemRadio, CdkMenuTrigger, TranslatePipe, JuiceIcon, JuiceIconButton],
})
export class HeaderMoreComponent {
  private readonly service = inject(LayoutService);
  /** Offer "Go to page" (the page switcher) here: on a phone it leaves the toolbar. */
  readonly goToPage = input(false, { transform: booleanAttribute });
  /** The viewer picked "Go to page". */
  readonly openSwitcher = output<void>();

  protected readonly modes = MODES;
  protected readonly palettes = this.service.palettes();
  protected readonly mode = computed(() => this.service.getThemeMode());
  protected readonly palette = computed(() => this.service.palette() ?? this.palettes[0]?.id);

  setMode(mode: ThemeMode): void {
    this.service.setThemeMode(mode);
  }

  setPalette(id: string): void {
    this.service.setPalette(id);
  }
}
