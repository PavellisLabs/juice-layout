import { Injectable, Signal, computed, inject, signal } from '@angular/core';
import { TenantInfo, TenantService } from '@juice-js/core';
import { JUICE_THEME_OPTIONS, JuiceThemeMode, ThemeService } from '@juice-js/ui/theme';
import { LAYOUT_PALETTES, LayoutConfig, LayoutPalette, ThemeMode } from './layout.config';

const MODES: Record<JuiceThemeMode, ThemeMode> = { light: ThemeMode.Light, dark: ThemeMode.Dark, system: ThemeMode.Auto };
const JUICE_MODES: Record<ThemeMode, JuiceThemeMode> = { [ThemeMode.Light]: 'light', [ThemeMode.Dark]: 'dark', [ThemeMode.Auto]: 'system' };

/**
 * The shell's state: brand and tenant, the menu's open state, and the 2.x theme API (palette, dark mode), which delegates to
 * {@link ThemeService} (`@juice-js/ui/theme`): one source of truth for `data-theme`, `data-accent` and the legacy mirrors.
 */
@Injectable({
  providedIn: 'root'
})
export class LayoutService {
  public static DARK_MODE = "IS_DARK_MODE";
  public static MENU_OPEN = "IS_MENU_OPEN";
  public static PALETTE = "JUICE_PALETTE";

  private readonly theme = inject(ThemeService);
  private readonly _options: LayoutConfig = inject(LayoutConfig, { optional: true }) ?? new LayoutConfig();

  // Signals, not plain fields: the tenant arrives after the shell has rendered, and templates reading
  // brandName()/brandLogo()/tenantIdentifier must re-render then, also in zoneless apps.
  private readonly _tenantIdentifier = signal("");
  private readonly _tenant = signal<TenantInfo|null>(null);
  private readonly _menuOpen = signal<boolean>(this.readMenuOpen());

  /** The accent in use (ThemeService.accent). */
  readonly palette: Signal<string | null> = computed(() => this.theme.accent());
  /** Whether the viewer keeps the side menu open (unfolded), remembered under `IS_MENU_OPEN`. */
  readonly menuOpen: Signal<boolean> = this._menuOpen.asReadonly();

  get tenantIdentifier(): string {
    return this._tenantIdentifier();
  }
  set tenantIdentifier(value: string) {
    this._tenantIdentifier.set(value);
  }

  constructor() {
    inject(TenantService, { optional: true })?.getTenantInfo().then(tenantInfo => {
      this._tenantIdentifier.set(tenantInfo?.identifier ?? "");
      this._tenant.set(tenantInfo);
    });
    this.adoptLegacyKeys();
  }

  /** The palettes the viewer can pick from (LayoutConfig.palettes). */
  public palettes(): LayoutPalette[] {
    // A config given as a plain object (not new LayoutConfig()) may have none.
    return [...(this._options.palettes ?? LAYOUT_PALETTES)];
  }

  /**
   * Switches every page to an accent and remembers it in this browser (ThemeService.setAccent: `data-accent`, and
   * `data-juice-palette` for 2.x pages, on `<html>`). Null goes back to the app's default. An id the theme does not offer is ignored.
   */
  public setPalette(id: string | null) {
    const target = id ?? this._options.defaultPalette ?? this.theme.accent();
    this.theme.setAccent(target);
  }

  /** The theme mode, in 2.x terms (Auto = follow the system). */
  public getThemeMode(): ThemeMode {
    return MODES[this.theme.mode()] ?? ThemeMode.Auto;
  }

  public setThemeMode(mode: ThemeMode) {
    const m = JUICE_MODES[mode];
    if (m) this.theme.setMode(m);
  }

  /** Auto, then Light, then Dark, then Auto again: the dark mode button. */
  public toggleDarkMode(){
    const state = this.getThemeMode();
    this.setThemeMode(state === ThemeMode.Auto ? ThemeMode.Light : state === ThemeMode.Light ? ThemeMode.Dark : ThemeMode.Auto);
  }

  public isMenuOpen(): boolean {
    return this._menuOpen();
  }

  public setMenuOpen(open: boolean) {
    this._menuOpen.set(open);
    try {
      localStorage.setItem(LayoutService.MENU_OPEN, JSON.stringify(open));
    } catch {
      // Storage blocked: the choice lasts until the page reloads.
    }
  }

  public toggleMenu(){
    this.setMenuOpen(!this._menuOpen());
  }

  public favicon(): string {
    return this._tenant()?.favicon ?? this._options.favicon;
  }

  public brandName(): string {
    return this._tenant()?.name ?? this._options.brand;
  }

  public brandLogo(): string {
    return this._tenant()?.logo ?? this._options.brandLogo;
  }

  /** How a phone reaches the menu (LayoutConfig.mobileNav). */
  public mobileNav(): 'drawer' | 'bottom-bar' {
    return this._options.mobileNav ?? 'drawer';
  }

  /** The narrowest content area the tablet rail may leave (LayoutConfig.railMinContent, px). */
  public railMinContent(): number {
    return this._options.railMinContent ?? 640;
  }

  /** Whether the shell's content area is the page's main landmark (LayoutConfig.mainLandmark, default true). */
  public mainLandmark(): boolean {
    return this._options.mainLandmark ?? true;
  }

  public settingUrl(): string | undefined{
    return this._options.settingUrl;
  }

  public userImageUrl(username: string): string{
    return this._options.userImageUrl ? this._options.userImageUrl.replace("{username}", username) : "";
  }

  private readMenuOpen(): boolean {
    try {
      const stored = localStorage.getItem(LayoutService.MENU_OPEN);
      if (stored !== null && stored.length < 16) {
        const value: unknown = JSON.parse(stored);
        if (typeof value === 'boolean') return value;
      }
    } catch {
      // not JSON, or storage blocked: the default
    }
    return this._options.defaultMenuOpen ?? false;
  }

  /**
   * A 2.x app on the same origin writes only the legacy keys (`IS_DARK_MODE`, `JUICE_PALETTE`); ThemeService prefers its own record
   * once it has one, and mirrors the legacy keys on every change. So legacy keys that differ from the theme were written later by a
   * 2.x app: adopt them, so both apps show the same theme. Values off the allow-lists are ignored.
   */
  private adoptLegacyKeys(): void {
    const options = inject(JUICE_THEME_OPTIONS, { optional: true });
    if (options?.legacy === false) return;
    let rawMode: string | null = null;
    let rawPalette: string | null = null;
    try {
      rawMode = localStorage.getItem(LayoutService.DARK_MODE);
      rawPalette = localStorage.getItem(LayoutService.PALETTE);
    } catch {
      return;
    }
    const mode = legacyMode(rawMode);
    if (mode && mode !== this.theme.mode()) this.theme.setMode(mode);
    if (rawPalette && rawPalette.length <= 64 && rawPalette !== this.theme.accent()
        && this.palettes().some(p => p.id === rawPalette)) {
      this.theme.setAccent(rawPalette);
    }
  }
}

/** A 2.x `IS_DARK_MODE` value (JSON `"dark"`, or written bare) as a theme mode; null when it names none. */
function legacyMode(raw: string | null): JuiceThemeMode | null {
  if (raw === null || raw.length > 32) return null;
  let value: unknown = raw;
  try {
    value = JSON.parse(raw);
  } catch {
    // not JSON: try it as written
  }
  switch (value) {
    case 'dark': case true: case 'true': return 'dark';
    case 'light': case false: case 'false': return 'light';
    case 'auto': case 'system': return 'system';
    default: return null;
  }
}
