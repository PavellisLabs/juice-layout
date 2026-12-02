# Core

This library was generated with [Angular CLI](https://github.com/angular/angular-cli) version 16.2.0.

## Menu visibility (`canDisplay`)

The menu is built once, when the shell's nav menu starts (`MenuService.getMenu`), and each entry's `canDisplay` is evaluated then:

- `canDisplay` is a boolean, or a list whose entries are each a `CanDisplay` service class (resolved from the injector) or a plain
  function returning a boolean. Every entry in the list must say yes. Since 2.4.2, a plain function is called, not injected.
- Root entries are filtered as well as children (since 2.4.2). A route menu that is only a `menuWrapper` is not guarded at the root: its
  children are filtered.
- A group whose children are all hidden is dropped, **unless the group has its own link**: a group with its own link is a page, so only
  its own `canDisplay` decides. If such a group should disappear with its children, give it the same guard as its children.
- A guard that throws, or a class that isn't provided, hides only its own entry and is logged (`console.error`). A `loadChildren` that
  fails skips only its own entry.
- Because the menu is built once, a guard must answer synchronously from state that is ready at that moment (the signed-in user's roles,
  for example), not from an HTTP call. A guard that reads the current user at each call follows a sign-out and sign-in without a reload,
  as long as the shell's layout is created after sign-in.

## The entry on display (`activePaths`)

The side menu marks the entry whose link is the longest prefix of the URL, and opens its group. A link that redirects (a `go/…` link
that a guard sends to `tenants/{id}/…`) never matches the page it leads to: list that page's path in `activePaths` (route data
`menuActivePaths`), and the entry is marked there and on the pages under it. The paths are absolute (from the app's root, not
relative to a parent route); a `*` segment matches any one segment, and `:tenant` is the tenant, as in links. A page kept out of the
menu (`inMenu: false`) may have them too: its group opens on them. A group header without a page of its own has none.

```ts
{ id: 'routes', label: 'Routes', icon: 'alt_route', routerLink: '/notifications/go/routes',
  activePaths: ['/notifications/tenants/*/routes'] }
```

Since 2.4.3.

## Code scaffolding

Run `ng generate component component-name --project core` to generate a new component. You can also use `ng generate directive|pipe|service|class|guard|interface|enum|module --project core`.
> Note: Don't forget to add `--project core` or else it will be added to the default project in your `angular.json` file. 

## Build

Run `ng build core` to build the project. The build artifacts will be stored in the `dist/` directory.

## Publishing

After building your library with `ng build core`, go to the dist folder `cd dist/core` and run `npm publish`.

## Running unit tests

Run `ng test core` to execute the unit tests via [Karma](https://karma-runner.github.io).

## Further help

To get more help on the Angular CLI use `ng help` or go check out the [Angular CLI Overview and Command Reference](https://angular.io/cli) page.
