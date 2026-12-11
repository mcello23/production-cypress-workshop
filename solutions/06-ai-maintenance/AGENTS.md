# Repository Instructions

## Cypress 16 Configuration Rules (`Cypress.env()` removed)

- Never call `Cypress.env()` in specs or support files.
- Public, non-sensitive config (`apiUrl`, feature flags, locale) → declare under `expose` in `cypress.config.ts` and read synchronously with `Cypress.expose('key')`.
- Sensitive runtime values (`apiSecret`, passwords, API tokens) → keep under `env` and read asynchronously inside tests with `cy.env(['key'], { log: false })`.
- Never log secret values to the Cypress Command Log or `console.log`. `{ log: false }` hides only the `cy.env()` command, so assert a boolean (`expect(secret === expected, 'label').to.equal(true)`) instead of `expect(secret).to.equal(...)`.

## Verification

Before opening a PR or marking a migration done, run:

```bash
npm run check:06
```
