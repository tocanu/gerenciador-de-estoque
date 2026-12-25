import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';

const unused = ['error', { args: 'none', caughtErrors: 'none', varsIgnorePattern: '^[A-Z]' }];

export default [
  { ignores: ['dist', 'dados', 'dados-dev'] },
  js.configs.recommended,
  { rules: { 'no-unused-vars': unused, 'no-empty': ['error', { allowEmptyCatch: true }] } },
  { files: ['*.js', '*.mjs', 'tests/**'], languageOptions: { globals: globals.node } },
  { files: ['server/**/*.js'], languageOptions: { sourceType: 'commonjs', globals: globals.node } },
  {
    files: ['src/**/*.{js,jsx}'],
    languageOptions: { globals: globals.browser, parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { 'react-hooks': reactHooks },
    rules: reactHooks.configs.recommended.rules,
  },
];
