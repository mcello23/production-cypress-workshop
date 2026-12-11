# Lab 04 — CI Triage in Seconds (`@step` + `cypress-neo-reporter`)

A bare Cypress log prints dozens of `get`, `click`, and `should` lines without saying *which business action failed*. With a tiny `withStep()` wrapper (the function form of the `@step` decorator from the article) and `cypress-neo-reporter`, every test records its business goal and phased steps (`VISIT`, `STEP`, `CHECK`) straight into a single offline HTML report.

## What is broken right now
1. `step.ts` exports a stub `withStep(label, phase, fn)` wrapper that returns `fn` without ever calling `cy.step(label, phase)`.
2. `triage.cy.ts` never declares `cy.businessGoal(...)` and skips phased step logging.

## Your task
Fix `labs/04-ci-triage/step.ts` and `labs/04-ci-triage/triage.cy.ts`:
- Make `withStep(label, phase, fn)` call `cy.step(label, phase)` before running `fn`.
- Declare `cy.businessGoal(...)` at the top of the test and drive the Invoices page through at least 3 labelled steps.
- Run `npm run check:04`, then open `cypress/reports/workshop-triage.html` in your browser to inspect the single-file report.

## Verify
```bash
npm run check:04
```

## Further reading
- [A 20-line @step decorator that makes the Cypress log readable](https://www.marcelo-costa.com/blog/cypress-step-decorator)
- [Reading a 4-hour suite: environment down vs. test bug](https://www.marcelo-costa.com/blog/reading-a-four-hour-suite)
- [Cypress Neo Reporter](https://www.npmjs.com/package/cypress-neo-reporter)
