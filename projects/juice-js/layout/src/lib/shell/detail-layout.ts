import {
  ChangeDetectionStrategy, Component, DestroyRef, Directive, ElementRef, EmbeddedViewRef, Injector, TemplateRef, ViewContainerRef,
  ViewEncapsulation, afterNextRender, computed, contentChild, effect, inject, input, model, output, signal, untracked, viewChild,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { JUICE_CONTAINER_BREAKPOINTS } from '@juice-js/ui';
import { JuiceScrollRegion } from './scroll-region';
import { JuiceSidePanel } from './side-panel';

/** The detail pane's content: `<ng-template juiceDetail>…</ng-template>`. */
@Directive({ selector: 'ng-template[juiceDetail]' })
export class JuiceDetail {
  readonly template = inject(TemplateRef);
}

/**
 * A main pane and a detail pane (layout README "Layout"): side by side when the layout itself is at least the `detail-split` container step wide (900 px)
 * (its own width, not the viewport: an open sidebar counts), else the detail opens as a drawer (`juice-side-panel`, a sheet on a phone).
 * Both panes are named y scroll regions. From the tablet step up the layout fills the visible content below a sticky page header; below
 * it the panes flow and only the page scrolls.
 *
 * The detail is rendered once while open: a switch between split and drawer moves the same view, so its state, subscriptions and
 * scroll position stay.
 *
 * ```html
 * <juice-detail-layout [(detailOpen)]="open" mainLabel="Spans" detailLabel="Span detail">
 *   <div juiceDetailMain>…</div>
 *   <ng-template juiceDetail>…</ng-template>
 * </juice-detail-layout>
 * ```
 */
@Component({
  selector: 'juice-detail-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [JuiceScrollRegion, JuiceSidePanel],
  host: {
    'class': 'juice-detail-layout',
    '[class.juice-detail-layout--split]': 'split()',
  },
  template: `
    <juice-scroll-region class="juice-detail-layout__main" [label]="mainLabel()" (focusin)="noteOpener($event)"><ng-content select="[juiceDetailMain]" /></juice-scroll-region>
    <!-- tabindex -1: the side pane stays a named region when its content fits, and opening it has somewhere to put the focus. -->
    <juice-scroll-region #splitRegion class="juice-detail-layout__detail" [label]="detailLabel()" [hidden]="!split()" tabindex="-1"
      (keydown.escape)="close()"><ng-container #splitHost /></juice-scroll-region>
    <juice-side-panel side="end" [label]="detailLabel()" [open]="drawerOpen()" (closed)="close()">
      <juice-scroll-region #drawerRegion class="juice-detail-layout__drawer" [label]="detailLabel()"><ng-container #drawerHost /></juice-scroll-region>
    </juice-side-panel>
  `,
  styles: `
    .juice-detail-layout { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--juice-detail-gap); min-inline-size: 0; }
    .juice-detail-layout--split { grid-template-columns: minmax(0, 1fr) var(--juice-detail-width); }
    /* Content at least the tablet step wide: the visible content below the sticky page header, so one page scroll lands the panes in
       view. Narrower (a phone), the panes flow and only the page scrolls. */
    @container juice-content (width >= 48em) {
      .juice-detail-layout {
        block-size: max(var(--juice-detail-pane-min-block-size), calc(100cqb - var(--juice-page-header-block-size, 0px)));
        grid-template-rows: minmax(0, 1fr);
      }
    }
    .juice-detail-layout__detail[hidden] { display: none; }
    /* The panel scrolls nothing itself: the region fills it and scrolls. */
    .juice-detail-layout__drawer { flex: 1 1 0; }
  `,
})
export class JuiceDetailLayout {
  readonly detailOpen = model(false);
  readonly mainLabel = input.required<string>();
  readonly detailLabel = input.required<string>();
  /** The detail closed itself: Escape (in either mode) or the drawer's backdrop. */
  readonly detailClosed = output<void>();

  private readonly width = signal(0);
  readonly mode = computed<'split' | 'drawer'>(() => (this.width() >= JUICE_CONTAINER_BREAKPOINTS['detail-split'] ? 'split' : 'drawer'));
  protected readonly split = computed(() => this.detailOpen() && this.mode() === 'split');
  protected readonly drawerOpen = computed(() => this.detailOpen() && this.mode() === 'drawer');

  private readonly detail = contentChild(JuiceDetail);
  private readonly splitHost = viewChild.required('splitHost', { read: ViewContainerRef });
  private readonly drawerHost = viewChild.required('drawerHost', { read: ViewContainerRef });
  private readonly splitRegion = viewChild.required('splitRegion', { read: ElementRef });
  private readonly drawerRegion = viewChild.required('drawerRegion', { read: ElementRef });
  private view: EmbeddedViewRef<unknown> | null = null;
  /** The detail's scroll position, kept as it scrolls: a pane being hidden reads 0. */
  private detailTop = 0;
  private opener: HTMLElement | null = null;
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    const host: HTMLElement = inject(ElementRef).nativeElement;
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(([e]) => this.width.set(e.contentRect.width));
      observer.observe(host);
      this.destroyRef.onDestroy(() => observer.disconnect());
      for (const region of [this.splitRegion(), this.drawerRegion()].map(r => r.nativeElement as HTMLElement)) {
        // Only the region holding the view: the one it left clamps to 0 as it empties.
        region.addEventListener('scroll', () => { if (this.view?.rootNodes.some(n => region.contains(n))) this.detailTop = region.scrollTop; }, { passive: true });
      }
    });
    effect(() => {
      // The opener: the latest control focused in the main pane (span B selected while A's detail is open), else what had the focus as it opened.
      if (this.detailOpen()) untracked(() => (this.opener ??= this.document.activeElement as HTMLElement | null));
      else if (this.opener) afterNextRender(() => this.restoreFocus(), { injector: this.injector });
    });
    effect(() => {
      const template = this.detail()?.template;
      const target = this.split() ? this.splitHost() : this.drawerOpen() ? this.drawerHost() : null;
      untracked(() => this.place(template ?? null, target));
    });
    this.destroyRef.onDestroy(() => this.view?.destroy());
  }

  protected close(): void {
    this.detailOpen.set(false);
    this.detailClosed.emit();
  }

  protected noteOpener(event: FocusEvent): void {
    this.opener = event.target as HTMLElement;
  }

  /** Back to what opened the detail, when the focus was in it (or lost with it) as it closed. */
  private restoreFocus(): void {
    const opener = this.opener;
    this.opener = null;
    const active = this.document.activeElement;
    const inDetail = !active || active === this.document.body || [this.splitRegion(), this.drawerRegion()].some(r => r.nativeElement.contains(active));
    if (inDetail && opener?.isConnected) opener.focus();
  }

  /** Creates the detail view in `target`, moves it there with its scroll position, or destroys it when closed. */
  private place(template: TemplateRef<unknown> | null, target: ViewContainerRef | null): void {
    if (!template || !target) {
      this.view?.destroy();
      this.view = null;
      this.detailTop = 0;
      return;
    }
    if (!this.view) {
      this.view = target.createEmbeddedView(template);
      return;
    }
    const from = [this.splitHost(), this.drawerHost()].find(c => c.indexOf(this.view!) >= 0);
    if (from === target) return;
    if (from) from.detach(from.indexOf(this.view));
    target.insert(this.view);
    const region: HTMLElement = (target === this.splitHost() ? this.splitRegion() : this.drawerRegion()).nativeElement;
    const top = this.detailTop;
    // The drawer's region is in the page only after the side panel renders.
    afterNextRender(() => (region.scrollTop = top), { injector: this.injector });
  }
}
