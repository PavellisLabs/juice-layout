import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { expectAxeCleanEverywhere, installTokens } from '../testing.spec';
import { JuicePopover } from './popover';

@Component({
  imports: [JuicePopover],
  template: `
    <button type="button" id="anchor" [juicePopover]="list">3 changes</button>
    <button type="button" id="after">After</button>
    <ng-template #list>
      <ul><li><a href="#r1">Release 1.5.0</a></li><li><a href="#c2">Config: pool size</a></li></ul>
    </ng-template>
  `,
})
class Host {}

describe('JuicePopover', () => {
  let f: ComponentFixture<Host>;
  const anchor = () => f.nativeElement.querySelector('#anchor') as HTMLButtonElement;
  const panel = () => document.querySelector('.juice-popover') as HTMLElement | null;
  const key = (target: EventTarget, k: string) => target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));

  beforeAll(installTokens);
  beforeEach(() => {
    f = TestBed.createComponent(Host);
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
  });
  afterEach(() => f.nativeElement.remove());

  it('opens a dialog named by its control, with focus on the first link inside', () => {
    expect(anchor().getAttribute('aria-expanded')).toBe('false');
    expect(anchor().getAttribute('aria-haspopup')).toBe('dialog');
    anchor().click();
    f.detectChanges();
    expect(panel()!.getAttribute('role')).toBe('dialog');
    expect(panel()!.getAttribute('aria-labelledby')).toBe(anchor().id);
    expect(anchor().getAttribute('aria-expanded')).toBe('true');
    expect(anchor().getAttribute('aria-controls')).toBe(panel()!.id);
    expect(document.activeElement!.textContent).toBe('Release 1.5.0');
  });

  it('Escape closes it and returns focus to the control; the control toggles it', () => {
    anchor().click();
    f.detectChanges();
    key(document.activeElement!, 'Escape');
    f.detectChanges();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(anchor());
    anchor().click();
    anchor().click();
    f.detectChanges();
    expect(panel()).toBeNull();
    expect(anchor().getAttribute('aria-expanded')).toBe('false');
  });

  it('a click outside or tabbing out closes it and leaves focus where it went', () => {
    anchor().click();
    f.detectChanges();
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    f.detectChanges();
    expect(panel()).toBeNull();
    anchor().click();
    f.detectChanges();
    const after = f.nativeElement.querySelector('#after') as HTMLButtonElement;
    after.focus();
    f.detectChanges();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(after);
  });

  it('passes axe in light and dark for every accent, open', async () => {
    anchor().click();
    f.detectChanges();
    await expectAxeCleanEverywhere(() => [f.nativeElement, panel()!]);
    key(document.activeElement!, 'Escape');
  });
});
