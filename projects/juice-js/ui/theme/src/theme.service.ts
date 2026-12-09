import { DestroyRef, DOCUMENT, Injectable, PLATFORM_ID, Signal, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import {
  JUICE_ACCENTS, JUICE_DENSITIES, JUICE_THEME_MODES, JUICE_THEME_OPTIONS, JuiceAccent, JuiceDensity, JuiceThemeMode, JuiceThemeOptions,
} from './theme.types';

const DEFAULT_KEY = 'juice.theme';
const LEGACY_DARK = 'IS_DARK_MODE';
const LEGACY_PALETTE = 'JUICE_PALETTE';
/** A stored value longer than this is never parsed: the real record is under 100 characters. */
const MAX_STORED_LENGTH = 512;

interface State { mode: JuiceThemeMode; accent: string; density: JuiceDensity }

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly doc = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly destroyRef = inject(DestroyRef);
  private readonly options: JuiceThemeOptions = inject(JUICE_THEME_OPTIONS, { optional: true }) ?? {};

  private readonly accents: readonly JuiceAccent[] = this.options.accents?.length ? this.options.accents : JUICE_ACCENTS;
  private readonly key = this.options.storageKey ?? DEFAULT_KEY;
  private readonly legacy = this.options.legacy ?? true;
  private readonly defaults: State = this.resolveDefaults();

  private readonly _mode = signal<JuiceThemeMode>(this.defaults.mode);
  private readonly _accent = signal<string>(this.defaults.accent);
  private readonly _density = signal<JuiceDensity>(this.defaults.density);
  private readonly systemDark = signal(false);

  readonly mode: Signal<JuiceThemeMode> = this._mode.asReadonly();
  readonly accent: Signal<string> = this._accent.asReadonly();
  readonly density: Signal<JuiceDensity> = this._density.asReadonly();
  readonly resolved: Signal<'light' | 'dark'> = computed(() => {
    const m = this._mode();
    return m === 'system' ? (this.systemDark() ? 'dark' : 'light') : m;
  });

  constructor() {
    // Server: signals keep their defaults and nothing touches the document, storage or window.
    if (!this.browser) return;
    const win = this.win();
    if (!win) return;

    try {
      const mql = win.matchMedia?.('(prefers-color-scheme: dark)');
      if (mql) {
        this.systemDark.set(mql.matches);
        const onChange = (e: MediaQueryListEvent) => { this.systemDark.set(e.matches); this.apply(); };
        mql.addEventListener('change', onChange);
        this.destroyRef.onDestroy(() => mql.removeEventListener('change', onChange));
      }
    } catch { /* no matchMedia: system stays light */ }

    const onStorage = (e: StorageEvent) => this.onStorage(e);
    win.addEventListener('storage', onStorage);
    this.destroyRef.onDestroy(() => win.removeEventListener('storage', onStorage));

    this.load();
    this.apply();
  }

  setMode(m: JuiceThemeMode): void {
    if (!JUICE_THEME_MODES.includes(m)) return;
    this._mode.set(m);
    this.commit();
  }

  setAccent(id: string): void {
    if (!this.knownAccent(id)) return;
    this._accent.set(id);
    this.commit();
  }

  setDensity(d: JuiceDensity): void {
    if (!JUICE_DENSITIES.includes(d)) return;
    this._density.set(d);
    this.commit();
  }

  /** Flips the resolved scheme; the result is an explicit mode. */
  toggle(): void {
    this.setMode(this.resolved() === 'dark' ? 'light' : 'dark');
  }

  // ---- state in and out ----

  private resolveDefaults(): State {
    const o = this.options;
    const mode = JUICE_THEME_MODES.includes(o.defaultMode as JuiceThemeMode) ? o.defaultMode! : 'system';
    const fallback = this.knownAccent('pavellis') ? 'pavellis' : this.accents[0].id;
    const accent = o.defaultAccent && this.knownAccent(o.defaultAccent) ? o.defaultAccent : fallback;
    const density = JUICE_DENSITIES.includes(o.defaultDensity as JuiceDensity) ? o.defaultDensity! : 'default';
    return { mode, accent, density };
  }

  private knownAccent(id: unknown): id is string {
    return typeof id === 'string' && this.accents.some(a => a.id === id);
  }

  /** Parses a stored record. A bad envelope falls back whole; a field off its allow-list falls back alone. */
  private parse(raw: string | null | undefined): State | null {
    if (typeof raw !== 'string' || raw.length === 0 || raw.length > MAX_STORED_LENGTH) return null;
    let v: unknown;
    try { v = JSON.parse(raw); } catch { return null; }
    if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
    const r = v as Record<string, unknown>;
    if (r['v'] !== 1) return null;
    return {
      mode: JUICE_THEME_MODES.includes(r['mode'] as JuiceThemeMode) ? r['mode'] as JuiceThemeMode : this.defaults.mode,
      accent: this.knownAccent(r['accent']) ? r['accent'] : this.defaults.accent,
      density: JUICE_DENSITIES.includes(r['density'] as JuiceDensity) ? r['density'] as JuiceDensity : this.defaults.density,
    };
  }

  private parseLegacyMode(raw: string | null | undefined): JuiceThemeMode | null {
    if (typeof raw !== 'string' || raw.length > 32) return null;
    let v: unknown = raw;
    try { v = JSON.parse(raw); } catch { /* a bare value */ }
    switch (v) {
      case true: case 'true': case 'dark': return 'dark';
      case false: case 'false': case 'light': return 'light';
      case 'auto': case 'system': return 'system';
      default: return null;
    }
  }

  private legacyAccent(raw: string | null | undefined): string | null {
    return this.knownAccent(raw) ? raw : null;
  }

  private store(): Storage | null {
    try { return this.win()?.localStorage ?? null; } catch { return null; }
  }

  private read(key: string): string | null {
    try { return this.store()?.getItem(key) ?? null; } catch { return null; }
  }

  private write(key: string, value: string): void {
    try { this.store()?.setItem(key, value); } catch { /* storage blocked: the choice lasts until reload */ }
  }

  private load(): void {
    const stored = this.parse(this.read(this.key));
    if (stored) { this.set(stored); return; }
    if (!this.legacy) return;
    const mode = this.parseLegacyMode(this.read(LEGACY_DARK));
    const accent = this.legacyAccent(this.read(LEGACY_PALETTE));
    if (mode === null && accent === null) return;
    this.set({ mode: mode ?? this.defaults.mode, accent: accent ?? this.defaults.accent, density: this.defaults.density });
    this.persist(); // migrates once: the new record wins from now on
  }

  private set(s: State): void {
    this._mode.set(s.mode);
    this._accent.set(s.accent);
    this._density.set(s.density);
  }

  private commit(): void {
    if (!this.browser) return; // server: in-memory only
    this.persist();
    this.apply();
  }

  private persist(): void {
    this.write(this.key, JSON.stringify({ v: 1, mode: this._mode(), accent: this._accent(), density: this._density() }));
    if (this.legacy) {
      this.write(LEGACY_DARK, JSON.stringify(this._mode() === 'system' ? 'auto' : this._mode()));
      this.write(LEGACY_PALETTE, this._accent());
    }
  }

  /** Another tab wrote: adopt its state without writing back, so tabs never ping-pong. */
  private onStorage(e: StorageEvent): void {
    if (e.key === this.key) {
      this.set(this.parse(e.newValue) ?? this.defaults);
    } else if (this.legacy && e.key === LEGACY_DARK) {
      this._mode.set(this.parseLegacyMode(e.newValue) ?? this.defaults.mode);
    } else if (this.legacy && e.key === LEGACY_PALETTE) {
      this._accent.set(this.legacyAccent(e.newValue) ?? this.defaults.accent);
    } else {
      return;
    }
    this.apply();
  }

  // ---- document ----

  private win(): (Window & typeof globalThis) | null {
    try { return this.doc.defaultView as (Window & typeof globalThis) | null; } catch { return null; }
  }

  private apply(): void {
    const root = this.doc.documentElement;
    const dark = this.resolved() === 'dark';
    root.setAttribute('data-theme', dark ? 'dark' : 'light');
    root.setAttribute('data-accent', this._accent());
    root.setAttribute('data-density', this._density());
    if (this.legacy) {
      this.doc.body?.classList.toggle('dark', dark);
      root.setAttribute('data-juice-palette', this._accent());
    }
  }
}
