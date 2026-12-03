import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  input,
  numberAttribute,
  output,
} from '@angular/core';
import { JuiceIcon } from '@juice-js/icons';
import { JuiceButton } from '../button/button';

export type JuiceBadgeTone = 'neutral' | 'accent' | 'ok' | 'warn' | 'bad' | 'info';
export type JuiceSpinnerSize = 'sm' | 'md' | 'lg';

const STYLES = `
  juice-badge {
    display: inline-flex;
    align-items: center;
    padding: 0 var(--juice-space-2);
    border-radius: var(--juice-radius-full);
    background: var(--juice-badge-neutral-bg);
    color: var(--juice-badge-neutral-fg);
    font-family: var(--juice-font-sans);
    font-size: var(--juice-text-xs);
    font-weight: var(--juice-weight-medium);
    line-height: 1.5rem;
    white-space: nowrap;
  }
  /* Each tone is a semantic foreground/background pair (the badge component tokens), readable at 4.5:1 in both themes. */
  juice-badge[data-tone='accent'] { background: var(--juice-badge-accent-bg); color: var(--juice-badge-accent-fg); }
  juice-badge[data-tone='ok'] { background: var(--juice-badge-ok-bg); color: var(--juice-badge-ok-fg); }
  juice-badge[data-tone='warn'] { background: var(--juice-badge-warn-bg); color: var(--juice-badge-warn-fg); }
  juice-badge[data-tone='bad'] { background: var(--juice-badge-bad-bg); color: var(--juice-badge-bad-fg); }
  juice-badge[data-tone='info'] { background: var(--juice-badge-info-bg); color: var(--juice-badge-info-fg); }

  juice-progress { display: block; height: 0.5rem; overflow: hidden; border-radius: var(--juice-radius-full); background: var(--juice-color-surface-sunken); }
  .juice-progress__bar { height: 100%; border-radius: inherit; background: var(--juice-color-accent); transition: width var(--juice-duration-normal) var(--juice-ease-standard); }
  juice-progress[data-indeterminate] .juice-progress__bar { width: 40%; animation: juice-progress-slide 1.2s var(--juice-ease-standard) infinite; }
  @keyframes juice-progress-slide { from { transform: translateX(-100%); } to { transform: translateX(250%); } }

  juice-spinner { display: inline-flex; flex: none; align-items: center; justify-content: center; }
  .juice-spinner__ring {
    box-sizing: border-box;
    width: 1.5rem;
    height: 1.5rem;
    border: 2px solid var(--juice-color-border-strong);
    border-top-color: var(--juice-color-accent);
    border-radius: var(--juice-radius-full);
    animation: juice-spinner-spin 800ms linear infinite;
  }
  juice-spinner[data-size='sm'] .juice-spinner__ring { width: 1rem; height: 1rem; }
  juice-spinner[data-size='lg'] .juice-spinner__ring { width: 2.5rem; height: 2.5rem; border-width: 3px; }
  @media (prefers-reduced-motion: reduce) {
    .juice-spinner__ring { animation-duration: 3s; }
    juice-progress[data-indeterminate] .juice-progress__bar { animation-duration: 4s; }
  }
  @keyframes juice-spinner-spin { to { transform: rotate(360deg); } }
  .juice-visually-hidden {
    position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden;
    clip-path: inset(50%); white-space: nowrap; border: 0;
  }

  .juice-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--juice-space-3);
    padding: var(--juice-space-8);
    color: var(--juice-color-text);
    font-family: var(--juice-font-sans);
    text-align: center;
  }
  .juice-state__icon { color: var(--juice-color-text-muted); }
  .juice-state__title { margin: 0; font-size: var(--juice-text-lg); font-weight: var(--juice-weight-semibold); }
  .juice-state__text { margin: 0; max-width: 40ch; color: var(--juice-color-text-muted); font-size: var(--juice-text-sm); }
  .juice-state--error .juice-state__title { color: var(--juice-color-bad); }
`;

