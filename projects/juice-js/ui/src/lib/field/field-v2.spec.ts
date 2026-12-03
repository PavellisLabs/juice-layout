import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { expectAxeCleanEverywhere, expectTargetsAtLeast, installTokens, withPointer } from '../testing.spec';
import { JuiceField, JuiceFieldError, JuiceInput } from './field';

@Component({
  imports: [JuiceField, JuiceFieldError, JuiceInput],
  template: `
    <juice-field id="many" label="Rule name" [error]="errors()"><input juiceInput value="x" /></juice-field>
    <juice-field id="projected" label="Email">
      <input juiceInput value="nope" />
      @if (required()) { <juice-field-error>Enter an email address.</juice-field-error> }
      @if (format()) { <juice-field-error>Use the form name&#64;example.com.</juice-field-error> }
    </juice-field>
    <juice-field id="affix" label="Timeout" hint="Between 1 and 60" [error]="affixError()">
      <span juiceFieldPrefix aria-hidden="true">⏱</span>
      <input juiceInput value="30" />
      <span juiceFieldSuffix>seconds</span>
    </juice-field>
  `,
})
class Host {
  errors = signal<string[]>(['Name is required.', 'Use at most 40 characters.']);
  required = signal(true);
  format = signal(true);
  affixError = signal('');
}

describe('JuiceField v2: several errors and affixes', () => {
  let f: ComponentFixture<Host>;
  const field = (id: string) => (f.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${id}`)!;
  const input = (id: string) => field(id).querySelector<HTMLInputElement>('input')!;
  const described = (id: string) => (input(id).getAttribute('aria-describedby') ?? '').split(' ').map((x) => document.getElementById(x)!);

  beforeAll(installTokens);
  beforeEach(() => {
    f = TestBed.createComponent(Host);
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
  });
  afterEach(() => f.nativeElement.remove());

  it('shows every message of an error list together, under one icon, and the control describes them all', () => {
    const msgs = Array.from(field('many').querySelectorAll('.juice-field__error')).map((e) => e.textContent);
    expect(msgs).toEqual(['Name is required.', 'Use at most 40 characters.']);
    expect(field('many').querySelectorAll('.juice-field__icon').length).toBe(1);
    expect(described('many')[0].textContent).toContain('Use at most 40 characters.');
    expect(input('many').getAttribute('aria-invalid')).toBe('true');
  });

  it('a field with only projected errors has no message text of its own (the elements are the message)', () => {
    const fieldCmp = f.debugElement.query((d) => d.nativeElement === field('projected')).componentInstance as JuiceField;
    expect(fieldCmp.hasError()).toBeTrue();
    expect(fieldCmp.message()).toBe('');
  });

  it('counts projected <juice-field-error> elements as errors, as they come and go', () => {
    const texts = () => described('projected')[0]?.textContent ?? '';
    expect(texts()).toContain('Enter an email address.');
    expect(texts()).toContain('name@example.com');
    expect(input('projected').getAttribute('aria-invalid')).toBe('true');
    f.componentInstance.required.set(false);
    f.componentInstance.format.set(false);
    f.detectChanges();
    expect(field('projected').querySelector('.juice-field__message')).toBeNull();
    expect(input('projected').hasAttribute('aria-invalid')).toBeFalse();
  });

  it('with an affix, the control row carries the edge and the input drops its own', () => {
    const row = field('affix').querySelector<HTMLElement>('.juice-field__control')!;
    expect(getComputedStyle(row).boxShadow).toContain('inset');
    expect(getComputedStyle(input('affix')).borderTopWidth).toBe('0px');
    expect(row.getBoundingClientRect().height).toBe(32);
    expect(row.querySelector('[juiceFieldSuffix]')!.textContent).toBe('seconds');
  });

  it('with an affix, focus and an error show on the row', () => {
    const row = field('affix').querySelector<HTMLElement>('.juice-field__control')!;
    const rest = getComputedStyle(row).boxShadow;
    input('affix').focus();
    expect(getComputedStyle(row).boxShadow).not.toBe(rest);
    input('affix').blur();
    f.componentInstance.affixError.set('Use a number between 1 and 60.');
    f.detectChanges();
    expect(getComputedStyle(row).boxShadow).not.toBe(rest);
  });

  it('a field without an affix keeps the input\'s own edge', () => {
    expect(getComputedStyle(input('many')).borderTopWidth).toBe('1px');
    expect(getComputedStyle(field('many').querySelector('.juice-field__control')!).boxShadow).toBe('none');
  });

  it('with touch, the control inside an affix row keeps the full 44px height', async () => {
    await withPointer('touch', () => {
      expect(input('affix').getBoundingClientRect().height).toBe(44);
      expectTargetsAtLeast(field('affix'), 44);
    });
  });

  it('passes axe in light and dark for every accent', async () => {
    await expectAxeCleanEverywhere(() => f.nativeElement);
  });
});
