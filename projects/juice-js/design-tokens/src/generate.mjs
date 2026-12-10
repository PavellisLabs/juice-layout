// Pure generators: token data in, file contents out. build.mjs writes them; the tests read what was written.
import {
  ACCENT_PARTNER, ACCENTS, BRAND, BRAND_GRADIENT, BRIDGE_COLORS, BRIDGE_DENSITY, BRIDGE_CORNERS, BRIDGE_LEVELS, BRIDGE_STATES, BRIDGE_TYPE, COLORS, COMPAT, COMPONENTS, DEFAULT_ACCENT, HALF_STEPS, halfStep,
  DEFAULT_DENSITY, DENSITIES, DENSITY, DURATIONS, EASES, FONTS, JC, LEADING, PALETTES, RADIUS, RAMPS, SHADOWS, SHADOW_COLORS, SPACE, STEPS, TEXT,
  WEIGHTS, Z, BREAKPOINTS, CONTAINER_BREAKPOINTS, MOBILE_FLOOR, MOBILE_MIN, POINTER, em,
} from './tokens.mjs';

const decl = (name, value, indent = '  ') => `${indent}--${name}: ${value};`;
const block = (selector, lines) => `${selector} {\n${lines.join('\n')}\n}`;
/**
 * A layer's declarations plus every Tier 3 token that reads one of them. A custom property resolves where it is declared, so a
 * region (data-density or data-pointer on any element) must re-declare the component tokens too, or they keep the root's values.
 */
const layer = (values, indent = '  ') => {
  const own = Object.entries(values).map(([k, v]) => [`juice-${k}`, v]);
  const names = new Set(own.map(([n]) => n));
  const deps = [];
  for (const [comp, vars] of Object.entries(COMPONENTS)) {
    for (const [k, v] of Object.entries(vars)) {
      const n = `juice-${comp}-${k}`;
      if (names.has(n)) continue;
      if ([...names].some((x) => v.includes(`var(--${x})`))) deps.push([n, v]);
    }
  }
  return [...own, ...deps].map(([n, v]) => decl(n, v, indent));
};
const accentRefs = (ramp) => [
  ...STEPS.map((s) => decl(`juice-ref-accent-${s}`, `var(--juice-ref-${ramp}-${s})`)),
  ...HALF_STEPS.map((h) => decl(`juice-ref-accent-${h}`, halfStep(ramp, h))),
  decl('juice-ref-accent-partner', `var(--juice-ref-brand-${ACCENT_PARTNER[ramp]})`),
];
/** An accent's neutral ramp and Tier 2 colours: its palette's (PALETTES) over the shared ones. */
const paletteDecls = (accent) => {
  const { neutral = RAMPS.neutral, colors = [] } = PALETTES[accent] ?? {};
  const own = new Map(colors.map(([name, light, dark]) => [name, [light, dark]]));
  return [
    ...STEPS.map((s, i) => decl(`juice-ref-neutral-${s}`, neutral[i])),
    ...COLORS.map(([name, light, dark]) => decl(`juice-color-${name}`, `light-dark(${(own.get(name) ?? [light, dark]).join(', ')})`)),
  ];
};
const accentSelector = (accents) => accents.flatMap((a) => [`:root[data-accent="${a}"]`, `:root[data-juice-palette="${a}"]`]).join(',\n');

