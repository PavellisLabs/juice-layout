import {
  ChangeDetectionStrategy, Component, DestroyRef, ElementRef, ViewEncapsulation, afterNextRender, booleanAttribute, inject, input, viewChild,
} from '@angular/core';

/** What a keyboard can reach by itself inside the content. */
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

/**
 * The app frame: a skip link, the header (`[juiceShellHeader]`), the sidebar (`[juiceShellSidebar]`) and the content (everything
 * else). The skip link is the first tab stop and moves the focus to the content without touching the URL (the router owns it).
 *
 * ```html
 * <juice-shell>
 *   <juice-header juiceShellHeader>…</juice-header>
 *   <juice-sidebar juiceShellSidebar [(collapsed)]="folded">…</juice-sidebar>
 *   <router-outlet />
 * </juice-shell>
 * ```
 */
@Component({
  selector: 'juice-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `
    <a class="juice-skip-link" [attr.href]="'#' + contentId()" (click)="skipToContent($event)">{{ skipLabel() }}</a>
    <ng-content select="[juiceShellHeader]" />
    <div class="juice-shell__body">
      <ng-content select="[juiceShellSidebar]" />
      <div #content class="juice-shell__content" [attr.id]="contentId()" tabindex="-1" [attr.role]="mainLandmark() ? 'main' : null">
        <ng-content />
      </div>
    </div>
    <ng-content select="[juiceShellBottomNav]" />
  `,
  styles: `
    juice-shell {
      display: flex;
      flex-direction: column;
      height: 100%;
      min-height: 0;
      min-width: 0;
      background: var(--juice-color-bg);
      color: var(--juice-color-text);
      font-family: var(--juice-font-sans);
    }
    juice-shell > .juice-skip-link {
      position: absolute;
      left: var(--juice-space-2);
      top: -100px;
      z-index: var(--juice-z-toast);
      /* The pointer's target size: 44 px on touch. */
      display: inline-flex;
      align-items: center;
      box-sizing: border-box;
      min-block-size: var(--juice-target-size);
      padding: var(--juice-space-2) var(--juice-space-4);
      border-radius: var(--juice-radius-md);
      background: var(--juice-color-accent);
      color: var(--juice-color-text-on-accent);
    }
    juice-shell > .juice-skip-link:focus { top: var(--juice-space-2); }
    juice-shell > .juice-skip-link:focus-visible { outline: 2px solid var(--juice-color-focus-ring); outline-offset: 2px; }
    .juice-shell__body { display: flex; flex: 1 1 auto; min-height: 0; position: relative; }
    /* position: relative makes the content the containing block of what a page places absolutely (screen-reader-only text, say), so
       that stays inside its scroll and never stretches the document past the shell (#106). */
    /* The one page scroll, and a named size container: a page sizes itself to it (100cqb is the visible content height, without the header
       or the bottom nav), never to the viewport. Its size comes from the flex layout, so the containment changes nothing else. */
    .juice-shell__content { flex: 1 1 auto; min-width: 0; overflow: auto; position: relative; container: juice-content / size; }
    /* The focus target of the skip link: no ring around the whole page. */
    .juice-shell__content:focus { outline: none; }
    /* A tab stop of its own (a page with nothing focusable that scrolls): a ring when the keyboard reaches it. */
    .juice-shell__content[tabindex="0"]:focus-visible { outline: 2px solid var(--juice-color-focus-ring); outline-offset: -2px; }
  `,
})
export class JuiceShell {
  /** The skip link's text (translate it). */
  readonly skipLabel = input('Skip to content');
  /** The content area's id, the skip link's target. */
  readonly contentId = input('main-content');
  /** Whether the content area is the page's main landmark. Set false when the pages bring their own `<main>`. */
  readonly mainLandmark = input(true, { transform: booleanAttribute });

  private readonly content = viewChild.required<ElementRef<HTMLElement>>('content');

  constructor() {
    // A page that scrolls but holds nothing a keyboard can reach (a read-only status page) could not be scrolled from the keyboard in a
    // browser that doesn't make a scroller a tab stop by itself (Safari; axe scrollable-region-focusable). The content is a tab stop then,
    // and only then: a page with links or buttons keeps its tab order. Checked when the content or the page in it changes size.
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const el = this.content().nativeElement;
      const resized = new ResizeObserver(() => this.updateTabStop());
      const watch = () => { resized.disconnect(); resized.observe(el); for (const page of Array.from(el.children)) resized.observe(page); };
      const routed = new MutationObserver(watch);
      routed.observe(el, { childList: true });
      watch();
      destroyRef.onDestroy(() => { resized.disconnect(); routed.disconnect(); });
    });
  }

  /** A tab stop while the content scrolls with nothing focusable in it; otherwise only the skip link's target. */
  updateTabStop(): void {
    const el = this.content().nativeElement;
    const scrolls = el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1;
    el.tabIndex = scrolls && !el.querySelector(FOCUSABLE) ? 0 : -1;
  }

  /** Moves the focus to the content. */
  skipToContent(event?: Event): void {
    event?.preventDefault();
    const el = this.content().nativeElement;
    el.focus();
    el.scrollIntoView?.({ block: 'start' });
  }
}
