import js from '@eslint/js';
import tseslint from '@typescript-eslint/eslint-plugin';
import tsparser from '@typescript-eslint/parser';
import wc from 'eslint-plugin-wc';
import lit from 'eslint-plugin-lit';
import globals from 'globals';

export default [
  {
    ignores: ['dist/**', 'node_modules/**'],
  },
  js.configs.recommended,
  {
    files: ['**/*.ts'],
    languageOptions: {
      parser: tsparser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
      },
      globals: {
        ...globals.browser,
      },
    },
    plugins: {
      '@typescript-eslint': tseslint,
      wc,
      lit,
    },
    rules: {
      ...tseslint.configs.recommended.rules,
      ...wc.configs.recommended.rules,
      ...lit.configs.recommended.rules,
    },
  },
  {
    // Pure layers must never import Lit/DOM or anything under components/.
    // This is the testability guarantee (see docs/plan/01).
    files: [
      'src/calc/**/*.ts',
      'src/geometry/**/*.ts',
      'src/data/**/*.ts',
      'src/types/**/*.ts',
      'src/constants/**/*.ts',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['lit', 'lit/*', '@lit/*'],
              message: 'Pure layer must not import Lit.',
            },
            {
              group: ['**/components/*'],
              message: 'Pure layer must not import components.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['test/**/*.ts', 'vite.config.ts'],
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
  },
];