export function tokensCss() {
  const root = [];
  root.push('  color-scheme: light;');
  root.push('  /* Tier 1: raw ramps */');
  for (const [ramp, values] of Object.entries(RAMPS)) {
    if (ramp !== 'neutral') STEPS.forEach((s, i) => root.push(decl(`juice-ref-${ramp}-${s}`, values[i])));
  }
  for (const [k, v] of Object.entries(BRAND)) root.push(decl(`juice-ref-brand-${k}`, v));
  root.push(decl('juice-brand-gradient', BRAND_GRADIENT));
  root.push(`  /* Tier 1: the active accent (${DEFAULT_ACCENT} unless data-accent / data-juice-palette says otherwise) */`);
  root.push(...accentRefs(DEFAULT_ACCENT));
  root.push('  /* Tier 1 neutrals and Tier 2 colours (light-dark() pairs that follow color-scheme) of the default palette */');
  root.push(...paletteDecls(DEFAULT_ACCENT));
  for (const [name, light, dark] of SHADOW_COLORS) root.push(decl(`juice-${name}`, `light-dark(${light}, ${dark})`));
  root.push('  /* Tier 2: space, radius, shadow, motion, type, layers */');
  for (const [k, px] of Object.entries(SPACE)) root.push(decl(`juice-space-${k}`, px === 0 ? '0' : `${px}px`));
  for (const [k, v] of Object.entries(RADIUS)) root.push(decl(`juice-radius-${k}`, v));
  for (const [k, v] of Object.entries(SHADOWS)) root.push(decl(`juice-shadow-${k}`, v));
  for (const [k, v] of Object.entries(DURATIONS)) root.push(decl(`juice-duration-${k}`, v));
  for (const [k, v] of Object.entries(EASES)) root.push(decl(`juice-ease-${k}`, v));
  for (const [k, v] of Object.entries(FONTS)) root.push(decl(`juice-font-${k}`, v));
  for (const [k, v] of Object.entries(TEXT)) root.push(decl(`juice-text-${k}`, v));
  for (const [k, v] of Object.entries(LEADING)) root.push(decl(`juice-leading-${k}`, v));
  for (const [k, v] of Object.entries(WEIGHTS)) root.push(decl(`juice-weight-${k}`, v));
  for (const [k, v] of Object.entries(Z)) root.push(decl(`juice-z-${k}`, v));
  root.push('  /* Density (default) */');
  for (const [k, v] of Object.entries(DENSITY[DEFAULT_DENSITY])) root.push(decl(`juice-${k}`, v));
  root.push('  /* Pointer (fine: a mouse); touch overrides these below */');
  for (const [k, v] of Object.entries(POINTER.fine)) if (!k.startsWith('field-')) root.push(decl(`juice-${k}`, v));
  root.push('  /* Tier 3: component tokens */');
  for (const [comp, vars] of Object.entries(COMPONENTS)) for (const [k, v] of Object.entries(vars)) root.push(decl(`juice-${comp}-${k}`, v));
  root.push('  /* Compat: the names of layout 2.x theme() */');
  for (const [k, v] of COMPAT) root.push(decl(`juice-${k}`, v));

  const parts = [
    '/* @juice-js/design-tokens: generated by build.mjs, do not edit. */',
    block(':root', root),
    block('[data-theme="light"]', ['  color-scheme: light;']),
    block('[data-theme="dark"],\nbody.dark', ['  color-scheme: dark;']),
  ];
  // Neutrals and Tier 2 colours: one block for the accents that share them, one per palette that brings its own.
  parts.push(block(accentSelector(ACCENTS.filter((a) => !PALETTES[a])), paletteDecls(ACCENTS.find((a) => !PALETTES[a]))));
  for (const p of Object.keys(PALETTES)) parts.push(block(accentSelector([p]), paletteDecls(p)));
  for (const accent of ACCENTS.filter((a) => a !== DEFAULT_ACCENT)) {
    parts.push(block(`:root[data-accent="${accent}"],\n:root[data-juice-palette="${accent}"]`, accentRefs(accent)));
  }
  // Selecting the default explicitly must also win over an earlier non-default block.
  parts.push(block(`:root[data-accent="${DEFAULT_ACCENT}"],\n:root[data-juice-palette="${DEFAULT_ACCENT}"]`, accentRefs(DEFAULT_ACCENT)));
  // Pointer and density apply on <html> or on any region (a kiosk panel in a desktop page). Order matters: fine, then density
  // (on one element, a density beats fine's heights), then touch (beats density: 44px is a floor). Every layer selector stays at
  // specificity (0,1,0), the same as :root (:where() wraps the rest), so an app's own :root overrides, loaded after these tokens,
  // still win on a touch device.
  parts.push(block('[data-pointer="fine"]', layer({ ...DENSITY[DEFAULT_DENSITY], ...POINTER.fine })));
  for (const d of DENSITIES.filter((x) => x !== DEFAULT_DENSITY)) parts.push(block(`[data-density="${d}"]`, layer(DENSITY[d])));
  parts.push(block('[data-density="default"]', layer(DENSITY.default)));
  parts.push(`@media (pointer: coarse) {\n${block('  :root:where(:not([data-pointer="fine"])),\n  :where(:root:not([data-pointer="fine"])) [data-density]:where(:not([data-pointer="fine"] *))', layer(POINTER.touch, '    '))}\n}`);
  parts.push(block('[data-pointer="touch"],\n:where([data-pointer="touch"]) [data-density]', layer(POINTER.touch)));
  parts.push(`@media (prefers-reduced-motion: reduce) {\n${block('  :root', Object.keys(DURATIONS).map((k) => decl(`juice-duration-${k}`, '0ms', '    ')))}\n}`);
  parts.push(
    '/* Console scale of layout 2.4.3; zero specificity so an app\'s own values win. */\n' +
      block(':where(:root)', Object.entries(JC).map(([k, v]) => decl(`jc-${k}`, v))),
  );
  return parts.join('\n') + '\n';
}

