import { Directionality } from '@angular/cdk/bidi';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { JuiceRovingFocus, JuiceRovingItem, JuiceRovingOrientation } from './roving-focus';

@Component({
  imports: [JuiceRovingFocus, JuiceRovingItem],
  template: `
    <button type="button" id="before">Before</button>
    <div role="radiogroup" aria-label="Severity" juiceRovingFocus [orientation]="orientation()" [wrap]="wrap()" [activeIndex]="active()"
      (activeChange)="moved.push($event)">
      @for (o of options(); track o.name) {
        <span role="radio" juiceRovingItem [juiceRovingItemDisabled]="o.disabled">{{ o.name }}</span>
      }
    </div>
    <button type="button" id="after">After</button>
  `,
})
class Host {
  orientation = signal<JuiceRovingOrientation>('horizontal');
  wrap = signal(true);
  active = signal(-1);
  options = signal([
    { name: 'Low', disabled: false },
    { name: 'Medium', disabled: true },
    { name: 'High', disabled: false },
    { name: 'Critical', disabled: false },
  ]);
  moved: number[] = [];
}

function key(target: Element, k: string, keyCode: number): void {
  const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
  Object.defineProperty(e, 'keyCode', { get: () => keyCode });
  target.dispatchEvent(e);
}
const KEYS = { ArrowRight: 39, ArrowLeft: 37, ArrowDown: 40, ArrowUp: 38, Home: 36, End: 35 } as const;

describe('JuiceRovingFocus', () => {
  let f: ComponentFixture<Host>;
  const items = () => Array.from((f.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('[role=radio]'));
  const tabIndexes = () => items().map((i) => i.getAttribute('tabindex'));
  const press = (k: keyof typeof KEYS) => {
    key(document.activeElement!, k, KEYS[k]);
    f.detectChanges();
  };

  function create(setup?: (h: Host) => void) {
    f = TestBed.createComponent(Host);
    setup?.(f.componentInstance);
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
  }
  afterEach(() => f.nativeElement.remove());

  it('is one tab stop: the first enabled item, or the active one', () => {
    create();
    expect(tabIndexes()).toEqual(['0', '-1', '-1', '-1']);
    f.componentInstance.active.set(2);
    f.detectChanges();
    expect(tabIndexes()).toEqual(['-1', '-1', '0', '-1']);
  });

  it('a disabled active index falls back to the first enabled item', () => {
    create((h) => h.active.set(1));
    expect(tabIndexes()).toEqual(['0', '-1', '-1', '-1']);
  });

  it('arrows move, skip disabled items and wrap; Home and End jump; each move is reported', () => {
    create();
    items()[0].focus();
    press('ArrowRight');
    expect(document.activeElement).toBe(items()[2]); // Medium is disabled
    press('ArrowRight');
    expect(document.activeElement).toBe(items()[3]);
    press('ArrowRight');
    expect(document.activeElement).toBe(items()[0]); // wraps
    press('End');
    expect(document.activeElement).toBe(items()[3]);
    press('Home');
    expect(document.activeElement).toBe(items()[0]);
    expect(f.componentInstance.moved).toEqual([2, 3, 0, 3, 0]);
    expect(tabIndexes()).toEqual(['0', '-1', '-1', '-1']);
  });

  it('without wrap stops at the ends', () => {
    create((h) => h.wrap.set(false));
    items()[3].focus();
    press('ArrowRight');
    expect(document.activeElement).toBe(items()[3]);
  });

  it('answers only to its orientation\'s arrows (vertical: Up and Down)', () => {
    create((h) => h.orientation.set('vertical'));
    items()[0].focus();
    press('ArrowRight');
    expect(document.activeElement).toBe(items()[0]);
    press('ArrowDown');
    expect(document.activeElement).toBe(items()[2]);
    press('ArrowUp');
    expect(document.activeElement).toBe(items()[0]);
  });

  it('follows the text direction: in RTL, Left moves forward', () => {
    TestBed.configureTestingModule({ providers: [{ provide: Directionality, useValue: { value: 'rtl', change: { subscribe: () => ({ unsubscribe() {} }) } } }] });
    create();
    items()[0].focus();
    press('ArrowLeft');
    expect(document.activeElement).toBe(items()[2]);
  });

  it('follows a text direction change at runtime', () => {
    const change = new (class { listeners: ((d: string) => void)[] = []; subscribe(fn: (d: string) => void) { this.listeners.push(fn); return { unsubscribe() {} }; } })();
    TestBed.configureTestingModule({ providers: [{ provide: Directionality, useValue: { value: 'ltr', change } }] });
    create();
    items()[0].focus();
    change.listeners.forEach((fn) => fn('rtl'));
    f.detectChanges();
    press('ArrowLeft');
    expect(document.activeElement).toBe(items()[2]);
  });

  it('leaves keys typed in a field inside an item to that field', () => {
    create();
    const field = document.createElement('input');
    items()[0].appendChild(field);
    field.focus();
    press('ArrowRight');
    expect(document.activeElement).toBe(field);
    field.remove();
  });

  it('a click (focus) moves the tab stop, so Tab later returns there', () => {
    create();
    items()[3].focus();
    f.detectChanges();
    expect(tabIndexes()).toEqual(['-1', '-1', '-1', '0']);
    expect(f.componentInstance.moved).toEqual([3]);
  });

  it('keeps one tab stop when the items change', () => {
    create((h) => h.active.set(3));
    f.componentInstance.options.update((o) => o.slice(0, 2));
    f.detectChanges();
    expect(tabIndexes()).toEqual(['0', '-1']);
  });
});
