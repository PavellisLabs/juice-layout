# @juice-js/ui

Material-free, standalone, OnPush UI primitives for Juice apps. Components read only the `--juice-*` CSS variables from
`@juice-js/design-tokens` (peer), so a theme change needs no component change. The `@juice-js/ui/theme` entry point is separate.

| Part | Use |
|---|---|
| `button[juiceButton]`, `a[juiceButton]` | `variant` primary/secondary/ghost/danger, `size` sm/md/lg, `loading` (aria-busy, blocks activation) |
| `button[juiceIconButton]` | needs `aria-label`; logs a dev-mode error otherwise |
| `<juice-field label hint error>` + `input/textarea[juiceInput]` | ids, `aria-describedby`, `aria-invalid` (after touched); `error` takes one message or several, `<juice-field-error>` projects more; `[juiceFieldPrefix]` / `[juiceFieldSuffix]` affixes |
| `<juice-select placeholder label>` + `<juice-option value disabled>` | CDK Overlay, ControlValueAccessor, keyboard + typeahead; `multiple` takes an array (`selectedFormat` translates its spoken count) |
| `input[type=checkbox][juiceCheckbox]` | `indeterminate` |
| `input[type=checkbox][juiceSwitch]` | an on/off setting that applies at once (`role=switch`); wrap it in a `<label>` |
| `<juice-radio-group>` + `input[type=radio][juiceRadio]` | one choice of several, forms-bound |
| `<juice-segmented [(value)]>` + `button[juiceSegment value]` | two to five short options side by side (a view filter) |
| `<juice-tabs label [(selected)]>` + `<juice-tab value label>` | manual activation; `selected` is a value (the first tab when null); panels' content is yours to render lazily |
| `<juice-paginator [length] [(pageIndex)] [(pageSize)]>` | counted ("21–40 of 134") or cursor paging (`length` null, `hasNext`); give each its own `label` |
| `[juiceTooltip]` | a short label on hover, keyboard focus or a long-press; the control's description, never its only information |
| `button[juicePopover]="template"` | a non-modal panel anchored to the control (a short list, merged chart markers); focus moves in, Escape returns it |
| `<juice-count [value] tone>` | a count on a control, 99+ and hidden at 0; aria-hidden, so the control's name says the number as drawn |
| `[juiceCard]` | a card surface on any element; a link or button card is a dashboard tile |
| `<juice-chart-frame label [state] summary>` + `chartTheme(el)` | a chart's caption, fixed height and loading/empty/error states; `[juiceChartMeta]` joins the caption (a state badge), `[juiceChartActions]` sits at its end; `chartTheme` gives a chart library the series, grid, band, band edge, reference, marker and crosshair colours as hex |
| `<juice-delta [from] [to] format relative tone label>` | a change between two values: glyph, signed amount and both values, with a spoken sentence; its content (or "Not enough data") when a value is null |
| `table[juiceTable]` (`juiceNum` cells) + `<juice-table-scroll label stickyFirst>` | a native table; the wrapper scrolls sideways with a sticky header (give it a `max-block-size`) and first column, and is a tab stop and a region named by `label` only while it overflows (`JuiceOverflowTabStop`, also exported for other scroll boxes) |
| `JuiceDialog` | CDK dialogs sized sm/md/lg; full screen, a sheet or centred on a phone (`mobile`) |
| `<juice-badge tone>`, `<juice-progress value>`, `<juice-spinner size label>` | status display |
| `<juice-empty-state>`, `<juice-loading-state>`, `<juice-error-state (retry)>` | region states (icons come from `@juice-js/icons`) |
| `[juiceVisuallyHidden]` | text for screen readers only |
| `JuiceResponsive`, `JuiceRovingFocus` | viewport and pointer signals; one-tab-stop arrow navigation for composite widgets |

Peers: `@angular/{core,common,forms,cdk}`, `@juice-js/design-tokens`, `@juice-js/icons`.

Notes: the select keeps focus on its trigger and exposes options through `aria-activedescendant` (combobox pattern), using the
CDK overlay and `ActiveDescendantKeyManager`. Overlay stacking uses the CDK container's own z-index.
