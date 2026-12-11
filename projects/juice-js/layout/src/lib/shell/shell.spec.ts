import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { JuiceShell } from './shell';
import { JuiceContent, JuiceHeader, JuiceSidebar } from './regions';
import { JuiceCluster, JuiceStack } from './primitives';
import { JuiceSidePanel } from './side-panel';
import { JuiceSplitPanel, JuiceSplitSizes } from './split-panel';
import { key } from '../testing.spec';

@Component({
  imports: [JuiceShell, JuiceHeader, JuiceSidebar, JuiceContent],
  template: `
    <juice-shell>
      <juice-header juiceShellHeader><button type="button">In header</button></juice-header>
      <juice-sidebar juiceShellSidebar [(collapsed)]="collapsed"><a href="#x">Entry</a></juice-sidebar>
      <juice-content><p>Page</p></juice-content>
    </juice-shell>`,
})
class ShellHost {
  collapsed = signal(false);
}

/** A tall page in a 300px box, ending in visually hidden text placed absolutely with no positioned ancestor of its own. */
@Component({
  imports: [JuiceShell],
  template: `
    <div class="box" style="height: 300px; overflow: auto">
      <juice-shell>
        <div style="height: 2000px">Tall page</div>
        <span class="hidden-text" style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%)">Leads to a failure</span>
      </juice-shell>
    </div>`,
})
class TallPageHost {}

describe('JuiceShell content pane (#106)', () => {
  it('holds what a page places absolutely, so a long page scrolls inside it and never stretches what holds the shell', () => {
    const fixture = TestBed.createComponent(TallPageHost);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const box = el.querySelector<HTMLElement>('.box')!;
    expect(el.querySelector<HTMLElement>('.hidden-text')!.offsetParent).toBe(el.querySelector('.juice-shell__content'));
    expect(box.scrollHeight).toBe(box.clientHeight);
  });

  it('is a tab stop while a page scrolls with nothing focusable in it, and only then', async () => {
    const fixture = TestBed.createComponent(TallPageHost);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    await new Promise<void>(r => requestAnimationFrame(() => requestAnimationFrame(() => r())));
    const content = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.juice-shell__content')!;
    expect(content.tabIndex).toBe(0);
    // A page with a link in it keeps its own tab order.
    const link = Object.assign(document.createElement('a'), { href: '#x', textContent: 'x' });
    content.firstElementChild!.appendChild(link);
    fixture.debugElement.query(By.directive(JuiceShell)).componentInstance.updateTabStop();
    expect(content.tabIndex).toBe(-1);
    fixture.nativeElement.remove();
  });
});

describe('JuiceShell', () => {
  let fixture: ComponentFixture<ShellHost>;
  const el = () => fixture.nativeElement as HTMLElement;

  beforeEach(() => {
    fixture = TestBed.createComponent(ShellHost);
    fixture.detectChanges();
  });

  it('puts the header and sidebar in their slots and the rest in the main content', () => {
    const shell = el().querySelector('juice-shell')!;
    expect(shell.querySelector(':scope > juice-header')).toBeTruthy();
    expect(shell.querySelector(':scope > juice-header')!.getAttribute('role')).toBe('banner');
    const content = shell.querySelector('#main-content')!;
    expect(content.getAttribute('role')).toBe('main');
    expect(content.querySelector('juice-content p')!.textContent).toBe('Page');
    expect(content.querySelector('juice-sidebar')).toBeNull();
  });

  it('the skip link comes first and moves the focus to the content', () => {
    const link = el().querySelector<HTMLAnchorElement>('a.juice-skip-link')!;
    expect(el().querySelector('juice-shell')!.firstElementChild).toBe(link);
    expect(link.getAttribute('href')).toBe('#main-content');
    link.click();
    expect(document.activeElement).toBe(el().querySelector('#main-content'));
    expect(location.hash).not.toBe('#main-content');
  });

  it('the sidebar toggle folds it two-way and says its state', () => {
    const toggle = el().querySelector<HTMLButtonElement>('.juice-sidebar__toggle')!;
    const sidebar = el().querySelector('juice-sidebar')!;
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(toggle.getAttribute('aria-controls')).toBe(sidebar.id);
    toggle.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.collapsed()).toBeTrue();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.getAttribute('aria-label')).toBe('Expand menu');
    expect(sidebar.classList).toContain('juice-sidebar--collapsed');
  });
});

@Component({
  imports: [JuiceStack, JuiceCluster],
  template: `<juice-stack [gap]="gap()"><span>a</span></juice-stack><juice-cluster><span>b</span></juice-cluster>`,
})
class PrimitivesHost {
  gap = signal('6');
}

