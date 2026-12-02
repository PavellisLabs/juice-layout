import { Component, inject } from '@angular/core';
import { applicationConfig, moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { JUICE_ACCENTS, JUICE_DENSITIES, JUICE_THEME_MODES, ThemeService, provideJuiceTheme } from '@juice-js/ui/theme';
import { JuiceButton } from '@juice-js/ui';

@Component({
  selector: 'sb-theme-panel',
  imports: [JuiceButton],
  template: `
    <div style="display:grid;gap:12px;color:var(--juice-color-text)">
      <p>mode: <b>{{ theme.mode() }}</b> (resolved {{ theme.resolved() }}), accent: <b>{{ theme.accent() }}</b>, density: <b>{{ theme.density() }}</b></p>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        @for (m of modes; track m) { <button juiceButton (click)="theme.setMode(m)">{{ m }}</button> }
        @for (a of accents; track a.id) { <button juiceButton variant="primary" (click)="theme.setAccent(a.id)">{{ a.name }}</button> }
        @for (d of densities; track d) { <button juiceButton variant="ghost" (click)="theme.setDensity(d)">{{ d }}</button> }
        <button juiceButton variant="danger" (click)="theme.toggle()">toggle</button>
      </div>
    </div>`,
})
class ThemePanel {
  protected readonly theme = inject(ThemeService);
  protected readonly modes = JUICE_THEME_MODES;
  protected readonly accents = JUICE_ACCENTS;
  protected readonly densities = JUICE_DENSITIES;
}

const meta: Meta = {
  title: 'Theme/ThemeService',
  decorators: [
    moduleMetadata({ imports: [ThemePanel] }),
    applicationConfig({ providers: [provideJuiceTheme({ storageKey: 'juice.storybook.theme', legacy: false })] }),
  ],
  parameters: { docs: { description: { component: 'The real service writing data-theme, data-accent and data-density on <html>. The toolbar also sets them; the last writer wins.' } } },
};
export default meta;

export const Service: StoryObj = { render: () => ({ template: `<sb-theme-panel />` }) };
