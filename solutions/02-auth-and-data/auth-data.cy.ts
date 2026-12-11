import { faker } from '@faker-js/faker';

const PREFIX = 'e2e-lab02-';

function loginWithSession() {
  cy.session(
    'workshop-user',
    () => {
      cy.request('POST', '/api/auth/login', {
        email: 'qa@workshop.local',
        password: 'workshop-pass',
      })
        .its('status')
        .should('eq', 200);
    },
    {
      validate() {
        cy.request({ url: '/api/auth/me', failOnStatusCode: false }).then((res) => {
          expect(res.status).to.equal(200);
          expect(res.headers['content-type']).to.include('application/json');
          expect(res.body.authenticated).to.equal(true);
        });
      },
    }
  );
}

describe('Lab 02 — Honest auth & rerunnable data', () => {
  beforeEach(() => {
    loginWithSession();
    cy.request('DELETE', `/api/orders?prefix=${PREFIX}`);
  });

  after(() => {
    loginWithSession();
    cy.request('DELETE', `/api/orders?prefix=${PREFIX}`);
  });

  it('creates a uniquely named order via UI and stays rerunnable', () => {
    const orderName = `${PREFIX}${faker.commerce.productName()}-${faker.string.alphanumeric(6)}`;

    cy.visit('/orders');
    cy.get('[data-testid="order-name"]').type(orderName);
    cy.intercept('POST', '/api/orders').as('createOrder');
    cy.get('[data-testid="create-order"]').click();
    cy.wait('@createOrder').its('response.statusCode').should('eq', 201);
    cy.get('[data-testid="orders-list"]').should('contain', orderName);
  });

  it('recovers cleanly when the server expired the cached session', () => {
    cy.request('POST', '/api/auth/expire');
    loginWithSession();
    cy.visit('/orders');
    cy.get('[data-testid="user-greeting"]').should('contain', 'Ana Silva');
    cy.get('[data-testid="orders-list"]').should('be.visible');
  });
});
