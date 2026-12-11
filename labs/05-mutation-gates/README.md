# Lab 05 — Proving Green Tests Bite (`e2e-mutants`)

A smoke test that checks `be.visible` and `have.length.greaterThan(0)` passes 100% green even when the API returns the wrong revenue, a reversed customer name, or a shifted due date. `e2e-mutants` mutates the observed JSON fields one by one and reruns your spec to measure whether your assertions actually catch data bugs.

## What is broken right now
`labs/05-mutation-gates/invoices.cy.ts` passes a normal `cypress run`, yet scores **0%** in `e2e-mutants` because it never asserts the displayed customer names, totals, due dates, or statuses.

## Your task
Strengthen `labs/05-mutation-gates/invoices.cy.ts` so it asserts the real rendered data on `/invoices`:
- Account name (`Acme Logistics`)
- Both invoice IDs (`INV-2041`, `INV-2042`), customer names (`Carla Mendes`, `Diego Ferreira`), formatted totals (`$1,450.50`, `$890.00`), formatted due dates (`Nov 10, 2026`, `Nov 18, 2026`), and statuses (`Open`, `Paid`).

## Verify
`npm run check:05` runs `e2e-mutants` with `--min-score 0.5` and writes an interactive HTML report to `reports/e2e-mutants-lab05/e2e-mutants.html`:
```bash
npm run check:05
```

## Further reading
- [e2e-mutants on npm](https://www.npmjs.com/package/e2e-mutants)
- [e2e-mutants architecture breakdown](https://www.marcelo-costa.com/side-projects#e2emutants)
