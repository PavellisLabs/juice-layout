import { Dialog, DialogModule } from '@angular/cdk/dialog';
import { Component, TemplateRef, inject, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { installTokens } from '../testing.spec';
import { JuiceOption, JuiceSelect } from './select';

// The list inside other overlays and themed regions (review 3 Dec 2026): reproduced first, then fixed and kept as tests.
const tick = (ms = 50) => new Promise((r) => setTimeout(r, ms));
const press = (el: Element, key: string) => {
  const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
  if (key === 'ArrowDown') Object.defineProperty(e, 'keyCode', { get: () => 40 });
  if (key === 'Escape') Object.defineProperty(e, 'keyCode', { get: () => 27 });
  el.dispatchEvent(e);
};
const panel = () => document.querySelector('.juice-select-panel') as HTMLElement | null;
const topAt = (el: HTMLElement) => {
  const r = el.getBoundingClientRect();
  const hit = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(12, r.height / 2));
  return !!hit && el.contains(hit);
};

@Component({
  imports: [JuiceSelect, JuiceOption, DialogModule],
  template: `
    <div id="drawer" style="position: fixed; top: 0; right: 0; width: 320px; height: 400px; z-index: var(--juice-z-modal); background: var(--juice-color-surface-raised)">
      <juice-select id="in-drawer" label="Region" placeholder="Pick"><juice-option value="a">Alpha</juice-option><juice-option value="b">Beta</juice-option></juice-select>
    </div>
    <juice-select id="plain" label="Plain" placeholder="Pick"><juice-option value="a">Alpha</juice-option><juice-option value="b">Beta</juice-option></juice-select>
    <ng-template #dlg>
      <div id="dlg-body" style="width: 320px; height: 160px; overflow: auto; background: var(--juice-color-surface-raised)">
        <div style="height: 40px"></div>
        <juice-select id="in-dialog" label="Region" placeholder="Pick"><juice-option value="a">Alpha</juice-option><juice-option value="b">Beta</juice-option></juice-select>
        <div style="height: 600px"></div>
      </div>
    </ng-template>
  `,
})
class Host {
  readonly dialog = inject(Dialog);
  readonly dlg = viewChild.required<TemplateRef<unknown>>('dlg');
}

describe('JuiceSelect overlays', () => {
  beforeEach(() => installTokens());
  afterEach(() => {
    TestBed.inject(Dialog).closeAll();
    document.documentElement.removeAttribute('data-theme');
  });

  function host() {
    const f = TestBed.createComponent(Host);
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
    return f;
  }
  async function open(f: { detectChanges(): void }, t: HTMLElement) {
    t.focus();
    press(t, 'ArrowDown');
    f.detectChanges();
    await tick();
    return panel()!;
  }

  it('opens above a modal-level drawer: the list renders in the top layer', async () => {
    const f = host();
    const t = f.nativeElement.querySelector('#in-drawer button') as HTMLElement;
    const p = await open(f, t);
    expect(getComputedStyle(f.nativeElement.querySelector('#drawer')).zIndex).toBe('1200');
    expect(p.closest('[popover]')!.matches(':popover-open')).toBeTrue();
    expect(topAt(p)).toBeTrue();
    press(t, 'Escape');
    f.nativeElement.remove();
  });

  it('inside a dialog: opens on top, and Escape closes the list but not the dialog', async () => {
    const f = host();
    f.componentInstance.dialog.open(f.componentInstance.dlg());
    f.detectChanges();
    await tick();
    const t = document.querySelector('#in-dialog button') as HTMLElement;
    const p = await open(f, t);
    expect(topAt(p)).toBeTrue();
    press(t, 'Escape');
    f.detectChanges();
    await tick();
    expect(panel()).toBeNull();
    expect(document.querySelector('cdk-dialog-container')).not.toBeNull();
    f.nativeElement.remove();
  });

  it('stays attached to its trigger when a dialog body scrolls', async () => {
    const f = host();
    f.componentInstance.dialog.open(f.componentInstance.dlg());
    f.detectChanges();
    await tick();
    const t = document.querySelector('#in-dialog button') as HTMLElement;
    const p = await open(f, t);
    const gap = () => p.getBoundingClientRect().top - t.getBoundingClientRect().bottom;
    const before = gap();
    const body = document.querySelector('#dlg-body') as HTMLElement;
    body.scrollTop = 30;
    body.dispatchEvent(new Event('scroll'));
    await tick(120);
    expect(Math.abs(gap() - before)).toBeLessThan(1);
    press(t, 'Escape');
    f.nativeElement.remove();
  });

  it('follows a page theme switch while it is open', async () => {
    document.documentElement.setAttribute('data-theme', 'light');
    const f = host();
    const t = f.nativeElement.querySelector('#plain button') as HTMLElement;
    const p = await open(f, t);
    const light = getComputedStyle(p).backgroundColor;
    document.documentElement.setAttribute('data-theme', 'dark');
    await tick();
    expect(getComputedStyle(p).backgroundColor).not.toBe(light);
    expect(getComputedStyle(p).colorScheme).toBe('dark');
    press(t, 'Escape');
    f.nativeElement.remove();
  });
});
