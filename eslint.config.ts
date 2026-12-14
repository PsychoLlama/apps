// The root tsconfig doubles as every package's base, so it can't set
// `types: ["node"]` without leaking Node globals into web packages.
/// <reference types="node" />
import { includeIgnoreFile } from '@eslint/config-helpers';
import eslint from '@eslint/js';
import json from '@eslint/json';
import importPlugin from 'eslint-plugin-import';
import solid from 'eslint-plugin-solid/configs/typescript';
import tseslint from 'typescript-eslint';
import customRules from '@dev/eslint-plugin';

const restrictedImportPatterns = [
  {
    group: ['~icons/*'],
    message: 'Use virtual:icons/* instead.',
  },
  {
    regex: '^node:fs$',
    message: 'Use node:fs/promises — synchronous fs is banned.',
  },
];

const restrictedStatePaths = [
  {
    name: 'solid-js',
    importNames: ['createSignal', 'createResource'],
    message: 'Use @lib/state for state management.',
  },
  {
    name: 'solid-js/store',
    message: 'Use @lib/state for state management.',
  },
];

// The shared JS/TS configs below don't set `files`, so they'd otherwise
// also match `package.json` and crash on the JSON AST. Configs that
// already scope themselves keep their own `files`.
const CODE_FILES = ['**/*.{ts,tsx,js,jsx,mjs,cjs}'];

const codeOnly = <T extends object>(config: T) => ({
  files: CODE_FILES,
  ...config,
});

