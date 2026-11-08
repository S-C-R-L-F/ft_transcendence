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
        response.url().includes('/api/login/') ||
        response.url().includes('/api/dashboard/') ||
        response.url().includes('/api/profil/') ||
        response.url().includes('/api/tictactoe/') ||
        response.url().includes('/api/tchat/') ||
        response.url().includes('/api/privacy/') ||
        response.url().includes('/api/terms/') ||
        response.url().includes('/api/about/') ||
        response.url().includes('/api/:pathMatch(.*)*/')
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