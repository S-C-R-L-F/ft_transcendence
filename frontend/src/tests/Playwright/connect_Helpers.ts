// Lance la connexion du user hello000
// Met le site sur la page dashboard

// import { expect, type Page } from '@playwright/test'
// import { test, expect, page } from './fixtures_Log_Back';

import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';

const userName = 'hello66';
const userMail = 'Hello66@yahoo.fr';
const userPassword = 'aaaaaaA0&';

export async function handleLogin(page: Page, userName: string, userPassword: string) {
  await page.goto('/')
   const submitButton = page.locator('#submitBtnLogin');
  await submitButton.click()
  // await expect(page).toHaveURL(/login/);
// click input mail + fill mail 
  const emailInput = page.locator('#userMail');
  const passwordInput = page.locator('#userPassword');
  const submitButton2 = page.locator('#submitBtn');

  await emailInput.fill(userMail);
  await passwordInput.fill(userPassword);

// click submit button
  await submitButton2.click();
  await expect(page).toHaveURL(/dashboard/);
}

