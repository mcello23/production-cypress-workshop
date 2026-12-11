import type { StepPhase } from 'cypress-neo-reporter/support';

// BROKEN: stub helper that returns the original function without calling cy.step().
export function withStep<T extends (...args: never[]) => unknown>(
  _label: string,
  _phase: StepPhase,
  fn: T
): T {
  return fn;
}