export default [
  includeIgnoreFile(import.meta.dirname + '/.gitignore'),
  ...[
    eslint.configs.recommended,
    ...tseslint.configs.recommended,
    ...tseslint.configs.recommendedTypeChecked,
    solid,
  ].map(codeOnly),
  {
    files: CODE_FILES,
    linterOptions: {
      reportUnusedDisableDirectives: 'error',
    },
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
        sourceType: 'module',
      },
    },
    plugins: {
      custom: customRules,
      import: importPlugin,
    },
    rules: {
      'solid/components-return-once': 'error',
      'solid/reactivity': [
        'error',
        {
          customReactiveFunctions: [
            // `@lib/effects` tasks hand signals to the graph through it.
            'reactive',

            // Solid 2's `dynamic` tracks the source it is handed.
            'dynamic',
          ],
        },
      ],
      'solid/event-handlers': 'error',
      'solid/imports': 'error',
      'solid/style-prop': 'error',
      'solid/no-react-deps': 'error',
      'solid/no-react-specific-props': 'error',
      'solid/self-closing-comp': 'error',
      'solid/no-array-handlers': 'error',
      'import/first': 'error',
      'import/newline-after-import': 'error',
      'import/no-duplicates': 'error',
      'import/no-empty-named-blocks': 'error',
      'import/no-useless-path-segments': 'error',
      'import/no-self-import': 'error',
      'import/no-mutable-exports': 'error',
      'import/no-extraneous-dependencies': 'error',
      'import/no-relative-packages': 'error',
      'no-console': 'error',
      eqeqeq: 'error',
      'func-style': ['error', 'expression'],
      'id-length': ['error', { min: 2, properties: 'never' }],
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-deprecated': 'error',
      '@typescript-eslint/no-namespace': 'off',

      // `async` is a signature decision as much as an implementation one.
      // Generators that yield instructions, stubs that satisfy a promise-
      // returning interface, and capabilities kept uniform across a module
      // all trip this without being wrong.
      '@typescript-eslint/require-await': 'off',
      '@typescript-eslint/no-unused-vars': 'error',
      'custom/no-derived-token-types': 'error',
      'custom/no-log-interpolation': 'error',
      'custom/no-static-style-prop': 'error',
      'custom/prefer-assert': 'error',
      'custom/prefer-icon-button': 'error',
      'custom/require-blank-line-before-comment': 'error',
      'custom/require-ui-primitives': 'error',
      'no-restricted-imports': [
        'error',
        {
          patterns: restrictedImportPatterns,
          paths: restrictedStatePaths,
        },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: 'ExportAllDeclaration[exported=null]',
          message:
            '`export * from` is banned. It complicates discovery and leads to unintentional exports. Prefer explicit exports.',
        },
      ],
    },
  },
  {
    // Rule files should rely on ESLint's built-in listener narrowing and
    // `TSESTree` node types instead of reaching for `as unknown as {...}`.
    // Tests under `__tests__/` exercise rules through fixtures, where
    // escape hatches are sometimes legitimate — so this is scoped to the
    // rule sources themselves.
    files: ['packages/dev/eslint-plugin/src/rules/*.ts'],
    rules: {
      'custom/no-unsafe-node-cast': 'error',
    },
  },
  {
    // SolidStart's lazy loader needs a literal `import` and `export default`
    // in route sources. `_`-prefixed files are ignored by the router, so
    // the rule doesn't apply there.
    files: [
      'packages/app/{main,icon-editor,gallery,qr-kit,beam}/src/routes/**/*.tsx',
    ],
    ignores: [
      'packages/app/*/src/routes/**/_*.tsx',
      'packages/app/*/src/routes/**/_*/**',
    ],
    rules: {
      'custom/require-explicit-route-export': 'error',
    },
  },
  {
    // `!important` and `z-index` are banned across every stylesheet,
    // including `@lib/design` and stories — we control the entire
    // codebase, so the legitimate workarounds (raising specificity,
    // document order, portals, `isolation`) are always available.
    files: ['packages/**/*.css.ts'],
    rules: {
      'custom/no-important': 'error',
      'custom/no-z-index': 'error',
    },
  },
  {
    files: ['packages/**/*.css.ts'],
    ignores: ['packages/lib/design/src/**'],
    rules: {
      'custom/require-design-tokens': 'error',
      'no-restricted-imports': [
        'error',
        {
          patterns: restrictedImportPatterns,
          paths: [
            ...restrictedStatePaths,
            {
              name: '@vanilla-extract/css',
              importNames: ['globalStyle'],
              message:
                'globalStyle is restricted to @lib/design. The global CSS reset (all: unset) strips UA defaults, so component styles should not need global overrides.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['**/__tests__/*.ts{x,}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: restrictedImportPatterns,
          paths: [
            ...restrictedStatePaths,
            {
              name: 'vitest',
              importNames: [
                'afterAll',
                'afterEach',
                'assert',
                'beforeAll',
                'beforeEach',
                'describe',
                'expect',
                'expectTypeOf',
                'it',
                'suite',
                'test',
                'vi',
              ],
              message: 'Always prefer vitest globals.',
            },
          ],
        },
      ],
    },
  },
  {
    // @lib/state and @lib/effects internals may use Solid's raw state
    // primitives directly — they implement the sanctioned surfaces.
    // App and library effects and behaviors hand signals out through
    // `reactive`, so they hold raw state too.
    files: [
      'packages/lib/state/src/**/*.ts',
      'packages/lib/effects/src/**/*.{ts,tsx}',
      'packages/lib/effects-next/src/**/*.{ts,tsx}',
      'packages/lib/state-next/src/**/*.{ts,tsx}',
      'packages/app/*/src/effects/**/*.ts',
      'packages/lib/*/src/effects/**/*.ts',
      'packages/lib/*/src/behavior/**/*.ts',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: restrictedImportPatterns,
        },
      ],
    },
  },
  {
    // @lib/ui primitives implement the components the rule redirects
    // everyone else toward — they have to use raw elements.
    files: ['packages/lib/ui/src/components/**/*.tsx'],
    rules: {
      'custom/require-ui-primitives': 'off',
    },
  },
  {
    // @lib/design sits below @lib/ui in the dependency graph, so it can't
    // import the primitives the rule redirects toward without forming a
    // cycle. Its gallery/demo files render raw elements instead.
    files: ['packages/lib/design/**/*.tsx'],
    rules: {
      'custom/require-ui-primitives': 'off',
    },
  },
  {
    // @lib/effects is headless infrastructure with no UI of its own, and
    // it sits below @lib/ui. Its tests render bare elements as probes.
    files: [
      'packages/lib/effects/**/*.tsx',
      'packages/lib/effects-next/**/*.tsx',
      'packages/lib/state-next/**/*.tsx',
    ],
    rules: {
      'custom/require-ui-primitives': 'off',
    },
  },
  {
    // @lib/ui and @lib/design are foundation libraries, not application
    // surfaces. The state-management framework is heavyweight and exists
    // for application state — the wrong fit for primitive components'
    // local UI state or design-token internals. @lib/solid-compat stands
    // in for Solid's own primitives, so its tests drive them directly.
    files: [
      'packages/lib/ui/**/*.{ts,tsx}',
      'packages/lib/design/**/*.{ts,tsx}',
      'packages/lib/solid-compat/**/*.{ts,tsx}',
    ],

    // `.css.ts` files are governed by the `packages/**/*.css.ts` block
    // above (which carries the globalStyle ban). Without this ignore,
    // this override would clobber that rule and silently drop the ban.
    ignores: ['**/*.css.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: restrictedImportPatterns,
        },
      ],
    },
  },
  {
    // `*.gallery.tsx` files demo components in isolation. Local UI state
    // belongs to the demo wrapper, not application state, so plain Solid
    // primitives are the right fit.
    files: ['packages/**/*.gallery.tsx'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: restrictedImportPatterns,
        },
      ],
    },
  },
  {
    // Dependencies must come from the catalog or the workspace, so
    // versions can't drift between packages.
    files: ['**/package.json'],
    plugins: { json, custom: customRules },
    language: 'json/json',
    rules: {
      'custom/require-catalog': 'error',
    },
  },
];
