import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  ViewEncapsulation,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  isDevMode,
} from '@angular/core';
import { JUICE_ICONS, JUICE_ICON_FALLBACK, IconNode } from './icons';

const SVG_NS = 'http://www.w3.org/2000/svg';
const warned = new Set<string>();

/**
 * Inline SVG icon drawn from the registered lucide data. It inherits `currentColor`, is `aria-hidden` unless
 * `label` is set. An unregistered name draws the fallback icon (a dashed circle, JUICE_ICON_FALLBACK), marked
 * `data-icon-fallback`, with a dev-mode warning: a module may send any icon name, and a blank gap reads as a bug.
 */
@Component({
  selector: 'juice-icon',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styles: `
    juice-icon {
      display: inline-flex;
      flex: none;
      align-items: center;
      justify-content: center;
      line-height: 0;
      vertical-align: middle;
    }
    juice-icon > svg {
      display: block;
    }
  `,
  host: {
    '[attr.role]': 'label() ? "img" : null',
    '[attr.aria-label]': 'label() || null',
    '[attr.aria-hidden]': 'label() ? null : "true"',
    '[attr.data-icon-fallback]': 'isFallback() ? "" : null',
  },
})
export class JuiceIcon {
  /** Registered icon name. */
  readonly name = input.required<string>();
  /** Edge length in px (or any CSS length string). */
  readonly size = input<number | string>(16);
  /** Accessible name. Without it the icon is decorative. */
  readonly label = input<string>('');

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly doc = inject(DOCUMENT);
  private readonly sets = inject(JUICE_ICONS, { optional: true }) ?? [];
  private readonly fallback = inject(JUICE_ICON_FALLBACK);

  /** The registered icon for the name, or undefined. */
  private readonly registered = computed<IconNode | undefined>(() => {
    const name = this.name();
    for (let i = this.sets.length - 1; i >= 0; i--) {
      const set = this.sets[i];
      if (Object.prototype.hasOwnProperty.call(set, name)) return set[name];
    }
    if (isDevMode() && !warned.has(name)) {
      warned.add(name);
      console.warn(`[juice-icon] Unknown icon "${name}"; drawing the fallback. Register it with provideJuiceIcons().`);
    }
    return undefined;
  });
  protected readonly isFallback = computed(() => !this.registered() && !!this.fallback);
  private readonly node = computed<IconNode | undefined>(() => this.registered() ?? this.fallback ?? undefined);

  constructor() {
    effect(() => {
      const node = this.node();
      const size = this.size();
      this.host.replaceChildren();
      if (!node) return;
      const length = typeof size === 'number' ? `${size}px` : size;
      const svg = this.doc.createElementNS(SVG_NS, 'svg');
      setAttrs(svg, {
        xmlns: SVG_NS,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': '2',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'aria-hidden': 'true',
        focusable: 'false',
      });
      svg.style.width = length;
      svg.style.height = length;
      for (const [tag, attrs] of node) {
        // lucide data only uses graphic primitives; refuse anything else so a bad icon set cannot inject script.
        if (!/^[a-z]+$/.test(tag) || tag === 'script' || tag === 'foreignObject') continue;
        const child = this.doc.createElementNS(SVG_NS, tag);
        setAttrs(child, attrs as Record<string, unknown>);
        svg.appendChild(child);
      }
      this.host.appendChild(svg);
    });
  }
}

function setAttrs(el: Element, attrs: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(attrs)) {
    if (value == null || /^on/i.test(key) || !/^[A-Za-z][\w:-]*$/.test(key)) continue;
    el.setAttribute(key, String(value));
  }
}
