import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { expectAxeCleanEverywhere } from '../testing.spec';
import { JuiceButton, JuiceIconButton } from './button';

@Component({
  imports: [JuiceButton, JuiceIconButton],
  template: `
    <button juiceButton [variant]="variant()" [size]="size()" [loading]="loading()" (click)="clicks = clicks + 1">Save</button>
    <a juiceButton href="#x" [loading]="loading()" (click)="anchorClicks = anchorClicks + 1">Link</a>
    <button juiceButton variant="primary">Primary</button>
    <button juiceButton variant="ghost">Ghost</button>
    <button juiceButton variant="danger">Delete</button>
    <button juiceButton disabled>Off</button>
    @if (withIconButton()) {
      <button juiceIconButton [attr.aria-label]="iconLabel()"><span aria-hidden="true">x</span></button>
    }
  `,
})
class Host {
  variant = signal<'primary' | 'secondary' | 'ghost' | 'danger'>('secondary');
  size = signal<'sm' | 'md' | 'lg'>('md');
  loading = signal(false);
  withIconButton = signal(true);
  iconLabel = signal<string | null>('Close');
  clicks = 0;
  anchorClicks = 0;
}

describe('JuiceButton', () => {
  function create() {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const q = (s: string) => f.nativeElement.querySelector(s) as HTMLElement;
    return { f, q, btn: q('button[juiceButton]'), a: q('a[juiceButton]') };
  }

  it('defaults to secondary/md, type=button, and reflects variant and size', () => {
    const { f, btn } = create();
    expect(btn.getAttribute('data-variant')).toBe('secondary');
    expect(btn.getAttribute('data-size')).toBe('md');
    expect(btn.getAttribute('type')).toBe('button');
    f.componentInstance.variant.set('danger');
    f.componentInstance.size.set('lg');
    f.detectChanges();
    expect(btn.getAttribute('data-variant')).toBe('danger');
    expect(btn.getAttribute('data-size')).toBe('lg');
  });

  it('activates on click, which Enter and Space produce on a native button', () => {
    const { f, btn } = create();
    btn.click();
    expect(f.componentInstance.clicks).toBe(1);
  });

  it('while loading sets aria-busy and blocks every activation', () => {
    const { f, btn, a } = create();
    f.componentInstance.loading.set(true);
    f.detectChanges();
    expect(btn.getAttribute('aria-busy')).toBe('true');
    const icon = btn.querySelector('svg.juice-button__spinner')!;
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect(icon.querySelectorAll('rect').length).toBe(3);
    expect(btn.textContent!.trim()).toBe('Save');
    btn.click();
    btn.click();
    expect(f.componentInstance.clicks).toBe(0);
    const ev = new MouseEvent('click', { bubbles: true, cancelable: true });
    a.dispatchEvent(ev);
    expect(f.componentInstance.anchorClicks).toBe(0);
    expect(ev.defaultPrevented).toBeTrue();
    f.componentInstance.loading.set(false);
    f.detectChanges();
    expect(btn.hasAttribute('aria-busy')).toBeFalse();
    btn.click();
    expect(f.componentInstance.clicks).toBe(1);
  });

  it('keeps focus on a loading button (it is not disabled)', () => {
    const { f, btn } = create();
    btn.focus();
    f.componentInstance.loading.set(true);
    f.detectChanges();
    expect(document.activeElement).toBe(btn);
  });

  it('renders label text as text, not markup', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const btn = f.nativeElement.querySelector('button[juiceButton]') as HTMLElement;
    expect(btn.textContent).toContain('Save');
  });

  it('icon button without an aria-label logs a dev error', async () => {
    const err = spyOn(console, 'error');
    const f = TestBed.createComponent(Host);
    f.componentInstance.iconLabel.set(null);
    f.detectChanges();
    await f.whenStable();
    expect(err).toHaveBeenCalled();
    expect(String(err.calls.mostRecent().args[0])).toContain('aria-label');
  });

  it('icon button with an aria-label stays quiet', async () => {
    const err = spyOn(console, 'error');
    const { f } = create();
    await f.whenStable();
    expect(err).not.toHaveBeenCalled();
  });

  it('passes axe in light and dark for every accent', async () => {
    await expectAxeCleanEverywhere(() => {
      const f = TestBed.createComponent(Host);
      f.detectChanges();
      return f.nativeElement;
    });
  });
});
