// Token sources of @juice-js/design-tokens. Plain data: build.mjs turns it into CSS, SCSS, the Material bridge and the Tailwind theme.
// Colours of Tier 2 are [name, light, dark] and become light-dark() pairs, so they follow `color-scheme` through inheritance.

export const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];

/** Tier 1: raw ramps. Teal is built around the brand swatch #25B9A7 (step 400); step 600 is the lightest step that meets AA with white text. */
export const RAMPS = {
  neutral: ['#fafafa', '#f4f4f5', '#e4e4e7', '#d4d4d8', '#a1a1aa', '#71717a', '#52525b', '#3f3f46', '#27272a', '#18181b', '#09090b'],
  indigo: ['#eef2ff', '#e0e7ff', '#c7d2fe', '#a5b4fc', '#818cf8', '#6366f1', '#4f46e5', '#4338ca', '#3730a3', '#312e81', '#1e1b4b'],
  teal: ['#effcfa', '#d2f6f1', '#a6ece2', '#6bdccd', '#25b9a7', '#1b9a8b', '#13806f', '#0f6a60', '#0e554e', '#0d4540', '#062a27'],
  violet: ['#f5f3ff', '#ede9fe', '#ddd6fe', '#c4b5fd', '#a78bfa', '#8b5cf6', '#7c3aed', '#6d28d9', '#5b21b6', '#4c1d95', '#2e1065'],
  green: ['#f0fdf4', '#dcfce7', '#bbf7d0', '#86efac', '#4ade80', '#22c55e', '#16a34a', '#15803d', '#166534', '#14532d', '#052e16'],
  amber: ['#fffbeb', '#fef3c7', '#fde68a', '#fcd34d', '#fbbf24', '#f59e0b', '#d97706', '#b45309', '#92400e', '#78350f', '#451a03'],
  red: ['#fef2f2', '#fee2e2', '#fecaca', '#fca5a5', '#f87171', '#ef4444', '#dc2626', '#b91c1c', '#991b1b', '#7f1d1d', '#450a0a'],
  blue: ['#eff6ff', '#dbeafe', '#bfdbfe', '#93c5fd', '#60a5fa', '#3b82f6', '#2563eb', '#1d4ed8', '#1e40af', '#1e3a8a', '#172554'],
  // Sky: the informational tint, kept apart from the indigo accent (an Info badge must never read as an Accent one).
  sky: ['#f0f9ff', '#e0f2fe', '#bae6fd', '#7dd3fc', '#38bdf8', '#0ea5e9', '#0284c7', '#0369a1', '#075985', '#0c4a6e', '#082f49'],
  // Pavellis (owner's token set, 9 Dec 2026): 600 is the light primary, 700 its hover, 400 the dark primary (#7770F5 lifted
  // to #8781F9 so accent text keeps 4.5:1 on the dark elevated surface); the other steps are interpolated.
  pavellis: ['#f0f0ff', '#e4e3ff', '#cdcaff', '#aeaafd', '#8781f9', '#6a62ee', '#5147d9', '#4338ca', '#372fa3', '#2f2a80', '#1d1a4b'],
};

/** The Pavellis brand colours: art, charts and the spinner only, never text (brand blue is 3.3:1 on white). */
export const BRAND = { cyan: '#43e5f5', blue: '#438bff', violet: '#9651f4' };
/**
 * Per accent, the brand colour drawn beside it (the spinner's last bar): the one perceptually furthest from the accent, so the
 * two never read as one colour (OKLab distance, light and dark: violet 10-13 from pavellis and indigo, 30 from teal; violet
 * against the violet accent is 7, so that accent takes blue, 12-18). Both keep 3:1 on every surface.
 */
export const ACCENT_PARTNER = { pavellis: 'violet', indigo: 'violet', teal: 'violet', violet: 'blue' };
export const BRAND_GRADIENT = `linear-gradient(110deg, ${BRAND.cyan} 0%, ${BRAND.blue} 52%, ${BRAND.violet} 100%)`;

/** The accents a viewer can pick; the first is the default (owner, 9 Dec 2026: Pavellis, with the earlier three beside it). */
export const ACCENTS = ['pavellis', 'indigo', 'teal', 'violet'];
export const DEFAULT_ACCENT = 'pavellis';
export const DENSITIES = ['compact', 'default', 'comfortable'];
export const DEFAULT_DENSITY = 'default';

export const ref = (ramp, step) => `var(--juice-ref-${ramp}-${step})`;

/** Even mix of two hex colours. */
export const mixHex = (x, y) =>
  '#' + [1, 3, 5].map((i) => Math.round((parseInt(x.slice(i, i + 2), 16) + parseInt(y.slice(i, i + 2), 16)) / 2).toString(16).padStart(2, '0')).join('');
/**
 * Half steps between two ramp steps (350 = 300 + 400, 450 = 400 + 500), emitted for the active accent as
 * --juice-ref-accent-350/450. Dark interaction states need a step finer than the ramp: a full 500 behind dark text fails
 * AA for indigo (4.3:1), the half step keeps 5.5:1 while still reading deeper.
 */
export const HALF_STEPS = [350, 450];
export const halfStep = (ramp, h) => mixHex(RAMPS[ramp][STEPS.indexOf(h - 50)], RAMPS[ramp][STEPS.indexOf(h + 50)]);
const n = (s) => ref('neutral', s);
const a = (s) => ref('accent', s);

/** Dark elevated surface (dropdowns, dialogs); the dark control hover is derived from it. */
const DARK_RAISED = '#25252b';

