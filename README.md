# Juice UI

Juice UI is Pavellis's design system for Angular apps: design tokens, icons, UI components and an app shell, with no Angular
Material. Pavellis Observability's Console is built on it. This repository publishes nine packages to npm under `@juice-js`.

| Package | What it gives an app |
|---|---|
| [`@juice-js/design-tokens`](projects/juice-js/design-tokens/README.md) | The CSS custom properties (colour, type, space, radius, motion), light and dark, three accents; SCSS, a Tailwind theme and a bridge for pages still on Material |
| [`@juice-js/icons`](projects/juice-js/icons/README.md) | `<juice-icon>`: inline SVG over the lucide data package, registered by name |
| [`@juice-js/ui`](projects/juice-js/ui/README.md) | Buttons, fields, selects, checkboxes, radios, switches, tabs, tables, paginators, dialogs, tooltips, popovers, badges, a chart frame and more |
| [`@juice-js/layout`](projects/juice-js/layout/README.md) | The app shell: header, side menu, page switcher, the routed page and layout primitives |
| [`@juice-js/core`](projects/juice-js/core/README.md) | Core services: the menu, tenants and the like |
| [`@juice-js/localize`](projects/juice-js/localize/README.md) | Remote translations |
| [`@juice-js/auth`](projects/juice-js/auth/README.md) | Sign-in and authorization |
| [`@juice-js/tenant`](projects/juice-js/tenant/README.md) | Tenant authorization |
| [`@juice-js/notifications`](projects/juice-js/notifications/README.md) | The notification bell, inbox and preferences for Juice.Notifications |

## Versions
- **3.x** (Material-free) is the current line. Moving from 2.x: [`layout/MIGRATION.md`](projects/juice-js/layout/MIGRATION.md).
- **2.x** (Material) stays maintained as 2.5.x, on the npm dist-tag `latest-2`.

## Getting started
Install and set up the shell as in the [layout README](projects/juice-js/layout/README.md#setup). Each component's use is in
the [ui README](projects/juice-js/ui/README.md) and in Storybook, which shows every component in light and dark, every accent,
and phone, tablet and desktop widths.

## Development

| Command | What it does |
|---|---|
| `npm run build:libs` | Builds every package into `dist/juice-js` |
| `npm test` | The unit tests (Karma, headless Chrome) |
| `npm run lint` | ESLint, no warnings allowed |
| `npm run check:no-material` | Fails if a Material-free package imports or peers `@angular/material` |
| `node --test projects/juice-js/design-tokens/test/` | The token tests: contrast, colour-blind separation and the generated files |
| `npm run test:tools` | The repository tools' own tests |
| `npx nx run storybook:test-storybook` | Builds Storybook, then runs axe on every story in each mode and accent, the responsive checks at 320 to 1440 px, and every story's `play` check |

Everything above passes locally before a push: CI confirms, it does not discover.

## Releases
- `alpha` publishes `3.0.0-alpha.N` to the npm dist-tag `alpha` on every merge (`alpha-publish.yml`).
- `master` publishes stable versions with semantic-release (`release-publish.yml`). A stable release merges `alpha` into
  `master`; changes never flow from `master` back to `alpha`.
- `npm-dist-tag.yml` (manual) points a dist-tag such as `latest-2` at a published version. It never moves `latest`, `alpha`,
  `beta` or `next`.
