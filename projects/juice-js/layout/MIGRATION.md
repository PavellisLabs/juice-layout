# Migrating from @juice-js/layout 2.x to 3.0

Layout 3 drops Angular Material. The shell is built on the Angular CDK, `@juice-js/ui` primitives, `@juice-js/icons` (lucide) and the
`@juice-js/design-tokens` CSS variables, with the theme state in `ThemeService` (`@juice-js/ui/theme`). Routes, menus
(`MenuService`), counts (`MenuBadgeService`), the page switcher, the toolbar search (`SearchablePage`), `DevGuard`, `PageComponent` and
`PageNotfoundComponent` work as before.

2.x stays maintained: **2.5.0** is the current 2.x release (Material), on npm `latest` until 3.0 is stable and on the dist-tag
`latest-2`, which stays on the 2.x line (`npm i @juice-js/layout@latest-2`; npm refuses `2.x` as a tag name, it is a semver range), for `@juice-js/core`, `localize`, `layout`, `auth`, `tenant` and `notifications` (`design-tokens`, `icons` and `ui` start at
3.0 and have no 2.x line). Apps that keep Material, like Observability, Pro, Agent, the Notifications consoles and juice-tenants, can
stay on `@juice-js/layout@^2.5.0` and adopt the tokens with the Material bridge (`@juice-js/design-tokens`) before they move
to 3.0. 2.5.x fixes come from `master` while it is on 2.x, then from the `2.x` branch.

## Breaking changes

1. **No Material.** Layout 3 neither imports nor peers `@angular/material`. The shell no longer brings `MatToolbar`, `MatSidenav`,
   `MatDialog`, `MatMenu`, `MatTooltip`, `MatIcon` or the Material icon font. An app whose own pages use Material keeps it as its own
   dependency.
2. **`layout.theme()` is removed**, together with `layout-component-themes()`, `layout-component-colors()`, `scale()`, `tokens()` and
   the `$teal` and `$indigo` M3 palettes. `@use '@juice-js/layout'` now emits the design tokens and the layout's global styles itself.
   No mixin call is needed.
3. **New peer dependencies:** `@angular/cdk`, `@juice-js/design-tokens`, `@juice-js/icons`, `@juice-js/ui`, `lucide`,
   `@ngx-translate/core` and `angular-oauth2-oidc`. The `@juice-js/localize` peer is dropped, because layout never imported it.
4. **Menu icons are lucide icons by registered name**, not Material font ligatures. `menuIcon: 'home'` draws the icon registered as
   `home` with `provideJuiceIcons()`. An unregistered name draws nothing and logs a dev-mode warning. `MATERIAL_ICON_ALIASES` maps the
   common Material names (home, dashboard, security, notifications, inbox, settings, tune, account_circle, alternate_email, edit_note,
   search, manage_search) to lucide icons.
5. **Palettes are the tokens' accents.** `LAYOUT_PALETTES` is now indigo, teal and violet (it was teal and indigo), and **indigo is the
   default** (it was teal). `LayoutService.palette()` always names an accent (it was `null` for "the stylesheet's default"), and
   `setPalette(null)` goes back to `LayoutConfig.defaultPalette` instead of forgetting the choice. A custom palette id needs a matching
   `:root[data-accent=<id>]` block in the app's CSS, setting `--juice-ref-accent-*`. `LayoutConfig.palettes` no longer takes M3 palettes.
6. **The theme lives in `ThemeService`.** `LayoutService.getThemeMode()`, `toggleDarkMode()` and `setPalette()` delegate to it. It
   writes `data-theme`, `data-accent` and `data-density` on `<html>`, and in legacy mode (the default) it also writes `body.dark` and
   `data-juice-palette`. Its record is `localStorage['juice.theme']`. `IS_DARK_MODE` and `JUICE_PALETTE` are still read and written,
   so a 2.x app on the same origin shows the same theme. `LayoutModule.forRoot()` configures it from `LayoutConfig` (`defaultThemeMode`,
   `defaultPalette`, `palettes`). An app that calls `provideJuiceTheme()` itself configures it there.
7. **Components are standalone.** `NavMenuComponent`, `ExpandableMenuComponent`, `MenuBadgeComponent`, `PageSwitcherComponent`,
   `PageNotfoundComponent` and `PageComponent` are standalone, so they go in `imports`, not `declarations`. `LayoutModule` still
   exports `PageComponent` and `RouterModule`.
