
import { test, expect } from './fixtures_Log_Back'
import { handleLogin, goToTictactoe } from './helpers'

test('authenticated user can access the Tic-Tac-Toe lobby', async ({ page }) => {
  const email = process.env.E2E_USER_EMAIL
  const password = process.env.E2E_USER_PASSWORD

  if (!email || !password) {
    throw new Error('E2E_USER_EMAIL and E2E_USER_PASSWORD must be defined')
  }

  await handleLogin(page, email, password)
  await goToTictactoe(page)

  await expect(
    page.getByRole('heading', { name: 'TIC TAC TOE' })
  ).toBeVisible()

  await expect(
    page.getByRole('button', { name: 'Trouver une partie' })
  ).toBeVisible()
})
