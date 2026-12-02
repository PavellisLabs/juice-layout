import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  inject,
  input,
  isDevMode,
} from '@angular/core';

export type JuiceButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type JuiceButtonSize = 'sm' | 'md' | 'lg';

const BUTTON_STYLES = `
  [juiceButton], [juiceIconButton] {
    box-sizing: border-box;
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--juice-space-2);
    min-height: var(--juice-control-height-md);
    padding: 0 var(--juice-space-4);
    border: 1px solid transparent;
    border-radius: var(--juice-radius-md);
    background: transparent;
    color: var(--juice-color-text);
    font-family: var(--juice-font-sans);
    font-size: var(--juice-text-sm);
    font-weight: var(--juice-weight-medium);
    line-height: 1;
    text-decoration: none;
    white-space: nowrap;
    cursor: pointer;
    user-select: none;
    transition: background-color var(--juice-duration-fast) var(--juice-ease-standard),
      border-color var(--juice-duration-fast) var(--juice-ease-standard),
      color var(--juice-duration-fast) var(--juice-ease-standard);
  }
  [juiceButton][data-size='sm'] { min-height: var(--juice-control-height-sm); padding: 0 var(--juice-space-3); font-size: var(--juice-text-xs); }
  [juiceButton][data-size='lg'] { min-height: var(--juice-control-height-lg); padding: 0 var(--juice-space-6); font-size: var(--juice-text-md); }
  [juiceIconButton] {
    width: var(--juice-control-height-md);
    height: var(--juice-control-height-md);
    padding: 0;
  }
  [juiceButton]:focus-visible, [juiceIconButton]:focus-visible {
    outline: 2px solid var(--juice-color-focus-ring);
    outline-offset: 2px;
  }
  [juiceButton][data-variant='primary'] { background: var(--juice-color-accent); color: var(--juice-color-text-on-accent); }
  [juiceButton][data-variant='primary']:hover { background: var(--juice-color-accent-hover); }
  [juiceButton][data-variant='primary']:active { background: var(--juice-color-accent-active); }
  [juiceButton][data-variant='secondary'] { background: var(--juice-color-surface); border-color: var(--juice-color-border-strong); }
  [juiceButton][data-variant='secondary']:hover { background: var(--juice-color-accent-subtle); }
  [juiceButton][data-variant='ghost']:hover, [juiceIconButton]:hover { background: var(--juice-color-accent-subtle); }
  [juiceButton][data-variant='danger'] { background: var(--juice-color-bad); color: var(--juice-color-text-on-accent); }
  [juiceButton][data-variant='danger']:hover { background: var(--juice-color-bad); filter: brightness(0.92); }
  [juiceButton]:disabled, [juiceIconButton]:disabled, [juiceButton][aria-disabled='true'] {
    background: var(--juice-color-disabled-bg);
    border-color: transparent;
    color: var(--juice-color-disabled-text);
    cursor: not-allowed;
    filter: none;
  }
  [juiceButton][data-loading] { cursor: progress; }
  [juiceButton][data-loading] .juice-button__label { opacity: 0.6; }
  .juice-button__spinner {
    box-sizing: border-box;
    width: 1em;
    height: 1em;
    border: 2px solid currentColor;
    border-right-color: transparent;
    border-radius: var(--juice-radius-full);
    animation: juice-button-spin 700ms linear infinite;
  }
  @media (prefers-reduced-motion: reduce) { .juice-button__spinner { animation-duration: 3s; } }
  @keyframes juice-button-spin { to { transform: rotate(360deg); } }
`;

/**
 * Button or link styled as a button. `loading` sets `aria-busy` and swallows activation (the element stays focusable
 * and does not use `disabled`, so focus is not lost while busy).
 */
@Component({
  selector: 'button[juiceButton], a[juiceButton]',
  template: `@if (loading()) {<span class="juice-button__spinner" aria-hidden="true"></span>}<span class="juice-button__label"><ng-content /></span>`,
  styles: BUTTON_STYLES,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    '[attr.data-variant]': 'variant()',
    '[attr.data-size]': 'size()',
    '[attr.data-loading]': 'loading() ? "" : null',
    '[attr.aria-busy]': 'loading() ? "true" : null',
  },
})
export class JuiceButton {
  readonly variant = input<JuiceButtonVariant>('secondary');
  readonly size = input<JuiceButtonSize>('md');
  readonly loading = input(false, { transform: booleanAttribute });

  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    if (el.tagName === 'BUTTON' && !el.hasAttribute('type')) el.setAttribute('type', 'button');
    // Capture phase on the target itself runs before the consumer's (click) handler, so loading blocks it.
    const block = (e: Event) => {
      if (this.loading()) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    };
    el.addEventListener('click', block, true);
    inject(DestroyRef).onDestroy(() => el.removeEventListener('click', block, true));
  }
}

/** Square icon-only button. It has no visible text, so an `aria-label` (or `aria-labelledby`) is required. */
@Component({
  selector: 'button[juiceIconButton]',
  template: `<ng-content />`,
  styles: BUTTON_STYLES,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class JuiceIconButton {
  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    if (!el.hasAttribute('type')) el.setAttribute('type', 'button');
    if (isDevMode()) {
      afterNextRender(() => {
        if (!el.getAttribute('aria-label')?.trim() && !el.getAttribute('aria-labelledby')?.trim()) {
          console.error('[juiceIconButton] An icon button needs an aria-label (or aria-labelledby).', el);
        }
      });
    }
  }
}