8. **`PageComponent`'s selector is `juice-standard-workspace`** (`app-page` still matches). The routed host element is
   `<juice-standard-workspace>`. Global CSS that targeted `app-page > .container`, `.mat-toolbar` or `.mat-sidenav` inside the shell
   no longer matches. Style the shell with the tier 3 tokens instead (`--juice-header-*`, `--juice-sidebar-*`).
9. **`ProfileDialogService` uses the CDK `Dialog`.** It is `AsyncDialog<unknown, string, unknown, Dialog, DialogRef>`. A subclass
   injects `Dialog` from `@angular/cdk/dialog`, passes it to `super()`, and resolves `open()` to a CDK `DialogRef`. The built-in
   dialog component's selector is `juice-user-profile-dialog` (it was `app-user-profile`).
10. **The folded menu no longer unfolds on hover.** It shows icons, with each label as a tooltip and for screen readers. The fold
    toggle moved to the sidebar's foot and sets `IS_MENU_OPEN` as before. `NavMenuComponent.mouseEnter()` and `mouseLeave()` are gone,
    and `isExpanded` is an input.
11. **No `@angular/animations`.** The shell no longer needs `BrowserAnimationsModule` or `provideAnimations()`, though an app's own
    Material pages may still need it.
12. **The DOM and classes changed.** The toolbar is `<juice-header>`, the sidebar `<juice-sidebar>`, the page switcher panel a
    `.cdk-dialog-container` with `.juice-page-switcher-panel`, and menu rows `.juice-nav__item` (`.active`, `aria-current="page"`).
    `data-testid="page-switcher-open"` and `data-testid="palette-switch"` are kept.
13. **auth, localize and notifications drop Material too** (their 3.0 alphas, "M2"). None of them imports or peers
    `@angular/material`; an app that uses them and no Material of its own can remove it.
    - `@juice-js/auth`: nothing else changes (it imported `MatDialogModule` and never used it).
    - `@juice-js/localize` peers `@juice-js/ui`. `<juice-culture-select>` renders a `juice-select` (style hooks on
      `.mat-mdc-select` no longer apply) and takes a `label` input, its accessible name (default `'Language'`; translate it).
    - `@juice-js/notifications` peers `@angular/cdk`, `@juice-js/ui`, `@juice-js/icons` and `lucide`. The bell opens the inbox as
      a panel under it (a full-screen dialog on a phone), not a `mat-menu`: CSS on `.mat-mdc-menu-panel.juice-inbox-menu` no
      longer applies (the panel is `.juice-inbox-popover`; from 3.2 a drawer, `.juice-dialog--drawer`). The settings pages use juice controls. `data-testid`s are kept,
      and the bell has `data-testid="notification-bell"`.
14. **`notifications-colors($theme)` is removed** (`@use '@juice-js/notifications'` has no Sass any more). The inbox follows the
    design tokens with no setup; to change a colour, set its `--juice-inbox-*` property:
    ```scss
    // before
    @use '@juice-js/notifications' as notifications;
    :root { @include notifications.notifications-colors($light-theme, (ok: #00695c)); }
    .dark { @include notifications.notifications-colors($dark-theme); }

    // after: nothing, or only the colours you change
    :root { --juice-inbox-ok: #00695c; }
    ```
    The properties and their defaults are listed in the `@juice-js/notifications` README (Colours).

15. **Deprecated APIs are gone.** `SearchService.enable()`, `disable()` and `callback()` (deprecated in 2.x) are removed: a page
    implements `SearchablePage` (`onSearch`), the shell binds and releases it, and the search box calls `submit()`.
    `JuiceField.hintId` and `errorId` are removed too; use `messageId`, which carries the hint or the status message.
16. **`@juice-js/notifications` has no templates page.** `…/notifications/templates`, `TemplatesComponent`, the
    `NotificationsApi` template calls and the `TenantType`, `TenantTemplate` and `TemplatePreview` models are removed. Tenant
    admins edit templates in the Notifications Console's type page (`/tenants/{id}/types/{key}`); link there instead.

Unchanged: `LayoutConfig` fields, `LAYOUT_TOOLBAR_ITEMS`, `LAYOUT_PALETTES` (the name), `MenuBadgeService`, `PageSwitcherService`,
`SearchService`, `SearchablePage`, `DevGuard`, `IS_PRODUCTION`, the `[tooltip]` directive and
`TooltipModule`, `jc-page-header` (also `juice-page-header` now) with `@juice-js/layout/page-header`, the storage keys
`IS_DARK_MODE`, `JUICE_PALETTE` and `IS_MENU_OPEN`, the skip link and the `#main-content` target.

