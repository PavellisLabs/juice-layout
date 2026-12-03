import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { JuiceButton, JuiceCheckbox, JuiceField, JuiceIconButton, JuiceInput, JuiceOption, JuiceSelect } from '@juice-js/ui';
// The Vietnamese fixtures are test data shared with the ui specs; they are not part of the package's public API.
// eslint-disable-next-line @nx/enforce-module-boundaries
import { VI } from '../../../juice-js/ui/src/lib/responsive/vi-fixtures';

/**
 * The form controls with Vietnamese long text, at phone, tablet and desktop widths. Touch sizing follows the pointer (the
 * Pointer toolbar, or a real phone or tablet): 44px controls and targets, 16px inputs. Labels, hints, buttons and options wrap;
 * nothing runs past the screen.
 */
const FORM = `
  <form class="rs" (submit)="$event.preventDefault()">
    <juice-field [label]="vi.label" [hint]="vi.hint"><input juiceInput value="thanh-toan" /></juice-field>
    <juice-field label="Mã dịch vụ" [error]="vi.error"><input juiceInput [value]="vi.id" /></juice-field>
    <juice-field label="Mức độ nghiêm trọng">
      <juice-select [placeholder]="vi.placeholder" [value]="vi.options[2]">
        @for (o of vi.options; track o) { <juice-option [value]="o">{{ o }}</juice-option> }
      </juice-select>
    </juice-field>
    <label><input type="checkbox" juiceCheckbox checked /> {{ vi.checkbox }}</label>
    <div class="rs-actions">
      <button juiceButton variant="primary" type="submit">{{ vi.button }}</button>
      <button juiceButton type="button">{{ vi.buttonCancel }}</button>
      <button juiceIconButton type="button" aria-label="Thêm tùy chọn"><span aria-hidden="true">⋯</span></button>
      <button juiceButton size="sm" type="button">Xem trước</button>
    </div>
  </form>
  <style>
    .rs { display: flex; flex-direction: column; gap: var(--juice-field-stack-gap); max-width: 560px; font-family: var(--juice-font-sans); }
    .rs-actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--juice-space-2); }
  </style>`;

const meta: Meta = {
  title: 'UI/Responsive',
  decorators: [moduleMetadata({ imports: [JuiceButton, JuiceIconButton, JuiceCheckbox, JuiceField, JuiceInput, JuiceSelect, JuiceOption] })],
  render: () => ({ props: { vi: VI }, template: FORM }),
};
export default meta;

export const VietnameseMobile: StoryObj = { globals: { viewport: { value: 'mobile' } } };
export const VietnameseMobileFloor: StoryObj = { globals: { viewport: { value: 'mobileFloor' } } };
export const VietnameseTablet: StoryObj = { globals: { viewport: { value: 'tablet' } } };
export const VietnameseDesktop: StoryObj = { globals: { viewport: { value: 'desktop' } } };

/** The list open on a phone: long options wrap to a second line instead of ending in "…". */
export const SelectOpenMobile: StoryObj = {
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvasElement }) => {
    const t = canvasElement.querySelector('.juice-select__trigger') as HTMLElement;
    t.click();
  },
};
