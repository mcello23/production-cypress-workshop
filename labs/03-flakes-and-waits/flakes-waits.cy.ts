describe('Lab 03 — Intercept order, fixed waits & portalled overlays', () => {
  beforeEach(() => {
    cy.request('POST', '/api/auth/login', {
      email: 'qa@workshop.local',
      password: 'workshop-pass',
    });
  });

  it('refreshes orders and approves under a portalled overlay', () => {
    cy.visit('/orders?overlay=1');

    // BROKEN #1: fixed wait (caught by ESLint guardrail)
    cy.wait(1500);

    // BROKEN #2: overlay sits on top of the page and blocks clicks
    cy.get('[data-testid="refresh-orders"]').click({ force: true });

    // BROKEN #3: intercept registered AFTER the click already fired /api/orders
    cy.intercept('GET', '/api/orders').as('getOrders');
    cy.wait('@getOrders');

    cy.get('[data-testid="approve-btn"]').first().click();
    cy.get('[data-testid="order-row-status"]').first().should('have.text', 'Approved');
  });
});
