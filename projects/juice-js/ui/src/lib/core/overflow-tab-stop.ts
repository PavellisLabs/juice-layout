/**
 * The tab stop of a box that scrolls on its own (JuiceTableScroll, layout's juice-scroll-region): while its content overflows it is a tab
 * stop, so a keyboard can scroll it (WCAG 2.1.1); when it fits, that goes. A template tabindex of 0 or more stays; a negative one is
 * raised to 0 while it overflows and put back after. `update` answers whether the box has a tabindex, which is when it is a named region:
 * one that doesn't scroll would only repeat the heading above it to a screen reader.
 */
export class JuiceOverflowTabStop {
  /** The template's tabindex replaced with 0 while overflowing (null: none), to put back when it fits; undefined: untouched. */
  private replaced: string | null | undefined;

  constructor(private readonly el: HTMLElement) {}

  update(overflows: boolean): boolean {
    const tabindex = this.el.getAttribute('tabindex');
    if (overflows && this.replaced === undefined && (tabindex === null || Number(tabindex) < 0)) {
      this.replaced = tabindex;
      this.el.setAttribute('tabindex', '0');
    } else if (!overflows && this.replaced !== undefined) {
      if (this.replaced === null) this.el.removeAttribute('tabindex');
      else this.el.setAttribute('tabindex', this.replaced);
      this.replaced = undefined;
    }
    return this.el.hasAttribute('tabindex');
  }
}
