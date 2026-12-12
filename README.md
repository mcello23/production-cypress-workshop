# Production Cypress Workshop

Six break-and-fix Cypress 16 labs built for the interactive written course **[Production Cypress 16: Taming Slow, Flaky Suites in CI](https://www.marcelo-costa.com/courses/production-cypress)**.

Want to see Cypress 16 (`cy.getByRole()`, `cy.press()`, `cypress tap`, `e2e-mutants`) and Playwright 1.66 Test Agents running side-by-side on a full-stack Real World Banking app? Check out **[e2e-realworld-cypress-playwright](https://github.com/mcello23/e2e-realworld-cypress-playwright)** and its **[live HTML reports](https://mcello23.github.io/e2e-realworld-cypress-playwright/)**.

No videos, no third-party demo sites, no external databases. Every lab runs against a tiny local Node server (`app/server.mjs`) and starts intentionally broken so you can see the real failure first, fix it, and verify the fix with a single command.

## Start in your own repo (recommended)

1. Click **Use this template → Create a new repository**. Keep it **public**: the [course page](https://www.marcelo-costa.com/courses/production-cypress) reads your lab results from GitHub's public API.
2. In your new repo, open **Code → Codespaces → Create codespace on main**. The dev container installs Node 24, Cypress 16 and its Linux libraries, so nothing gets installed on your machine.
3. Paste `your-user/your-repo` into **Your repo** on the course page.

Every push to `main` runs [`course-progress.yml`](./.github/workflows/course-progress.yml). It grades the six labs and posts one commit status per lab (`course/lab-01` … `course/lab-06`), and the course page ticks each lab module once it passes in CI.

To watch Cypress run, start `npm run app:start` in one terminal and `npm run cy:open` in another, then open the **Cypress desktop (noVNC)** port (6080) from the Ports tab.

## Prerequisites

- Node.js 22.13+ or 24 LTS (Cypress 16 does not support Node 20, 23 or 25)
- Git

## Quickstart

```bash
git clone https://github.com/mcello23/production-cypress-workshop.git
cd production-cypress-workshop
npm install
npx cypress install
```

Run Lab 01 right away to watch it fail on purpose:

```bash
npm run check:01
```

## The 6 Labs

| # | Lab | What starts broken | Verify | Companion reading |
| --- | --- | --- | --- | --- |
| 01 | [Repo Guardrails](./labs/01-guardrails/README.md) | Circular import between page objects, stray `it.only`, hardcoded secret fingerprint | `npm run check:01` | [Circular Dependencies](https://www.marcelo-costa.com/blog/typescript-circular-dependencies-test-repo) · [dpdm](https://www.marcelo-costa.com/blog/dpdm-import-cycles-cypress) |
| 02 | [Honest Auth & Deterministic Data](./labs/02-auth-and-data/README.md) | `cy.session()` false-green `validate` hitting an SPA HTML route + colliding order name on rerun | `npm run check:02` | [Restored Session Lying](https://www.marcelo-costa.com/blog/restored-cypress-session-was-lying) · [API Setup](https://www.marcelo-costa.com/blog/cypress-api-setup-ui-test) · [Faker Prefix Cleanup](https://www.marcelo-costa.com/blog/cypress-faker-prefix-cleanup) |
| 03 | [Killing Flakes Without Fixed Waits](./labs/03-flakes-and-waits/README.md) | `cy.wait(1500)` failing the ESLint guardrail, `cy.intercept()` registered after the click, portalled overlay swallowing clicks | `npm run check:03` | [No Request Ever Occurred](https://www.marcelo-costa.com/blog/no-request-ever-occurred) · [ESLint Suppressions](https://www.marcelo-costa.com/blog/eslint-suppressions-fixed-waits) · [Overlays](https://www.marcelo-costa.com/blog/overlays-that-ignore-your-clicks) |
| 04 | [CI Triage in Seconds](./labs/04-ci-triage/README.md) | Raw steps with zero telemetry (`cy.step()` / `cy.businessGoal()`) in the `cypress-neo-reporter` HTML + JSON report | `npm run check:04` | [`@step` Decorator](https://www.marcelo-costa.com/blog/cypress-step-decorator) · [Retry Attempt-1 Error](https://www.marcelo-costa.com/blog/cypress-retries-first-attempt-error) · [Neo Reporter](https://www.marcelo-costa.com/side-projects#neoreporter) |
| 05 | [Proving Green Tests Bite](./labs/05-mutation-gates/README.md) | Green smoke test that checks `be.visible` and scores 0% in `e2e-mutants` (`--min-score 0.5`) | `npm run check:05` | [e2e-mutants](https://www.marcelo-costa.com/side-projects#e2emutants) · [Stryker Pipeline](https://www.marcelo-costa.com/test-results#tr-mutation) |
| 06 | [Guardrailed AI Maintenance](./labs/06-ai-maintenance/README.md) | Vague `AGENTS.md`, un-triggerable `SKILL.md` description, removed `Cypress.env()` calls failing in Cypress 16 | `npm run check:06` | [AGENTS.md vs Skills](https://www.marcelo-costa.com/blog/agents-md-claude-md-skills) · [Reusable Skills](https://www.marcelo-costa.com/blog/claude-code-skill-your-team-reuses) · [Cypress 16 Migration](https://dev.to/cypress/how-i-leveraged-claude-code-skills-to-help-me-migrate-cypress-16-deprecations-in-time-37ff) |

## How the Repo Works

```text
app/server.mjs          → local zero-dep Node HTTP server (auth, orders, overlays, invoices)
labs/01..06/            → broken starting exercises (edit these)
solutions/01..06/       → verified reference fixes
scripts/check-lab.mjs   → boots app/server.mjs, runs static + Cypress + mutation checks, tears down
```

### Useful Commands

- `npm run check:01` … `npm run check:06` → check a single lab in `labs/`
- `npm run check:all` → check all 6 labs in `labs/`
- `npm run verify:solutions` → run all 6 reference fixes in `solutions/` (used by CI to keep the workshop honest)
- `npm run verify:broken` → confirm all 6 starter labs in `labs/` still fail on purpose, each for its intended reason (`cycle`, `session`, `lint`, `steps`, `score`, `static`)
- `npm run app:start` → run the local demo app manually on `http://127.0.0.1:4200` (if you want to inspect it with `npm run cy:open`)

Every check exits `0` when it passes, `1` when a lab fails, and `2` on an infrastructure error such as a busy port, a missing Cypress binary or a Cypress run that never printed its results table. Under `verify:broken`, a starter that fails for any reason other than its intended one also exits `2`.

The grader runs Cypress in Electron by default. Set `WORKSHOP_BROWSER` to use another installed browser, e.g. `WORKSHOP_BROWSER=chrome npm run check:03`. Lab 05's `e2e-mutants` run stays on Electron.

## License

MIT — see [LICENSE](./LICENSE).
