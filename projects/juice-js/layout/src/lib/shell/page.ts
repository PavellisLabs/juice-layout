import {
  ChangeDetectionStrategy, Component, Directive, ElementRef, ViewEncapsulation, booleanAttribute, computed, contentChild, effect, inject, input,
} from '@angular/core';

/** Marks the page's header (title, actions, context; `<juice-page-header juicePageHeader>` too): sticky on a workspace page. */
@Directive({ selector: '[juicePageHeader]', host: { class: 'juice-page__header' } })
export class JuicePageHeaderSlot {
  readonly element: HTMLElement = inject(ElementRef).nativeElement;
}

/**
 * A routed page's frame (layout README "Layout"): the page padding and gap from the tokens, a flex column that never widens the content.
 * The shell content is the one page scroll; a page never sets its own height or overflow.
 * - `document` (default): lists, forms, tabs. Content flows; the page scrolls.
 * - `workspace` (a trace, a topology): the header is sticky, and a detail layout below fills the rest of the visible content.
 * With a sticky header, its height is published as `--juice-page-header-block-size` (a detail layout subtracts it) and as the shell
 * content's `scroll-padding-top`, so an anchor or `scrollIntoView` lands below it.
 *
 * ```html
 * <juice-page variant="workspace"><header juicePageHeader>…</header> …</juice-page>
 * ```
 */
@Component({
  selector: 'juice-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    'class': 'juice-page',
    '[class.juice-page--workspace]': 'variant() === "workspace"',
    '[class.juice-page--sticky-header]': 'sticky()',
  },
  template: `<ng-content />`,
  styles: `
    .juice-page {
      display: flex; flex-direction: column; gap: var(--juice-page-gap); min-inline-size: 0;
      padding: var(--juice-page-padding-block-start) var(--juice-page-padding-inline) var(--juice-page-padding-block-end);
    }
    .juice-page--sticky-header > .juice-page__header {
      position: sticky; inset-block-start: 0; z-index: 2; background: var(--juice-page-header-bg);
      /* The header covers the page's top padding while it sticks, so content never shows above it. */
      margin-block-start: calc(-1 * var(--juice-page-padding-block-start)); padding-block-start: var(--juice-page-padding-block-start);
      border-block-end: 1px solid var(--juice-color-border);
    }
    /* The detail layout fills the visible content below the header; bottom padding would add scroll range it doesn't count,
       and at the end of it the header would cover the panes' tops. */
    .juice-page--workspace { padding-block-end: 0; }
  `,
})
export class JuicePage {
  readonly variant = input<'document' | 'workspace'>('document');
  /** Whether the header sticks. Default: on a workspace page. */
  readonly stickyHeader = input<boolean | undefined, unknown>(undefined, { transform: (v: unknown) => (v === undefined ? undefined : booleanAttribute(v)) });
  protected readonly sticky = computed(() => this.stickyHeader() ?? this.variant() === 'workspace');

  private readonly header = contentChild(JuicePageHeaderSlot);

  constructor() {
    const host: HTMLElement = inject(ElementRef).nativeElement;
    const publish = (px: number) => {
      host.style.setProperty('--juice-page-header-block-size', `${px}px`);
      const scroller = host.closest<HTMLElement>('.juice-shell__content');
      if (scroller) scroller.style.scrollPaddingBlockStart = px ? `${px}px` : '';
    };
    effect(onCleanup => {
      const header = this.header()?.element;
      if (!header || !this.sticky() || typeof ResizeObserver === 'undefined') return;
      // The border box: a wrapped header (a narrow window) grows, and the detail layout below shrinks by as much.
      const observer = new ResizeObserver(() => publish(Math.ceil(header.getBoundingClientRect().height)));
      observer.observe(header);
      onCleanup(() => { observer.disconnect(); publish(0); });
    });
  }
}
