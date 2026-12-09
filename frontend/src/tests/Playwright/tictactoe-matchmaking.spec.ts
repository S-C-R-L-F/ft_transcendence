
import { test, expect } from './fixtures_Log_Back'
import {
  handleLogin,
  goToTictactoe,
} from './helpers'

const userName = 'hello66'
const userMail = 'Hello66@yahoo.fr'
const userPassword = 'aaaaaaA0&'

test('user can join and cancel matchmaking', async ({ page }) => {
  await handleLogin(page, userMail, userPassword)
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

test('user returns to the lobby when matchmaking fails', async ({ page }) => {
  await handleLogin(page, userMail, userPassword)
  await goToTictactoe(page)

  // Mock the current user response
  await page.route('**/api/me/', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        user: {
          id: 2,
          username: userName,
          avatar: null,
          date_joined: '2026-01-01T00:00:00Z',
          email: userMail,
        },
      }),
    })
  })

  // Simulate a matchmaking server error
  await page.route('**/api/matchmaking/join/', async route => {
        await route.fulfill({
      status: 202,
      contentType: 'application/json',
      body: JSON.stringify({
        success: false,
        detail: 'Simulated matchmaking failure',
      }),
    })
  })

  await page.getByRole('button', { name: 'Trouver une partie' }).click()

  // Verify the error is displayed
  await expect(page.getByRole('alert')).toBeVisible()

  // Verify the user returns to the lobby
  await expect(
    page.getByRole('heading', { name: 'TIC TAC TOE' })
  ).toBeVisible()

  await expect(
    page.getByRole('button', { name: 'Trouver une partie' })
  ).toBeVisible()
})

test('user can retry cancellation after a failure', async ({ page }) => {
  await handleLogin(page, userMail, userPassword)
  await goToTictactoe(page)

  const mockParty = {
    id: 999,
    player_1: {
      id: 2,
      username: userName,
      avatar: null,
    },
    player_2: null,
    status: 'WAITING',
    session: null,
    created_at: '2026-01-01T00:00:00Z',
    player_1_wants_rematch: false,
    player_2_wants_rematch: false,
  }

  // Mock the current user response
  await page.route('**/api/me/', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        user: {
          id: 2,
          username: userName,
          avatar: null,
          date_joined: '2026-01-01T00:00:00Z',
          email: userMail,
        },
      }),
    })
  })

  // Mock matchmaking without creating a real party
  await page.route('**/api/matchmaking/join/', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(mockParty),
    })
  })

  // Mock party polling and heartbeat requests
  let partyPollCount = 0

  await page.route('**/api/parties/**', async route => {
    const request = route.request()

    if (request.method() === 'GET') {
      partyPollCount++

      // Return the party only for the initial poll.
      if (partyPollCount === 1) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(mockParty),
        })
        return
      }

      // Simulate a temporary polling error to avoid repeated party updates.
      await route.fulfill({
        status: 202,
        contentType: 'application/json',
        body: JSON.stringify({
          success: false,
          detail: 'Simulated polling failure',
        }),
      })
      return
    }

  // Heartbeat requests do not reach the backend.
  await route.fulfill({ status: 204 })
  })

  let shouldFailCancellation = true

  // Simulate one failed cancellation followed by a successful retry
  await page.route('**/api/matchmaking/*/cancel/', async route => {
    if (shouldFailCancellation) {
      shouldFailCancellation = false

      await route.fulfill({
        status: 202,
        contentType: 'application/json',
        body: JSON.stringify({
          success: false,
          detail: 'Simulated cancellation failure',
        }),
      })
      return
    }

    await route.fulfill({ status: 204 })
  })
   // Wait for the first successful party poll: proves the party is stored
  // in the component and polling is running before we try to cancel
  const firstPollPromise = page.waitForResponse(response =>
    response.url().includes('/api/parties/999/') &&
    response.request().method() === 'GET' &&
    response.status() === 200
  ) 
  await page.getByRole('button', { name: 'Trouver une partie' }).click()

  // Verify the mocked waiting screen
  await expect(
    page.getByRole('heading', { name: "Recherche d'une partie" })
  ).toBeVisible()

  // Wait until the mocked party has been retrieved
//  await expect(
//    page.getByRole('button', { name: 'Annuler la recherche' })
//  ).toBeVisible()
  await firstPollPromise

  // First cancellation attempt should fail
  await page.getByRole('button', { name: 'Annuler la recherche' }).click()

  await expect(page.getByRole('alert')).toBeVisible()

  // The user should remain in the queue
  await expect(
    page.getByRole('heading', { name: "Recherche d'une partie" })
  ).toBeVisible()

  // Retry cancellation
  await page.getByRole('button', { name: 'Annuler la recherche' }).click()

  // Verify the user returns to the lobby after the successful retry
  await expect(
    page.getByRole('heading', { name: 'TIC TAC TOE' })
  ).toBeVisible()
})

test('user retries party polling after a temporary failure', async ({ page }) => {
  await handleLogin(page, userMail, userPassword)
  await goToTictactoe(page)

  const mockParty = {
    id: 999,
    player_1: {
      id: 2,
      username: userName,
      avatar: null,
    },
    player_2: null,
    status: 'WAITING',
    session: null,
    created_at: '2026-01-01T00:00:00Z',
    player_1_wants_rematch: false,
    player_2_wants_rematch: false,
  }

  // Mock the current user response
  await page.route('**/api/me/', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        user: {
          id: 2,
          username: userName,
          avatar: null,
          date_joined: '2026-01-01T00:00:00Z',
          email: userMail,
        },
      }),
    })
  })

  // Mock matchmaking without creating a real party
  await page.route('**/api/matchmaking/join/', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(mockParty),
    })
  })

  let partyPollCount = 0

  // Simulate one failed party poll followed by a successful retry
  await page.route('**/api/parties/999/', async route => {
    partyPollCount++

    if (partyPollCount === 1) {
      await route.fulfill({
        status: 202,
        contentType: 'application/json',
        body: JSON.stringify({
          success: false,
          detail: 'Simulated polling failure',
        }),
      })
      return
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(mockParty),
    })
  })

  // Mock heartbeat requests
  await page.route('**/api/parties/999/heartbeat/', async route => {
    await route.fulfill({ status: 204 })
  })

  // Wait for the first failed polling response
  const firstPollPromise = page.waitForResponse(response =>
    response.url().includes('/api/parties/999/') &&
    response.request().method() === 'GET' &&
    response.status() === 202
  )

  // Wait for the successful retry
  const secondPollPromise = page.waitForResponse(response =>
    response.url().includes('/api/parties/999/') &&
    response.request().method() === 'GET' &&
    response.status() === 200
  )

  await page.getByRole('button', { name: 'Trouver une partie' }).click()

  // Verify the waiting screen
  await expect(
    page.getByRole('heading', { name: "Recherche d'une partie" })
  ).toBeVisible()

  // Verify the first poll fails
  const firstPollResponse = await firstPollPromise
  expect(firstPollResponse.status()).toBe(202)

  const firstPollTime = Date.now()

  // Verify polling retries after the existing backoff
  const secondPollResponse = await secondPollPromise
  const retryDelay = Date.now() - firstPollTime

  expect(secondPollResponse.status()).toBe(200)
  expect(retryDelay).toBeGreaterThanOrEqual(1800)
  expect(partyPollCount).toBe(2)

  // Verify the user remains in the matchmaking queue
  await expect(
    page.getByRole('heading', { name: "Recherche d'une partie" })
  ).toBeVisible()

  await expect(
    page.getByRole('button', { name: 'Annuler la recherche' })
  ).toBeVisible()
})
