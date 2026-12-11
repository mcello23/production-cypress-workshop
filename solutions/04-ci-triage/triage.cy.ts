import { withStep } from './step';

class InvoicesPage {
  open = withStep('Open invoices dashboard', 'VISIT', () => {
    cy.visit('/invoices');
  });

  verifyAccount = withStep('Verify account header matches Acme Logistics', 'CHECK', (account: string) => {
    cy.get('[data-testid="account-name"]').should('have.text', account);
  });

  verifyFirstInvoice = withStep('Verify open invoice details', 'CHECK', (id: string, total: string) => {
    cy.get('[data-testid="invoice-row"]').first().within(() => {
      cy.get('[data-testid="invoice-id"]').should('have.text', id);
      cy.get('[data-testid="invoice-total"]').should('have.text', total);
    });
  });
}

describe('Lab 04 — CI Triage @smoke', () => {
  it('renders the invoices summary with readable business steps', () => {
    cy.businessGoal('Confirm billing leads see accurate invoice rows at a glance', 'Billing Lead');

    const invoices = new InvoicesPage();
    invoices.open();
    invoices.verifyAccount('Acme Logistics');
    invoices.verifyFirstInvoice('INV-2041', '$1,450.50');
  });
});
