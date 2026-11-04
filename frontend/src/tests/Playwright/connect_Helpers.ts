// Lance la connexion du user hello000
// Met le site sur la page dashboard

// import { expect, type Page } from '@playwright/test'
// import { test, expect, page } from './fixtures_Log_Back';

import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';

const userName = 'hello000';
const userMail = 'hello000@hello.fr';
const userPassword = 'aaaaaaA0&';

export async function handleLogin(page: Page, userName: string, userPassword: string) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page).toHaveURL(/login/);
  await expect(page.getByText('Heureux de te revoir')).toBeVisible();
  await expect(page.getByText("Connecte-toi à ton compte")).toBeVisible();
// click input mail + fill mail 
  const usernameInput = page.getByRole('textbox', { name: 'nom d\'utilisateur' });
  await usernameInput.click();
  await usernameInput.fill(userName);

  // const userMailInput = page.getByRole('textbox', { name: 'e-mail' });
  // await userMailInput.click();
  // await userMailInput.fill(userMail);

  const userPasswordInput = page.getByRole('textbox', { name: 'Mot de passe' });
  await userPasswordInput.click();
  await userPasswordInput.fill(userPassword);

// click submit button
  await page.getByRole('button', { name: 'Envoyer' }).click()
  await expect(page).toHaveURL(/dashboard/)
}

