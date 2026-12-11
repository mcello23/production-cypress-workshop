describe('Lab 06 — Cypress 16 env migration', () => {
  it('reads public config via Cypress.expose() and secrets via cy.env()', () => {
    const apiUrl = Cypress.expose('apiUrl') as string;
    expect(apiUrl).to.equal(`${Cypress.config('baseUrl')}/api`);

    cy.request(`${apiUrl}/health`).then((res) => {
      expect(res.status).to.equal(200);
      expect(res.body.ok).to.equal(true);
    });

    cy.env<{ apiSecret: string }>(['apiSecret'], { log: false }).then(({ apiSecret }) => {
      expect(apiSecret === 'workshop-runtime-secret', 'apiSecret matches the runtime secret').to.equal(true);
    });
  });
});
