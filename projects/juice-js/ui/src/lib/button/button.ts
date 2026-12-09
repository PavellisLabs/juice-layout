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
import { WATERFALL_MARK, WATERFALL_STYLES } from '../feedback/waterfall';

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
    max-width: 100%;
    padding: var(--juice-space-1) var(--juice-space-4);
    border: 1px solid transparent;
    border-radius: var(--juice-radius-md);
    background: transparent;
    color: var(--juice-color-text);
    font-family: var(--juice-font-sans);
    font-size: var(--juice-text-sm);
    font-weight: var(--juice-weight-medium);
    /* Labels wrap rather than push the button past its container (long Vietnamese labels): 1.25 keeps stacked diacritics
       clear of the next line; break-word only breaks a word that alone is wider than the container (an id, a URL). */
    line-height: 1.25;
    text-align: center;
    text-decoration: none;
    white-space: normal;
    overflow-wrap: break-word;
    cursor: pointer;
    user-select: none;
    transition: background-color var(--juice-duration-fast) var(--juice-ease-standard),
      border-color var(--juice-duration-fast) var(--juice-ease-standard),
      color var(--juice-duration-fast) var(--juice-ease-standard);
  }
  [juiceButton][data-size='sm'] { min-height: var(--juice-control-height-sm); padding: var(--juice-space-1) var(--juice-space-3); font-size: var(--juice-text-xs); }
  [juiceButton][data-size='lg'] { min-height: var(--juice-control-height-lg); padding: var(--juice-space-1) var(--juice-space-6); font-size: var(--juice-text-md); }
  [juiceIconButton] {
    flex: none;
    width: var(--juice-control-height-md);
    height: var(--juice-control-height-md);
    padding: 0;
    white-space: nowrap;
  }
  /* The hit area is never smaller than --juice-target-size (24px with a mouse, 44px with touch) even where the visible
     button is: an invisible box centred on it. The visual size does not change. */
  [juiceButton][data-size='sm']::after, [juiceIconButton]::after {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    width: max(100%, var(--juice-target-size));
    height: max(100%, var(--juice-target-size));
    transform: translate(-50%, -50%);
  }
  [juiceButton]:focus-visible, [juiceIconButton]:focus-visible {
    outline: 2px solid var(--juice-button-focus-ring);
    outline-offset: 2px;
  }
  /* Interaction (README, Interaction tokens): filled variants lighten slightly on hover and deepen on press in dark, and
     deepen on both in light; outlined and ghost variants step the surface. Hover and press never apply to a disabled
     button: :where() keeps that guard at zero specificity, so the disabled rule below still wins on its own. */
  [juiceButton][data-variant='primary'] { background: var(--juice-button-bg); color: var(--juice-button-fg); }
  [juiceButton][data-variant='primary']:where(:not(:disabled, [aria-disabled='true'])):hover { background: var(--juice-button-hover-bg); }
  [juiceButton][data-variant='primary']:where(:not(:disabled, [aria-disabled='true'])):active { background: var(--juice-button-active-bg); }
  [juiceButton][data-variant='secondary'] {
    background: var(--juice-button-secondary-bg);
    border-color: var(--juice-button-secondary-border);
    color: var(--juice-button-secondary-fg);
  }
  [juiceButton][data-variant='secondary']:where(:not(:disabled, [aria-disabled='true'])):hover {
    background: var(--juice-button-secondary-hover-bg);
    border-color: var(--juice-button-secondary-hover-border);
  }
  [juiceButton][data-variant='secondary']:where(:not(:disabled, [aria-disabled='true'])):active { background: var(--juice-button-secondary-active-bg); }
  [juiceButton][data-variant='ghost'], [juiceIconButton] { color: var(--juice-button-ghost-fg); }
  :is([juiceButton][data-variant='ghost'], [juiceIconButton]):where(:not(:disabled, [aria-disabled='true'])):hover { background: var(--juice-button-ghost-hover-bg); }
  :is([juiceButton][data-variant='ghost'], [juiceIconButton]):where(:not(:disabled, [aria-disabled='true'])):active { background: var(--juice-button-ghost-active-bg); }
  [juiceButton][data-variant='danger'] { background: var(--juice-button-danger-bg); color: var(--juice-button-danger-fg); }
  [juiceButton][data-variant='danger']:where(:not(:disabled, [aria-disabled='true'])):hover { background: var(--juice-button-danger-hover-bg); }
  [juiceButton][data-variant='danger']:where(:not(:disabled, [aria-disabled='true'])):active { background: var(--juice-button-danger-active-bg); }
  [juiceButton]:disabled, [juiceIconButton]:disabled, [juiceButton][aria-disabled='true'] {
    background: var(--juice-button-disabled-bg);
    border-color: transparent;
    color: var(--juice-button-disabled-fg);
    cursor: not-allowed;
  }
  [juiceButton][data-loading] { cursor: progress; }
  /* The busy icon is the waterfall, in the button's own text colour so it reads on every fill. */
  .juice-button__spinner { display: block; flex: none; width: 1em; height: 1em; }
  ${WATERFALL_STYLES}
  .juice-button__spinner .juice-spinner__bar { fill: currentColor; }
  .juice-button__spinner .juice-spinner__dot { fill: var(--juice-ref-brand-cyan); stroke: currentColor; }
`;

/**
 * Button or link styled as a button. `loading` sets `aria-busy` and swallows activation (the element stays focusable
 * and does not use `disabled`, so focus is not lost while busy).
 */
@Component({
  selector: 'button[juiceButton], a[juiceButton]',
  template: `@if (loading()) {<svg class="juice-button__spinner" viewBox="0 0 64 64" aria-hidden="true" focusable="false">${WATERFALL_MARK}</svg>}<span class="juice-button__label"><ng-content /></span>`,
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