/** Names the bridge defines, in emit order, with their values. */
export function bridgeEntries() {
  const out = [];
  for (const [k, v] of BRIDGE_COLORS) out.push([`mat-sys-${k}`, v]);
  for (const [k, v] of BRIDGE_LEVELS) out.push([`mat-sys-${k}`, v]);
  for (const [k, v] of BRIDGE_CORNERS) out.push([`mat-sys-${k}`, v]);
  for (const [k, v] of BRIDGE_STATES) out.push([`mat-sys-${k}`, v]);
  for (const [role, [size, leading, weight]] of Object.entries(BRIDGE_TYPE)) {
    const p = `mat-sys-${role}`;
    const font = 'var(--juice-font-sans)';
    out.push([p, `var(--juice-weight-${weight}) var(--juice-text-${size}) / var(--juice-leading-${leading}) ${font}`]);
    out.push([`${p}-font`, font]);
    out.push([`${p}-line-height`, `var(--juice-leading-${leading})`]);
    out.push([`${p}-size`, `var(--juice-text-${size})`]);
    out.push([`${p}-tracking`, '0']);
    out.push([`${p}-weight`, `var(--juice-weight-${weight})`]);
    if (role.startsWith('label-') && role !== 'label-small') out.push([`${p}-weight-prominent`, 'var(--juice-weight-semibold)']);
  }
  return out;
}

export function bridgeScss() {
  const lines = bridgeEntries().map(([k, v]) => decl(k, v, '    '));
  const scssValue = (v) => (v === '' ? "''" : v);
  const densityMap = Object.entries(BRIDGE_DENSITY)
    .map(([d, entries]) => `  ${d}: (\n${entries.map(([k, v]) => `    '${k}': ${scssValue(v)},`).join('\n')}\n  ),`)
    .join('\n');
  return `// Material bridge: writes --mat-sys-* from the Tier 2 tokens. It only writes custom properties; it never @use's Material.
// Include it after the app's other theme styles (and after layout 2.x theme()). Needs juice.css (or tokens.css()) on the page.
// Selectors: :root beats theme()'s \`html\` (0,0,1); :root[data-juice-palette] (0,2,0) beats theme()'s [data-juice-palette='x'] (0,1,0).
//
// $density: Material's density, 0 (default) to -5, as layout 2.x theme((density: N)) set it. A bridged app that used
// theme((density: -2)) keeps its sizes with material-bridge($density: -2): the same 45 Material component tokens, from data.
@use 'sass:map';

$-material-density: (
${densityMap}
);

@mixin material-bridge($density: 0) {
  @if $density != 0 and not map.has-key($-material-density, $density) {
    @error 'material-bridge: $density must be 0, -1, -2, -3, -4 or -5 (got #{$density})';
  }
  :root,
  :root[data-juice-palette],
  :root[data-theme],
  body.dark {
${lines.join('\n')}
    @if $density != 0 {
      @each $name, $value in map.get($-material-density, $density) {
        --#{$name}: #{$value};
      }
    }
  }
}
`;
}

export function tokensScss(css) {
  const body = css.replace(/^\/\*.*?\*\/\n/, '');
  return `// Generated by build.mjs, do not edit. Emits the same CSS as css/juice.css: @include tokens.css();\n@mixin css() {\n${body}}\n`;
}

