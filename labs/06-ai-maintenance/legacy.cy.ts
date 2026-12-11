describe('Lab 06 — Cypress 16 env migration', () => {
  it('reads public config and runtime secrets without legacy Cypress.env()', () => {
    // BROKEN: Cypress.env() was deprecated in 15.10 and removed in Cypress 16.
    // Split public config (Cypress.expose) from sensitive runtime secrets (cy.env).
    const apiUrl = Cypress.env('apiUrl') as string;
    const apiSecret = Cypress.env('apiSecret') as string;

    expect(apiUrl).to.equal(`${Cypress.config('baseUrl')}/api`);
    expect(apiSecret === 'workshop-runtime-secret', 'apiSecret matches the runtime secret').to.equal(true);

    cy.request(`${apiUrl}/health`).then((res) => {
      expect(res.status).to.equal(200);
      expect(res.body.ok).to.equal(true);
    });
  });
});
