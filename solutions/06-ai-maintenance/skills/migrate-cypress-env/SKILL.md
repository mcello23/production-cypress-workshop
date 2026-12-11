---
name: migrate-cypress-env
description: Migrate deprecated Cypress.env() calls for Cypress 16 into Cypress.expose() for public config and cy.env() for sensitive secrets. Use when upgrading to Cypress 16, fixing Cypress.env() deprecations, or classifying env keys.
---

# Migrate `Cypress.env()` for Cypress 16

## Classification Heuristic

Inspect every key currently read via `Cypress.env(...)` before editing:

- Public config (URLs, tenant slugs, feature flags, timeouts) → move to `expose` in `cypress.config.ts` → read with `Cypress.expose('key')`
- Secrets & credentials (API tokens, passwords, client secrets) → keep in `env` → read inside a test or hook with `cy.env<{ key: string }>(['key'], { log: false })`

## Migration Pattern

```ts
// BEFORE (deprecated in 15.10, removed in Cypress 16)
const apiUrl = Cypress.env('apiUrl');
const apiSecret = Cypress.env('apiSecret');

// AFTER
const apiUrl = Cypress.expose('apiUrl') as string;
cy.env<{ apiSecret: string }>(['apiSecret'], { log: false }).then(({ apiSecret }) => {
  // use apiSecret inside the Cypress command chain
});
```

## Verification

1. Confirm zero `Cypress.env(` occurrences remain in the migrated spec.
2. Confirm no assertion prints a secret value: assert `secret === expected` as a boolean, never `expect(secret).to.equal(...)`.
3. Run `npm run check:06` to execute the spec under Cypress 16.
