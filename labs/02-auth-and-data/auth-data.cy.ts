function loginWithSession() {
  cy.session(
    'workshop-user',
    () => {
      cy.request('POST', '/api/auth/login', {
        email: 'qa@workshop.local',
        password: 'workshop-pass',
      }).its('status').should('eq', 200);
    },
    {
      // BROKEN: relative SPA path resolves to index.html with 200 OK even after session expiry.
      validate() {
        cy.request('/connect/userinfo').its('status').should('eq', 200);
      },
    }
  );
}

describe('Lab 02 — Honest auth & rerunnable data', () => {
  beforeEach(() => {
    loginWithSession();
  });

  it('creates an order and leaves it behind (breaks on rerun)', () => {
    cy.visit('/orders');
    cy.get('[data-testid="order-name"]').type('Smoke Order');
    cy.intercept('POST', '/api/orders').as('createOrder');
    cy.get('[data-testid="create-order"]').click();
    cy.wait('@createOrder').its('response.statusCode').should('eq', 201);
    cy.get('[data-testid="orders-list"]').should('contain', 'Smoke Order');
  });

  it('recovers cleanly when the server expired the cached session', () => {
    cy.request('POST', '/api/auth/expire');
    loginWithSession();
    cy.visit('/orders');
    cy.get('[data-testid="user-greeting"]').should('contain', 'Ana Silva');
    cy.get('[data-testid="orders-list"]').should('be.visible');
  });
});
