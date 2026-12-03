import {
  ChangeDetectionStrategy, Component, ElementRef, Injector, ViewEncapsulation, afterNextRender, booleanAttribute, computed, effect, inject, input,
  model, numberAttribute, output, untracked,
} from '@angular/core';
import { JuiceButton, JuiceIconButton } from '../button/button';
import { JuiceOption, JuiceSelect } from '../select/select';
import { JuiceVisuallyHidden } from '../core/visually-hidden';

export interface JuicePageEvent {
  pageIndex: number;
  pageSize: number;
}

/**
 * Pages through a list: "21–40 of 134" with a known `length`, or "Page 3" with cursor paging (`length` null, next while
 * `hasNext`). Give each paginator on a page its own `label`: it names the navigation landmark.
 */
@Component({
  selector: 'juice-paginator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [JuiceButton, JuiceIconButton, JuiceSelect, JuiceOption, JuiceVisuallyHidden],
  template: `
    <nav class="juice-paginator__bar" [attr.aria-label]="label()">
      @if (pageSizeOptions().length > 1) {
        <span class="juice-paginator__size">
          <span class="juice-paginator__size-label" aria-hidden="true">{{ rowsLabel() }}</span>
          <juice-select class="juice-paginator__select" [label]="rowsLabel()" [value]="pageSize()" (valueChange)="setSize($any($event))">
            @for (n of pageSizeOptions(); track n) { <juice-option [value]="n">{{ n }}</juice-option> }
          </juice-select>
        </span>
      }
      <span class="juice-paginator__range">{{ rangeText() }}</span>
      <span class="juice-paginator__buttons">
        @if (counted()) {
          <button juiceIconButton class="juice-paginator__edge" type="button" [attr.aria-label]="firstLabel()" [disabled]="!hasPrevious()" (click)="go(0)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m11 17-5-5 5-5M18 17l-5-5 5-5" /></svg>
          </button>
        }
        <button juiceIconButton type="button" [attr.aria-label]="previousLabel()" [disabled]="!hasPrevious()" (click)="go(pageIndex() - 1)">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m15 18-6-6 6-6" /></svg>
        </button>
        <button juiceIconButton type="button" [attr.aria-label]="nextLabel()" [disabled]="!canGoNext()" (click)="go(pageIndex() + 1)">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m9 18 6-6-6-6" /></svg>
        </button>
        @if (counted()) {
          <button juiceIconButton class="juice-paginator__edge" type="button" [attr.aria-label]="lastLabel()" [disabled]="!canGoNext()" (click)="go(lastPage())">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m6 17 5-5-5-5M13 17l5-5-5-5" /></svg>
          </button>
        }
      </span>
    </nav>
    <span class="juice-paginator__live" juiceVisuallyHidden aria-live="polite">{{ rangeText() }}</span>
  `,
  styles: `
    juice-paginator { display: block; container: juice-paginator / inline-size; font-family: var(--juice-font-sans); color: var(--juice-color-text-muted); }
    .juice-paginator__bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: var(--juice-space-2) var(--juice-space-4);
      font-size: var(--juice-text-sm); }
    .juice-paginator__size { display: inline-flex; align-items: center; gap: var(--juice-space-2); }
    .juice-paginator__select { width: 5rem; }
    .juice-paginator__range { font-variant-numeric: tabular-nums; color: var(--juice-color-text); }
    .juice-paginator__buttons { display: inline-flex; gap: var(--juice-space-1); }
    .juice-paginator__buttons svg { width: 1rem; height: 1rem; }
    /* A narrow container (under 30em = JUICE_CONTAINER.sm, 480px): the range and previous/next stay; first, last and the label go. */
    @container juice-paginator (width < 30em) {
      .juice-paginator__buttons > .juice-paginator__edge, .juice-paginator__size > .juice-paginator__size-label { display: none; }
      .juice-paginator__bar { justify-content: space-between; }
    }
  `,
})
export class JuicePaginator {
  readonly length = input<number | null>(null);
  /** 0-based. */
  readonly pageIndex = model(0);
  readonly pageSize = model(20);
  readonly pageSizeOptions = input<readonly number[]>([]);
  readonly hasNext = input(false, { transform: booleanAttribute });
  readonly label = input('Pagination');
  readonly rowsLabel = input('Rows per page');
  readonly firstLabel = input('First page');
  readonly previousLabel = input('Previous page');
  readonly nextLabel = input('Next page');
  readonly lastLabel = input('Last page');
  readonly rangeFormat = input('{from}–{to} of {length}');
  readonly pageFormat = input('Page {page}');
  readonly page = output<JuicePageEvent>();

  private readonly injector = inject(Injector);
  protected readonly counted = computed(() => this.length() !== null && this.length()! >= 0);
  protected readonly lastPage = computed(() => Math.max(0, Math.ceil((this.length() ?? 0) / Math.max(1, this.pageSize())) - 1));
  protected readonly hasPrevious = computed(() => this.pageIndex() > 0);
  protected readonly canGoNext = computed(() => (this.counted() ? this.pageIndex() < this.lastPage() : this.hasNext()));
  protected readonly rangeText = computed(() => {
    if (!this.counted()) return this.pageFormat().replace('{page}', String(this.pageIndex() + 1));
    const length = this.length()!;
    const from = length === 0 ? 0 : this.pageIndex() * this.pageSize() + 1;
    const to = Math.min(length, (this.pageIndex() + 1) * this.pageSize());
    return this.rangeFormat().replace('{from}', String(from)).replace('{to}', String(to)).replace('{length}', String(length));
  });

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    // A shrinking length (a filter) leaves the page past the end. Not at 0: data still loading must not drop a page restored from the URL.
    effect(() => {
      if (!this.counted() || this.length() === 0) return;
      const last = this.lastPage();
      const index = this.pageIndex();
      if (index > last) untracked(() => {
        this.pageIndex.set(last);
        this.page.emit({ pageIndex: last, pageSize: this.pageSize() });
      });
    });
  }

  protected go(index: number): void {
    const max = this.counted() ? this.lastPage() : Number.MAX_SAFE_INTEGER;
    const next = Math.min(Math.max(0, index), max);
    if (next === this.pageIndex()) return;
    const focused = this.host.ownerDocument.activeElement;
    this.pageIndex.set(next);
    this.page.emit({ pageIndex: next, pageSize: this.pageSize() });
    // The pressed button may now be disabled: keep the focus on the nearest enabled one.
    if (focused instanceof HTMLButtonElement && this.host.contains(focused)) {
      afterNextRender({ read: () => this.keepFocus(focused) }, { injector: this.injector });
    }
  }

  private keepFocus(pressed: HTMLButtonElement): void {
    if (!pressed.disabled) return;
    const buttons = Array.from(this.host.querySelectorAll<HTMLButtonElement>('.juice-paginator__buttons button'));
    const at = buttons.indexOf(pressed);
    const order = [...buttons.slice(0, at).reverse(), ...buttons.slice(at + 1)];
    order.find((b) => !b.disabled && b.offsetParent !== null)?.focus();
  }

  protected setSize(size: number): void {
    const n = numberAttribute(size, this.pageSize());
    if (n === this.pageSize()) return;
    // The new page is the one holding the current first row.
    const firstRow = this.pageIndex() * this.pageSize();
    this.pageSize.set(n);
    this.pageIndex.set(Math.floor(firstRow / n));
    this.page.emit({ pageIndex: this.pageIndex(), pageSize: n });
  }
}
