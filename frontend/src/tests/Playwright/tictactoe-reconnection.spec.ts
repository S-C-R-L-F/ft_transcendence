
import { test, expect } from './fixtures_Log_Back'
import {
  handleLogin,
  goToTictactoe,
} from './helpers'
import type { Page } from '@playwright/test'

declare global {
  interface Window {
    __partyPollCount: number
  }
}

const userName = 'hello66'
const userMail = 'Hello66@yahoo.fr'

const otherUserName = 'hello'
const otherMail = 'hello@yahoo.fr'

const userPassword = 'aaaaaaA0&'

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

async function mockTerminalPollingFailure(
  page: Page,
  status: 401 | 403 | 404
) {
  // Simulate the API response without triggering the shared fixture.
  await page.addInitScript((failureStatus) => {
    const originalFetch = window.fetch.bind(window)

    const testWindow = window as Window & {
      __partyPollCount: number
    }

    testWindow.__partyPollCount = 0

    window.fetch = async (input, init) => {
      const requestUrl = input instanceof Request
        ? input.url
        : String(input)

      const requestMethod = init?.method ??
        (input instanceof Request ? input.method : 'GET')

      if (
        requestMethod.toUpperCase() === 'GET' &&
        requestUrl.includes('/api/parties/999/')
      ) {
        testWindow.__partyPollCount++

        return new Response(
          JSON.stringify({
            detail: 'Simulated party polling failure',
          }),
          {
            status: failureStatus,
            headers: {
              'Content-Type': 'application/json',
            },
          }
        )
      }

      return originalFetch(input, init)
    }
  }, status)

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

  // Mock heartbeat requests
  await page.route('**/api/parties/999/heartbeat/', async route => {
    await route.fulfill({ status: 204 })
  })
}

test('player can reconnect to an ongoing match', async ({ browser }) => {
  test.setTimeout(90_000)

  let context1 = await browser.newContext({
    baseURL: 'https://localhost:8443',
    ignoreHTTPSErrors: true,
  })

  const context2 = await browser.newContext({
    baseURL: 'https://localhost:8443',
    ignoreHTTPSErrors: true,
  })

  let page1 = await context1.newPage()
  const page2 = await context2.newPage()

  try {
    // Log in both players
    await handleLogin(page1, userMail, userPassword)
    await handleLogin(page2, otherMail, userPassword)

    await goToTictactoe(page1)
    await goToTictactoe(page2)

    // Player 1 joins matchmaking
    const join1Promise = page1.waitForResponse(response =>
      response.url().includes('/api/matchmaking/join/') &&
      response.request().method() === 'POST'
    )

    await page1.getByRole('button', { name: 'Trouver une partie' }).click()

    const join1 = await join1Promise
    expect(join1.ok()).toBeTruthy()

    // Player 2 joins matchmaking
    const join2Promise = page2.waitForResponse(response =>
      response.url().includes('/api/matchmaking/join/') &&
      response.request().method() === 'POST'
    )

    await page2.getByRole('button', { name: 'Trouver une partie' }).click()

    const join2 = await join2Promise
    expect(join2.ok()).toBeTruthy()

    // Save the original party and session IDs
    const initialParty = await join2.json()

    expect(initialParty.session).not.toBeNull()

    const originalPartyId = initialParty.id
    const originalSessionId = initialParty.session.id

    console.log('Both players joined the match')

    // Wait for both boards
    const board1 = page1.getByRole('group', { name: 'Grille de morpion' })
    const board2 = page2.getByRole('group', { name: 'Grille de morpion' })

    await expect(board1).toBeVisible()
    await expect(board2).toBeVisible()

    // Identify whose turn it is
    const turn1 = page1.getByText('Votre tour', { exact: true })
    const turn2 = page2.getByText('Votre tour', { exact: true })

    await expect.poll(async () => {
      return (await turn1.isVisible()) !== (await turn2.isVisible())
    }).toBe(true)

    let firstMover = page1
    let firstObserver = page2

    if (await turn2.isVisible()) {
      firstMover = page2
      firstObserver = page1
    }

    // Play one move before disconnecting
    const firstMovePromise = firstMover.waitForResponse(response =>
      response.url().includes('/api/sessions/') &&
      response.url().includes('/move/') &&
      response.request().method() === 'POST'
    )

    await firstMover.getByRole('button', {
      name: 'Case 1, vide',
    }).click()

    const firstMove = await firstMovePromise
    expect(firstMove.ok()).toBeTruthy()

    const markedCell = firstMover.getByRole('button', {
      name: /^Case 1, [XO]$/,
    })

    await expect(markedCell).toBeVisible()

    const cellLabel = await markedCell.getAttribute('aria-label')
    expect(cellLabel).not.toBeNull()

    await expect(
      firstObserver.getByRole('button', { name: cellLabel! })
    ).toBeVisible()

    // Disconnect player 1 by closing their entire browser context
    await context1.close()

    console.log('Player 1 disconnected')

    // Player 2 should remain in the ongoing match
    await page2.waitForTimeout(5000)

    await expect(board2).toBeVisible()

    await expect(
      page2.getByRole('heading', { name: 'Partie terminée' })
    ).toBeHidden()

    await expect(
      page2.getByRole('button', { name: cellLabel! })
    ).toBeVisible()

    // Reconnect player 1 using a fresh browser context
    context1 = await browser.newContext({
      baseURL: 'https://localhost:8443',
      ignoreHTTPSErrors: true,
    })

    page1 = await context1.newPage()

    await handleLogin(page1, userMail, userPassword)
    await goToTictactoe(page1)

    // Request matchmaking again
    const rejoinPromise = page1.waitForResponse(response =>
      response.url().includes('/api/matchmaking/join/') &&
      response.request().method() === 'POST'
    )

    await page1.getByRole('button', { name: 'Trouver une partie' }).click()

    const rejoinResponse = await rejoinPromise
    expect(rejoinResponse.ok()).toBeTruthy()

    const rejoinedParty = await rejoinResponse.json()

    // Verify that the backend returned the original party and session
    expect(rejoinedParty.id).toBe(originalPartyId)
    expect(rejoinedParty.session.id).toBe(originalSessionId)

    console.log('Player 1 rejoined the original party')

    // Both players should see the same ongoing match
    const reconnectedBoard = page1.getByRole('group', {
      name: 'Grille de morpion',
    })

    await expect(reconnectedBoard).toBeVisible()
    await expect(board2).toBeVisible()

    // Verify that the previous move was preserved
    await expect(
      page1.getByRole('button', { name: cellLabel! })
    ).toBeVisible()

    await expect(
      page2.getByRole('button', { name: cellLabel! })
    ).toBeVisible()

    console.log('Previous game state successfully restored')

    // Verify that the reconnected match is playable
    const newTurn1 = page1.getByText('Votre tour', { exact: true })
    const newTurn2 = page2.getByText('Votre tour', { exact: true })

    await expect.poll(async () => {
      return (await newTurn1.isVisible()) !== (await newTurn2.isVisible())
    }).toBe(true)

    let nextMover = page1
    let nextObserver = page2

    if (await newTurn2.isVisible()) {
      nextMover = page2
      nextObserver = page1
    }

    const nextMovePromise = nextMover.waitForResponse(response =>
      response.url().includes('/api/sessions/') &&
      response.url().includes('/move/') &&
      response.request().method() === 'POST'
    )

    await nextMover.getByRole('button', {
      name: 'Case 2, vide',
    }).click()

    const nextMove = await nextMovePromise
    expect(nextMove.ok()).toBeTruthy()

    await expect(
      nextObserver.getByRole('button', {
        name: /^Case 2, [XO]$/,
      })
    ).toBeVisible()

    console.log('Next move synchronized on both boards')
  } finally {
    // Leave the match if the players are still in it
    for (const page of [page1, page2]) {
      const quitButton = page.getByRole('button', {
        name: 'Quitter la partie',
      })

      if (await quitButton.isVisible().catch(() => false)) {
        await quitButton.click()
      }
    }

    await context1.close()
    await context2.close()
  }
})