const COMMON = { changeDetection: ChangeDetectionStrategy.OnPush, encapsulation: ViewEncapsulation.None, styles: STYLES } as const;

/** Small status pill. The tone is conveyed by the text, so do not rely on colour alone. */
@Component({
  selector: 'juice-badge',
  template: '<ng-content />',
  ...COMMON,
  host: { '[attr.data-tone]': 'tone()' },
})
export class JuiceBadge {
  readonly tone = input<JuiceBadgeTone>('neutral');
}

/** Progress bar. With a `value` (0..max) it reports `aria-valuenow`; without one it is indeterminate. */
@Component({
  selector: 'juice-progress',
  template: `<div class="juice-progress__bar" [style.width.%]="percent()"></div>`,
  ...COMMON,
  host: {
    role: 'progressbar',
    'aria-valuemin': '0',
    '[attr.aria-valuemax]': 'max()',
    '[attr.aria-valuenow]': 'clamped()',
    '[attr.aria-label]': 'label()',
    '[attr.data-indeterminate]': 'clamped() === null ? "" : null',
  },
})
export class JuiceProgress {
  readonly value = input<number | null | undefined, unknown>(null, {
    transform: (v: unknown) => (v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Number(v)),
  });
  readonly max = input(100, { transform: numberAttribute });
  readonly label = input('Progress');

  protected readonly clamped = computed(() => {
    const v = this.value();
    return v == null ? null : Math.min(Math.max(v, 0), this.max());
  });
  protected readonly percent = computed(() => {
    const v = this.clamped();
    return v == null || this.max() <= 0 ? null : (v / this.max()) * 100;
  });
}

/** Indeterminate activity indicator. The label is read by assistive tech through `role=status`. */
@Component({
  selector: 'juice-spinner',
  template: `<span class="juice-spinner__ring" aria-hidden="true"></span><span class="juice-visually-hidden">{{ label() }}</span>`,
  ...COMMON,
  host: { role: 'status', '[attr.data-size]': 'size()' },
})
export class JuiceSpinner {
  readonly size = input<JuiceSpinnerSize>('md');
  readonly label = input('Loading');
}

/** Nothing-here state with an optional icon, description and a projected action. */
@Component({
  selector: 'juice-empty-state',
  imports: [JuiceIcon],
  template: `
    @if (icon()) {
      <juice-icon class="juice-state__icon" [name]="icon()" [size]="32" />
    }
    <p class="juice-state__title">{{ title() }}</p>
    @if (description()) {
      <p class="juice-state__text">{{ description() }}</p>
    }
    <ng-content />
  `,
  ...COMMON,
  host: { class: 'juice-state' },
})
export class JuiceEmptyState {
  readonly icon = input('');
  readonly title = input.required<string>();
  readonly description = input('');
}

/** Loading placeholder for a region: spinner plus visible label. */
@Component({
  selector: 'juice-loading-state',
  imports: [JuiceSpinner],
  template: `<juice-spinner [label]="label()" /><p class="juice-state__text" aria-hidden="true">{{ label() }}</p>`,
  ...COMMON,
  host: { class: 'juice-state' },
})
export class JuiceLoadingState {
  readonly label = input('Loading');
}

/** Failure state with a retry action. `error` may be an `Error`, a string or anything else (shown generically). */
@Component({
  selector: 'juice-error-state',
  imports: [JuiceButton],
  template: `
    <p class="juice-state__title">{{ title() }}</p>
    @if (message()) {
      <p class="juice-state__text">{{ message() }}</p>
    }
    <button juiceButton variant="secondary" (click)="retry.emit()">{{ retryLabel() }}</button>
  `,
  ...COMMON,
  host: { class: 'juice-state juice-state--error', role: 'alert' },
})
export class JuiceErrorState {
  readonly title = input('Something went wrong');
  readonly error = input<unknown>(null);
  readonly retryLabel = input('Try again');
  readonly retry = output<void>();

  protected readonly message = computed(() => {
    const e = this.error();
    if (typeof e === 'string') return e;
    if (e instanceof Error) return e.message;
    return '';
  });
}
