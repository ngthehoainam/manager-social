import js from '@eslint/js';
import tseslint from 'typescript-eslint';
// Turns off stylistic rules that would fight Prettier; formatting is Prettier's job alone.
import prettier from 'eslint-config-prettier/flat';

export default tseslint.config(
  {
    ignores: [
      '.local/**',
      '**/node_modules/**',
      '**/.next/**',
      '**/.open-next/**',
      '**/.wrangler/**',
      '**/dist/**',
      '**/*-configuration.d.ts',
      '**/cloudflare-env.d.ts',
      '**/next-env.d.ts'
    ]
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.mjs'],
    languageOptions: {
      globals: {
        process: 'readonly',
        console: 'readonly',
        URL: 'readonly',
        Headers: 'readonly',
        Response: 'readonly',
        AbortController: 'readonly',
        fetch: 'readonly',
        crypto: 'readonly',
        Buffer: 'readonly',
        URLSearchParams: 'readonly'
      }
    }
  },
  {
    files: ['api/src/**/*.ts'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: { parserOptions: { project: './api/tsconfig.json', tsconfigRootDir: import.meta.dirname } },
    rules: { '@typescript-eslint/no-floating-promises': 'error' }
  },
  prettier
);
