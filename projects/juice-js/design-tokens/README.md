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

- **Tier 1 raw:** `--juice-ref-{neutral|indigo|teal|violet|green|amber|red|blue}-{50..950}` and `--juice-ref-accent-*` (the active accent).
- **Tier 2 system:** `--juice-color-*` (light-dark() pairs, they follow `color-scheme`), `--juice-space-*`, `--juice-radius-*`, `--juice-shadow-*`, `--juice-duration-*`, `--juice-ease-*`, `--juice-font-*`, `--juice-text-*`, `--juice-leading-*`, `--juice-weight-*`, `--juice-control-height-*`, `--juice-z-*`.
- **Tier 3 component:** `--juice-{button,field,listbox,checkbox,badge,progress,sidebar,header,panel}-*`, each defaulting to a Tier 2 token. Components read these.
- **Compat:** the 2.x names (`--juice-bg`, `--juice-surface`, `--juice-text`, `--juice-muted`, `--juice-accent`, ...) and the Console scale `--jc-*`.

`MAPPING.md` lists every variable, its value, and where the old `--juice-*`, `--jc-*` and `--mat-sys-*` names went.

## Attributes (set on `<html>` only)

| Attribute | Values | Default |
|---|---|---|
| `data-theme` | `light`, `dark` (also `body.dark` for the 2.x dark switch) | light |
| `data-accent` or `data-juice-palette` | `indigo`, `teal`, `violet` | indigo |
| `data-density` | `compact`, `default`, `comfortable` | default |

Values are case-sensitive (`Teal` does not match). An unknown value falls back to the default. In light mode the teal accent uses the lightest step that meets WCAG AA with white text (`#13806f`); `#25B9A7` is the brand swatch and the dark-mode accent.

Under `prefers-reduced-motion: reduce` every `--juice-duration-*` is `0ms`. Shadows use light-dark() colours, so they need no dark overrides.

## Material bridge

`tokens.material-bridge()` only writes `--mat-sys-*` (colour, typography, shape, elevation, state layers) and never `@use`s Material. Include it after layout 2.x `theme()`: `:root` beats theme()'s `html`, and `:root[data-juice-palette]` beats its `[data-juice-palette]` blocks.

## Build and test

```
node projects/juice-js/design-tokens/build.mjs        # writes dist/juice-js/design-tokens and regenerates MAPPING.md
node --test projects/juice-js/design-tokens/test/
```

Token sources are in `src/tokens.mjs`; `src/generate.mjs` renders them.
