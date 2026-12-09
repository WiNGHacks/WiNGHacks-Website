import react from 'eslint-plugin-react';
import a11y from 'eslint-plugin-jsx-a11y';
import globals from 'globals';
import hooks from 'eslint-plugin-react-hooks';

export default [{
  files: ['src/**/*.{js,jsx}'],
  languageOptions: {
    ecmaVersion: 'latest', sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
    globals: { ...globals.browser, ...globals.node, ...globals.jest },
  },
  plugins: { react, 'jsx-a11y': a11y, 'react-hooks': hooks },
  settings: { react: { version: 'detect' } },
  rules: {
    'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    'no-empty-pattern': 'error',
    'react-hooks/rules-of-hooks': 'error',
    'react-hooks/exhaustive-deps': 'error',
    'react/jsx-uses-react': 'error',
    'react/jsx-uses-vars': 'error',
    'react/jsx-no-target-blank': 'error',
    'jsx-a11y/iframe-has-title': 'error',
    'jsx-a11y/aria-unsupported-elements': 'error',
  },
}];
