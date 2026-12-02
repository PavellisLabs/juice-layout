import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { expectAxeCleanEverywhere } from '../testing.spec';
import { JuiceField, JuiceInput } from './field';

@Component({
  imports: [JuiceField, JuiceInput, ReactiveFormsModule],
  template: `
    <juice-field id="f1" [label]="label()" [hint]="hint()" [error]="error()">
      <input juiceInput [formControl]="ctrl" />
    </juice-field>
    <juice-field id="f2" label="Notes">
      <textarea juiceInput></textarea>
    </juice-field>
    <juice-field id="f3" label="Plain error" [error]="plainError()">
      <input juiceInput />
    </juice-field>
  `,
})
class Host {
  label = signal('Name');
  hint = signal('As on your card');
  error = signal('');
  plainError = signal('');
  ctrl = new FormControl('', Validators.required);
}

describe('JuiceField / JuiceInput', () => {
  function create() {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    return { f, el, input: el.querySelector('#f1 input') as HTMLInputElement };
  }

  it('links label to input by id', () => {
    const { el, input } = create();
    const label = el.querySelector('#f1 label')!;
    expect(input.id).toBeTruthy();
    expect(label.getAttribute('for')).toBe(input.id);
  });

  it('two fields get unique ids', () => {
    const { el } = create();
    const ids = Array.from(el.querySelectorAll('input, textarea')).map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every(Boolean)).toBeTrue();
  });

  it('describes by hint and error when present', () => {
    const { f, input } = create();
    const hintId = input.getAttribute('aria-describedby')!;
    expect(f.nativeElement.querySelector('#' + hintId).textContent).toContain('As on your card');
    f.componentInstance.error.set('Required');
    f.detectChanges();
    const ids = input.getAttribute('aria-describedby')!.split(' ');
    expect(ids.length).toBe(2);
    expect(f.nativeElement.querySelector('#' + ids[1]).textContent).toContain('Required');
    f.componentInstance.hint.set('');
    f.componentInstance.error.set('');
    f.detectChanges();
    expect(input.hasAttribute('aria-describedby')).toBeFalse();
  });

  it('sets aria-invalid only after the control is touched', () => {
    const { f, input } = create();
    expect(f.componentInstance.ctrl.invalid).toBeTrue();
    expect(input.hasAttribute('aria-invalid')).toBeFalse();
    input.dispatchEvent(new Event('blur'));
    f.detectChanges();
    expect(input.getAttribute('aria-invalid')).toBe('true');
    f.componentInstance.ctrl.setValue('Ada');
    f.detectChanges();
    expect(input.hasAttribute('aria-invalid')).toBeFalse();
  });

  it('marks a form-less input invalid when the field has an error', () => {
    const { f, el } = create();
    const input = el.querySelector('#f3 input')!;
    expect(input.hasAttribute('aria-invalid')).toBeFalse();
    f.componentInstance.plainError.set('Nope');
    f.detectChanges();
    expect(input.getAttribute('aria-invalid')).toBe('true');
  });

  it('renders label, hint and error text with markup as text', () => {
    const { f, el } = create();
    f.componentInstance.label.set('<b>Name</b> &amp; co');
    f.componentInstance.error.set('<i>bad</i>');
    f.detectChanges();
    const label = el.querySelector('#f1 label')!;
    expect(label.textContent).toBe('<b>Name</b> &amp; co');
    expect(label.querySelector('b')).toBeNull();
    expect(el.querySelector('#f1 .juice-field__error')!.textContent).toBe('<i>bad</i>');
  });

  it('passes axe in light and dark for every accent, with an error shown', async () => {
    await expectAxeCleanEverywhere(() => {
      const f = TestBed.createComponent(Host);
      f.componentInstance.error.set('Required');
      f.componentInstance.plainError.set('Wrong');
      f.detectChanges();
      f.componentInstance.ctrl.markAsTouched();
      f.detectChanges();
      return f.nativeElement;
    });
  });
});
