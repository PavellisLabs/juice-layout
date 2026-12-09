# @juice-js/design-tokens

Material-free design tokens for the Juice UI platform: CSS custom properties, SCSS, a Material bridge and a Tailwind 4 theme. No runtime code, no dependencies.

## Use

```scss
// global styles
@use '@juice-js/design-tokens' as tokens;
@include tokens.css();               // every --juice-* token (or import '@juice-js/design-tokens/css' as plain CSS)
@include tokens.material-bridge();   // optional: --mat-sys-* from the tokens, so Material components follow them
```

```css
/* Tailwind 4 apps and Storybook */
@import 'tailwindcss';
@import '@juice-js/design-tokens/tailwind';   /* bg-surface p-4 rounded-md font-mono text-accent -> var(--juice-*) */
```

Fonts are not bundled: add `@fontsource-variable/inter` and `@fontsource-variable/jetbrains-mono` to the app (self-hosted, no CDN).

## Layers

- **Tier 1 raw:** `--juice-ref-{neutral|indigo|teal|violet|pavellis|green|amber|red|blue|sky}-{50..950}` and `--juice-ref-accent-*` (the active accent); `--juice-ref-brand-{cyan,blue,violet}` and `--juice-brand-gradient`, the Pavellis brand colours, for art, charts and the spinner only, never text.
- **Tier 2 system:** `--juice-color-*` (light-dark() pairs, they follow `color-scheme`), `--juice-space-*`, `--juice-radius-*`, `--juice-shadow-*`, `--juice-duration-*`, `--juice-ease-*`, `--juice-font-*`, `--juice-text-*`, `--juice-leading-*`, `--juice-weight-*`, `--juice-control-height-*`, `--juice-z-*`.
- **Tier 3 component:** `--juice-{button,field,listbox,checkbox,badge,progress,sidebar,header,panel}-*`, each defaulting to a Tier 2 token. Components read these.
- **Compat:** the 2.x names (`--juice-bg`, `--juice-surface`, `--juice-text`, `--juice-muted`, `--juice-accent`, ...) and the Console scale `--jc-*`.

`MAPPING.md` lists every variable, its value, and where the old `--juice-*`, `--jc-*` and `--mat-sys-*` names went.

## Attributes (set on `<html>` only)

| Attribute | Values | Default |
|---|---|---|
| `data-theme` | `light`, `dark` (also `body.dark` for the 2.x dark switch) | light |
| `data-accent` or `data-juice-palette` | `pavellis`, `indigo`, `teal`, `violet` | pavellis |
| `data-density` | `compact`, `default`, `comfortable` | default |

Values are case-sensitive (`Teal` does not match). An unknown value falls back to the default. In light mode the teal accent uses the lightest step that meets WCAG AA with white text (`#13806f`); `#25B9A7` is the brand swatch and the dark-mode accent.

**Palettes.** Pavellis is a palette, not only an accent: it also brings its own neutral ramp (`--juice-ref-neutral-*`, cool
blue-greys) and status colours, listed in `PALETTES` (tokens.mjs) and in MAPPING.md. Indigo, teal and violet share the grey
neutrals and the shared status colours. Where an owner token missed AA in the slot it maps to, the slot takes the nearest
passing value of the same hue: light text-muted is the owner's secondary (the owner's muted, 3.6:1, is `disabled-text`
only); border-strong is #858C9F / #68718E (the owner's #C8D0E2 / #414A68 are 1.5:1 / 2.1:1); text-subtle is #686F84; the
dark accent is #8781F9 (the owner's #7770F5 is 3.8:1 on the dark raised surface) with #0B0D1B text on it.

Under `prefers-reduced-motion: reduce` every `--juice-duration-*` is `0ms`. Shadows use light-dark() colours, so they need no dark overrides.

## Interaction tokens

One rule per kind of control, not one colour shift everywhere. Every pair below is checked by the contrast tests in all
four accents and both themes, and shown live with its measured ratio in Storybook (Foundations / Interaction).

| Control | Rest | Hover | Pressed | Focus | Disabled |
|---|---|---|---|---|---|
| Filled (primary, danger) | `accent` / `bad` | `accent-hover` / `bad-hover` | `accent-active` / `bad-active` | `focus-ring`, 2px, 2px out | `disabled-bg`, `disabled-text` |
| Outlined (secondary) | `surface`, `control-border` | `control-hover-bg`, `control-border-hover` | `control-active-bg` | `focus-ring` | `disabled-bg` |
| Ghost, icon button | transparent | `control-hover-bg` | `control-active-bg` | `focus-ring` | `disabled-text` |
| Checkbox, checked | `accent` | `accent-hover-subtle` | `accent-active` | `focus-ring` | `disabled-fill` + `disabled-on-fill` |
| Checkbox, unchecked | `control-border` | `control-border-hover` | `control-active-bg` | `focus-ring` | `disabled-bg`, `border` |
| Input, select trigger | `control-border` | `control-border-hover` (neutral) | none | `accent` edge + `focus-halo` | `disabled-bg`, `border` |
| List option | transparent | `item-hover` (neutral) | selects | keyboard highlight = `item-hover` | `disabled-text` |

Values, light then dark (`a` is the active accent ramp, `n` neutral):

| Token | Light | Dark | Why |
|---|---|---|---|
| `accent` | a600 | a400 | rest |
| `accent-hover` | a700 | a350 | light deepens; dark lightens by a half step, so hover gains prominence without glare |
| `accent-active` | a800 | a450 | press always deepens; a full 500 behind dark text fails AA for indigo (4.3:1), the half step keeps 5.5:1 |
| `accent-hover-subtle` | a700 | a350 | small marks (checkbox); its own token so it can stay quieter than a button |
| `accent-emphasis` | a800 | a200 | accent text on `accent-subtle` (badges); never used as a press colour |
| `bad-hover` / `bad-active` | red800 / red900 | red 350 / red 450 | danger follows the accent rule |
| `control-hover-bg` / `control-active-bg` | n100 / n200 | #323239 / n700 | one neutral step per state; dark hover is halfway between `surface-raised` and n700, so it shows on every surface |
| `control-border` / `control-border-hover` | #8e8e97 / n500 | #76767f / n400 | 3:1 edge at rest; hover moves toward the text |
| `item-hover` | n100 | n700 | neutral, so it never competes with the selected check |
| `focus-ring` / `focus-halo` | a600 / a200 | a400 / a900 | focus is shown by the ring (or accent edge + halo on fields), independent of hover |

The 350 and 450 half steps exist for the accent ramps only (`--juice-ref-accent-350`, `--juice-ref-accent-450`), mixed
evenly from the neighbouring steps.

## Material bridge

`tokens.material-bridge()` only writes `--mat-sys-*` (colour, typography, shape, elevation, state layers) and never `@use`s Material. `tokens.material-bridge($density: N)` (N from -1 to -5) also writes the 45 component tokens Material's `mat.theme((density: N))` changes (form-field, button and list heights, touch targets), from data, so an app that used layout 2.x `theme((density: N))` keeps its sizes; a test compares them with Material at every level. Include it after layout 2.x `theme()`: `:root` beats theme()'s `html`, and `:root[data-juice-palette]` beats its `[data-juice-palette]` blocks.

## Build and test

```
node projects/juice-js/design-tokens/build.mjs        # writes dist/juice-js/design-tokens and regenerates MAPPING.md
node --test projects/juice-js/design-tokens/test/
```

Token sources are in `src/tokens.mjs`; `src/generate.mjs` renders them.
