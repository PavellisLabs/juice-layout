import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { JuiceButton, JuiceCheckbox, JuiceInput, JuiceOption, JuiceSelect } from '@juice-js/ui';

/** The interaction tokens: [token, paired foreground (or the surface an edge sits on), minimum ratio, what it is for]. */
const TOKENS: [string, string, number, string][] = [
  ['accent', 'text-on-accent', 4.5, 'Filled accent control at rest'],
  ['accent-hover', 'text-on-accent', 4.5, 'Filled hover: deeper in light, a half step lighter in dark'],
  ['accent-active', 'text-on-accent', 4.5, 'Filled press: deeper in both (dark uses the 450 half step)'],
  ['accent-hover-subtle', 'text-on-accent', 4.5, 'Small accent marks on hover (checkbox): half the step'],
  ['bad', 'text-on-accent', 4.5, 'Danger fill at rest'],
  ['bad-hover', 'text-on-accent', 4.5, 'Danger hover'],
  ['bad-active', 'text-on-accent', 4.5, 'Danger press'],
  ['control-hover-bg', 'text', 4.5, 'Outlined and ghost hover surface'],
  ['control-active-bg', 'text', 4.5, 'Outlined and ghost press surface'],
  ['control-border', 'surface', 3, 'Edge of an unfilled control'],
  ['control-border-hover', 'surface', 3, 'Edge on hover (inputs, outlined, unchecked box): neutral'],
  ['item-hover', 'text', 4.5, 'List item hover and keyboard highlight: neutral'],
  ['focus-ring', 'surface', 3, 'Focus ring (buttons, checkbox) and focused field edge'],
  ['focus-halo', 'surface', 0, 'Soft halo beside a focused field edge (decorative)'],
  ['disabled-bg', 'disabled-text', 0, 'Disabled surface (exempt from contrast)'],
  ['disabled-fill', 'disabled-on-fill', 0, 'Disabled control that still shows a value'],
];

const sel = (extra = '', value = '') =>
  `<juice-select label="Region" placeholder="Region"${extra}${value ? ` value="${value}"` : ''}>` +
  `<juice-option value="eu">Europe</juice-option><juice-option value="us">United States</juice-option>` +
  `<juice-option value="sa">South America</juice-option><juice-option value="ap" disabled>Asia Pacific (soon)</juice-option></juice-select>`;

type Cell = string | null;
/** Row: [name, rest, hover, focus, pressed, disabled]; 'same' repeats rest, null means the state does not exist. */
const ROWS: [string, Cell, Cell, Cell, Cell, Cell][] = [
  ['Primary button', '<button juiceButton variant="primary">Deploy</button>', 'same', 'same', 'same', '<button juiceButton variant="primary" disabled>Deploy</button>'],
  ['Outlined button', '<button juiceButton>Cancel</button>', 'same', 'same', 'same', '<button juiceButton disabled>Cancel</button>'],
  ['Ghost button', '<button juiceButton variant="ghost">Details</button>', 'same', 'same', 'same', '<button juiceButton variant="ghost" disabled>Details</button>'],
  ['Danger button', '<button juiceButton variant="danger">Delete</button>', 'same', 'same', 'same', '<button juiceButton variant="danger" disabled>Delete</button>'],
  ['Checkbox, checked', '<label><input type="checkbox" juiceCheckbox checked /> Notify</label>', 'same', 'same', 'same', '<label><input type="checkbox" juiceCheckbox checked disabled /> Notify</label>'],
  ['Checkbox, unchecked', '<label><input type="checkbox" juiceCheckbox /> Notify</label>', 'same', 'same', 'same', '<label><input type="checkbox" juiceCheckbox disabled /> Notify</label>'],
  ['Text input', '<input juiceInput value="payments" aria-label="Service" />', 'same', 'same', null, '<input juiceInput value="payments" aria-label="Service" disabled />'],
  ['Select trigger', sel(), 'same', 'same', null, sel(' disabled')],
];
const STATES = ['Rest', 'Hover', 'Focus', 'Pressed', 'Disabled'];
const CLS = ['', 'st-hover', 'st-focus', 'st-active', ''];

function panel(theme: 'light' | 'dark'): string {
  const name = theme === 'light' ? 'Light' : 'Dark';
  const tokens = TOKENS.map(
    ([t, fg, min, what]) =>
      `<tr><td><code>--juice-color-${t}</code></td>` +
      // Text pairs show sample text; edges, halo and exempt surfaces are colour only (decorative, measured from the vars).
      `<td><span class="ix-sw" aria-hidden="true" style="background: var(--juice-color-${t}); color: var(--juice-color-${fg})" data-min="${min}">${min >= 4.5 ? 'Aa' : ''}</span></td>` +
      `<td class="ix-cr">${min ? '' : 'n/a'}</td><td class="ix-what">${what}</td></tr>`,
  ).join('');
  const rows = ROWS.map(([label, ...cells]) => {
    const rest = cells[0] as string;
    return (
      `<span class="ix-r">${label}</span>` +
      cells.map((c, i) => (c === null ? '<span class="ix-na">n/a</span>' : `<span class="ix-c ${CLS[i]}">${c === 'same' ? rest : c}</span>`)).join('')
    );
  }).join('\n');
  return `<section class="ix-panel" data-theme="${theme}" aria-label="${name} theme">
    <h3 class="ix-title">${name}</h3>
    <table class="ix-tokens" data-juice-scroll="x" tabindex="0" aria-label="Interaction tokens"><thead><tr><th>Token</th><th>Swatch</th><th>Contrast</th><th>Use</th></tr></thead><tbody>${tokens}</tbody></table>
    <div class="ix-grid" data-juice-scroll="x"><span></span>${STATES.map((s) => `<span class="ix-h">${s}</span>`).join('')}
      ${rows}
    </div>
    <div class="ix-h ix-open-h">Dropdown: keyboard highlight on South America, United States selected</div>
    <div class="ix-open">${sel('', 'us')}</div>
  </section>`;
}

