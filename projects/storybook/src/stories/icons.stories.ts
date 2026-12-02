import { applicationConfig, type Meta, type StoryObj } from '@storybook/angular';
import { JuiceIcon, provideJuiceIcons } from '@juice-js/icons';
import { Bell, Check, ChevronDown, Search, Settings, TriangleAlert } from 'lucide';

const meta: Meta<JuiceIcon> = {
  title: 'Icons/Icon',
  component: JuiceIcon,
  decorators: [
    applicationConfig({
      providers: [provideJuiceIcons({ search: Search, bell: Bell, check: Check, 'chevron-down': ChevronDown, settings: Settings, alert: TriangleAlert })],
    }),
  ],
  args: { name: 'search', size: 24 },
};
export default meta;
type S = StoryObj<JuiceIcon>;

export const Default: S = {};
export const Labelled: S = { args: { name: 'bell', label: 'Notifications' } };
export const UnknownName: S = { args: { name: 'does-not-exist' } };
export const Gallery: S = {
  render: () => ({
    props: { names: ['search', 'bell', 'check', 'chevron-down', 'settings', 'alert'] },
    template: `<div style="display:flex;gap:16px;color:var(--juice-color-text)">@for (n of names; track n) {<juice-icon [name]="n" [size]="24" />}</div>`,
  }),
};
