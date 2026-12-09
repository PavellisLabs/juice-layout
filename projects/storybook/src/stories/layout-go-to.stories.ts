import { applicationConfig, moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideJuiceIcons } from '@juice-js/icons';
import { ChevronRight, Search } from 'lucide';
import { GoToComponent, JUICE_GO_TO, PageSwitcherComponent } from '@juice-js/layout';

/**
 * The app's "go to" lookup (`JUICE_GO_TO`): the shell draws it as a field in the top bar (from the tablet width up) and as the last row of the
 * page switcher (Ctrl+K), on every page. Here "4bf92f3577b34da6" finds a trace; anything else finds nothing.
 */
const meta: Meta = {
  title: 'Layout/Go to',
  decorators: [
    applicationConfig({
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        provideTranslateService(),
        provideJuiceIcons({ search: Search, 'chevron-right': ChevronRight }),
        { provide: JUICE_GO_TO, useValue: { placeholder: 'Go to ID…', resolve: async (q: string) => (q === '4bf92f3577b34da6' ? `/traces/${q}` : null) } },
      ],
    }),
    moduleMetadata({ imports: [GoToComponent, PageSwitcherComponent] }),
  ],
};
export default meta;

/** The top bar field. Enter runs the lookup; what it found nothing for is said under it. */
export const TopBar: StoryObj = {
  render: () => ({ template: `<div style="display:flex;align-items:center;height:56px;padding:0 16px"><juice-go-to /></div>` }),
};

/** The page switcher: pages that match first, then the lookup for what was typed. */
export const InThePageSwitcher: StoryObj = {
  render: () => ({ template: `<div style="max-width:560px;border:1px solid var(--juice-color-border);border-radius:12px"><juice-page-switcher /></div>` }),
};
