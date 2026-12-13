import js from '@eslint/js';
import prettierConfig from 'eslint-config-prettier/flat';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig([
  { ignores: ['src/database.types.ts'] },
  js.configs.recommended,
  tseslint.configs.strict,
  prettierConfig,
]);