export function indexScss() {
  return `// @use '@juice-js/design-tokens' as tokens;
//   @include tokens.css();              // all tokens (same as css/juice.css)
//   @include tokens.material-bridge();  // --mat-sys-* for Material components, from the tokens
//   @include tokens.up(tablet) { … }    // breakpoints: up, down, only, container-up, container-down, touch
@forward 'tokens';
@forward 'material-bridge';
@forward 'breakpoints';
`;
}

/** The queries every output shares: viewport ranges, container steps and pointers. */
export function mediaQueries() {
  const { tablet, desktop, wide } = BREAKPOINTS;
  return {
    mobile: `(width < ${em(tablet)})`,
    tablet: `(${em(tablet)} <= width < ${em(desktop)})`,
    desktop: `(width >= ${em(desktop)})`,
    wide: `(width >= ${em(wide)})`,
    tabletUp: `(width >= ${em(tablet)})`,
    coarse: '(pointer: coarse)',
    anyCoarse: '(any-pointer: coarse)',
  };
}

export function breakpointsScss() {
  const map = (o) => `(${Object.entries(o).map(([k, v]) => `${k}: ${em(v)}`).join(', ')})`;
  return `// Generated by build.mjs from tokens.mjs (BREAKPOINTS), do not edit. Queries are in em: px / 16.
// @use '@juice-js/design-tokens' as tokens;
//   .x { @include tokens.up(tablet) { … } }         (width >= 48em)
//   .x { @include tokens.down(desktop) { … } }      (width < 64em)
//   .x { @include tokens.only(tablet) { … } }       mobile | tablet | desktop
//   .x { @include tokens.container-up(sm) { … } }   @container (width >= 30em); pass a container name as the 2nd argument
//   .x { @include tokens.touch { … } }              touch pointer (pointer: coarse, or data-pointer="touch"); use inside a rule
@use 'sass:map';

$breakpoints: ${map(BREAKPOINTS)};
$container-breakpoints: ${map(CONTAINER_BREAKPOINTS)};
$mobile-min: ${MOBILE_MIN}px;
$mobile-floor: ${MOBILE_FLOOR}px;

@function -get($m, $name) {
  @if not map.has-key($m, $name) { @error 'Unknown breakpoint "#{$name}"; known: #{map.keys($m)}'; }
  @return map.get($m, $name);
}
@function breakpoint($name) { @return -get($breakpoints, $name); }

@mixin up($name) { @media (width >= #{-get($breakpoints, $name)}) { @content; } }
@mixin down($name) { @media (width < #{-get($breakpoints, $name)}) { @content; } }
@mixin only($range) {
  @if $range == mobile { @media (width < #{-get($breakpoints, tablet)}) { @content; } }
  @else if $range == tablet { @media (#{-get($breakpoints, tablet)} <= width < #{-get($breakpoints, desktop)}) { @content; } }
  @else if $range == desktop { @media (width >= #{-get($breakpoints, desktop)}) { @content; } }
  @else { @error 'Unknown range "#{$range}"; known: mobile, tablet, desktop'; }
}
@mixin container-up($name, $container: null) {
  @container #{$container or ''} (width >= #{-get($container-breakpoints, $name)}) { @content; }
}
@mixin container-down($name, $container: null) {
  @container #{$container or ''} (width < #{-get($container-breakpoints, $name)}) { @content; }
}
@mixin touch {
  @media (pointer: coarse) { :root:not([data-pointer='fine']) & { @content; } }
  [data-pointer='touch'] & { @content; }
}
`;
}

const bpHeader = (lang) => `${lang === 'ts' ? '//' : '//'} Generated by @juice-js/design-tokens (build.mjs) from tokens.mjs, do not edit. One source: BREAKPOINTS.\n`;

/** A property name for a type literal: quoted unless it is an identifier (`'detail-split'`). */
const prop = (k) => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : `'${k}'`);