const meta: Meta = {
  title: 'Foundations/Interaction',
  decorators: [moduleMetadata({ imports: [JuiceButton, JuiceCheckbox, JuiceInput, JuiceSelect, JuiceOption] })],
};
export default meta;

/** WCAG contrast of two computed `rgb()` colours. */
function contrast(a: string, b: string): number {
  const lum = (c: string) => {
    const [r, g, bl] = (c.match(/[\d.]+/g) ?? ['0', '0', '0']).slice(0, 3).map((v) => {
      const s = Number(v) / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/**
 * Every interaction token in both themes with its contrast measured from the rendered colours, then every interactive
 * control in every state. Hover, focus and pressed are forced with storybook-addon-pseudo-states; the open list is
 * driven from the keyboard so the highlight and the selection sit on different options.
 */
export const States: StoryObj = {
  parameters: {
    layout: 'fullscreen',
    pseudo: {
      hover: ['.st-hover > button', '.st-hover > label', '.st-hover input', '.st-hover .juice-select__trigger'],
      focus: ['.st-focus > input'],
      focusVisible: ['.st-focus > button', '.st-focus input[type=checkbox]', '.st-focus .juice-select__trigger'],
      active: ['.st-active > button', '.st-active > label', '.st-active input'],
    },
  },
  play: async ({ canvasElement }) => {
    for (const sw of Array.from(canvasElement.querySelectorAll<HTMLElement>('.ix-sw'))) {
      const min = Number(sw.dataset['min']);
      if (!min) continue;
      const cs = getComputedStyle(sw);
      const r = contrast(cs.backgroundColor, cs.color);
      const cell = sw.closest('tr')!.querySelector('.ix-cr') as HTMLElement;
      cell.textContent = `${r.toFixed(2)}:1 ${r >= min ? 'pass' : 'FAIL'} (min ${min})`;
      cell.dataset['ok'] = String(r >= min);
    }
    // The CDK key manager reads the legacy keyCode, which a synthetic event leaves at 0.
    const key = (t: HTMLElement, k: string) => {
      const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
      Object.defineProperty(e, 'keyCode', { get: () => (k === 'ArrowDown' ? 40 : 0) });
      t.dispatchEvent(e);
    };
    for (const t of Array.from(canvasElement.querySelectorAll<HTMLButtonElement>('.ix-open .juice-select__trigger'))) {
      t.focus();
      key(t, 'ArrowDown');
      key(t, 'ArrowDown');
    }
  },
  render: () => ({
    styles: [
      `
      .ix-panel { box-sizing: border-box; min-width: 0; background: var(--juice-color-bg); color: var(--juice-color-text); padding: 24px 28px 32px; font-family: var(--juice-font-sans); }
      .ix-panel + .ix-panel { border-top: 1px solid var(--juice-color-border); }
      .ix-title { margin: 0 0 12px; font-size: 12px; font-weight: 500; color: var(--juice-color-text-muted); }
      .ix-tokens { display: block; max-width: 100%; overflow-x: auto; border-collapse: collapse; font-size: 13px; margin-bottom: 28px; }
      .ix-tokens th { text-align: left; font-weight: 500; font-size: 12px; color: var(--juice-color-text-muted); padding: 0 16px 6px 0; }
      .ix-tokens td { padding: 4px 16px 4px 0; border-top: 1px solid var(--juice-color-border); vertical-align: middle; }
      .ix-tokens code { font-family: var(--juice-font-mono); font-size: 12px; }
      .ix-sw { display: inline-grid; place-items: center; width: 44px; height: 24px; border-radius: 4px; font-size: 12px; font-weight: 600; box-shadow: inset 0 0 0 1px rgb(127 127 127 / 0.25); }
      .ix-cr { font-variant-numeric: tabular-nums; white-space: nowrap; }
      .ix-cr[data-ok='false'] { color: var(--juice-color-bad); font-weight: 600; }
      .ix-what { color: var(--juice-color-text-muted); }
      /* The state matrix is wider than a phone: it scrolls inside itself, never the page. */
      .ix-grid { display: grid; grid-template-columns: max-content repeat(5, minmax(150px, max-content)); gap: 14px 24px; align-items: center; overflow-x: auto; padding-bottom: 4px; }
      .ix-h, .ix-r { font-size: 12px; color: var(--juice-color-text-muted); }
      .ix-na { color: var(--juice-color-text-subtle); font-size: 12px; }
      .ix-c juice-select, .ix-c input[juiceInput] { width: 150px; }
      .ix-open-h { margin: 28px 0 8px; }
      .ix-open { width: 240px; min-height: 190px; }
    `,
    ],
    template: `<div>${panel('light')}${panel('dark')}</div>`,
  }),
};
