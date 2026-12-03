import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { JuiceButton, JuiceIconButton } from '../button/button';
import { JuiceCheckbox } from '../checkbox/checkbox';
import { JuiceField, JuiceInput } from '../field/field';
import { JuiceOption, JuiceSelect } from '../select/select';
import { installTokens } from '../testing.spec';
import { VI } from './vi-fixtures';

/** The R2 controls in a 320px column (the narrowest phone), with Vietnamese long text, under a mouse and under touch. */
@Component({
  imports: [JuiceButton, JuiceIconButton, JuiceCheckbox, JuiceField, JuiceInput, JuiceSelect, JuiceOption],
  template: `
    <div class="col" style="width: 320px; padding: 0; font-family: Inter, sans-serif">
      <div style="width: 200px"><button juiceButton variant="primary" class="long">{{ vi.button }}</button></div>
      <button juiceButton class="id">{{ vi.id }}</button>
      <button juiceButton size="sm" class="small">OK</button>
      <button juiceIconButton aria-label="Đóng" class="icon"><span>×</span></button>
      <juice-field [label]="vi.label" [hint]="vi.hint"><input juiceInput class="input" /></juice-field>
      <label class="cb-row"><input type="checkbox" juiceCheckbox /> Bật</label>
      <label class="cb-long"><input type="checkbox" juiceCheckbox /> {{ vi.checkbox }}</label>
      <span class="solo-wrap" style="display: inline-block; padding: 30px"><input type="checkbox" juiceCheckbox class="solo" aria-label="Chọn" /></span>
      <juice-select [placeholder]="vi.placeholder" aria-label="Mức độ" class="sel">
        @for (o of vi.options; track o) { <juice-option [value]="o">{{ o }}</juice-option> }
      </juice-select>
    </div>
  `,
})
class Controls {
  readonly vi = VI;
}

describe('R2 controls on narrow screens and touch', () => {
  let fixture: ComponentFixture<Controls>;
  const el = (sel: string) => fixture.nativeElement.querySelector(sel) as HTMLElement;
  const rect = (sel: string) => el(sel).getBoundingClientRect();

  beforeAll(installTokens);
  beforeEach(async () => {
    fixture = TestBed.createComponent(Controls);
    fixture.detectChanges();
    await fixture.whenStable();
  });
  afterEach(() => document.documentElement.removeAttribute('data-pointer'));
  const touch = () => document.documentElement.setAttribute('data-pointer', 'touch');

  it('a long Vietnamese label wraps inside a 320px container instead of overflowing it', () => {
    const b = rect('.long');
    expect(b.width).toBeLessThanOrEqual(200);
    expect(b.height).toBeGreaterThan(40); // two or more lines
    expect(el('.long').scrollWidth).toBeLessThanOrEqual(el('.long').clientWidth);
    // An unbreakable id breaks too, rather than running off the screen.
    expect(rect('.id').width).toBeLessThanOrEqual(320);
  });

  it('with a mouse: 32px controls, 14px inputs, and every target at least 24px', () => {
    expect(rect('.input').height).toBe(32);
    expect(getComputedStyle(el('.input')).fontSize).toBe('14px');
    expect(rect('.cb-row').height).toBeGreaterThanOrEqual(24); // was 21px
    expect(rect('.icon').height).toBe(32);
  });

  it('with touch: 44px controls and icon buttons, 16px inputs (no iOS zoom), 44px checkbox rows', () => {
    touch();
    expect(rect('.input').height).toBe(44);
    expect(getComputedStyle(el('.input')).fontSize).toBe('16px');
    expect(rect('.icon').width).toBe(44);
    expect(rect('.long').height).toBeGreaterThanOrEqual(44);
    expect(rect('.cb-row').height).toBeGreaterThanOrEqual(44);
    expect(rect('.sel .juice-select__trigger').height).toBe(44);
  });

  it('a small button and a lone checkbox keep their look but take a 44px touch target', () => {
    touch();
    el('.small').scrollIntoView({ block: 'center' });
    const small = rect('.small');
    const hit = (x: number, y: number) => document.elementFromPoint(x, y);
    // 21px above the centre of the small button is outside it (40px tall) but inside its 44px target.
    expect(small.height).toBe(40);
    expect(hit(small.left + small.width / 2, small.top + small.height / 2 - 21)).toBe(el('.small'));
    el('.solo').scrollIntoView({ block: 'center' });
    const solo = rect('.solo');
    expect(solo.width).toBe(16);
    expect(hit(solo.left + 8, solo.top + 8 - 20)).toBe(el('.solo'));
    expect(hit(solo.left + 8, solo.top + 8 - 24)).not.toBe(el('.solo'));
  });

  it('options wrap instead of truncating, and the trigger names the full value', async () => {
    el('.sel .juice-select__trigger').click();
    fixture.detectChanges();
    await fixture.whenStable();
    const opts = Array.from(document.querySelectorAll<HTMLElement>('juice-option .juice-option__label'));
    expect(opts.length).toBe(4);
    for (const o of opts) {
      expect(getComputedStyle(o).textOverflow).not.toBe('ellipsis');
      expect(o.scrollWidth).toBeLessThanOrEqual(o.clientWidth + 1);
    }
    opts[3].click();
    fixture.detectChanges();
    expect(el('.juice-select__value').getAttribute('title')).toBe(VI.options[3]);
  });
});
