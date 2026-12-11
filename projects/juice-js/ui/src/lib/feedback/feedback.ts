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
import { JuiceVisuallyHidden } from '../core/visually-hidden';
import { WATERFALL_MARK, WATERFALL_STYLES } from './waterfall';

export type JuiceBadgeTone = 'neutral' | 'accent' | 'ok' | 'warn' | 'bad' | 'info';
export type JuiceSpinnerSize = 'sm' | 'md' | 'lg';
/** waterfall: a component or button is loading. brand: a page is loading (the Pavellis logo loader of the site hero). */
export type JuiceSpinnerVariant = 'waterfall' | 'brand';

let nextSpinner = 0;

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

  /* Laid out left to right and mirrored as a whole in RTL, so the comet's head always leads at the inline end. */
  juice-progress {
    display: block; direction: ltr; height: var(--juice-progress-height); overflow: hidden;
    border-radius: var(--juice-radius-full); background: var(--juice-color-surface-sunken);
  }
  juice-progress:dir(rtl) { scale: -1 1; }
  .juice-progress__bar { height: 100%; border-radius: inherit; transition: width var(--juice-duration-normal) var(--juice-ease-standard); }
  /* Above 0, never thinner than it is high: a small value still shows a head, not a sliver. */
  juice-progress[aria-valuenow]:not([aria-valuenow='0']) .juice-progress__bar { min-inline-size: var(--juice-progress-height); }
  /* Determinate: a comet. The head, as long as the track is high, is the full accent at the value; a 3rem trail fades back to a
     quiet tint over the rest of the done part. Anchored at the head, so a short bar is all head and never detaches. The top
     layer is a soft light, zero-sized at rest, that the animation below sends along the trail into the head. */
  juice-progress:not([data-indeterminate]) .juice-progress__bar {
    background:
      no-repeat right 3rem center / 0 100% linear-gradient(to right, transparent, color-mix(in srgb, var(--juice-color-accent), white 60%), transparent),
      linear-gradient(to left, var(--juice-color-accent) var(--juice-progress-height), color-mix(in srgb, var(--juice-color-accent) 40%, transparent) 3rem);
  }
  /* In progress only: nothing at 0, still when complete, and off when the OS asks for reduced motion. */
  @media (prefers-reduced-motion: no-preference) {
    juice-progress[aria-valuenow]:not([aria-valuenow='0'], [data-complete]) .juice-progress__bar { animation: juice-progress-comet 2.4s var(--juice-ease-standard) infinite; }
  }
  @keyframes juice-progress-comet {
    20% { background-size: 1.5rem 100%, auto; }
    75%, 100% { background-size: 0 100%, auto; background-position: right 0 center, 0 0; }
  }
  /* Indeterminate: the same head with a trail fading out, crossing the track and fading in and out at its ends (never a
     clipped head sitting at an edge). 100cqi is the track's width. */
  juice-progress[data-indeterminate] { container-type: inline-size; }
  juice-progress[data-indeterminate] .juice-progress__bar {
    width: min(3rem, 40%);
    background: linear-gradient(to left, var(--juice-color-accent) var(--juice-progress-height), transparent);
    animation: juice-progress-slide 1.5s ease-in-out infinite;
  }
  @keyframes juice-progress-slide {
    from { transform: translateX(-100%); opacity: 0; }
    20%, 80% { opacity: 1; }
    to { transform: translateX(100cqi); opacity: 0; }
  }

  juice-spinner { display: inline-flex; flex: none; align-items: center; justify-content: center; }
  /* The waterfall: three bars draw in from their left edge in turn, hold, and fade; the dot pulses with them. */
  .juice-spinner__mark { display: block; width: 1.5rem; height: 1.5rem; }
  juice-spinner[data-size='sm'] .juice-spinner__mark { width: 1rem; height: 1rem; }
  juice-spinner[data-size='lg'] .juice-spinner__mark { width: 2.5rem; height: 2.5rem; }
  ${WATERFALL_STYLES}
  juice-spinner .juice-spinner__bar { fill: var(--juice-color-accent); }
  juice-spinner .juice-spinner__bar--ink { fill: var(--juice-color-text); }
  juice-spinner .juice-spinner__bar--last { fill: var(--juice-ref-accent-partner); }
  juice-spinner .juice-spinner__dot { fill: var(--juice-ref-brand-cyan); stroke: var(--juice-color-text); }
  /* The brand loader: mark B traces itself inside a turning ring, one 2.4 s cycle, over a hub lit only in dark. */
  juice-spinner[data-variant='brand'] .juice-spinner__mark { width: 4rem; height: 4rem; }
  juice-spinner[data-variant='brand'][data-size='sm'] .juice-spinner__mark { width: 2.5rem; height: 2.5rem; }
  juice-spinner[data-variant='brand'][data-size='lg'] .juice-spinner__mark { width: 6rem; height: 6rem; }
  .juice-spinner__arc { transform-origin: 60px 60px; animation: juice-spinner-spin 2.4s linear infinite; }
  .juice-spinner__outer { stroke-dasharray: 140 140; animation: juice-spinner-draw-o 2.4s cubic-bezier(.65, 0, .35, 1) infinite; }
  .juice-spinner__inner { stroke-dasharray: 70 70; animation: juice-spinner-draw-i 2.4s .2s cubic-bezier(.65, 0, .35, 1) infinite; }
  .juice-spinner__point { animation: juice-spinner-blink 2.4s infinite; }
  @keyframes juice-spinner-spin { to { transform: rotate(360deg); } }
  @keyframes juice-spinner-draw-o { 0% { stroke-dashoffset: 140; } 45%, 72% { stroke-dashoffset: 0; } 100% { stroke-dashoffset: -140; } }
  @keyframes juice-spinner-draw-i { 0% { stroke-dashoffset: 70; } 45%, 72% { stroke-dashoffset: 0; } 100% { stroke-dashoffset: -70; } }
  @keyframes juice-spinner-blink { 0%, 38% { opacity: .15; } 48%, 74% { opacity: 1; } 100% { opacity: .15; } }
  @media (prefers-reduced-motion: reduce) {
    /* The brand loader holds its finished frame: the logo drawn, the point lit, the ring still. */
    .juice-spinner__arc, .juice-spinner__outer, .juice-spinner__inner, .juice-spinner__point { animation: none; stroke-dasharray: none; }
    juice-progress[data-indeterminate] .juice-progress__bar { animation-duration: 4s; }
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

// Written out in each decorator, not spread: the partial compilation that publishes the package drops a spread (no styles, no OnPush).
/** Small status pill. The tone is conveyed by the text, so do not rely on colour alone. */
@Component({
  selector: 'juice-badge',
  template: '<ng-content />',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styles: STYLES,
  host: { '[attr.data-tone]': 'tone()' },
})
export class JuiceBadge {
  readonly tone = input<JuiceBadgeTone>('neutral');
}

/** Progress bar. With a `value` (0..max) it reports `aria-valuenow`; without one it is indeterminate. */
@Component({
  selector: 'juice-progress',
  template: `<div class="juice-progress__bar" [style.width.%]="percent()"></div>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styles: STYLES,
  host: {
    role: 'progressbar',
    'aria-valuemin': '0',
    '[attr.aria-valuemax]': 'max()',
    '[attr.aria-valuenow]': 'clamped()',
    '[attr.aria-label]': 'label()',
    '[attr.data-indeterminate]': 'clamped() === null ? "" : null',
    '[attr.data-complete]': 'percent() === 100 ? "" : null',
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
  imports: [JuiceVisuallyHidden],
  template: `@if (variant() === 'brand') {
      <svg class="juice-spinner__mark" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
        <defs>
          <radialGradient [attr.id]="id + '-hub'" cx=".35" cy=".3" r=".8">
            <stop offset="0" style="stop-color: light-dark(transparent, #2a2f6e)" />
            <stop offset=".55" style="stop-color: light-dark(transparent, #161a40)" />
            <stop offset="1" style="stop-color: light-dark(transparent, #0b0d1b)" />
          </radialGradient>
          <linearGradient [attr.id]="id + '-ring'" gradientUnits="userSpaceOnUse" x1="14" y1="60" x2="106" y2="60">
            <stop offset="0" style="stop-color: var(--juice-ref-brand-cyan)" />
            <stop offset=".52" style="stop-color: var(--juice-ref-brand-blue)" />
            <stop offset="1" style="stop-color: var(--juice-ref-brand-violet)" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r="38" [attr.fill]="'url(#' + id + '-hub)'" />
        <circle cx="60" cy="60" r="46" fill="none" style="stroke: var(--juice-color-border)" stroke-width="1.5" />
        <g class="juice-spinner__arc">
          <path d="M14 60a46 46 0 0 1 92 0" fill="none" [attr.stroke]="'url(#' + id + '-ring)'" stroke-width="1.5" stroke-linecap="round" />
          <circle cx="106" cy="60" r="3" style="fill: var(--juice-ref-brand-violet)" />
        </g>
        <svg x="37" y="35.2" width="46" height="49.5" viewBox="16 4 52 56" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="7">
          <path class="juice-spinner__outer" d="M22 53V11h20c12 0 20 7 20 18s-8 18-20 18H22" style="stroke: var(--juice-color-text)" />
          <path class="juice-spinner__inner" d="M22 37h20c4 0 7-3 7-8s-3-8-7-8H22" style="stroke: var(--juice-ref-brand-blue)" />
          <circle class="juice-spinner__point" cx="59" cy="53" r="4" style="fill: var(--juice-ref-brand-cyan)" />
        </svg>
      </svg>
    } @else {
      <svg class="juice-spinner__mark" viewBox="0 0 64 64" aria-hidden="true" focusable="false">${WATERFALL_MARK}</svg>
    }<span juiceVisuallyHidden>{{ label() }}</span>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styles: STYLES,
  host: { role: 'status', '[attr.data-size]': 'size()', '[attr.data-variant]': 'variant()' },
})
export class JuiceSpinner {
  /** Gradient ids, unique per spinner (an SVG url() resolves document-wide). */
  protected readonly id = `juice-spinner-${nextSpinner++}`;
  readonly size = input<JuiceSpinnerSize>('md');
  readonly variant = input<JuiceSpinnerVariant>('waterfall');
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
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styles: STYLES,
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
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styles: STYLES,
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
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styles: STYLES,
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
