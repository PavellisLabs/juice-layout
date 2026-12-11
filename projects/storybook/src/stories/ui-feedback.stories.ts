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

const TONES: [string, string, string][] = [
  ['', 'Neutral', 'No specific meaning'],
  ['accent', 'Accent', 'Classification, emphasis (follows the accent)'],
  ['ok', 'Healthy', 'Operationally healthy, successful'],
  ['warn', 'Degraded', 'Warning, degraded condition'],
  ['bad', 'Failing', 'Critical failure'],
  ['info', 'Info', 'Informational, non-critical'],
];
const SURFACES: [string, string][] = [['bg', 'Page'], ['surface', 'Surface'], ['surface-raised', 'Raised']];
const badgeRow = () => TONES.map(([t, name]) => `<juice-badge${t ? ` tone="${t}"` : ''}>${name}</juice-badge>`).join('');
const badgePanel = (theme: 'light' | 'dark') => {
  const name = theme === 'light' ? 'Light' : 'Dark';
  const rows = SURFACES.map(([s, label]) =>
    `<div class="bs-row" style="background: var(--juice-color-${s})"><span class="bs-label">${label}</span><div class="bs-badges">${badgeRow()}</div></div>`,
  ).join('');
  return `<section class="bs-panel" data-theme="${theme}" aria-label="${name} theme"><h3 class="bs-title">${name}</h3>${rows}</section>`;
};

/**
 * The six semantic tones side by side in both themes, on the three surfaces a badge sits on (page, surface, raised). Each tone
 * is a foreground/background pair (--juice-badge-<tone>-fg / -bg) at 4.5:1 or better. The semantic tones stay the same with
 * every accent; only Accent follows the Accent toolbar.
 */
export const BadgeSemantics: S = {
  parameters: { layout: 'padded' },
  render: () => ({
    template: `<div class="bs">${badgePanel('light')}${badgePanel('dark')}</div>
      <ul class="bs-legend">${TONES.map(([, n, d]) => `<li><b>${n}</b>: ${d}</li>`).join('')}</ul>
      <style>
        .bs { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 440px), 1fr)); gap: 16px; font-family: var(--juice-font-sans); }
        .bs-panel { color: var(--juice-color-text); background: var(--juice-color-bg); border: 1px solid var(--juice-color-border); border-radius: var(--juice-radius-lg); overflow: hidden; }
        .bs-title { margin: 0; padding: 12px 16px 8px; font-size: 14px; font-weight: 600; }
        .bs-row { display: flex; align-items: center; gap: 12px; padding: 14px 16px; border-top: 1px solid var(--juice-color-border); }
        .bs-label { width: 56px; flex: none; font-size: 12px; color: var(--juice-color-text-muted); }
        .bs-badges { display: flex; flex-wrap: wrap; gap: 8px; }
        .bs-legend { margin: 16px 0 0; padding-left: 18px; font: 13px/1.6 var(--juice-font-sans); color: var(--juice-color-text-muted); }
      </style>`,
  }),
};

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

const COMET_VALUES = [0, 2, 25, 50, 75, 100];
const cometPanel = (theme: 'light' | 'dark') => {
  const name = theme === 'light' ? 'Light' : 'Dark';
  const rows = COMET_VALUES.map((v) => `<span class="cm-label">${v}%</span><juice-progress [value]="${v}" label="${name} ${v}%" />`).join('');
  const narrow = COMET_VALUES.map((v) => `<juice-progress [value]="${v}" label="${name} narrow ${v}%" />`).join('');
  return `<section class="cm-panel" data-theme="${theme}" aria-label="${name} theme"><h3 class="cm-title">${name}</h3>
    <div class="cm-rows">${rows}</div><span class="cm-label">80px</span><div class="cm-narrow">${narrow}</div></section>`;
};

/** The determinate bar as a comet: the head sits on the value, a short trail fades back over the done part. Light and dark, plus an 80px container. */
export const Comet: S = {
  parameters: { layout: 'padded' },
  render: () => ({
    template: `<div class="cm">${cometPanel('light')}${cometPanel('dark')}</div>
      <style>
        .cm { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 360px), 1fr)); gap: 16px; font-family: var(--juice-font-sans); }
        .cm-panel { display: grid; gap: 12px; padding: 12px 16px 16px; color: var(--juice-color-text); background: var(--juice-color-bg); border: 1px solid var(--juice-color-border); border-radius: var(--juice-radius-lg); }
        .cm-title { margin: 0; font-size: 14px; font-weight: 600; }
        .cm-rows { display: grid; grid-template-columns: 40px 1fr; align-items: center; gap: 12px; }
        .cm-narrow { display: grid; gap: 12px; width: 80px; }
        .cm-label { font-size: 12px; color: var(--juice-color-text-muted); }
      </style>`,
  }),
};

export const Spinner: S = {
  render: () => ({ template: `<div style="display:flex;flex-wrap:wrap;gap:16px;color:var(--juice-color-text)"><juice-spinner size="sm" /><juice-spinner /><juice-spinner size="lg" /><juice-spinner variant="brand" size="sm" /><juice-spinner variant="brand" /><juice-spinner variant="brand" size="lg" /><button juiceButton variant="primary" loading>Saving</button><button juiceButton loading>Saving</button></div>` }),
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