/** Tier 2 colours: [name, light, dark]. */
export const COLORS = [
  // Dark surfaces (review 3 Dec 2026): a softer charcoal with a subtle three-step hierarchy, flat colours only.
  // Page, then inputs and cards, then dropdowns and other elevated surfaces.
  ['bg', n(50), '#121214'],
  ['surface', '#ffffff', '#1c1c20'],
  ['surface-raised', '#ffffff', DARK_RAISED],
  ['surface-sunken', n(100), '#000000'],
  ['overlay', 'rgb(9 9 11 / 0.5)', 'rgb(0 0 0 / 0.7)'],
  ['border', n(200), n(700)],
  ['border-strong', n(500), n(500)],
  ['text', n(950), n(50)],
  ['text-muted', n(600), n(300)],
  ['text-subtle', n(500), n(400)],
  ['text-on-accent', '#ffffff', n(950)],
  ['accent', a(600), a(400)],
  // Interaction (see README, Interaction tokens). Filled accent controls: light deepens on hover and more on press;
  // dark lightens by a half step on hover and deepens by a half step on press, so press always reads as "pushed in".
  ['accent-hover', a(700), a(350)],
  ['accent-active', a(800), a(450)],
  // Small accent marks (checkbox). Today the same values as accent-hover; its own token so a 16px mark can stay quieter
  // than a filled button if the two ever need to part.
  ['accent-hover-subtle', a(700), a(350)],
  ['accent-subtle', a(100), a(950)],
  // Accent text on an accent-subtle tint (badges, selected chips): the strongest readable step, never a press colour.
  ['accent-emphasis', a(800), a(200)],
  ['focus-ring', a(600), a(400)],
  ['ok', ref('green', 700), ref('green', 400)],
  ['warn', ref('amber', 700), ref('amber', 400)],
  ['bad', ref('red', 700), ref('red', 400)],
  ['info', ref('blue', 700), ref('blue', 400)],
  ['ok-subtle', ref('green', 50), ref('green', 950)],
  ['warn-subtle', ref('amber', 50), ref('amber', 950)],
  ['bad-subtle', ref('red', 50), ref('red', 950)],
  ['info-subtle', ref('blue', 50), ref('blue', 950)],
  // Tints: small solid chips (badges) that must stand out from bg, surface and surface-raised, with an emphasis text pair
  // that keeps 4.5:1 on them. Unlike the -subtle washes (wide areas that recede: 50 / 950), a tint sits at 100 in light and
  // 800-900 in dark, so dark chips are visible tints, not near-black. Semantic tints never follow the accent; neutral is grey
  // and info is sky, so neither reads as the other or as the accent. Amber sits at 800 and red at 900 in dark so Degraded
  // and Failing differ in lightness as well as hue.
  ['neutral-tint', n(200), n(700)],
  ['neutral-emphasis', n(700), n(200)],
  ['accent-tint', a(100), a(900)],
  ['ok-tint', ref('green', 100), ref('green', 900)],
  ['ok-emphasis', ref('green', 800), ref('green', 300)],
  ['warn-tint', ref('amber', 100), ref('amber', 800)],
  ['warn-emphasis', ref('amber', 800), ref('amber', 200)],
  ['bad-tint', ref('red', 100), ref('red', 900)],
  ['bad-emphasis', ref('red', 800), ref('red', 300)],
  ['info-tint', ref('sky', 100), ref('sky', 900)],
  ['info-emphasis', ref('sky', 800), ref('sky', 300)],
  // Chart series in a fixed order (never cycled), validated with the dataviz method on bg and surface: adjacent slots stay apart
  // for colour-blind and normal vision, each at least 3:1; any three are apart all-pairs. No red, green or amber: those mean status.
  ['chart-1', '#2563eb', '#338ced'],
  ['chart-2', '#d9580f', '#e76624'],
  ['chart-3', '#00957a', '#00a888'],
  ['chart-4', '#6a4ce2', '#9887ef'],
  ['chart-5', '#d6407e', '#e24d8b'],
  // Chart furniture, all neutral, so none reads as a series or a status. The band (a normal range) is a quiet fill under the
  // series, decorative; its edges, the reference (centre) line, change markers and the crosshair keep 3:1 (WCAG 1.4.11), and
  // every series keeps 3:1 on the band.
  ['chart-band', n(100), n(800)],
  ['chart-band-edge', '#8e8e97', '#76767f'],
  ['chart-reference', n(600), n(300)],
  ['chart-marker', n(700), n(200)],
  ['chart-crosshair', n(500), n(500)],
  ['disabled-bg', n(100), n(800)],
  ['disabled-text', n(500), n(500)],
  // The edge of an unfilled control (checkbox, radio): the lightest grey that keeps 3:1 (WCAG 1.4.11) on bg, surface and
  // surface-raised, between neutral 400 and 500. Lighter than border-strong, so controls read quiet next to text.
  ['control-border', '#8e8e97', '#76767f'],
  // A disabled control that still shows a value (checked, indeterminate): a neutral fill and the mark on it, so it stays
  // distinct from a disabled empty control (disabled-bg with border).
  ['disabled-fill', n(400), n(600)],
  ['disabled-on-fill', '#ffffff', n(300)],
  // Outlined and ghost controls: a neutral surface step on hover and a second on press; the edge darkens (light) or
  // lightens (dark) toward the text.
  // Dark hover sits halfway between the raised surface and the press colour, so it shows on every surface (1.20:1 on
  // surface-raised, where neutral-800 was 1.02:1 and the hover vanished inside dropdowns and dialogs).
  ['control-hover-bg', n(100), mixHex(DARK_RAISED, RAMPS.neutral[7])],
  ['control-active-bg', n(200), n(700)],
  ['control-border-hover', n(500), n(400)],
  // Danger fills follow the accent rule.
  ['bad-hover', ref('red', 800), mixHex(RAMPS.red[3], RAMPS.red[4])],
  ['bad-active', ref('red', 900), mixHex(RAMPS.red[4], RAMPS.red[5])],
  // The soft 3px halo around a focused or open text control, beside its accent (or status) edge: a quiet tint of the same
  // hue, so focus reads at a glance without a second hard outline.
  ['focus-halo', a(200), a(900)],
  ['bad-halo', ref('red', 200), ref('red', 900)],
  ['warn-halo', ref('amber', 200), ref('amber', 900)],
  ['ok-halo', ref('green', 200), ref('green', 900)],
  // The hover and keyboard highlight of an item in a floating list (option, menu item): neutral, so it never competes
  // with the selected state.
  ['item-hover', n(100), n(700)],
];

/**
 * Palettes that bring their own neutrals and status colours, not only an accent. An accent listed here uses its neutral ramp
 * (for --juice-ref-neutral-*) and these Tier 2 values over COLORS; every other accent keeps the neutral ramp and COLORS.
 * Pavellis: the owner's light and dark tokens. Where one missed AA in the slot it maps to, the slot takes the nearest passing
 * value of the same hue (border-strong, text-subtle, the dark accent) and the owner's value keeps a slot where it passes
 * (the owner's muted is disabled-text; the owner's border-strong is neutral 300).
 */
