import { defineConfig } from 'cypress';
import { neoReporter } from 'cypress-neo-reporter/plugin';
import { setupE2eMutants } from 'e2e-mutants';

const baseUrl = `http://127.0.0.1:${process.env.PORT || 4200}`;

export default defineConfig({
  video: false,
  screenshotOnRunFailure: false,
  defaultCommandTimeout: process.env.E2E_MUTANTS_SESSION ? 1500 : 4000,
  expose: {
    apiUrl: `${baseUrl}/api`,
  },
  env: {
    apiSecret: 'workshop-runtime-secret',
  },
  e2e: {
    baseUrl,
    specPattern: '{labs,solutions}/**/*.cy.ts',
    supportFile: 'cypress/support/e2e.ts',
    setupNodeEvents(on, config) {
      const withNeo = neoReporter(on, config, {
        projectName: 'production-cypress-workshop',
        reportName: 'workshop-triage',
        outputDir: 'cypress/reports',
        history: false,
      });
      return setupE2eMutants(on, withNeo);
    },
  },
});
