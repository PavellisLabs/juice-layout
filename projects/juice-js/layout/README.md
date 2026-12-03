# @juice-js/layout

The Juice app shell, Material-free since 3.0: a header, a side menu, a page switcher, the routed page, and layout primitives. It is
built on the Angular CDK, `@juice-js/ui`, `@juice-js/icons` (lucide) and the `@juice-js/design-tokens` CSS variables. Moving from
2.x? See [MIGRATION.md](./MIGRATION.md). 2.x (Material) stays maintained: 2.5.x, on the npm dist-tag `latest-2`.

## Setup

```sh
npm i @juice-js/layout @juice-js/ui @juice-js/icons @juice-js/design-tokens @juice-js/core lucide @angular/cdk
npm i @fontsource-variable/inter @fontsource-variable/jetbrains-mono
```

Global styles: the tokens and the layout's styles, plus the self-hosted fonts.

```scss
@use '@juice-js/layout';
@use '@fontsource-variable/inter';
@use '@fontsource-variable/jetbrains-mono';
```

`@use '@juice-js/layout/shell'` gives the layout's global styles without the tokens, and `@use '@juice-js/layout/page-header'` gives
the page header classes alone. An app with Material pages adds the bridge: `@use '@juice-js/design-tokens' as tokens; @include tokens.material-bridge();`.

Providers:

```ts
// NgModule apps
LayoutModule.forRoot(production, { brand: 'Acme', defaultPalette: 'indigo' }),
UserProfileDialogModule,
// standalone apps
provideJuiceLayout(production, { brand: 'Acme' }), provideUserProfileDialog(),
// the icons your menu names (menuIcon: 'home'), as lucide icons
provideJuiceIcons(MATERIAL_ICON_ALIASES), provideJuiceIcons({ launches: Rocket }),
```

Routes use the standard workspace as their component: `{ path: '', component: PageComponent, children: [...] }`. Its host is
`<juice-standard-workspace>`.

## Theme

`ThemeService` (`@juice-js/ui/theme`) owns the theme. It writes `data-theme`, `data-accent` and `data-density` on `<html>`, and it
remembers the choice under `juice.theme`. In legacy mode (the default) it also mirrors `body.dark` and `data-juice-palette`, and reads
and writes `IS_DARK_MODE` and `JUICE_PALETTE`, so a 2.x app on the same origin agrees. `LayoutModule.forRoot()` configures it from
`LayoutConfig`:

- `defaultThemeMode` (Auto follows the system)
- `defaultPalette` (indigo by default)
- `palettes`: the accents the palette button offers, by default `LAYOUT_PALETTES` (indigo, teal and violet)

`LayoutService.setPalette(id)`, `palette()`, `getThemeMode()` and `toggleDarkMode()` are the 2.x API over it.

## The shell's parts

| Part | Use |
|---|---|
| `<juice-shell>` | skip link (first tab stop, focuses the content), `[juiceShellHeader]`, `[juiceShellSidebar]`, main content (`#main-content`, `role=main` unless `mainLandmark` is false) |
| `<juice-header>` | the top bar; `.juice-header__spacer` pushes the rest to the end |
| `<juice-sidebar [(collapsed)]>` | the menu column; the fold toggle at its foot has `aria-expanded`; `[juiceSidebarFooter]` content goes beside it |
| `<juice-content>` | padded page area |
| `<juice-side-panel [(open)] side="start\|end" label (closed)>` | a modal panel over the page: focus trap, Escape and backdrop close, focus returns |
| `<juice-split-panel orientation [(sizes)] storageKey min step>` | two panes (`[juiceSplitStart]`, `[juiceSplitEnd]`) with a `role=separator` resized by drag or arrow keys, Home and End, bounded by `min`, remembered under `storageKey` (an invalid stored value is ignored) |
| `<juice-stack gap>`, `<juice-cluster gap>` | column and wrapping row, `gap` a step of the spacing scale |
| `<juice-page-header title subtitle [crumbs]>` | the page's h1 and actions (also `jc-page-header`) |
| `<juice-standard-workspace>` | the preset: all of the above wired to the menu, search, page switcher, accent, theme and profile (`PageComponent`) |

Styling: each part reads the tier 3 tokens, such as `--juice-header-height`, `--juice-header-bg`, `--juice-sidebar-width`,
`--juice-sidebar-collapsed-width`, `--juice-sidebar-item-active-bg` and `--juice-panel-*`. Override them on `:root`.

## Side menu

The menu comes from `MenuService` (`@juice-js/core`). Groups open on their pages, also pages kept out of the menu (`inMenu: false`),
and the most specific entry gets `aria-current="page"`. `MenuBadgeService.set(id, count)` puts a count on an entry: beside the label
when unfolded, on the icon when folded, and summed on a closed group's header. Folded, entries show their icon and keep the label
as a tooltip and for screen readers. The fold state is remembered under `IS_MENU_OPEN`. On a phone the menu opens in a side panel.

## Page switcher

Ctrl+K or ⌘K (or the header button) opens a CDK dialog over the menu's pages, with a focus trap. Escape closes it and gives the focus
back. Go-to keys (`shortcut: 'g s'` on a menu item) jump straight to a page. `LayoutConfig.pageSwitcher: false` turns both off.

## Toolbar search: `SearchablePage`

The header hosts one search box, shared by every page. It appears only while the page on display implements `SearchablePage`:

```ts
export class OrdersComponent implements SearchablePage {
  onSearch(query: string): void { this.filter = query; }   // '' means cleared
}
```

`onSearch` fires on every keystroke. Clearing the box calls `onSearch('')`. `SearchService.enable()` and `disable()` are deprecated.

## Toolbar items

`{ provide: LAYOUT_TOOLBAR_ITEMS, useValue: NotificationBellComponent, multi: true }` adds a component to the header, before the
accent and theme buttons.

## Build and test

```sh
npx ng build @juice-js/layout     # needs core, design-tokens, icons and ui built first
npx ng test @juice-js/layout --watch=false --browsers=ChromeHeadless
node tools/check-no-material.mjs   # layout and everything it imports stay Material-free
```