export const PALETTES = {
  pavellis: {
    // bg, surface-subtle, border, the owner's border-strong, a mix, muted, secondary, dark border-strong, dark border, dark surface, dark bg
    neutral: ['#f7f8fc', '#f1f3fa', '#e2e6f0', '#c8d0e2', '#a2a9bd', '#7b8297', '#5d6478', '#414a68', '#2b3358', '#111429', '#0b0d1b'],
    colors: [
      ['bg', n(50), n(950)],
      ['surface', '#ffffff', n(900)],
      ['surface-raised', '#ffffff', '#202747'],
      ['surface-sunken', n(100), '#181d38'],
      ['overlay', 'rgb(11 13 27 / 0.5)', 'rgb(0 0 0 / 0.7)'],
      ['border', n(200), n(800)],
      ['border-strong', '#858c9f', '#68718e'],
      ['text', '#171a2b', '#f4f6ff'],
      ['text-muted', n(600), '#b0b8d4'],
      ['text-subtle', '#686f84', n(400)],
      ['accent-hover', a(700), '#918bff'],
      ['accent-hover-subtle', a(700), '#918bff'],
      ['focus-ring', '#7067f5', '#a5a0ff'],
      ['ok', '#137a52', '#55d6a0'],
      ['warn', '#8a4b08', '#ffc56b'],
      ['bad', '#b4233d', '#ff758b'],
      ['info', '#1768a8', '#65b9ff'],
      ['ok-subtle', '#e8f7ef', '#12372d'],
      ['warn-subtle', '#fff4df', '#3c2b16'],
      ['bad-subtle', '#fff0f2', '#401c29'],
      ['info-subtle', '#eaf4ff', '#142e49'],
      ['chart-band-edge', '#858c9f', '#68718e'],
      ['disabled-text', n(500), '#858eaf'],
      ['control-border', '#858c9f', '#68718e'],
      // One step deeper than the shared rule in light: neutral 100 is 1.04:1 on this bg, too faint to read as hover.
      ['control-hover-bg', n(200), mixHex('#202747', '#414a68')],
      ['control-active-bg', n(300), n(700)],
    ],
  },
};

export const SPACE = { 0: 0, '0-5': 2, 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 12: 48, 16: 64 };
export const RADIUS = { xs: '2px', sm: '4px', md: '6px', lg: '8px', xl: '12px', full: '9999px' };

/** Shadows read --juice-shadow-color / --juice-shadow-ring, which are light-dark() pairs: no per-theme overrides needed. */
export const SHADOW_COLORS = [
  ['shadow-color', 'rgb(9 9 11 / 0.1)', 'rgb(0 0 0 / 0.5)'],
  ['shadow-ring', 'rgb(9 9 11 / 0.06)', 'rgb(255 255 255 / 0.08)'],
];
export const SHADOWS = {
  0: 'none',
  1: '0 1px 2px 0 var(--juice-shadow-color)',
  2: '0 2px 6px -1px var(--juice-shadow-color), 0 1px 3px -1px var(--juice-shadow-color)',
  3: '0 8px 20px -4px var(--juice-shadow-color), 0 2px 6px -2px var(--juice-shadow-color)',
  overlay: '0 16px 40px -8px var(--juice-shadow-color), 0 4px 12px -4px var(--juice-shadow-color), 0 0 0 1px var(--juice-shadow-ring)',
};

export const DURATIONS = { fast: '100ms', normal: '150ms', slow: '250ms' };
export const EASES = {
  standard: 'cubic-bezier(0.2, 0, 0, 1)',
  emphasized: 'cubic-bezier(0.05, 0.7, 0.1, 1)',
  exit: 'cubic-bezier(0.3, 0, 0.8, 0.15)',
};

export const FONTS = {
  sans: "'Inter Variable', Inter, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
  mono: "'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace",
};
export const TEXT = { xs: '0.75rem', sm: '0.8125rem', md: '0.875rem', lg: '1rem', xl: '1.25rem', '2xl': '1.5rem' };
export const LEADING = { tight: '1.25', snug: '1.375', normal: '1.5', relaxed: '1.625' };
export const WEIGHTS = { regular: '400', medium: '500', semibold: '600' };
export const Z = { dropdown: '1000', overlay: '1100', modal: '1200', toast: '1300' };

/**
 * Breakpoints: the one source. The minimum width of each viewport range, in px. Every other form is generated from these
 * (SCSS maps and mixins, TypeScript and JS constants, Tailwind variants); queries are written in em (px / 16) so they agree with
 * each other and switch earlier when the reader enlarges the browser font. No CSS custom property: var() is invalid in @media.
 */
export const BREAKPOINTS = { tablet: 768, desktop: 1024, wide: 1440 };
/** Container-query steps (px): a component reads its own container, not the viewport. lg: where the detail layout splits. */
// detail-split: where a detail layout puts the detail beside the main pane (owner 10 Dec: a 1024 px laptop splits).
export const CONTAINER_BREAKPOINTS = { sm: 480, md: 768, 'detail-split': 900, lg: 960 };
/** The narrowest width the layouts are designed for, and the one they must not break at. */
export const MOBILE_MIN = 360;
export const MOBILE_FLOOR = 320;
export const em = (px) => `${px / 16}em`;

/**
 * Pointer layers. `fine` (a mouse) is the default; `touch` applies under (pointer: coarse) unless data-pointer="fine", and on
 * any element with data-pointer="touch". Touch sets its own control heights over every density: 44px is a floor, not a style.
 */
export const POINTER = {
  fine: { 'target-size': '24px', 'input-font-size': '0.875rem', 'field-line-height': '1.25rem' },
  touch: {
    'target-size': '44px', 'input-font-size': '1rem', 'field-line-height': '1.5rem',
    'control-height-sm': '2.5rem', 'control-height-md': '2.75rem', 'control-height-lg': '3rem', 'control-padding-x': '0.875rem', 'density-gap': '0.75rem',
  },
};

/** Density: control heights and the gap/padding components use. */
export const DENSITY = {
  compact: { 'control-height-sm': '1.5rem', 'control-height-md': '1.75rem', 'control-height-lg': '2.25rem', 'control-padding-x': '0.5rem', 'density-gap': '0.25rem' },
  default: { 'control-height-sm': '1.75rem', 'control-height-md': '2rem', 'control-height-lg': '2.5rem', 'control-padding-x': '0.75rem', 'density-gap': '0.5rem' },
  comfortable: { 'control-height-sm': '2rem', 'control-height-md': '2.5rem', 'control-height-lg': '3rem', 'control-padding-x': '1rem', 'density-gap': '0.75rem' },
};

const c = (name) => `var(--juice-color-${name})`;

