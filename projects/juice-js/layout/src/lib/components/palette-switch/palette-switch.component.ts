import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { CdkMenu, CdkMenuItemRadio, CdkMenuTrigger } from '@angular/cdk/menu';
import { TranslatePipe } from '@ngx-translate/core';
import { JuiceIcon } from '@juice-js/icons';
import { JuiceIconButton } from '@juice-js/ui';
import { LayoutService } from '../../layout.service';

/** The accent menu beside the dark mode switch: every page follows the accent picked here. Hidden with one palette. */
@Component({
    selector: 'juice-palette-switch',
    templateUrl: './palette-switch.component.html',
    styleUrl: './palette-switch.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CdkMenu, CdkMenuItemRadio, CdkMenuTrigger, TranslatePipe, JuiceIcon, JuiceIconButton],
})
export class PaletteSwitchComponent {
  private readonly service = inject(LayoutService);
  readonly palettes = this.service.palettes();
  /** The accent in use; without one, the first offered. */
  readonly current = computed(() => this.service.palette() ?? this.palettes[0]?.id);

  select(id: string) {
    this.service.setPalette(id);
  }
}
