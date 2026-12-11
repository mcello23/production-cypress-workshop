import tsParser from '@typescript-eslint/parser';

export default [
  {
    files: ['**/*.ts', '**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
    },
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "CallExpression[callee.object.name='cy'][callee.property.name='wait']:not([arguments.0.type='ArrayExpression']):not([arguments.0.value=/^@/])",
          message:
            'Avoid fixed cy.wait(ms) calls. Wait on an aliased cy.intercept() or DOM assertion instead.',
        },
        {
          selector:
            "Property[key.name='force'], Property[key.value='force'], Property[key.quasis.0.value.cooked='force']",
          message: 'Dismiss the overlay instead of forcing the click.',
        },
        {
          selector: "CallExpression[callee.property.name=/^(trigger|invoke)$/][arguments.0.value='click']",
          message: "Dismiss the overlay instead of clicking through it with .trigger('click') or .invoke('click').",
        },
        {
          selector: "CallExpression[callee.property.name='click']:not([callee.object.type='CallExpression'])",
          message: "Dismiss the overlay instead of calling the element's native click().",
        },
      ],
    },
  },
  {
    files: ['**/*.ts'],
    languageOptions: {
      parser: tsParser,
    },
  },
];
