// Lance la connexion du user hello67
// Met le site sur la page dashboard
import { expect, type Page } from '@playwright/test'

const userName = 'hello67';
const userPassword = 'aaaaaaA0&';

export async function handleLogin(page: Page, userName: string, userPassword: string) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await page.getByRole('textbox', { name: 'pseudo' }).fill(userName)
  await page.getByRole('textbox', { name: 'Mot de passe' }).fill(userPassword)
  // Remplace la ligne ci-dessous par le clic de validation de ton test actuel
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page).toHaveURL(/dashboard/)
}