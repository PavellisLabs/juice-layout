import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { GoToService, JUICE_GO_TO, JuiceGoTo } from '../../services/go-to.service';
import { PageSwitcherComponent } from '../page-switcher/page-switcher.component';
import { PageSwitcherService } from '../../services/page-switcher.service';
import { GoToComponent } from './go-to.component';

/** Resolves "abc" to a trace, "boom" to a failure, anything else to nothing. */
const lookup: JuiceGoTo = {
  placeholder: 'Go to ID…',
  resolve: async q => {
    if (q === 'boom') throw new Error('down');
    return q === 'abc' ? '/traces/abc' : null;
  },
};

function setup(provider: JuiceGoTo | null = lookup) {
  TestBed.configureTestingModule({
    providers: [provideRouter([]), provideTranslateService(), ...(provider ? [{ provide: JUICE_GO_TO, useValue: provider }] : [])],
  });
  const navigate = spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);
  return { navigate };
}

function type(input: HTMLInputElement, value: string) {
  input.value = value;
  input.dispatchEvent(new Event('input'));
}

const settle = () => new Promise(resolve => setTimeout(resolve));

describe('GoToService', () => {
  it('opens the hit, and says when there is none or the lookup failed', async () => {
    const { navigate } = setup();
    const service = TestBed.inject(GoToService);
    expect(await service.go('  abc ')).toBe('opened');
    expect(navigate).toHaveBeenCalledOnceWith('/traces/abc');
    expect(await service.go('xyz')).toBe('none');
    expect(await service.go('boom')).toBe('failed');
    expect(navigate).toHaveBeenCalledTimes(1);
  });

  it('does nothing without a lookup', async () => {
    const { navigate } = setup(null);
    expect(await TestBed.inject(GoToService).go('abc')).toBe('none');
    expect(navigate).not.toHaveBeenCalled();
  });
});

describe('GoToComponent', () => {
  it('is not drawn without a lookup', () => {
    setup(null);
    const fixture = TestBed.createComponent(GoToComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('input')).toBeNull();
  });

  it('runs the lookup on Enter, opens the hit and says what it found nothing for', async () => {
    const { navigate } = setup();
    const fixture = TestBed.createComponent(GoToComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const input = el.querySelector('input')!;
    expect(input.placeholder).toBe('Go to ID…');
    expect(input.getAttribute('aria-label')).toBe('Go to ID…');

    type(input, 'xyz');
    el.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await settle();
    fixture.detectChanges();
    expect(el.querySelector('[role=status]')!.textContent).toContain('Nothing found for “xyz”');

    type(input, 'abc');
    fixture.detectChanges();
    expect(el.querySelector('[role=status]')!.textContent!.trim()).toBe('');
    el.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    await settle();
    fixture.detectChanges();
    expect(navigate).toHaveBeenCalledOnceWith('/traces/abc');
    expect(input.value).toBe('');
  });
});

describe('PageSwitcherComponent with a lookup', () => {
  function switcher() {
    const fixture = TestBed.createComponent(PageSwitcherComponent);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    return { fixture, el, input: el.querySelector('input')! };
  }
  const enter = (el: HTMLElement) => el.querySelector('.switcher')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

  it('offers the lookup last, for what was typed, and opens the hit on Enter', async () => {
    const { navigate } = setup();
    const close = spyOn(TestBed.inject(PageSwitcherService), 'close');
    const { fixture, el, input } = switcher();
    expect(el.querySelector('[data-testid=page-switcher-go-to]')).toBeNull();

    type(input, 'abc');
    fixture.detectChanges();
    const row = el.querySelector('[data-testid=page-switcher-go-to]')!;
    expect(row.textContent).toContain('abc');
    expect(row.textContent).toContain('Go to ID…');
    expect(row.getAttribute('aria-selected')).toBe('true');
    expect(el.textContent).not.toContain('No pages match');

    enter(el);
    await settle();
    expect(navigate).toHaveBeenCalledOnceWith('/traces/abc');
    expect(close).toHaveBeenCalled();
  });

  it('stays open and says so when the lookup finds nothing', async () => {
    setup();
    const close = spyOn(TestBed.inject(PageSwitcherService), 'close');
    const { fixture, el, input } = switcher();
    type(input, 'xyz');
    fixture.detectChanges();
    enter(el);
    await settle();
    fixture.detectChanges();
    expect(el.querySelector('[data-testid=page-switcher-go-to-outcome]')!.textContent).toContain('Nothing found for “xyz”');
    expect(el.querySelector('[role=listbox] [role=status]')).toBeNull();
    expect(close).not.toHaveBeenCalled();
  });

  it('lists only pages without a lookup', () => {
    setup(null);
    const { fixture, el, input } = switcher();
    type(input, 'abc');
    fixture.detectChanges();
    expect(el.querySelector('[data-testid=page-switcher-go-to]')).toBeNull();
    expect(el.textContent).toContain('No pages match');
    // A listbox needs options: with none there is no list, and the field says it controls nothing.
    expect(el.querySelector('[role=listbox]')).toBeNull();
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(input.getAttribute('aria-controls')).toBeNull();
  });
});
