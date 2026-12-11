# Lab 06 — Guardrailed AI Maintenance (Cypress 16 `Cypress.env()` Migration)

AI coding agents only follow repository conventions you make explicit. A vague `AGENTS.md` ("write good tests") produces generic rewrites, and a corporate `SKILL.md` description ("handles configuration modernization") never triggers when an engineer asks to migrate `Cypress.env()` deprecations.

In Cypress 16, `Cypress.env()` is gone (deprecated in 15.10, removed in 16). Public config moves to `Cypress.expose()` (synchronous), while secrets move to `cy.env()` (asynchronous, scoped to the test).

## What is broken right now
1. `labs/06-ai-maintenance/AGENTS.md` gives generic advice, never explains the `Cypress.expose()` vs `cy.env()` boundary, and lists no verification command.
2. `labs/06-ai-maintenance/skills/migrate-cypress-env/SKILL.md` has a vague `description:` frontmatter line that agents will not match when asked to migrate `Cypress.env()`, and omits the public-vs-secret split.
3. `labs/06-ai-maintenance/legacy.cy.ts` still calls `Cypress.env('apiUrl')` and `Cypress.env('apiSecret')`, which fails both TypeScript and runtime in Cypress 16.

## Your task
1. Update `labs/06-ai-maintenance/AGENTS.md` so it states:
   - Public non-sensitive config (`apiUrl`) → `Cypress.expose()`
   - Sensitive runtime values (`apiSecret`) → `cy.env(['...'])`
   - Never call removed `Cypress.env()` in Cypress 16
   - Run `npm run check:06` after editing
2. Rewrite `labs/06-ai-maintenance/skills/migrate-cypress-env/SKILL.md` with:
   - A concrete `description:` containing phrases engineers actually type (e.g., migrating `Cypress.env()` deprecations to `Cypress.expose()` / `cy.env()`)
   - A clear classification heuristic separating public config from secrets
   - A verification step
3. Migrate `labs/06-ai-maintenance/legacy.cy.ts`:
   - Read `apiUrl` via `Cypress.expose('apiUrl')`
   - Read `apiSecret` via `cy.env<{ apiSecret: string }>(['apiSecret'], { log: false })`
   - Assert the secret without printing it: `{ log: false }` hides only the `cy.env()` command, not an `expect(apiSecret).to.equal(...)` inside `.then()`

## Verify
```bash
npm run check:06
```

## Further reading
- [AGENTS.md vs CLAUDE.md vs Skills: Where Each Rule Belongs](https://www.marcelo-costa.com/blog/agents-md-claude-md-skills)
- [How to Write a Claude Code Skill Your Team Actually Reuses](https://www.marcelo-costa.com/blog/claude-code-skill-your-team-reuses)
- [How I Leveraged Claude Code Skills to Migrate Cypress 16 Deprecations](https://dev.to/cypress/how-i-leveraged-claude-code-skills-to-help-me-migrate-cypress-16-deprecations-in-time-37ff)
- [When the Changelog Said Fixed: Debugging a Cypress 16 Windows Hang](https://www.marcelo-costa.com/blog/changelog-said-fixed-cypress-16-windows-hang)
