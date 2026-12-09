import { InjectionToken, Type } from '@angular/core';
import { JUICE_ACCENTS } from '@juice-js/ui/theme';

export enum ThemeMode{
    Light = "light",
    Dark = "dark",
    Auto = "auto"
}
export class LayoutConfig{
    favicon: string = "favicon.ico";
    brand: string = "Juice";
    brandLogo: string = "assets/images/logo.png";
    defaultThemeMode: ThemeMode = ThemeMode.Auto;
    defaultLanguage: string = "en-US";
    defaultMenuOpen: boolean = false;
    settingUrl: string | undefined;
    userImageUrl: string | undefined;
    pageSwitcher: boolean = true;
    palettes: LayoutPalette[] = [...LAYOUT_PALETTES];
    defaultPalette: string | undefined;
    mainLandmark: boolean = true;
    mobileNav: LayoutMobileNav = 'drawer';
    railMinContent: number = 640;

    constructor(options?: ILayoutConfig){
        if(options){
            Object.assign(this, options);
        }
    }
}

/** How a phone reaches the menu: the drawer (default), or a bottom bar for a product with five or fewer top-level sections. */
export type LayoutMobileNav = 'drawer' | 'bottom-bar';

export interface ILayoutConfig{
    favicon?: string;
    brand: string;
    brandLogo?: string;
    /** The theme mode before the viewer picks one (ThemeService's `defaultMode`). Default Auto (follows the system). */
    defaultThemeMode?: ThemeMode;
    defaultLanguage?: string;
    defaultMenuOpen?: boolean;
    settingUrl?: string;
    userImageUrl?: string;
    /**
     * The page switcher (Ctrl+K or ⌘K, and a toolbar button) and the menu's go-to keys (`shortcut` on a menu item).
     * Default true.
     */
    pageSwitcher?: boolean;
    /**
     * The accents the viewer can switch between (the palette button beside the dark mode switch). Each id must be an accent the
     * stylesheet defines (`[data-accent=<id>]`; the tokens ship pavellis, indigo, teal and violet). Default: those four. With one, no button.
     */
    palettes?: LayoutPalette[];
    /** The accent before the viewer picks one. Default pavellis. */
    defaultPalette?: string;
    /**
     * Whether the shell marks its content area as the page's main landmark (`<main>`). Set false when the pages
     * bring their own `<main>`: a page has one. Default true.
     */
    mainLandmark?: boolean;
    /**
     * How a phone reaches the menu. 'drawer' (default): the menu button opens it. 'bottom-bar': the top-level sections also sit
     * in a bar at the bottom of the screen, for a product with five or fewer of them (more, and the drawer alone is used); the
     * drawer stays one tap away for everything else. Set per product layout, never globally.
     */
    mobileNav?: LayoutMobileNav;
    /**
     * The narrowest content area (px) the tablet rail may leave beside it. Below it the tablet uses the drawer instead.
     * Default 640.
     */
    railMinContent?: number;
}

/** A colour palette (an accent of the design tokens), as the palette menu shows it. */
export interface LayoutPalette {
    /** The accent's id in the stylesheet: `data-accent="<id>"` (and `data-juice-palette` for 2.x pages). */
    id: string;
    /** Shown in the menu (translated). */
    name: string;
    /** The swatch in the menu, a CSS colour. */
    color: string;
}

/** The accents the design tokens ship: pavellis (the default), indigo, teal and violet. */
export const LAYOUT_PALETTES: readonly LayoutPalette[] = JUICE_ACCENTS;

export const IS_PRODUCTION = new InjectionToken<boolean>('production');

/**
 * Components an app adds to the toolbar, before the dark mode switch (a notification bell): provide each with `multi: true`.
 * `{ provide: LAYOUT_TOOLBAR_ITEMS, useValue: NotificationBellComponent, multi: true }`.
 */
export const LAYOUT_TOOLBAR_ITEMS = new InjectionToken<Type<unknown>[]>('LAYOUT_TOOLBAR_ITEMS');
