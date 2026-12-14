// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier/flat');
const i18next = require('eslint-plugin-i18next');

module.exports = defineConfig([
  expoConfig,
  prettierConfig,
  {
    // eslint-plugin-react cannot auto-detect the version under ESLint 10.
    settings: { react: { version: '19.3' } },
  },
  {
    ignores: ['dist/*', '.expo/*', 'expo-env.d.ts'],
  },
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
    },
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
          // Attributes that never hold visible text. Labels, titles and placeholders stay checked.
          'jsx-attributes': {
            exclude: [
              'className',
              'style',
              '.*Style',
              'key',
              'id',
              'testID',
              'nativeID',
              'href',
              'role',
              'accessibilityRole',
              'pointerEvents',
              'keyboardType',
              'keyboardShouldPersistTaps',
              'inputMode',
              'variant',
              // Keys of the icon map (components/icons.ts) and icon colors.
              'icon',
              'iconSelected',
              'tone',
              'contentFit',
              'autoCapitalize',
              'autoComplete',
              'textContentType',
              'returnKeyType',
              'resizeMode',
              'contentFit',
              'name',
              'color',
              'size',
              'mode',
              'behavior',
              'type',
            ],
          },
        },
      ],
    },
  },
]);
