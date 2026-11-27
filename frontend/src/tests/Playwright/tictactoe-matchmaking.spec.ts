
import { test, expect } from './fixtures_Log_Back'
import { handleLogin, goToTictactoe } from './helpers'

test('user can join and cancel matchmaking', async ({ page }) => {
  const email = process.env.E2E_USER_EMAIL
  const password = process.env.E2E_USER_PASSWORD

  if (!email || !password) {
    throw new Error('E2E_USER_EMAIL and E2E_USER_PASSWORD must be defined')
  }

  await handleLogin(page, email, password)
  await goToTictactoe(page)

  // Wait for the matchmaking request
  const joinResponsePromise = page.waitForResponse(response =>
    response.url().includes('/api/matchmaking/join/') &&
    response.request().method() === 'POST'
  )

  await page.getByRole('button', { name: 'Trouver une partie' }).click()

  // Verify the waiting screen
  await expect(
    page.getByRole('heading', { name: "Recherche d'une partie" })
  ).toBeVisible()

  const joinResponse = await joinResponsePromise
  expect(joinResponse.ok()).toBeTruthy()

  // Wait until the party has been retrieved
  const partyResponse = await page.waitForResponse(response =>
    response.url().includes('/api/parties/') &&
    response.request().method() === 'GET'
  )

  expect(partyResponse.ok()).toBeTruthy()

  // Wait for the cancellation request
  const cancelResponsePromise = page.waitForResponse(response =>
    response.url().includes('/api/matchmaking/') &&
    response.url().includes('/cancel/') &&
    response.request().method() === 'DELETE'
  )

  await page.getByRole('button', { name: 'Annuler la recherche' }).click()

  const cancelResponse = await cancelResponsePromise
  expect(cancelResponse.ok()).toBeTruthy()

  // Verify we're back in the lobby
  await expect(
    page.getByRole('heading', { name: 'TIC TAC TOE' })
  ).toBeVisible()
})
