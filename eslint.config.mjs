// Module boundaries for the Juice UI Platform (UI-M1 slice A).
// Shared packages (tokens, icons, ui, layout, core, localize, auth, tenant) never depend on a product package.
// Tags live in each project's project.json. This is deliberately the only lint rule set: it guards the layering.
import nx from '@nx/eslint-plugin';
import tseslint from 'typescript-eslint';

export const depConstraints = [
  { sourceTag: 'scope:shared', onlyDependOnLibsWithTags: ['scope:shared'] },
  { sourceTag: 'scope:product', onlyDependOnLibsWithTags: ['scope:shared', 'scope:product'] },
  // Apps compose shared and product packages (the playground loads notifications), so they cannot carry scope:shared.
  { sourceTag: 'scope:app', onlyDependOnLibsWithTags: ['scope:shared', 'scope:product', 'scope:app'] },
  { sourceTag: 'type:tokens', onlyDependOnLibsWithTags: [] },
  { sourceTag: 'type:icons', onlyDependOnLibsWithTags: [] },
  { sourceTag: 'type:util', onlyDependOnLibsWithTags: ['type:util'] },
  { sourceTag: 'type:ui', onlyDependOnLibsWithTags: ['type:tokens', 'type:icons', 'type:util'] },
  { sourceTag: 'type:layout', onlyDependOnLibsWithTags: ['type:ui', 'type:icons', 'type:tokens', 'type:util'] },
  {
    sourceTag: 'type:feature',
    onlyDependOnLibsWithTags: ['type:layout', 'type:ui', 'type:icons', 'type:tokens', 'type:util', 'type:feature'],
  },
  {
    sourceTag: 'type:app',
    onlyDependOnLibsWithTags: [
      'type:tokens',
      'type:icons',
      'type:ui',
      'type:layout',
      'type:util',
      'type:feature',
      'type:app',
    ],
  },
];

export default [
  { ignores: ['**/dist/**', '**/node_modules/**', '**/.nx/**', '**/out-tsc/**', 'specs/**', 'tools/**'] },
  {
    files: ['**/*.ts'],
    languageOptions: { parser: tseslint.parser },
    plugins: { '@nx': nx },
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          enforceBuildableLibDependency: false,
          allow: [],
          depConstraints,
        },
      ],
    },
  },
];
