# Lab 02 — Honest Auth & Deterministic Data

Two classic bugs that hide until a suite scales:
1. A `cy.session()` `validate()` callback hits a relative path (`/connect/userinfo`) on an SPA. The SPA serves `index.html` with status `200`, so expired sessions restore green and fail three commands later on an unrelated page selector.
2. A spec creates a record with a static name (`Smoke Order`) and never cleans up, so run #1 passes and run #2 fails with `409 Conflict`.

## Your task
Fix `labs/02-auth-and-data/auth-data.cy.ts`:
- Point `cy.session` `validate()` at the real API credential endpoint (`/api/auth/me`) with `failOnStatusCode: false`, asserting both `status === 200` and `body.authenticated === true`.
- Generate unique order names with `@faker-js/faker` using a fixed prefix (`e2e-lab02-`), and sweep `DELETE /api/orders?prefix=e2e-lab02-` in `beforeEach` / `after` so back-to-back runs pass cleanly.

## Verify
`npm run check:02` runs the spec **twice in a row** against the same live server while expiring the session mid-spec:
```bash
npm run check:02
```

## Further reading
- [My restored Cypress session was lying to me](https://www.marcelo-costa.com/blog/restored-cypress-session-was-lying)
- [Set up through the API, test through the UI](https://www.marcelo-costa.com/blog/cypress-api-setup-ui-test)
- [Rerunnable Cypress specs with faker names and prefix cleanup](https://www.marcelo-costa.com/blog/cypress-faker-prefix-cleanup)
