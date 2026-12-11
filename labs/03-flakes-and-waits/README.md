# Lab 03 — Killing Flakes Without Fixed Waits

Three real causes of flaky specs:
1. Calling `cy.intercept(...).as('alias')` **after** triggering the action that fires the request → `No request ever occurred`.
2. Spraying `cy.wait(1500)` to paper over timing — which ESLint should block on new code.
3. Clicking a button covered by a portalled overlay (`[data-testid="promo-overlay"]`) without dismissing it first, or forcing the click through it with `{ force: true }`.

## Your task
Fix `labs/03-flakes-and-waits/flakes-waits.cy.ts`:
- Register `cy.intercept('GET', '/api/orders').as('getOrders')` **before** clicking `[data-testid="refresh-orders"]`.
- Remove every fixed `cy.wait(<ms>)` so the ESLint fixed-wait guardrail passes. The rule only accepts `cy.wait('@alias')` or an array of aliases, so casts such as `cy.wait(1500 as number)`, variables and arithmetic are rejected too.
- Dismiss `[data-testid="promo-overlay"]` via `[data-testid="dismiss-overlay"]`, confirm it is gone, then click Approve and assert the updated status. The ESLint guardrail also rejects any `force` option, such as `.click({ force: true })`, and clicking through the overlay with `.trigger('click')`, `.invoke('click')` or the element's native `click()`.

## Verify
```bash
npm run check:03
```

## Further reading
- [No request ever occurred: four intercept races and how to kill them](https://www.marcelo-costa.com/blog/no-request-ever-occurred)
- [Stop new cy.wait(5000) calls without fixing the old ones first](https://www.marcelo-costa.com/blog/eslint-suppressions-fixed-waits)
- [Virtualized pickers and overlays that ignore your clicks](https://www.marcelo-costa.com/blog/overlays-that-ignore-your-clicks)
