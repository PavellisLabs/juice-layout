# @juice-js/ui

Material-free, standalone, OnPush UI primitives for Juice apps. Components read only the `--juice-*` CSS variables from
`@juice-js/design-tokens` (peer), so a theme change needs no component change. The `@juice-js/ui/theme` entry point is separate.

| Part | Use |
|---|---|
| `button[juiceButton]`, `a[juiceButton]` | `variant` primary/secondary/ghost/danger, `size` sm/md/lg, `loading` (aria-busy, blocks activation) |
| `button[juiceIconButton]` | needs `aria-label`; logs a dev-mode error otherwise |
| `<juice-field label hint error>` + `input/textarea[juiceInput]` | ids, `aria-describedby`, `aria-invalid` (after touched) |
| `<juice-select placeholder label>` + `<juice-option value disabled>` | CDK Overlay, ControlValueAccessor, keyboard + typeahead |
| `input[type=checkbox][juiceCheckbox]` | `indeterminate` |
| `<juice-badge tone>`, `<juice-progress value>`, `<juice-spinner size label>` | status display |
| `<juice-empty-state>`, `<juice-loading-state>`, `<juice-error-state (retry)>` | region states (icons come from `@juice-js/icons`) |

Peers: `@angular/{core,common,forms,cdk}`, `@juice-js/design-tokens`, `@juice-js/icons`.

Notes: the select keeps focus on its trigger and exposes options through `aria-activedescendant` (combobox pattern), using the
CDK overlay and `ActiveDescendantKeyManager`. Overlay stacking uses the CDK container's own z-index.
