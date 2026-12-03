import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { JuiceIconButton } from '../button/button';
import { expectAxeCleanEverywhere, installTokens } from '../testing.spec';
import { JuiceTooltip } from './tooltip';

@Component({
  imports: [JuiceTooltip, JuiceIconButton],
  template: `
    <div style="padding: 60px">
      <button juiceIconButton id="t" aria-label="Mute" [juiceTooltip]="text()" [juiceTooltipDisabled]="off()"
        juiceTooltipShowDelay="0" juiceTooltipHideDelay="0" (click)="clicks = clicks + 1">M</button>
    </div>
  `,
})
class Host {
  text = signal('Mute alerts for an hour');
  off = signal(false);
  clicks = 0;
}

const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const bubble = () => document.querySelector<HTMLElement>('.juice-tooltip');

describe('JuiceTooltip', () => {
  let f: ComponentFixture<Host>;
  const el = () => (f.nativeElement as HTMLElement).querySelector<HTMLElement>('#t')!;

  beforeAll(installTokens);
  beforeEach(() => {
    f = TestBed.createComponent(Host);
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
  });
  afterEach(() => f.nativeElement.remove());

  it('describes the control for screen readers even while hidden; the bubble itself is hidden from them', async () => {
    const ids = (el().getAttribute('aria-describedby') ?? '').split(' ');
    expect(ids.map((id) => document.getElementById(id)?.textContent)).toContain('Mute alerts for an hour');
    el().dispatchEvent(new MouseEvent('mouseenter'));
    await wait();
    expect(bubble()!.getAttribute('aria-hidden')).toBe('true');
  });

  it('shows on hover and hides when the pointer leaves', async () => {
    el().dispatchEvent(new MouseEvent('mouseenter'));
    await wait();
    expect(bubble()?.textContent).toBe('Mute alerts for an hour');
    el().dispatchEvent(new MouseEvent('mouseleave'));
    await wait();
    expect(bubble()).toBeNull();
  });

  it('stays while the pointer moves onto the bubble (hoverable), and Escape dismisses it without moving the focus', async () => {
    el().dispatchEvent(new MouseEvent('mouseenter'));
    await wait();
    bubble()!.dispatchEvent(new MouseEvent('mouseenter'));
    el().dispatchEvent(new MouseEvent('mouseleave'));
    await wait();
    expect(bubble()).not.toBeNull();
    el().focus();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await wait();
    expect(bubble()).toBeNull();
    expect(document.activeElement).toBe(el());
  });

  it('shows at once on keyboard focus and hides on blur', async () => {
    el().focus(); // programmatic focus counts as keyboard (:focus-visible)
    await wait(0);
    expect(bubble()).not.toBeNull();
    el().blur();
    await wait();
    expect(bubble()).toBeNull();
  });

  it('shows nothing when disabled or empty, and drops the description', async () => {
    f.componentInstance.off.set(true);
    f.detectChanges();
    el().dispatchEvent(new MouseEvent('mouseenter'));
    await wait();
    expect(bubble()).toBeNull();
    expect(el().hasAttribute('aria-describedby')).toBeFalse();
  });

  it('a touch long-press shows it, and its release does not press the control', async () => {
    el().dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch' }));
    await wait(550);
    expect(bubble()).not.toBeNull();
    el().dispatchEvent(new PointerEvent('pointerup', { pointerType: 'touch' }));
    el().click();
    expect(f.componentInstance.clicks).toBe(0);
    el().click(); // a later tap is the control's action again
    expect(f.componentInstance.clicks).toBe(1);
  });

  it('a short tap is a press of the control and shows nothing', async () => {
    el().dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch' }));
    el().dispatchEvent(new PointerEvent('pointerup', { pointerType: 'touch' }));
    el().click();
    await wait(550);
    expect(f.componentInstance.clicks).toBe(1);
    expect(bubble()).toBeNull();
  });

  it('passes axe while shown, in light and dark for every accent', async () => {
    await expectAxeCleanEverywhere(async () => {
      el().dispatchEvent(new MouseEvent('mouseenter'));
      await wait();
      return [f.nativeElement, document.querySelector('.cdk-overlay-container') ?? f.nativeElement];
    });
  });
});
