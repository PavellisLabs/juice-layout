/*
 * Public API Surface of layout
 */

export * from './lib/layout.service';
export * from './lib/page/page.component';
export * from './lib/layout.module';
export { LAYOUT_TOOLBAR_ITEMS, LAYOUT_PALETTES, LayoutConfig, ThemeMode, IS_PRODUCTION } from './lib/layout.config';
export type { LayoutPalette, ILayoutConfig, LayoutMobileNav } from './lib/layout.config';
export * from './lib/components/bottom-nav/bottom-nav.component';
export * from './lib/components/header-more/header-more.component';
export * from './lib/components/rail-tip/rail-tip.directive';
export { LAYOUT_ICONS, MATERIAL_ICON_ALIASES } from './lib/layout.icons';

// The shell and its parts (layout 3)
export * from './lib/shell/shell';
export * from './lib/shell/regions';
export * from './lib/shell/side-panel';
export * from './lib/shell/split-panel';
export * from './lib/shell/primitives';
export * from './lib/shell/page';
export * from './lib/shell/detail-layout';
export * from './lib/shell/scroll-region';
export * from './lib/shell/callout';

export * from './lib/components/nav-menu/nav-menu.component';
export * from './lib/components/expandable-menu/expandable-menu.component';
export * from './lib/pages/page-notfound/page-notfound.component';
export * from './lib/components/tooltip/tooltip.directive';
export * from './lib/components/tooltip/tooltip.module';
export * from './lib/dev.guard';
export * from './lib/services/search.service';
export * from './lib/services/searchable-page';
export * from './lib/services/page-switcher.service';
export * from './lib/services/go-to.service';
export * from './lib/components/go-to/go-to.component';
export * from './lib/components/page-switcher/page-switcher.component';
export * from './lib/services/menu-badge.service';
export * from './lib/components/menu-badge/menu-badge.component';
export * from './lib/components/user-profile/profile-dialog.service';
export * from './lib/components/user-profile-dialog/user-profile-dialog.module';
export * from './lib/components/page-header/page-header.component';