describe('JuiceStack and JuiceCluster', () => {
  it('space their children by a step of the scale, and fall back for a value off it', () => {
    const fixture = TestBed.createComponent(PrimitivesHost);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector<HTMLElement>('juice-stack')!.style.gap).toBe('var(--juice-space-6)');
    expect(el.querySelector<HTMLElement>('juice-cluster')!.style.gap).toBe('var(--juice-space-2)');
    fixture.componentInstance.gap.set('1px; color: red');
    fixture.detectChanges();
    expect(el.querySelector<HTMLElement>('juice-stack')!.style.gap).toBe('var(--juice-space-4)');
  });
});

@Component({
  imports: [JuiceSidePanel],
  template: `
    <button type="button" id="opener" (click)="open.set(true)">Open</button>
    <juice-side-panel [(open)]="open" side="end" label="Filters" (closed)="closed = closed + 1">
      <button type="button" id="first">First</button>
      <button type="button" id="last">Last</button>
    </juice-side-panel>`,
})
class PanelHost {
  open = signal(false);
  closed = 0;
}

describe('JuiceSidePanel', () => {
  let fixture: ComponentFixture<PanelHost>;
  const el = () => fixture.nativeElement as HTMLElement;
  const panel = () => el().querySelector<HTMLElement>('.juice-side-panel__panel');

  beforeEach(async () => {
    fixture = TestBed.createComponent(PanelHost);
    fixture.autoDetectChanges();
    const opener = el().querySelector<HTMLButtonElement>('#opener')!;
    opener.focus();
    opener.click();
    await fixture.whenStable();
    await new Promise(r => setTimeout(r));
  });

  it('is a named modal dialog on the chosen side that takes the focus', () => {
    expect(panel()!.getAttribute('role')).toBe('dialog');
    expect(panel()!.getAttribute('aria-modal')).toBe('true');
    expect(panel()!.getAttribute('aria-label')).toBe('Filters');
    expect(el().querySelector('juice-side-panel')!.classList).toContain('juice-side-panel--end');
    expect(document.activeElement!.id).toBe('first');
  });

  it('traps the focus: Tab from the last element wraps to the first', () => {
    const anchors = Array.from(el().querySelectorAll<HTMLElement>('.cdk-focus-trap-anchor'));
    expect(anchors.length).toBe(2);
    // Tabbing past the last control lands on the end anchor, which sends the focus back to the first.
    anchors[1].focus();
    expect(document.activeElement!.id).toBe('first');
    anchors[0].focus();
    expect(document.activeElement!.id).toBe('last');
  });

  it('closes on Escape and gives the focus back', async () => {
    key(document.activeElement!, 'Escape');
    await fixture.whenStable();
    expect(panel()).toBeNull();
    expect(fixture.componentInstance.open()).toBeFalse();
    expect(fixture.componentInstance.closed).toBe(1);
    expect(document.activeElement!.id).toBe('opener');
  });

  it('closes on the backdrop', async () => {
    el().querySelector<HTMLElement>('.juice-side-panel__backdrop')!.click();
    await fixture.whenStable();
    expect(panel()).toBeNull();
    expect(document.activeElement!.id).toBe('opener');
  });
});

@Component({
  imports: [JuiceSplitPanel],
  template: `
    <div style="width: 400px; height: 200px" [attr.dir]="dir">
      <juice-split-panel [storageKey]="storageKey" [min]="20" [minSize]="minSize()" [stacked]="stacked()" controls="start" [(sizes)]="sizes">
        <div juiceSplitStart id="start">Start</div>
        <div juiceSplitEnd>End</div>
      </juice-split-panel>
    </div>`,
})
class SplitHost {
  storageKey: string | null = 'test.split';
  sizes = signal<JuiceSplitSizes>([50, 50]);
  stacked = signal(false);
  minSize = signal(0);
  dir: 'ltr' | 'rtl' = 'ltr';
}

