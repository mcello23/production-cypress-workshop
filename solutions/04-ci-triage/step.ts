import type { StepPhase } from 'cypress-neo-reporter/support';

export function withStep<Args extends unknown[], Result>(
  label: string,
  phase: StepPhase,
  fn: (...args: Args) => Result
): (...args: Args) => Result {
  return (...args: Args): Result => {
    cy.step(label, phase);
    return fn(...args);
  };
}