for (const status of [401, 403] as const) {
  test(`party polling stops after authentication failure (${status})`, async ({ page }) => {
    await mockTerminalPollingFailure(page, status)

    await handleLogin(page, userMail, userPassword)
    await goToTictactoe(page)

    await page.getByRole('button', {
      name: 'Trouver une partie',
    }).click()

    // Wait until the failed polling request has been made
    await expect.poll(async () => {
      return page.evaluate(() =>
        (window as Window & { __partyPollCount: number }).__partyPollCount
      )
    }).toBe(1)

    // Verify that the user is returned to the lobby
    await expect(
      page.getByRole('heading', { name: 'TIC TAC TOE' })
    ).toBeVisible()

    await expect(
      page.getByRole('button', { name: 'Trouver une partie' })
    ).toBeVisible()

    // Verify that polling does not restart
    await page.waitForTimeout(2500)

    const pollCount = await page.evaluate(() =>
      (window as Window & { __partyPollCount: number }).__partyPollCount
    )

    expect(pollCount).toBe(1)
  })
}

test('party polling stops and cleans up when the party is not found', async ({ page }) => {
  await mockTerminalPollingFailure(page, 404)

  await handleLogin(page, userMail, userPassword)
  await goToTictactoe(page)

  await page.getByRole('button', {
    name: 'Trouver une partie',
  }).click()

  // Wait until the failed polling request has been made
  await expect.poll(async () => {
    return page.evaluate(() =>
      (window as Window & { __partyPollCount: number }).__partyPollCount
    )
  }).toBe(1)

  // Verify that the invalid party state is cleaned up
  await expect(
    page.getByRole('heading', { name: 'TIC TAC TOE' })
  ).toBeVisible()

  await expect(
    page.getByRole('button', { name: 'Trouver une partie' })
  ).toBeVisible()

  // Verify that polling does not restart
  await page.waitForTimeout(2500)

  const pollCount = await page.evaluate(() =>
    (window as Window & { __partyPollCount: number }).__partyPollCount
  )

  expect(pollCount).toBe(1)
})