## Steps

1. **Dependencies.**
   ```sh
   npm i @juice-js/layout@^3 @juice-js/ui @juice-js/icons @juice-js/design-tokens lucide @angular/cdk
   npm i @fontsource-variable/inter @fontsource-variable/jetbrains-mono   # self-hosted fonts the tokens name
   ```
   Re-pin `@juice-js/auth`, `@juice-js/tenant`, `@juice-js/localize` and `@juice-js/notifications` to their 3.0 alphas, which
   peer layout 3 and use no Material (breaking changes 13 and 14). Keep `@angular/material` only for your app's own Material pages.
2. **Global styles.** Replace the theme with the layout entry:
   ```scss
   // before
   @use '@juice-js/layout' as layout;
   @include layout.theme((default: indigo, density: -1));

   // after
   @use '@juice-js/layout';
   @use '@fontsource-variable/inter';
   @use '@fontsource-variable/jetbrains-mono';
   ```
   If the app still has Material pages, add the bridge so they follow the tokens:
   ```scss
   @use '@juice-js/design-tokens' as tokens;
   @include tokens.material-bridge();
   ```
   If it used a denser Material, `layout.theme((density: -2))` for example, keep the sizes with the same level on the bridge:
   `tokens.material-bridge($density: -2)` (0 to -5; the Material component tokens of that level, without `@use`-ing Material).
   Remove the Roboto and Material Icons `<link>`s from `index.html` unless your own pages need them, and the `mat-typography` class.
3. **Icons for your menu.** Register the icons your routes name:
   ```ts
   import { provideJuiceIcons } from '@juice-js/icons';
   import { MATERIAL_ICON_ALIASES } from '@juice-js/layout';
   import { Rocket } from 'lucide';
   providers: [provideJuiceIcons(MATERIAL_ICON_ALIASES), provideJuiceIcons({ launches: Rocket })]
   ```
4. **Bootstrap.** `LayoutModule.forRoot(production, config)` keeps working. Standalone apps use
   `provideJuiceLayout(production, config)` and, for the built-in profile dialog, `provideUserProfileDialog()`.
5. **Palettes.** If you passed `palettes` or `defaultPalette`, use accent ids the tokens define (`indigo`, `teal`, `violet`) or add
   your own `[data-accent=<id>]` CSS. Drop custom M3 palette maps.
6. **A custom profile dialog.** Switch it from `MatDialog` to the CDK `Dialog`:
   ```ts
   @Injectable()
   export class MyProfileDialog extends ProfileDialogService {
     constructor(dialog: Dialog) { super(dialog); }
     async open(imageUrl: string) { return this.matDialog.open(MyProfileComponent, { ariaModal: true }); }
   }
   ```
7. **Shell CSS overrides.** Replace selectors on `.mat-toolbar`, `.mat-sidenav`, `.mat-mdc-list-item` and `app-page > .container`
   with token overrides, for example `:root { --juice-sidebar-width: 15rem; --juice-header-height: 3rem; }`.
8. **Tests.** Specs that declared layout components move them to `imports`. Specs that found menu rows by `mat-list-item` use
   `.juice-nav__item`.
9. **Pages moving from Material to `@juice-js/ui`.** On an `ngModel` input, `[name]="expr"` binds only to NgModel's `name` input;
   `matInput` copied it onto the element, `juiceInput` doesn't. Add `[attr.name]="expr"` where code or tests find the input by name.

## New in 3.0

- Shell parts for your own layouts: `<juice-shell>` (skip link, `[juiceShellHeader]`, `[juiceShellSidebar]`, main content),
  `<juice-header>`, `<juice-sidebar [(collapsed)]>`, `<juice-content>`, `<juice-side-panel [(open)] side="start|end">` (modal, focus
  trap, Escape, focus return), `<juice-split-panel orientation [(sizes)] storageKey>` (keyboard-resizable separator, bounded, remembered).
- Primitives: `<juice-stack gap>`, `<juice-cluster gap>`, `<juice-grid min gap>` (auto-fit columns at least `min` wide, one on a
  phone), `<juice-page-header title>`.
- Controls, tabs, cards, the chart frame and tables come from `@juice-js/ui`: see its README.
- `<juice-standard-workspace>` is the preset (`PageComponent`).
