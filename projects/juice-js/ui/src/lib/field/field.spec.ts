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
    <juice-field id="f4" label="Threshold" [error]="sErr()" [warning]="sWarn()" [success]="sOk()">
      <input juiceInput />
    </juice-field>
    <juice-field id="f5" label="Note" counter>
      <textarea juiceInput maxlength="10"></textarea>
    </juice-field>
    <juice-field id="f6" label="Environment"><input juiceInput readonly value="production" /></juice-field>
  `,
})
class Host {
  label = signal('Name');
  hint = signal('As on your card');
  error = signal('');
  plainError = signal('');
  sErr = signal('');
  sWarn = signal('Unusually high');
  sOk = signal('Saved');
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

  it('describes by the hint, and by the error in its place while there is one', () => {
    const { f, input } = create();
    const hintId = input.getAttribute('aria-describedby')!;
    expect(f.nativeElement.querySelector('#' + hintId).textContent).toContain('As on your card');
    f.componentInstance.error.set('Required');
    f.detectChanges();
    const ids = input.getAttribute('aria-describedby')!.split(' ');
    expect(ids.length).toBe(1);
    expect(f.nativeElement.querySelector('#' + ids[0]).textContent).toContain('Required');
    expect(f.nativeElement.querySelector('#f1').textContent).not.toContain('As on your card');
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
    expect(el.querySelector('#f1 .juice-field__message > span')!.textContent).toBe('<i>bad</i>');
    expect(el.querySelector('#f1 .juice-field__message i')).toBeNull();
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

  it('shows one status, error over warning over success, and only an error is invalid', () => {
    const { f, el } = create();
    const input = el.querySelector('#f4 input') as HTMLInputElement;
    const msg = () => el.querySelector('#f4 .juice-field__message') as HTMLElement;
    expect(msg().dataset['status']).toBe('warning');
    expect(msg().textContent).toContain('Unusually high');
    expect(input.dataset['status']).toBe('warning');
    expect(input.hasAttribute('aria-invalid')).toBeFalse();
    expect(msg().querySelector('svg')).not.toBeNull();
    f.componentInstance.sWarn.set('');
    f.detectChanges();
    expect(msg().dataset['status']).toBe('success');
    f.componentInstance.sErr.set('Too high');
    f.detectChanges();
    expect(msg().dataset['status']).toBe('error');
    expect(msg().textContent).toContain('Too high');
    expect(input.getAttribute('aria-invalid')).toBe('true');
  });

  it('counts characters against maxlength and announces only the thresholds', () => {
    const { f, el } = create();
    const area = el.querySelector('#f5 textarea') as HTMLTextAreaElement;
    const counter = () => el.querySelector('#f5 .juice-field__counter') as HTMLElement;
    const live = () => (el.querySelector('#f5 [aria-live]') as HTMLElement).textContent!.trim();
    expect(counter().textContent!.trim()).toBe('0 / 10');
    expect(area.getAttribute('aria-describedby')).toContain(counter().id);
    area.value = 'abcdefghi';
    area.dispatchEvent(new Event('input'));
    f.detectChanges();
    expect(counter().textContent!.trim()).toBe('9 / 10');
    expect(counter().dataset['level']).toBe('near');
    expect(live()).toBe('Approaching the character limit');
    area.value = 'abcdefghij';
    area.dispatchEvent(new Event('input'));
    f.detectChanges();
    expect(counter().dataset['level']).toBe('limit');
    expect(live()).toBe('Character limit reached');
  });

  it('uses the field tokens: 14px content, 13px medium label, 8px between label, control and message', () => {
    const { el } = create();
    document.body.appendChild(el);
    const input = el.querySelector('#f1 input') as HTMLElement;
    const label = el.querySelector('#f1 label') as HTMLElement;
    const msg = el.querySelector('#f1 .juice-field__message') as HTMLElement;
    expect(getComputedStyle(input).fontSize).toBe('14px');
    expect(getComputedStyle(label).fontSize).toBe('13px');
    expect(getComputedStyle(label).fontWeight).toBe('500');
    expect(getComputedStyle(label).marginBottom).toBe('8px');
    expect(getComputedStyle(msg).marginTop).toBe('8px');
    expect(getComputedStyle(msg).fontSize).toBe('12px');
    el.remove();
  });

  it('gives read-only a quiet surface but full-strength text, unlike disabled', () => {
    const { el } = create();
    document.body.appendChild(el);
    const ro = el.querySelector('#f6 input') as HTMLElement;
    const normal = el.querySelector('#f1 input') as HTMLElement;
    expect(getComputedStyle(ro).backgroundColor).not.toBe(getComputedStyle(normal).backgroundColor);
    expect(getComputedStyle(ro).color).toBe(getComputedStyle(normal).color);
    el.remove();
  });
});