/** The selection tokens a selection control's own group points at: `--juice-<control>-<name>: var(--juice-selection-<name>)`. */
const SELECTION_NAMES = [
  'bg', 'border', 'hover-border', 'active-bg', 'checked-bg', 'checked-hover-bg', 'checked-active-bg', 'checked-fg', 'disabled-bg', 'disabled-border',
  'disabled-checked-bg', 'disabled-checked-fg', 'focus-ring', 'label-fg', 'label-disabled-fg', 'label-gap', 'label-font-size',
  'label-font-weight', 'label-line-height', 'duration', 'ease',
];
const selectionRefs = () => Object.fromEntries(SELECTION_NAMES.map((n) => [n, `var(--juice-selection-${n})`]));

/**
 * Tier 3: component tokens. Every value is a Tier 2 (or Tier 1/density) var; components read these and nothing else. Selection
 * controls (checkbox, switch, radio, segmented) point their shared states at the selection group (selectionRefs()).
 */
export const COMPONENTS = {
  button: {
    bg: c('accent'), fg: c('text-on-accent'), 'hover-bg': c('accent-hover'), 'active-bg': c('accent-active'),
    'secondary-bg': c('surface'), 'secondary-fg': c('text'), 'secondary-border': c('control-border'),
    'secondary-hover-bg': c('control-hover-bg'), 'secondary-hover-border': c('control-border-hover'), 'secondary-active-bg': c('control-active-bg'),
    'ghost-fg': c('text'), 'ghost-hover-bg': c('control-hover-bg'), 'ghost-active-bg': c('control-active-bg'),
    'danger-bg': c('bad'), 'danger-fg': c('text-on-accent'), 'danger-hover-bg': c('bad-hover'), 'danger-active-bg': c('bad-active'),
    'disabled-bg': c('disabled-bg'), 'disabled-fg': c('disabled-text'),
    radius: 'var(--juice-radius-md)', 'padding-x': 'var(--juice-control-padding-x)', 'font-weight': 'var(--juice-weight-medium)',
    'focus-ring': c('focus-ring'),
  },
  // Text input, textarea and select trigger share every field token: one edge, one focus, one set of states.
  field: {
    bg: c('surface'), fg: c('text'), border: c('control-border'), 'border-hover': c('control-border-hover'),
    'border-focus': c('accent'), 'focus-halo': c('focus-halo'), placeholder: c('text-subtle'),
    'readonly-bg': c('bg'), 'readonly-border': c('border'),
    'disabled-bg': c('disabled-bg'), 'disabled-border': c('border'), 'disabled-fg': c('disabled-text'),
    label: c('text'), hint: c('text-muted'), error: c('bad'), warning: c('warn'), success: c('ok'),
    'error-halo': c('bad-halo'), 'warning-halo': c('warn-halo'), 'success-halo': c('ok-halo'),
    'counter-fg': c('text-subtle'),
    radius: 'var(--juice-radius-md)', height: 'var(--juice-control-height-md)', 'padding-x': 'var(--juice-control-padding-x)',
    'textarea-padding-y': '6px', 'textarea-min-height': '5rem',
    'font-size': 'var(--juice-input-font-size)', 'line-height': '1.25rem',
    'label-font-size': 'var(--juice-text-sm)', 'label-font-weight': 'var(--juice-weight-medium)',
    'message-font-size': 'var(--juice-text-xs)', 'message-line-height': '1rem',
    'label-gap': 'var(--juice-space-2)', 'message-gap': 'var(--juice-space-2)', gap: 'var(--juice-density-gap)',
    'stack-gap': 'var(--juice-space-5)',
    duration: 'var(--juice-duration-fast)', ease: 'var(--juice-ease-standard)',
  },
  listbox: {
    bg: c('surface-raised'), fg: c('text'), border: c('border'), shadow: 'var(--juice-shadow-3)', radius: 'var(--juice-radius-lg)',
    padding: 'var(--juice-space-1)', offset: 'var(--juice-space-1)', 'max-height': '18rem',
    'option-hover-bg': c('item-hover'), 'option-active-bg': c('item-hover'), 'option-selected-bg': 'transparent',
    'option-selected-fg': c('text'), 'option-check': c('accent'), 'option-disabled-fg': c('disabled-text'),
    'option-height': 'var(--juice-control-height-md)', 'option-padding-x': 'var(--juice-space-2)', 'option-radius': 'var(--juice-radius-sm)',
    'option-gap': 'var(--juice-space-2)', chevron: c('text-subtle'), z: 'var(--juice-z-dropdown)',
  },
  // Selection controls (checkbox, switch, radio, segmented control) share one set: the same edge, checked fill, hover, press,
  // disabled and focus, and the same label type, so the four never drift apart. Each control's own tokens read these.
  selection: {
    bg: c('surface'), border: c('control-border'), 'hover-border': c('control-border-hover'), 'active-bg': c('control-active-bg'),
    'checked-bg': c('accent'), 'checked-hover-bg': c('accent-hover-subtle'), 'checked-active-bg': c('accent-active'), 'checked-fg': c('text-on-accent'),
    'disabled-bg': c('disabled-bg'), 'disabled-border': c('border'), 'disabled-checked-bg': c('disabled-fill'), 'disabled-checked-fg': c('disabled-on-fill'),
    'focus-ring': c('focus-ring'),
    'label-fg': c('text'), 'label-disabled-fg': c('disabled-text'), 'label-gap': 'var(--juice-space-2)',
    'label-font-size': 'var(--juice-text-md)', 'label-font-weight': 'var(--juice-weight-regular)', 'label-line-height': 'var(--juice-leading-normal)',
    duration: 'var(--juice-duration-fast)', ease: 'var(--juice-ease-standard)',
  },
  checkbox: {
    size: 'var(--juice-space-4)', radius: 'var(--juice-radius-sm)',
    ...selectionRefs(),
  },
  // The switch: a 32x18 track with a 12px thumb, 3px in from the ends. Off, the thumb takes the control-border colour (3:1 on the
  // surface, like the edge); on, the checked mark's colour on the checked fill.
  switch: {
    'track-width': '2rem', 'track-height': '1.125rem', 'thumb-size': '0.75rem', 'thumb-inset': '2px', radius: 'var(--juice-radius-full)',
    'thumb-off': c('control-border'), 'thumb-disabled': c('border'),
    ...selectionRefs(),
  },
  // The radio: a 16px circle like the checkbox's box; checked, the accent fill with a 6px dot in the checked mark's colour.
  radio: {
    size: 'var(--juice-space-4)', 'dot-size': '0.375rem', 'group-gap': 'var(--juice-space-2)', 'group-gap-inline': 'var(--juice-space-5)',
    ...selectionRefs(),
  },
  // The segmented control: a bordered track of segments; the selected one takes the checked fill and mark colour. Segment height is
  // the control height (44px with touch).
  segmented: {
    height: 'var(--juice-control-height-md)', 'padding-x': 'var(--juice-control-padding-x)', padding: '2px', gap: '2px',
    radius: 'var(--juice-radius-md)', 'item-radius': 'var(--juice-radius-sm)', 'hover-bg': c('control-hover-bg'),
    'font-size': 'var(--juice-text-sm)', 'font-weight': 'var(--juice-weight-medium)',
    ...selectionRefs(),
  },
  badge: {
    radius: 'var(--juice-radius-full)', 'padding-x': 'var(--juice-space-2)', 'font-size': 'var(--juice-text-xs)', 'font-weight': 'var(--juice-weight-medium)',
    'neutral-bg': c('neutral-tint'), 'neutral-fg': c('neutral-emphasis'),
    'accent-bg': c('accent-tint'), 'accent-fg': c('accent-emphasis'),
    'ok-bg': c('ok-tint'), 'ok-fg': c('ok-emphasis'), 'warn-bg': c('warn-tint'), 'warn-fg': c('warn-emphasis'),
    'bad-bg': c('bad-tint'), 'bad-fg': c('bad-emphasis'), 'info-bg': c('info-tint'), 'info-fg': c('info-emphasis'),
  },
  tabs: {
    height: 'var(--juice-control-height-md)', 'padding-x': 'var(--juice-space-3)', 'font-size': 'var(--juice-text-sm)',
    'font-weight': 'var(--juice-weight-medium)', fg: c('text-muted'), 'selected-fg': c('text'), indicator: c('accent'),
    border: c('border'), 'hover-bg': c('control-hover-bg'), 'focus-ring': c('focus-ring'),
    // Between the tab bar and the panel's content: the page header's own gap above the first card.
    'panel-gap': 'var(--juice-space-3)',
  },
  table: {
    bg: c('surface'), 'header-fg': c('text-muted'), border: c('border'), 'hover-bg': c('control-hover-bg'), 'focus-ring': c('focus-ring'),
    'padding-y': 'var(--juice-space-2)', 'padding-x': 'var(--juice-space-3)', 'font-size': 'var(--juice-text-sm)',
    'edge-shadow': 'color-mix(in srgb, var(--juice-color-text) 18%, transparent)',
  },
  card: {
    bg: c('surface'), border: c('border'), radius: 'var(--juice-radius-lg)', 'padding-y': 'var(--juice-space-3)',
    'padding-x': 'var(--juice-space-4)', 'hover-bg': c('control-hover-bg'), 'focus-ring': c('focus-ring'),
  },
  chart: {
    height: '12rem', 'height-compact': '9rem', text: c('text-muted'), grid: c('border'),
  },
  // A change between two values (juice-delta): text in the page's colour unless the host gives it a tone. The glyph and words
  // carry the direction, so the tone is never the only cue.
  delta: {
    fg: c('text'), 'ok-fg': c('ok-emphasis'), 'warn-fg': c('warn-emphasis'), 'bad-fg': c('bad-emphasis'), gap: 'var(--juice-space-1)',
  },
  // A popover: a non-modal panel anchored to the control that opened it.
  popover: {
    bg: c('surface-raised'), fg: c('text'), border: c('border'), radius: 'var(--juice-radius-md)', padding: 'var(--juice-space-3)',
    shadow: 'var(--juice-shadow-2)', 'max-width': '20rem',
  },
  // A count on a control (unread items on a bell or a tab): an accent chip by default, since a count is news, not a fault.
  // Neutral for a quiet tally; bad only for counts that really are alerts. Its edge is its text colour: 3:1 on any surface.
  count: {
    bg: c('accent-tint'), fg: c('accent-emphasis'), 'neutral-bg': c('neutral-tint'), 'neutral-fg': c('neutral-emphasis'),
    'bad-bg': c('bad-tint'), 'bad-fg': c('bad-emphasis'), radius: 'var(--juice-radius-full)',
    'min-size': '1.125rem', 'padding-x': 'var(--juice-space-1)', 'font-size': 'var(--juice-text-xs)', 'font-weight': 'var(--juice-weight-semibold)',
  },
  progress: {
    track: c('surface-sunken'), bar: c('accent'), height: 'var(--juice-space-2)', radius: 'var(--juice-radius-full)', duration: 'var(--juice-duration-slow)',
  },
  sidebar: {
    bg: c('surface'), fg: c('text-muted'), border: c('border'), width: '16rem', 'collapsed-width': '4rem',
    'item-hover-bg': c('surface-sunken'), 'item-active-bg': c('accent-subtle'), 'item-active-fg': c('text'), 'item-height': 'var(--juice-control-height-lg)',
  },
  header: {
    bg: c('surface'), fg: c('text'), border: c('border'), height: '3.5rem', 'padding-x': 'var(--juice-space-4)',
  },
  // A side drawer (the inbox): docked to the end edge under the header, over the page behind a light scrim.
  drawer: { width: '27.5rem', scrim: `color-mix(in srgb, ${c('overlay')} 30%, transparent)` },
  panel: {
    bg: c('surface-raised'), fg: c('text'), border: c('border'), shadow: 'var(--juice-shadow-2)', radius: 'var(--juice-radius-lg)',
    padding: 'var(--juice-space-4)', 'header-bg': c('surface'), 'resize-handle': c('border-strong'),
    // The split panel's separator: its visible width (the line is 1px in its middle); the hit area grows to --juice-target-size.
    'separator-size': '6px',
  },
  // The layout frame (layout README "Layout"): the page's padding, the detail pane's width, a callout's cap before it scrolls.
  page: {
    'padding-block-start': 'var(--juice-space-3)', 'padding-inline': 'var(--juice-space-5)', 'padding-block-end': 'var(--juice-space-3)',
    gap: 'var(--juice-space-3)', 'header-bg': c('bg'),
  },
  detail: { width: 'clamp(20rem, 35%, 30rem)', gap: 'var(--juice-space-3)', 'pane-min-block-size': '20rem' },
  callout: { 'max-block-size': 'min(40cqb, 20rem)', bg: c('surface'), border: c('border'), radius: 'var(--juice-radius-lg)' },
};

