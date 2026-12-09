import { test, expect } from './fixtures_Log_Back'
import { handleLogin, goToTictactoe } from './helpers'

const userName = 'hello66'
const userMail = 'Hello66@yahoo.fr'
const userPassword = 'aaaaaaA0&'



test('authenticated user can access the Tic-Tac-Toe lobby', async ({ page }) => {
  await handleLogin(page, userMail, userPassword)
  await goToTictactoe(page)

  await expect(
    page.getByRole('heading', { name: 'TIC TAC TOE' })
  ).toBeVisible()

  await expect(
    page.getByRole('button', { name: 'Trouver une partie' })
  ).toBeVisible()
})