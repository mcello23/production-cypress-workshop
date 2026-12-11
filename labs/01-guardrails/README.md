# Lab 01 — Repo Guardrails Before Test #1

A test repo fails silently long before a browser opens: circular page-object imports discard entire spec files outside any test, a stray `.only` skips the rest of the suite in CI, and a hardcoded API key leaks into git history.

## What is broken right now
1. `pages/OrdersPage.ts` and `pages/FiltersPanel.ts` form a runtime TypeScript import cycle (`FiltersPanel` reads `OrdersPage.DEFAULT_STATUS` at runtime, so `dpdm --transform` catches it).
2. `specs/checkout.spec.ts` has a stray `it.only(...)`.
3. `specs/checkout.spec.ts` embeds a hardcoded secret token matching a value-fingerprint check. The token uses a made-up `wks_live_` prefix so no real secret scanner fires; production gates fingerprint provider formats such as `sk_live_`, `ghp_` and `AKIA`.

## Your task
Fix all three issues inside `labs/01-guardrails/`:
- Break the runtime cycle: stop referencing `OrdersPage.DEFAULT_STATUS` inside `FiltersPanel.ts` (pass the default status from `OrdersPage` or a shared constant) and change `import { OrdersPage }` to `import type { OrdersPage }`.
- Remove `.only` from `specs/checkout.spec.ts`.
- Delete the hardcoded token. Real secrets are read at runtime with `cy.env([...], { log: false })` (see Lab 06), never from `process.env` inside a spec.

## Verify
`npm run check:01` typechecks the lab with `tsc`, runs `dpdm --transform`, then scans the spec for `.only` and secret fingerprints:
```bash
npm run check:01
```

## Further reading
- [The circular dependency that ate my whole spec file](https://www.marcelo-costa.com/blog/typescript-circular-dependencies-test-repo)
- [Catch import cycles before Cypress loads a single spec](https://www.marcelo-costa.com/blog/dpdm-import-cycles-cypress)