/** Compat: the names layout 2.x theme() defined, mapped onto Tier 2. */
export const COMPAT = [
  ['bg', c('bg')], ['surface', c('surface')], ['border', c('border')], ['text', c('text')], ['muted', c('text-muted')],
  ['accent', c('accent')], ['on-accent', c('text-on-accent')], ['select', c('accent-subtle')], ['focus', c('focus-ring')],
  ['ok', c('ok')], ['warn', c('warn')], ['bad', c('bad')], ['info', c('info')], ['none', c('text-muted')],
  ['ok-bg', c('ok-subtle')], ['warn-bg', c('warn-subtle')], ['bad-bg', c('bad-subtle')], ['info-bg', c('info-subtle')], ['none-bg', c('surface-sunken')],
];

/** The Console scale of layout 2.4.3 (--jc-*): same values, under :where(:root) so an app's own values win. */
export const JC = {
  'font-xs': '11px', 'font-sm': '12px', 'font-md': '13px', 'font-lg': '14px', 'font-xl': '16px', 'font-2xl': '20px', 'font-fig': '24px',
  'radius-sm': '4px', radius: '8px', 'radius-pill': '999px',
};

/** Material roles (everything mat.theme() emits except typography, which is generated below) → Tier 2 expression. */
const white = '#ffffff';
export const BRIDGE_COLORS = [
  ['background', c('bg')], ['on-background', c('text')],
  ['surface', c('surface')], ['on-surface', c('text')], ['surface-variant', c('surface-sunken')], ['on-surface-variant', c('text-muted')],
  ['surface-dim', c('surface-sunken')], ['surface-bright', c('surface-raised')], ['surface-tint', c('accent')],
  ['surface-container-lowest', c('surface')], ['surface-container-low', c('surface')], ['surface-container', c('surface-raised')],
  ['surface-container-high', c('surface-raised')], ['surface-container-highest', c('border')],
  ['inverse-surface', `light-dark(${n(900)}, ${n(50)})`], ['inverse-on-surface', `light-dark(${n(50)}, ${n(900)})`],
  ['inverse-primary', `light-dark(${a(400)}, ${a(600)})`],
  ['primary', c('accent')], ['on-primary', c('text-on-accent')], ['primary-container', c('accent-subtle')], ['on-primary-container', c('text')],
  ['primary-fixed', a(100)], ['primary-fixed-dim', a(300)], ['on-primary-fixed', a(950)], ['on-primary-fixed-variant', a(800)],
  ['secondary', c('text-muted')], ['on-secondary', c('surface')], ['secondary-container', c('accent-subtle')], ['on-secondary-container', c('text')],
  ['secondary-fixed', n(200)], ['secondary-fixed-dim', n(400)], ['on-secondary-fixed', n(950)], ['on-secondary-fixed-variant', n(700)],
  ['tertiary', c('accent')], ['on-tertiary', c('text-on-accent')], ['tertiary-container', c('accent-subtle')], ['on-tertiary-container', c('text')],
  ['tertiary-fixed', a(100)], ['tertiary-fixed-dim', a(300)], ['on-tertiary-fixed', a(950)], ['on-tertiary-fixed-variant', a(800)],
  ['error', c('bad')], ['on-error', `light-dark(${white}, ${n(950)})`], ['error-container', c('bad-subtle')], ['on-error-container', c('bad')],
  ['outline', c('border-strong')], ['outline-variant', c('border')],
  ['scrim', '#000000'], ['shadow', '#000000'],
  ['neutral10', n(900)], ['neutral-variant20', n(800)],
];

