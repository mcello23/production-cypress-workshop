describe('Lab 05 — Invoices data integrity', () => {
  it('verifies every displayed invoice field from the API', () => {
    cy.visit('/invoices');

    cy.get('[data-testid="account-name"]').should('have.text', 'Acme Logistics');
    cy.get('[data-testid="invoice-row"]').should('have.length', 2);

    cy.get('[data-testid="invoice-row"]').eq(0).within(() => {
      cy.get('[data-testid="invoice-id"]').should('have.text', 'INV-2041');
      cy.get('[data-testid="invoice-customer"]').should('have.text', 'Carla Mendes');
      cy.get('[data-testid="invoice-total"]').should('have.text', '$1,450.50');
      cy.get('[data-testid="invoice-due"]').should('have.text', 'Nov 10, 2026');
      cy.get('[data-testid="invoice-status"]').should('have.text', 'Open');
    });

    cy.get('[data-testid="invoice-row"]').eq(1).within(() => {
      cy.get('[data-testid="invoice-id"]').should('have.text', 'INV-2042');
      cy.get('[data-testid="invoice-customer"]').should('have.text', 'Diego Ferreira');
      cy.get('[data-testid="invoice-total"]').should('have.text', '$890.00');
      cy.get('[data-testid="invoice-due"]').should('have.text', 'Nov 18, 2026');
      cy.get('[data-testid="invoice-status"]').should('have.text', 'Paid');
    });
  });
});
