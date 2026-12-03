import { applicationConfig, moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { JuiceBadge, JuiceButton, JuiceEmptyState, JuiceErrorState, JuiceLoadingState, JuiceProgress, JuiceSpinner } from '@juice-js/ui';
import { JuiceIcon, provideJuiceIcons } from '@juice-js/icons';
import { Search } from 'lucide';

const meta: Meta = {
  title: 'UI/Feedback',
  decorators: [
    moduleMetadata({ imports: [JuiceBadge, JuiceProgress, JuiceSpinner, JuiceEmptyState, JuiceLoadingState, JuiceErrorState, JuiceButton, JuiceIcon] }),
    applicationConfig({ providers: [provideJuiceIcons({ search: Search })] }),
  ],
};
export default meta;
type S = StoryObj;

export const Badges: S = {
  render: () => ({
    template: `<div style="display:flex;flex-wrap:wrap;gap:8px"><juice-badge>Neutral</juice-badge><juice-badge tone="accent">Accent</juice-badge>
      <juice-badge tone="ok">Healthy</juice-badge><juice-badge tone="warn">Degraded</juice-badge><juice-badge tone="bad">Failing</juice-badge><juice-badge tone="info">Info</juice-badge></div>`,
  }),
};

export const Progress: S = {
  render: () => ({
    template: `<div style="display:grid;gap:12px;max-width:320px"><juice-progress [value]="60" label="Upload" /><juice-progress label="Working" /></div>`,
  }),
};

export const Spinner: S = {
  render: () => ({ template: `<div style="display:flex;flex-wrap:wrap;gap:16px;color:var(--juice-color-text)"><juice-spinner size="sm" /><juice-spinner /><juice-spinner size="lg" /></div>` }),
};

export const EmptyState: S = {
  render: () => ({
    template: `<juice-empty-state icon="search" title="No results" description="Try a different filter."><button juiceButton variant="primary">Clear filters</button></juice-empty-state>`,
  }),
};

export const LoadingState: S = { render: () => ({ template: `<juice-loading-state label="Loading rules" />` }) };

export const ErrorState: S = {
  render: () => ({ template: `<juice-error-state title="Could not load" error="Request timed out" />` }),
};
