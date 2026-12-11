describe('Lab 05 — Invoices data integrity', () => {
  it('shows the invoices table', () => {
    cy.visit('/invoices');

    // BROKEN (weak smoke test): passes green even if customer names, totals,
    // and due dates are completely scrambled by e2e-mutants.
    cy.get('[data-testid="account-name"]').should('be.visible');
    cy.get('[data-testid="invoice-row"]').should('have.length.greaterThan', 0);
  });
});
