import js from '@eslint/js';
import prettierConfig from 'eslint-config-prettier/flat';
import i18next from 'eslint-plugin-i18next';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig([
  // React Bits components are copied as published (see their headers); they are not linted.
  { ignores: ['dist/*', 'dev-dist/*', 'src/components/bits/react-bits/*'] },
  js.configs.recommended,
  tseslint.configs.strict,
  reactHooks.configs.flat.recommended,
  prettierConfig,
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: { '@typescript-eslint/no-explicit-any': 'error' },
  },
  {
    // All visible text goes through t(): literal strings in JSX fail lint.
    files: ['**/*.tsx'],
    plugins: { i18next },
    rules: {
      'i18next/no-literal-string': [
        'error',
        {
          mode: 'jsx-only',
          'jsx-attributes': {
            exclude: [
              'className',
              'style',
              'key',
              'id',
              'href',
              'to',
              'path',
              'pattern',
              // Options of the React Bits components.
              'mode',
              'easing',
              'animateBy',
              'trigger',
              // Icon and arrow names, and ARIA state values.
              'icon',
              'direction',
              'aria-modal',
              'role',
              'type',
              'accept',
              'rel',
              'target',
              'name',
              'autoComplete',
              'inputMode',
              'data-.*',
              'aria-hidden',
              'viewBox',
              'd',
              'fill',
              'stroke.*',
              'loading',
              'decoding',
              'variant',
              'size',
            ],
          },
        },
      ],
    },
  },
]);
