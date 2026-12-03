import {
  AtSign, Bell, Check, ChevronDown, ChevronRight, CircleUser, House, Inbox, LayoutDashboard, LogIn, Menu, Moon, NotebookPen, Palette,
  PanelLeftClose, PanelLeftOpen, Search, Settings, Shield, SlidersHorizontal, Sun, SunMoon, TextSearch, X, Ellipsis,
} from 'lucide';
import type { JuiceIconSet } from '@juice-js/icons';

/** The icons the shell itself draws; `provideJuiceLayout()` and `LayoutModule.forRoot()` register them. */
export const LAYOUT_ICONS: JuiceIconSet = {
  'menu': Menu,
  'search': Search,
  'text-search': TextSearch,
  'settings': Settings,
  'chevron-down': ChevronDown,
  'chevron-right': ChevronRight,
  'panel-left-close': PanelLeftClose,
  'panel-left-open': PanelLeftOpen,
  'sun': Sun,
  'moon': Moon,
  'sun-moon': SunMoon,
  'palette': Palette,
  'circle-user': CircleUser,
  'log-in': LogIn,
  'x': X,
  'check': Check,
  'ellipsis': Ellipsis,
};

/**
 * Lucide icons under the Material icon names 2.x menus use (`menuIcon: 'home'`), so a menu shows icons before its routes are
 * renamed: `provideJuiceIcons(MATERIAL_ICON_ALIASES)`. Opt-in; register your own names the same way.
 */
export const MATERIAL_ICON_ALIASES: JuiceIconSet = {
  'home': House,
  'dashboard': LayoutDashboard,
  'security': Shield,
  'notifications': Bell,
  'inbox': Inbox,
  'settings': Settings,
  'tune': SlidersHorizontal,
  'account_circle': CircleUser,
  'alternate_email': AtSign,
  'edit_note': NotebookPen,
  'search': Search,
  'manage_search': TextSearch,
};