export const BRIDGE_LEVELS = [
  ['level0', 'var(--juice-shadow-0)'], ['level1', 'var(--juice-shadow-1)'], ['level2', 'var(--juice-shadow-2)'],
  ['level3', 'var(--juice-shadow-3)'], ['level4', 'var(--juice-shadow-3)'], ['level5', 'var(--juice-shadow-overlay)'],
];

export const BRIDGE_CORNERS = [
  ['corner-none', '0'], ['corner-extra-small', 'var(--juice-radius-sm)'], ['corner-small', 'var(--juice-radius-md)'],
  ['corner-medium', 'var(--juice-radius-lg)'], ['corner-large', 'var(--juice-radius-xl)'], ['corner-extra-large', 'var(--juice-radius-xl)'],
  ['corner-full', 'var(--juice-radius-full)'],
  ['corner-extra-small-top', 'var(--juice-radius-sm) var(--juice-radius-sm) 0 0'],
  ['corner-large-top', 'var(--juice-radius-xl) var(--juice-radius-xl) 0 0'],
  ['corner-large-start', 'var(--juice-radius-xl) 0 0 var(--juice-radius-xl)'],
  ['corner-large-end', '0 var(--juice-radius-xl) var(--juice-radius-xl) 0'],
  ['corner-extra-large-top', 'var(--juice-radius-xl) var(--juice-radius-xl) 0 0'],
];

export const BRIDGE_STATES = [
  ['hover-state-layer-opacity', '0.08'], ['focus-state-layer-opacity', '0.12'],
  ['pressed-state-layer-opacity', '0.12'], ['dragged-state-layer-opacity', '0.16'],
];

/**
 * Material's density, for apps that keep Material on the bridge: what `mat.theme((density: N))` writes for N = -1..-5 that differs
 * from density 0 (Angular Material 22.2), the same 45 component tokens at every level. layout 2.x `theme((density: N))` wrote them; the
 * bridge writes them from this table (`tokens.material-bridge($density: N)`) so a bridged app keeps its form, button and list sizes
 * without @use'ing Material. A test compiles real Material at every level and compares. Regenerate on a Material major.
 */
