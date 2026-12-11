import { withStep } from './step';

class InvoicesPage {
  open = withStep('Open invoices dashboard', 'VISIT', () => {
    cy.visit('/invoices');
  });

  verifyAccount = withStep('Verify account header', 'CHECK', (account: string) => {
    cy.get('[data-testid="account-name"]').should('have.text', account);
  });

  expectInvoiceRows = withStep('Verify invoices table rendered rows', 'CHECK', (count: number) => {
    cy.get('[data-testid="invoice-row"]').should('have.length', count);
  });
}

describe('Lab 04 — CI Triage @smoke', () => {
  it('renders the invoices summary with readable business steps', () => {
    // BROKEN: missing cy.businessGoal(...) and withStep() does not call cy.step().
    const invoices = new InvoicesPage();
    invoices.open();
    invoices.verifyAccount('Acme Logistics');
    invoices.expectInvoiceRows(2);
  });
});
