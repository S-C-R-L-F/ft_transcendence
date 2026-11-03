// fixtures_Log_Back
// print les retours du backend dans la console lors des tests Playwright
// page n’existe pas encore dans les fichiers tests. 
// playwright.config.ts configure les tests 
// la fixture est créée au moment où chaque test reçoit son objet page.

import {
  test as base,
  expect,
  type Page,
} from '@playwright/test';

export const test = base.extend({
  page: async ({ page }, use) => {
    page.on('response', async response => {
      if (
        response.url().includes('/api/register/') ||
        response.url().includes('/api/login/')
      ) {
        console.log(
          'BACKEND',
          response.request().method(),
          response.status(),
          response.url(),
          await response.text()
        );
      }
    });

    await use(page);
  },
});

export { expect };