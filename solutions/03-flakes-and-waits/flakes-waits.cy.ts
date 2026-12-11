describe('Lab 03 — Intercept order, fixed waits & portalled overlays', () => {
  beforeEach(() => {
    cy.request('POST', '/api/auth/login', {
      email: 'qa@workshop.local',
      password: 'workshop-pass',
    });
  });

  it('refreshes orders and approves after clearing the portalled overlay', () => {
    cy.visit('/orders?overlay=1');

    // Dismiss the portalled overlay instead of forcing clicks behind it.
    cy.get('[data-testid="promo-overlay"]').should('be.visible');
    cy.get('[data-testid="dismiss-overlay"]').click();
    cy.get('[data-testid="promo-overlay"]').should('not.exist');

    // Register the intercept BEFORE triggering the action.
    cy.intercept('GET', '/api/orders').as('getOrders');
    cy.get('[data-testid="refresh-orders"]').click();
    cy.wait('@getOrders').its('response.statusCode').should('eq', 200);

    cy.intercept('POST', '/api/orders/*/approve').as('approveOrder');
    cy.get('[data-testid="approve-btn"]').first().click();
    cy.wait('@approveOrder').its('response.statusCode').should('eq', 200);
    cy.get('[data-testid="order-row-status"]').first().should('have.text', 'Approved');
  });
});