export const BRIDGE_DENSITY = {
  '-1': [
    ['mat-checkbox-touch-target-display', 'block'],
    ['mat-checkbox-state-layer-size', '36px'],
    ['mat-chip-container-height', '28px'],
    ['mat-expansion-header-collapsed-state-height', '44px'],
    ['mat-expansion-header-expanded-state-height', '60px'],
    ['mat-fab-small-touch-target-display', ''],
    ['mat-fab-touch-target-display', 'block'],
    ['mat-button-filled-touch-target-display', 'block'],
    ['mat-button-filled-container-height', '36px'],
    ['mat-button-outlined-container-height', '36px'],
    ['mat-button-outlined-touch-target-display', 'block'],
    ['mat-button-protected-touch-target-display', 'block'],
    ['mat-button-protected-container-height', '36px'],
    ['mat-button-text-touch-target-display', 'block'],
    ['mat-button-text-container-height', '36px'],
    ['mat-button-tonal-container-height', '36px'],
    ['mat-button-tonal-touch-target-display', 'block'],
    ['mat-form-field-container-height', '52px'],
    ['mat-form-field-filled-label-display', 'block'],
    ['mat-form-field-container-vertical-padding', '14px'],
    ['mat-form-field-filled-with-label-container-padding-top', '22px'],
    ['mat-form-field-filled-with-label-container-padding-bottom', '6px'],
    ['mat-icon-button-touch-target-display', 'block'],
    ['mat-icon-button-state-layer-size', '36px'],
    ['mat-list-list-item-leading-icon-start-space', '12px'],
    ['mat-list-list-item-leading-icon-end-space', '12px'],
    ['mat-list-list-item-one-line-container-height', '44px'],
    ['mat-list-list-item-two-line-container-height', '60px'],
    ['mat-list-list-item-three-line-container-height', '84px'],
    ['mat-paginator-container-size', '52px'],
    ['mat-paginator-form-field-container-height', '40px'],
    ['mat-paginator-form-field-container-vertical-padding', '8px'],
    ['mat-paginator-touch-target-display', 'block'],
    ['mat-radio-touch-target-display', 'block'],
    ['mat-radio-state-layer-size', '36px'],
    ['mat-tab-container-height', '44px'],
    ['mat-select-arrow-transform', 'translateY(-8px)'],
    ['mat-button-toggle-height', '40px'],
    ['mat-stepper-header-height', '68px'],
    ['mat-table-header-container-height', '52px'],
    ['mat-table-footer-container-height', '48px'],
    ['mat-table-row-item-container-height', '48px'],
    ['mat-toolbar-standard-height', '60px'],
    ['mat-toolbar-mobile-height', '52px'],
    ['mat-tree-node-min-height', '44px'],
  ],
  '-2': [
    ['mat-checkbox-touch-target-display', 'none'],
    ['mat-checkbox-state-layer-size', '32px'],
    ['mat-chip-container-height', '24px'],
    ['mat-expansion-header-collapsed-state-height', '40px'],
    ['mat-expansion-header-expanded-state-height', '56px'],
    ['mat-fab-small-touch-target-display', ''],
    ['mat-fab-touch-target-display', 'none'],
    ['mat-button-filled-touch-target-display', 'none'],
    ['mat-button-filled-container-height', '32px'],
    ['mat-button-outlined-container-height', '32px'],
    ['mat-button-outlined-touch-target-display', 'none'],
    ['mat-button-protected-touch-target-display', 'none'],
    ['mat-button-protected-container-height', '32px'],
    ['mat-button-text-touch-target-display', 'none'],
    ['mat-button-text-container-height', '32px'],
    ['mat-button-tonal-container-height', '32px'],
    ['mat-button-tonal-touch-target-display', 'none'],
    ['mat-form-field-container-height', '48px'],
    ['mat-form-field-filled-label-display', 'none'],
    ['mat-form-field-container-vertical-padding', '12px'],
    ['mat-form-field-filled-with-label-container-padding-top', '12px'],
    ['mat-form-field-filled-with-label-container-padding-bottom', '12px'],
    ['mat-icon-button-touch-target-display', 'none'],
    ['mat-icon-button-state-layer-size', '32px'],
    ['mat-list-list-item-leading-icon-start-space', '8px'],
    ['mat-list-list-item-leading-icon-end-space', '8px'],
    ['mat-list-list-item-one-line-container-height', '40px'],
    ['mat-list-list-item-two-line-container-height', '56px'],
    ['mat-list-list-item-three-line-container-height', '80px'],
    ['mat-paginator-container-size', '48px'],
    ['mat-paginator-form-field-container-height', '40px'],
    ['mat-paginator-form-field-container-vertical-padding', '8px'],
    ['mat-paginator-touch-target-display', 'none'],
    ['mat-radio-touch-target-display', 'none'],
    ['mat-radio-state-layer-size', '32px'],
    ['mat-tab-container-height', '40px'],
    ['mat-select-arrow-transform', 'none'],
    ['mat-button-toggle-height', '40px'],
    ['mat-stepper-header-height', '64px'],
    ['mat-table-header-container-height', '48px'],
    ['mat-table-footer-container-height', '44px'],
    ['mat-table-row-item-container-height', '44px'],
    ['mat-toolbar-standard-height', '56px'],
    ['mat-toolbar-mobile-height', '48px'],
    ['mat-tree-node-min-height', '40px'],
  ],
  '-3': [
    ['mat-checkbox-touch-target-display', 'none'],
    ['mat-checkbox-state-layer-size', '28px'],
    ['mat-chip-container-height', '24px'],
    ['mat-expansion-header-collapsed-state-height', '36px'],
    ['mat-expansion-header-expanded-state-height', '48px'],
    ['mat-fab-small-touch-target-display', ''],
    ['mat-fab-touch-target-display', 'none'],
    ['mat-button-filled-touch-target-display', 'none'],
    ['mat-button-filled-container-height', '28px'],
    ['mat-button-outlined-container-height', '28px'],
    ['mat-button-outlined-touch-target-display', 'none'],
    ['mat-button-protected-touch-target-display', 'none'],
    ['mat-button-protected-container-height', '28px'],
    ['mat-button-text-touch-target-display', 'none'],
    ['mat-button-text-container-height', '28px'],
    ['mat-button-tonal-container-height', '28px'],
    ['mat-button-tonal-touch-target-display', 'none'],
    ['mat-form-field-container-height', '44px'],
    ['mat-form-field-filled-label-display', 'none'],
    ['mat-form-field-container-vertical-padding', '10px'],
    ['mat-form-field-filled-with-label-container-padding-top', '10px'],
    ['mat-form-field-filled-with-label-container-padding-bottom', '10px'],
    ['mat-icon-button-touch-target-display', 'none'],
    ['mat-icon-button-state-layer-size', '28px'],
    ['mat-list-list-item-leading-icon-start-space', '4px'],
    ['mat-list-list-item-leading-icon-end-space', '4px'],
    ['mat-list-list-item-one-line-container-height', '36px'],
    ['mat-list-list-item-two-line-container-height', '52px'],
    ['mat-list-list-item-three-line-container-height', '76px'],
    ['mat-paginator-container-size', '40px'],
    ['mat-paginator-form-field-container-height', '40px'],
    ['mat-paginator-form-field-container-vertical-padding', '8px'],
    ['mat-paginator-touch-target-display', 'none'],
    ['mat-radio-touch-target-display', 'none'],
    ['mat-radio-state-layer-size', '28px'],
    ['mat-tab-container-height', '36px'],
    ['mat-select-arrow-transform', 'none'],
    ['mat-button-toggle-height', '36px'],
    ['mat-stepper-header-height', '60px'],
    ['mat-table-header-container-height', '44px'],
    ['mat-table-footer-container-height', '40px'],
    ['mat-table-row-item-container-height', '40px'],
    ['mat-toolbar-standard-height', '52px'],
    ['mat-toolbar-mobile-height', '44px'],
    ['mat-tree-node-min-height', '36px'],
  ],
  '-4': [
    ['mat-checkbox-touch-target-display', 'none'],
    ['mat-checkbox-state-layer-size', '28px'],
    ['mat-chip-container-height', '24px'],
    ['mat-expansion-header-collapsed-state-height', '36px'],
    ['mat-expansion-header-expanded-state-height', '48px'],
    ['mat-fab-small-touch-target-display', ''],
    ['mat-fab-touch-target-display', 'none'],
    ['mat-button-filled-touch-target-display', 'none'],
    ['mat-button-filled-container-height', '28px'],
    ['mat-button-outlined-container-height', '28px'],
    ['mat-button-outlined-touch-target-display', 'none'],
    ['mat-button-protected-touch-target-display', 'none'],
    ['mat-button-protected-container-height', '28px'],
    ['mat-button-text-touch-target-display', 'none'],
    ['mat-button-text-container-height', '28px'],
    ['mat-button-tonal-container-height', '28px'],
    ['mat-button-tonal-touch-target-display', 'none'],
    ['mat-form-field-container-height', '40px'],
    ['mat-form-field-filled-label-display', 'none'],
    ['mat-form-field-container-vertical-padding', '8px'],
    ['mat-form-field-filled-with-label-container-padding-top', '8px'],
    ['mat-form-field-filled-with-label-container-padding-bottom', '8px'],
    ['mat-icon-button-touch-target-display', 'none'],
    ['mat-icon-button-state-layer-size', '24px'],
    ['mat-list-list-item-leading-icon-start-space', '4px'],
    ['mat-list-list-item-leading-icon-end-space', '4px'],
    ['mat-list-list-item-one-line-container-height', '32px'],
    ['mat-list-list-item-two-line-container-height', '48px'],
    ['mat-list-list-item-three-line-container-height', '72px'],
    ['mat-paginator-container-size', '40px'],
    ['mat-paginator-form-field-container-height', '40px'],
    ['mat-paginator-form-field-container-vertical-padding', '8px'],
    ['mat-paginator-touch-target-display', 'none'],
    ['mat-radio-touch-target-display', 'none'],
    ['mat-radio-state-layer-size', '28px'],
    ['mat-tab-container-height', '32px'],
    ['mat-select-arrow-transform', 'none'],
    ['mat-button-toggle-height', '24px'],
    ['mat-stepper-header-height', '42px'],
    ['mat-table-header-container-height', '40px'],
    ['mat-table-footer-container-height', '36px'],
    ['mat-table-row-item-container-height', '36px'],
    ['mat-toolbar-standard-height', '52px'],
    ['mat-toolbar-mobile-height', '44px'],
    ['mat-tree-node-min-height', '28px'],
  ],
  '-5': [
    ['mat-checkbox-touch-target-display', 'none'],
    ['mat-checkbox-state-layer-size', '28px'],
    ['mat-chip-container-height', '24px'],
    ['mat-expansion-header-collapsed-state-height', '36px'],
    ['mat-expansion-header-expanded-state-height', '48px'],
    ['mat-fab-small-touch-target-display', ''],
    ['mat-fab-touch-target-display', 'none'],
    ['mat-button-filled-touch-target-display', 'none'],
    ['mat-button-filled-container-height', '28px'],
    ['mat-button-outlined-container-height', '28px'],
    ['mat-button-outlined-touch-target-display', 'none'],
    ['mat-button-protected-touch-target-display', 'none'],
    ['mat-button-protected-container-height', '28px'],
    ['mat-button-text-touch-target-display', 'none'],
    ['mat-button-text-container-height', '28px'],
    ['mat-button-tonal-container-height', '28px'],
    ['mat-button-tonal-touch-target-display', 'none'],
    ['mat-form-field-container-height', '36px'],
    ['mat-form-field-filled-label-display', 'none'],
    ['mat-form-field-container-vertical-padding', '6px'],
    ['mat-form-field-filled-with-label-container-padding-top', '6px'],
    ['mat-form-field-filled-with-label-container-padding-bottom', '6px'],
    ['mat-icon-button-touch-target-display', 'none'],
    ['mat-icon-button-state-layer-size', '24px'],
    ['mat-list-list-item-leading-icon-start-space', '4px'],
    ['mat-list-list-item-leading-icon-end-space', '4px'],
    ['mat-list-list-item-one-line-container-height', '24px'],
    ['mat-list-list-item-two-line-container-height', '48px'],
    ['mat-list-list-item-three-line-container-height', '56px'],
    ['mat-paginator-container-size', '40px'],
    ['mat-paginator-form-field-container-height', '36px'],
    ['mat-paginator-form-field-container-vertical-padding', '6px'],
    ['mat-paginator-touch-target-display', 'none'],
    ['mat-radio-touch-target-display', 'none'],
    ['mat-radio-state-layer-size', '28px'],
    ['mat-tab-container-height', '32px'],
    ['mat-select-arrow-transform', 'none'],
    ['mat-button-toggle-height', '24px'],
    ['mat-stepper-header-height', '42px'],
    ['mat-table-header-container-height', '40px'],
    ['mat-table-footer-container-height', '36px'],
    ['mat-table-row-item-container-height', '36px'],
    ['mat-toolbar-standard-height', '52px'],
    ['mat-toolbar-mobile-height', '44px'],
    ['mat-tree-node-min-height', '28px'],
  ],
};

/** Material type roles → [text size token, leading token, weight token]. */
export const BRIDGE_TYPE = {
  'display-large': ['2xl', 'tight', 'regular'], 'display-medium': ['2xl', 'tight', 'regular'], 'display-small': ['2xl', 'tight', 'regular'],
  'headline-large': ['2xl', 'tight', 'semibold'], 'headline-medium': ['xl', 'tight', 'semibold'], 'headline-small': ['xl', 'snug', 'semibold'],
  'title-large': ['xl', 'snug', 'semibold'], 'title-medium': ['lg', 'snug', 'medium'], 'title-small': ['md', 'snug', 'medium'],
  'body-large': ['lg', 'normal', 'regular'], 'body-medium': ['md', 'normal', 'regular'], 'body-small': ['xs', 'normal', 'regular'],
  'label-large': ['md', 'snug', 'medium'], 'label-medium': ['xs', 'snug', 'medium'], 'label-small': ['xs', 'snug', 'medium'],
};
