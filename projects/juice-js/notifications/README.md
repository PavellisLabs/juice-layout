# @juice-js/notifications

The signed-in person's side of [Juice.Notifications](https://github.com/PavellisLabs/Juice.Notifications): a notification bell with the unread count, an
inbox panel kept live over SignalR, and settings pages for notification preferences, quiet hours and email addresses.

## Install

```bash
npm install @juice-js/notifications @microsoft/signalr
```

Peers: Angular 22 (`common`, `core`, `forms`, `router`) and `@angular/cdk` 22, `@juice-js/ui` and `@juice-js/icons` (with `lucide`),
`@ngx-translate/core` 18, `angular-oauth2-oidc` 22 (as `@juice-js/auth` uses) and `@microsoft/signalr` 10. No Angular Material.

## Set up

```ts
// app.module.ts (NgModule apps)
import { LAYOUT_TOOLBAR_ITEMS } from '@juice-js/layout';
import { NotificationBellComponent, NotificationsModule } from '@juice-js/notifications';

@NgModule({
  imports: [
    NotificationsModule.forRoot({ apiUrl: 'https://notifications.example.com' }),
  ],
  providers: [
    // The bell in @juice-js/layout's toolbar.
    { provide: LAYOUT_TOOLBAR_ITEMS, useValue: NotificationBellComponent, multi: true },
  ],
})
export class AppModule {}
```

Standalone apps use `provideNotifications({ apiUrl })` and put `<juice-notification-bell>` (or `<juice-inbox-panel>`) in their own toolbar.

The bell opens the inbox as a modal drawer at the end edge, under the header and the rest of the height (`--juice-drawer-width`, 27.5rem),
over a light scrim (`--juice-drawer-scrim`); full screen on a phone. It is `JuiceDialog` with `placement: 'end'`: the focus goes to the
inbox's heading, Escape, the close button or the scrim close it, and the focus returns to the bell.

- **The token:** list the API in `AuthModuleConfig.allowedUrls`, so `@juice-js/auth`'s interceptor sends the token with REST calls. The hub
  takes it from `OAuthService` (or `accessToken` in the configuration).
- **The tenant:** the API routes by the tenant's id (a GUID). It is the access token's `platform_tenant` claim unless `tenantId` says
  otherwise; it isn't the app's tenant identifier in its URL. An app whose tenant resolver knows the Id can pass it:
  `tenantId: () => tenantService.currentTenant?.id` (`TenantService` in `@juice-js/core`, `TenantInfo.id`).
- **The API** must allow the app's origin: `Cors:Origins` in Juice.Notifications.

## Colours

The bell and the panel take their colours from the Juice design tokens (`@juice-js/design-tokens`, which `@juice-js/layout` 3
emits): they follow the app's light or dark theme and its accent with no setup. To change one, set its `--juice-inbox-*` custom
property, on `:root` or under your dark-mode selector:

| Property | Used for | Default |
|---|---|---|
| `--juice-inbox-accent` | unread mark, focus | `--juice-color-accent` |
| `--juice-inbox-unread-bg` | an unread item's tint | the accent at 7% |
| `--juice-inbox-hover-bg` | a hovered item | the text at 4% |
| `--juice-inbox-chosen`, `--juice-inbox-chosen-bg` | your choice on an actionable item | the Accent badge pair |
| `--juice-inbox-ok`, `--juice-inbox-ok-bg` | a closed request's outcome | the Healthy badge pair |
| `--juice-inbox-urgent` | a critical item's edge, errors | `--juice-color-bad` |
| `--juice-inbox-muted` | times, bodies, a resolved or cancelled item's title | `--juice-color-text-muted` |
| `--juice-inbox-divider` | between items | `--juice-color-border` |
| `--juice-inbox-off-bg` | a cancelled outcome | the Neutral badge background |

```scss
:root { --juice-inbox-ok: #00695c; --juice-inbox-ok-bg: #e0f2f1; }
.dark { --juice-inbox-ok: #80cbc4; --juice-inbox-ok-bg: #004d40; }
```

The unread count on the bell is a `juice-count` (`--juice-count-*`). The `notifications-colors($theme)` Sass mixin of 2.x, which read
an Angular Material theme, is gone with Material (see MIGRATION.md in `@juice-js/layout`).

## Settings pages

```ts
{
  path: ':tenant/notifications',
  canActivate: [TenantGuard, AuthGuard],
  loadChildren: () => import('@juice-js/notifications').then(m => m.NotificationsRoutingModule),
}
```

`…/notifications/preferences` (a mode per category and channel, and quiet hours) and `…/notifications/contact-points` (add an email address,
or a phone number with `phoneNumbers`, receive a code, verify it; link chat accounts with `linkChannels`).

Tenant admins edit templates in the Notifications Console, served by Juice.Notifications, on its type page
(`/tenants/{id}/types/{key}`). The templates page that was here (`…/notifications/templates`) is gone; link there instead.

## Web Push

Copy the service worker to the app's root (`angular.json`, the build's `assets`):

```json
{ "glob": "juice-push-sw.js", "input": "node_modules/@juice-js/notifications/assets", "output": "/" }
```

Then, once the person is signed in and has asked for notifications (a button; browsers refuse a prompt nobody asked for):

```ts
const device = await enableWebPush(api, { vapidPublicKey: environment.vapidPublicKey });
// on sign-out
await disableWebPush(api, device.id);
```

`vapidPublicKey` is the tenant's `webpush` integration's public key. Types with a `push` template then reach this browser; clicking the
notification opens its link.

## What it shows

- **Bell:** unread items in every group; it starts the inbox when the person signs in and stops it on sign-out.
- **Panel:** a tab per display group of the tenant with its unread count, a "needs action" filter (items with actions, not archived), items
  newest first; opening one marks it read and follows its link; read, unread and archive per item; mark all read; more on demand.
- **Live:** the hub (`inboxChanged`) updates the counts and the items shown; after a reconnect everything reloads.

Item actions are listed from phase 2 and become buttons when Juice.Notifications acts on them (phase 3).

## Configuration

| Field | Default | |
|---|---|---|
| `apiUrl` | (required) | The API's base URL, no trailing slash |
| `hubUrl` | `${apiUrl}/hubs/inbox` | |
| `tenantId` | the token's `platform_tenant` | A GUID, or a function returning one |
| `accessToken` | `OAuthService.getAccessToken()` | For the hub |
| `pageSize` | 20 | Items per page in the panel (≤ 100) |
| `linkChannels` | none | Chat accounts people may link: `['slack', 'telegram']` |
| `telegramBot` | | The Telegram bot's username, for the link that opens it with the code |
| `phoneNumbers` | false | People may add phone numbers for SMS |

## Try it locally

With Juice.Notifications' local stack running (`services/notifications/deploy/local`, then `scripts/keycloak-update.sh` once), run
`ng serve -c notifications` here and sign in as `ann` or `ben` (password `PEOPLE_TEST_PASSWORD` in the stack's `.env`).