describe('JuiceSplitPanel', () => {
  const KEY = 'test.split';
  let fixture: ComponentFixture<SplitHost>;
  const separator = () => (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('[role=separator]')!;
  const create = (setup: (host: SplitHost) => void = () => undefined) => {
    fixture = TestBed.createComponent(SplitHost);
    setup(fixture.componentInstance);
    fixture.autoDetectChanges();
    return fixture;
  };

  beforeEach(() => localStorage.removeItem(KEY));
  afterEach(() => localStorage.removeItem(KEY));

  it('has a focusable separator with its value and orientation', () => {
    create();
    expect(separator().getAttribute('tabindex')).toBe('0');
    expect(separator().getAttribute('aria-orientation')).toBe('vertical');
    expect(separator().getAttribute('aria-valuenow')).toBe('50');
    expect(separator().getAttribute('aria-valuemin')).toBe('20');
    expect(separator().getAttribute('aria-valuemax')).toBe('80');
    expect(separator().getAttribute('aria-label')).toBeTruthy();
    expect(separator().getAttribute('aria-valuetext')).toBe('50%');
    expect(separator().getAttribute('aria-controls')).toBe('start');
  });

  it('resizes with the arrow keys, Home and End, within the bounds, and remembers it', async () => {
    create();
    key(separator(), 'ArrowRight');
    await fixture.whenStable();
    expect(fixture.componentInstance.sizes()).toEqual([55, 45]);
    expect(separator().getAttribute('aria-valuenow')).toBe('55');
    for (let i = 0; i < 20; i++) key(separator(), 'ArrowLeft');
    expect(fixture.componentInstance.sizes()).toEqual([20, 80]);
    key(separator(), 'End');
    expect(fixture.componentInstance.sizes()).toEqual([80, 20]);
    key(separator(), 'Home');
    expect(fixture.componentInstance.sizes()).toEqual([20, 80]);
    expect(localStorage.getItem(KEY)).withContext('stored when the key is released, not on each press').toBeNull();
    separator().dispatchEvent(new KeyboardEvent('keyup', { key: 'Home', bubbles: true }));
    expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual([20, 80]);
  });

  it('Shift with an arrow moves twice the step', () => {
    create();
    key(separator(), 'ArrowRight', { shiftKey: true });
    expect(fixture.componentInstance.sizes()).toEqual([60, 40]);
    key(separator(), 'ArrowLeft', { shiftKey: true });
    key(separator(), 'ArrowLeft');
    expect(fixture.componentInstance.sizes()).toEqual([45, 55]);
  });

  it('minSize: each pane keeps its pixels, shown within the bounds while sizes keeps the asked-for split', async () => {
    create((h) => { h.minSize.set(150); h.sizes.set([25, 75]); });
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    fixture.detectChanges();
    // The panes share 394 px: 150 px is 38.1 %.
    expect(separator().getAttribute('aria-valuemin')).toBe('38.1');
    expect(separator().getAttribute('aria-valuemax')).toBe('61.9');
    expect(separator().getAttribute('aria-valuenow')).toBe('38.1');
    const inRange = () => {
      const [now, lo, hi] = ['aria-valuenow', 'aria-valuemin', 'aria-valuemax'].map((a) => Number(separator().getAttribute(a)));
      return lo <= now && now <= hi;
    };
    expect(inRange()).withContext('at the pixel floor').toBeTrue();
    const panes = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.juice-split-panel__pane');
    expect(panes[1].getBoundingClientRect().width).toBeCloseTo(244, -1);
    expect(fixture.componentInstance.sizes()).withContext('the asked-for split, for when there is room').toEqual([25, 75]);
    key(separator(), 'ArrowRight');
    expect(fixture.componentInstance.sizes()).withContext('a key moves from what is shown').toEqual([43.1, 56.9]);
    key(separator(), 'End');
    fixture.detectChanges();
    expect(separator().getAttribute('aria-valuenow')).toBe('61.9');
    expect(inRange()).withContext('at the pixel ceiling').toBeTrue();
    key(separator(), 'Home');
    fixture.detectChanges();
    expect(inRange()).withContext('Home').toBeTrue();
  });

  it('starts from the stored sizes', async () => {
    localStorage.setItem(KEY, '[30,70]');
    create();
    await fixture.whenStable();
    expect(fixture.componentInstance.sizes()).toEqual([30, 70]);
  });

  it('ignores a corrupt or out-of-bounds stored value', async () => {
    for (const junk of ['{oops', '[5,95]', '[60,60]', '["a","b"]', '[1e999,0]', 'x'.repeat(1000), '[50]']) {
      localStorage.setItem(KEY, junk);
      create();
      await fixture.whenStable();
      expect(fixture.componentInstance.sizes()).withContext(junk.slice(0, 12)).toEqual([50, 50]);
      fixture.destroy();
    }
  });

  it('keeps working when storage throws', async () => {
    spyOn(Storage.prototype, 'getItem').and.throwError('blocked');
    spyOn(Storage.prototype, 'setItem').and.throwError('blocked');
    create();
    key(separator(), 'ArrowRight');
    expect(fixture.componentInstance.sizes()).toEqual([55, 45]);
  });

  it('stores nothing for a key that moved nothing', () => {
    create();
    separator().dispatchEvent(new KeyboardEvent('keyup', { key: 'Tab', bubbles: true }));
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('Enter and double-click put back the sizes it started with, over the stored ones', async () => {
    localStorage.setItem(KEY, '[30,70]');
    create();
    await fixture.whenStable();
    expect(fixture.componentInstance.sizes()).toEqual([30, 70]);
    key(separator(), 'Enter');
    expect(fixture.componentInstance.sizes()).toEqual([50, 50]);
    expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual([50, 50]);
    key(separator(), 'End');
    separator().dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    expect(fixture.componentInstance.sizes()).toEqual([50, 50]);
  });

  it('mirrors the arrow keys right to left: Left grows the start pane', () => {
    create((h) => (h.dir = 'rtl'));
    key(separator(), 'ArrowLeft');
    expect(fixture.componentInstance.sizes()).toEqual([55, 45]);
    key(separator(), 'ArrowRight');
    key(separator(), 'ArrowRight');
    expect(fixture.componentInstance.sizes()).toEqual([45, 55]);
  });

  describe('drag', () => {
    const pointer = (type: string, clientX: number) =>
      separator().dispatchEvent(new PointerEvent(type, { clientX, clientY: 10, button: 0, pointerId: 1, bubbles: true, cancelable: true }));
    /** The client x at which the separator's middle gives the start pane `share` percent of the 394px the panes share. */
    const at = (share: number, rtl = false) => {
      const rect = fixture.nativeElement.querySelector('juice-split-panel').getBoundingClientRect();
      const offset = 3 + (share / 100) * 394;
      return rtl ? rect.right - offset : rect.left + offset;
    };

    it('a press focuses the separator without the keyboard focus ring', () => {
      create();
      pointer('pointerdown', at(50));
      expect(document.activeElement).toBe(separator());
      expect(separator().matches(':focus-visible')).toBeFalse();
      pointer('pointerup', at(50));
    });

    it('a key after a press shows the focus ring: the split moved by keyboard', () => {
      create();
      pointer('pointerdown', at(50));
      pointer('pointerup', at(50));
      fixture.detectChanges();
      expect(getComputedStyle(separator()).outlineStyle).toBe('none');
      key(separator(), 'ArrowRight');
      fixture.detectChanges();
      expect(getComputedStyle(separator()).outlineStyle).toBe('solid');
      pointer('pointerdown', at(50));
      fixture.detectChanges();
      expect(getComputedStyle(separator()).outlineStyle).withContext('a press takes it off again').toBe('none');
      pointer('pointerup', at(50));
    });

    it('stores a dragged size to 0.1 percent', () => {
      create();
      pointer('pointerdown', at(50));
      pointer('pointermove', at(41.2345));
      pointer('pointerup', at(41.2345));
      const [a, b] = JSON.parse(localStorage.getItem(KEY)!);
      expect(a).toBeCloseTo(41.2, 5);
      expect(b).toBeCloseTo(58.8, 5);
      expect(String(a).length).toBeLessThanOrEqual(4);
    });

    it('follows the pointer, clamps while it moves, and stores on release', () => {
      create();
      expect(separator().offsetWidth).toBe(6);
      pointer('pointerdown', at(50));
      pointer('pointermove', at(60));
      expect(fixture.componentInstance.sizes()[0]).toBeCloseTo(60, 5);
      pointer('pointermove', at(95));
      expect(fixture.componentInstance.sizes()).toEqual([80, 20]);
      expect(localStorage.getItem(KEY)).toBeNull();
      pointer('pointerup', at(95));
      expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual([80, 20]);
      pointer('pointermove', at(30));
      expect(fixture.componentInstance.sizes()).withContext('released: moves no more').toEqual([80, 20]);
    });

    it('is mirrored right to left', () => {
      create((h) => (h.dir = 'rtl'));
      pointer('pointerdown', at(50, true));
      pointer('pointermove', at(70, true));
      expect(fixture.componentInstance.sizes()[0]).toBeCloseTo(70, 5);
      pointer('pointerup', at(70, true));
    });
  });

  it('stacked: full-size panes, and the separator is out of the tab order and stores nothing', () => {
    create((h) => h.stacked.set(true));
    const panes = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.juice-split-panel__pane');
    expect([...panes].map((p) => p.style.flexBasis)).toEqual(['', '']);
    expect(getComputedStyle(separator()).display).toBe('none');
    separator().focus();
    expect(document.activeElement).not.toBe(separator());
    fixture.componentInstance.stacked.set(false);
    fixture.detectChanges();
    expect(panes[0].style.flexBasis).toContain('50%');
  });
});