/** The constants as a module body; `ts` adds \`as const\` and the types. */
function breakpointsModule(ts) {
  const c = ts ? ' as const' : '';
  const j = (o) => JSON.stringify(o, null, 2).replace(/"([a-zA-Z]+)":/g, '$1:').replace(/"/g, "'");
  const containers = Object.fromEntries(Object.entries(CONTAINER_BREAKPOINTS).map(([k, v]) => [k, em(v)]));
  return `${bpHeader(ts ? 'ts' : 'js')}
/** The minimum width of each viewport range, in px (mobile is everything below tablet). */
export const JUICE_BREAKPOINTS = ${j(BREAKPOINTS)}${c};

/** Container-query steps, in px. */
export const JUICE_CONTAINER_BREAKPOINTS = ${j(CONTAINER_BREAKPOINTS)}${c};

/** The narrowest designed width, and the one nothing may break at. */
export const JUICE_MOBILE_MIN = ${MOBILE_MIN};
export const JUICE_MOBILE_FLOOR = ${MOBILE_FLOOR};

/** Media queries (em: px / 16) for matchMedia and for component styles. */
export const JUICE_MEDIA = ${j(mediaQueries())}${c};

/** Container-query widths (em), for \`@container (width < \${JUICE_CONTAINER.sm})\`. */
export const JUICE_CONTAINER = ${j(containers)}${c};
${ts ? `
/** A viewport range. */
export type JuiceViewportSize = 'mobile' | 'tablet' | 'desktop';
` : ''}`;
}
export const breakpointsJs = () => breakpointsModule(false);
export const breakpointsTs = () => breakpointsModule(true);
export function breakpointsDts() {
  return `${bpHeader('ts')}
export declare const JUICE_BREAKPOINTS: { readonly ${Object.entries(BREAKPOINTS).map(([k, v]) => `${prop(k)}: ${v}`).join('; readonly ')} };
export declare const JUICE_CONTAINER_BREAKPOINTS: { readonly ${Object.entries(CONTAINER_BREAKPOINTS).map(([k, v]) => `${prop(k)}: ${v}`).join('; readonly ')} };
export declare const JUICE_MOBILE_MIN: ${MOBILE_MIN};
export declare const JUICE_MOBILE_FLOOR: ${MOBILE_FLOOR};
export declare const JUICE_MEDIA: { readonly ${Object.entries(mediaQueries()).map(([k, v]) => `${k}: '${v}'`).join('; readonly ')} };
export declare const JUICE_CONTAINER: { readonly ${Object.entries(CONTAINER_BREAKPOINTS).map(([k, v]) => `${prop(k)}: '${em(v)}'`).join('; readonly ')} };
export type JuiceViewportSize = 'mobile' | 'tablet' | 'desktop';
`;
}

export function tailwindTheme() {
  const l = [];
  const v = (name, value) => l.push(`  --${name}: ${value};`);
  for (const [name] of COLORS) v(`color-${name}`, `var(--juice-color-${name})`);
  v('spacing', '4px');
  for (const k of Object.keys(SPACE)) if (k !== '0') v(`spacing-${k.replace('-', '.')}`, `var(--juice-space-${k})`);
  for (const k of Object.keys(RADIUS)) v(`radius-${k}`, `var(--juice-radius-${k})`);
  v('font-sans', 'var(--juice-font-sans)');
  v('font-mono', 'var(--juice-font-mono)');
  for (const k of Object.keys(TEXT)) v(`text-${k}`, `var(--juice-text-${k})`);
  for (const k of Object.keys(WEIGHTS)) v(`font-weight-${k}`, `var(--juice-weight-${k})`);
  for (const k of Object.keys(LEADING)) v(`leading-${k}`, `var(--juice-leading-${k})`);
  for (const k of Object.keys(SHADOWS)) v(`shadow-${k}`, `var(--juice-shadow-${k})`);
  for (const [alias, k] of [['xs', 1], ['sm', 1], ['md', 2], ['lg', 3], ['xl', 'overlay']]) v(`shadow-${alias}`, `var(--juice-shadow-${k})`);
  for (const k of Object.keys(EASES)) v(`ease-${k}`, `var(--juice-ease-${k})`);
  // Breakpoints in rem, the unit of Tailwind's own (sm..2xl stay; md and lg already equal tablet and desktop).
  for (const [k, px] of Object.entries(BREAKPOINTS)) v(`breakpoint-${k}`, `${px / 16}rem`);
  return `/* @juice-js/design-tokens Tailwind 4 preset: generated by build.mjs, do not edit.\n   @import 'tailwindcss'; @import '@juice-js/design-tokens/tailwind'; (and load css/juice.css for the variables). */\n@theme inline {\n${l.join('\n')}\n}\n`;
}

export function mappingMd() {
  const row = (...cells) => `| ${cells.join(' | ')} |`;
  const code = (s) => `\`${s}\``;
  const out = [];
  out.push('# Token mapping', '', 'Generated by `build.mjs`; do not edit. Layers: Tier 1 raw, Tier 2 system, Tier 3 component, compat (2.x names), bridge (`--mat-sys-*`).', '');
  out.push('## Tier 1: raw ramps', '');
  out.push(`${Object.keys(RAMPS).map((r) => code(`--juice-ref-${r}-{50..950}`)).join(', ')} and ${code('--juice-ref-accent-{50..950}')} (the active accent: ${ACCENTS.join(', ')}; default ${DEFAULT_ACCENT}). Select with ${code('data-accent')} or ${code('data-juice-palette')} on ${code('<html>')}. Values are case-sensitive: ${code('Teal')} does not match and the default applies.`, '');
  out.push('## Tier 2: system tokens', '', row('Token', 'Light', 'Dark'), row('---', '---', '---'));
  for (const [name, light, dark] of COLORS) out.push(row(code(`--juice-color-${name}`), code(light), code(dark)));
  for (const [name, light, dark] of SHADOW_COLORS) out.push(row(code(`--juice-${name}`), code(light), code(dark)));
  out.push('', `Brand colours (art, charts and the spinner, never text): ${Object.entries(BRAND).map(([k, v]) => `${code(`--juice-ref-brand-${k}`)} ${v}`).join(', ')}; ${code('--juice-brand-gradient')} ${code(BRAND_GRADIENT)}.`);
  for (const [p, { neutral, colors }] of Object.entries(PALETTES)) {
    out.push('', `The ${p} palette replaces ${code('--juice-ref-neutral-{50..950}')} with ${neutral.join(', ')} and these:`, '', row('Token', 'Light', 'Dark'), row('---', '---', '---'));
    for (const [name, light, dark] of colors) out.push(row(code(`--juice-color-${name}`), code(light), code(dark)));
  }
  out.push('', row('Token', 'Value'), row('---', '---'));
  for (const [k, px] of Object.entries(SPACE)) out.push(row(code(`--juice-space-${k}`), px === 0 ? '0' : `${px}px`));
  for (const [k, v] of Object.entries(RADIUS)) out.push(row(code(`--juice-radius-${k}`), v));
  for (const k of Object.keys(SHADOWS)) out.push(row(code(`--juice-shadow-${k}`), 'elevation'));
  for (const [k, v] of Object.entries(DURATIONS)) out.push(row(code(`--juice-duration-${k}`), `${v} (0ms under prefers-reduced-motion)`));
  for (const [k, v] of Object.entries(EASES)) out.push(row(code(`--juice-ease-${k}`), code(v)));
  for (const k of Object.keys(FONTS)) out.push(row(code(`--juice-font-${k}`), 'font stack'));
  for (const [k, v] of Object.entries(TEXT)) out.push(row(code(`--juice-text-${k}`), v));
  for (const [k, v] of Object.entries(LEADING)) out.push(row(code(`--juice-leading-${k}`), v));
  for (const [k, v] of Object.entries(WEIGHTS)) out.push(row(code(`--juice-weight-${k}`), v));
  for (const [k, v] of Object.entries(Z)) out.push(row(code(`--juice-z-${k}`), v));
  out.push('', '### Density', '', row('Token', ...DENSITIES), row('---', ...DENSITIES.map(() => '---')));
  for (const k of Object.keys(DENSITY.default)) out.push(row(code(`--juice-${k}`), ...DENSITIES.map((d) => DENSITY[d][k])));
  out.push('', '`[data-density]` works on `<html>` or on any element (a region); it re-declares the component tokens that read it.');
  out.push('', '### Pointer', '', 'Touch applies under `(pointer: coarse)` unless `data-pointer="fine"`, and wherever `data-pointer="touch"` is set (`<html>` or a region). Touch heights win over every density. Every density and pointer selector has specificity (0,1,0), like `:root`: an app that overrides a token on `:root` in a stylesheet loaded after the tokens wins on every device.', '');
  out.push(row('Token', 'fine (mouse)', 'touch'), row('---', '---', '---'));
  for (const k of new Set([...Object.keys(POINTER.fine), ...Object.keys(POINTER.touch)])) out.push(row(code(`--juice-${k}`), POINTER.fine[k] ?? DENSITY.default[k] ?? '', POINTER.touch[k] ?? POINTER.fine[k]));
  out.push('', '## Breakpoints', '', `One source: \`BREAKPOINTS\` in tokens.mjs. Mobile is below tablet (designed from ${MOBILE_MIN}px, unbroken at ${MOBILE_FLOOR}px). No CSS custom property: var() is invalid in a media query. Use the SCSS mixins, \`JUICE_MEDIA\` (\`@juice-js/design-tokens/breakpoints\`, or \`@juice-js/ui\`), or the Tailwind variants.`, '');
  out.push(row('Name', 'px', 'Query', 'Tailwind'), row('---', '---', '---', '---'));
  const q = mediaQueries();
  out.push(row('mobile', `< ${BREAKPOINTS.tablet}`, code(q.mobile), '(default)'));
  for (const k of Object.keys(BREAKPOINTS)) out.push(row(k, `>= ${BREAKPOINTS[k]}`, code(k === 'tablet' ? q.tabletUp : q[k]), code(`${k}:`)));
  out.push('', row('Container step', 'px', 'Query'), row('---', '---', '---'));
  for (const [k, px] of Object.entries(CONTAINER_BREAKPOINTS)) out.push(row(k, px, code(`@container (width >= ${em(px)})`)));
  out.push('', '## Tier 3: component tokens (each defaults to a Tier 2 token)', '', row('Token', 'Default'), row('---', '---'));
  for (const [comp, vars] of Object.entries(COMPONENTS)) for (const [k, v] of Object.entries(vars)) out.push(row(code(`--juice-${comp}-${k}`), code(v)));
  out.push('', '## Compat: layout 2.x `--juice-*` names', '', row('2.x name', 'Now'), row('---', '---'));
  for (const [k, v] of COMPAT) out.push(row(code(`--juice-${k}`), code(v)));
  out.push('', '## `--jc-*`: Console scale (layout 2.4.3)', '', 'Defined under `:where(:root)` with the 2.4.3 values, so an app\'s own values still win. `jc-page-header` reads `--jc-border` and `--jc-muted` with fallbacks to `--juice-border` and `--juice-muted`; the tokens do not define those two, the compat names answer. New code should use the Tier 2 tokens in the third column.', '');
  out.push(row('Name', 'Value', 'Prefer'), row('---', '---', '---'));
  const prefer = { 'font-xs': '--juice-text-xs', 'font-sm': '--juice-text-sm', 'font-md': '--juice-text-md', 'font-lg': '--juice-text-lg', 'font-xl': '--juice-text-xl', 'font-2xl': '--juice-text-2xl', 'font-fig': '--juice-text-2xl', 'radius-sm': '--juice-radius-sm', radius: '--juice-radius-lg', 'radius-pill': '--juice-radius-full' };
  for (const [k, v] of Object.entries(JC)) out.push(row(code(`--jc-${k}`), v, code(prefer[k])));
  out.push(row(code('--jc-border'), 'not defined (fallback)', code('--juice-color-border')), row(code('--jc-muted'), 'not defined (fallback)', code('--juice-color-text-muted')));
  out.push('', '## `--mat-sys-*`: Material bridge (`tokens.material-bridge()`)', '', row('Material variable', 'Token'), row('---', '---'));
  for (const [k, v] of bridgeEntries()) out.push(row(code(`--${k}`), code(v)));
  out.push('', '## Tailwind (`@juice-js/design-tokens/tailwind`)', '', 'Inside `@theme inline`: `--color-<name>` for every Tier 2 colour, `--spacing: 4px` with `--spacing-<n>` per space token, `--radius-*`, `--font-sans`, `--font-mono`, `--text-*`, `--font-weight-*`, `--leading-*`, `--shadow-*` (`0..3`, `overlay`, and `xs..xl`), `--ease-*`: all `var(--juice-*)`.', '');
  return out.join('\n');
}
