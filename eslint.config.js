
import js from '@eslint/js';

export default [
  {
    ignores: ['dist/**', 'node_modules/**', 'reports/**']
  },
  js.configs.recommended,
  {
    files: ['**/*.js', '**/*.mjs', '**/*.cjs'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module'
    }
  }
];

