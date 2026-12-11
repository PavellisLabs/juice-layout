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
| `<juice-split-panel orientation [(sizes)] storageKey min minSize step label controls stacked>` | two panes (`[juiceSplitStart]`, `[juiceSplitEnd]`) with a `role=separator` (the WAI-ARIA window splitter: `aria-valuetext`, `aria-controls` = `controls`) resized by drag or arrow keys (mirrored right to left; Shift moves twice the `step`), Home and End, bounded by `min` percent and `minSize` pixels per pane (on a narrow split the panes show within the bounds, and `sizes` keeps the asked-for split); double-click or Enter puts back the sizes at first render. Remembered under `storageKey`, to 0.1 percent, when a drag or key press ends (an invalid stored value is ignored). The separator is `--juice-panel-separator-size` wide, its hit area at least `--juice-target-size`. `stacked`: the panes one after the other at full size, no separator (for a layout too narrow to split) |
| `<juice-stack gap>`, `<juice-cluster gap>` | column and wrapping row, `gap` a step of the spacing scale |
| `<juice-page-header title subtitle [crumbs]>` | the page's h1 and actions (also `jc-page-header`) |
| `<juice-standard-workspace>` | the preset: all of the above wired to the menu, search, page switcher, accent, theme and profile (`PageComponent`) |

Styling: each part reads the tier 3 tokens, such as `--juice-header-height`, `--juice-header-bg`, `--juice-sidebar-width`,
`--juice-sidebar-collapsed-width`, `--juice-sidebar-item-active-bg` and `--juice-panel-*`. Override them on `:root`.

## Layout

One rule: **the shell content (`.juice-shell__content`) is the only page scroll.** A page never sets its own height (`100%`, `vh`), never
clips itself and never scrolls sideways. The shell content is a size container named `juice-content`, so `100cqb` is the visible content
height, without the header or the bottom nav.

| Part | Use |
|---|---|
| `<juice-page variant="document\|workspace" [stickyHeader]>` | a routed page's frame: padding and gap from `--juice-page-*`, a column that never widens the content. `document` (lists, forms, tabs): the page scrolls. Mark a `div` (or `<juice-page-header>`) as `[juicePageHeader]`: a `<header>` there is a banner landmark inside the main one. `workspace` (a trace, a topology): the `[juicePageHeader]` sticks, and its height is published as `--juice-page-header-block-size` and as the shell content's `scroll-padding-top` |
| `<juice-detail-layout [(detailOpen)] mainLabel detailLabel (detailClosed)>` | `[juiceDetailMain]` and an `<ng-template juiceDetail>`, side by side when the layout itself is at least the `detail-split` container step wide (900 px, its own width: an open sidebar counts; a 1024 px laptop splits), else the detail opens in a drawer (a sheet on a phone). From a 768 px content width it fills the content below the sticky header; narrower, the panes flow. The detail is rendered once while open: a switch between split and drawer keeps its state and scroll position. Escape closes it in both modes, and the focus returns to what opened it |
| `<juice-scroll-region label axis="y\|x\|both">` | a box that scrolls on its own: `data-juice-scroll` set to its axis; a tab stop while it overflows (a template tabindex of -1 is raised to 0 meanwhile); a `role=region` named by its `label` while it has any tabindex |
| `<juice-callout [(open)] tone="info\|warn\|bad" label>` | a collapsible note (findings, related logs): the `[juiceCalloutSummary]` line always shows; the body is a y scroll region capped at `--juice-callout-max-block-size` |
| `[juiceTruncate]` (`@juice-js/ui`) | one line cut with an ellipsis; the full text in a tooltip on hover or focus, only when cut, so put it on a focusable element (a link, a button) or show the full text elsewhere. Never truncate in code |

What may scroll inside the page, and nothing else: a region marked `data-juice-scroll` (`x`, `y` or `both`), named (`aria-label` or
`aria-labelledby`). `juice-table-scroll` (both) and the tab strip (x) carry the mark already. Wheel scrolling chains to the page at a
region's ends (no `overscroll-behavior: contain`).

Rows that hold a name, a bar and a value (a waterfall, a breakdown) are a grid of `minmax(0, var(--label-share, 40%)) minmax(0, 1fr)
max-content`, the value right-aligned with tabular numbers (`juiceNum`). No text is placed absolutely in a track; a bar's left is
`min(offset, 100 - width)`; axis labels: the first start-aligned, the last end-aligned (a 100% tick), the middle ones centred.

The check: `layoutViolations(document)` from `@juice-js/layout/testing/layout-check.mjs` lists the page scrolling sideways, unmarked
sideways overflow, unnamed scroll regions and controls cut by their container. Storybook's responsive check runs it on every story at
320 to 1440 px; an app's e2e can pass its source to `page.evaluate`.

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

`onSearch` fires on every keystroke. Clearing the box calls `onSearch('')`.

## Toolbar items

`{ provide: LAYOUT_TOOLBAR_ITEMS, useValue: NotificationBellComponent, multi: true }` adds a component to the header, before the
accent and theme buttons.

## Build and test

```sh
npx ng build @juice-js/layout     # needs core, design-tokens, icons and ui built first
npx ng test @juice-js/layout --watch=false --browsers=ChromeHeadless
node tools/check-no-material.mjs   # layout and everything it imports stay Material-free
```
