
import { test, expect } from './fixtures_Log_Back'
import {
  handleLogin,
  goToTictactoe,
} from './helpers'
import type { Page } from '@playwright/test'

const userName = 'hello66'
const userMail = 'Hello66@yahoo.fr'

const otherUserName = 'hello'
const otherMail = 'hello@yahoo.fr'

const userPassword = 'aaaaaaA0&'


async function installMockGameApi(
  page: Page,
  scenario: 'move' | 'leave' | 'wrong-turn' | 'occupied-cell',
): Promise<void> {
  await page.evaluate((failureScenario) => {
    const originalFetch = window.fetch.bind(window)

    const party = {
      id: 999,
      player_1: {
        id: 2,
        username: 'hello66',
        avatar: null,
      },
      player_2: {
        id: 1,
        username: 'hello',
        avatar: null,
      },
      status: 'PLAYING',
      session: {
        id: 100,
        status: 'RUNNING',
        board: failureScenario === 'occupied-cell'
          ? 'X........'
          : '.........',
        current_turn: failureScenario === 'wrong-turn' ? 'O' : 'X',
        x_player_slot: 1,
        winner_slot: null,
        result: '',
      },
      created_at: '2026-01-01T00:00:00Z',
      player_1_wants_rematch: false,
      player_2_wants_rematch: false,
    }

    let failurePending = true

    function jsonResponse(data: unknown, status = 200) {
      return new Response(JSON.stringify(data), {
        status,
        headers: {
          'Content-Type': 'application/json',
        },
      })
    }

    window.fetch = async (input, init = {}) => {
      const url = input instanceof Request
        ? input.url
        : String(input)

      const method = (
        init.method ??
        (input instanceof Request ? input.method : 'GET')
      ).toUpperCase()

      if (url.includes('/api/me/') && method === 'GET') {
        return jsonResponse({
          success: true,
          user: {
            id: 2,
            username: 'hello66',
            avatar: null,
            date_joined: '2026-01-01T00:00:00Z',
            email: 'Hello66@yahoo.fr',
          },
        })
      }

      if (url.includes('/api/matchmaking/join/') && method === 'POST') {
        return jsonResponse(party)
      }

      if (url.includes('/api/parties/999/heartbeat/') && method === 'POST') {
        return new Response(null, { status: 204 })
      }

      if (url.includes('/api/parties/999/') && method === 'GET') {
        return jsonResponse(party)
      }

      if (
        failureScenario === 'move' &&
        url.includes('/api/sessions/100/move/') &&
        method === 'POST'
      ) {
        if (failurePending) {
          failurePending = false

          return jsonResponse({
            success: false,
            detail: 'Move rejected for test',
          }, 202)
        }

        party.session.board = 'X........'
        party.session.current_turn = 'O'

        return jsonResponse(party)
      }

      if (
        failureScenario === 'leave' &&
        url.includes('/api/parties/999/leave/') &&
        method === 'POST'
      ) {
        if (failurePending) {
          failurePending = false

          return jsonResponse({
            success: false,
            detail: 'Leave rejected for test',
          }, 202)
        }

        party.status = 'CLOSED'

        return jsonResponse(party)
      }

      return originalFetch(input, init)
    }
  }, scenario)
}


test('two players can join the same game and synchronize a move', async ({ browser }) => {
  test.setTimeout(60_000)

  const context1 = await browser.newContext({
    baseURL: 'https://localhost:8443',
    ignoreHTTPSErrors: true,
  })

  const context2 = await browser.newContext({
    baseURL: 'https://localhost:8443',
    ignoreHTTPSErrors: true,
  })

  const page1 = await context1.newPage()
  const page2 = await context2.newPage()

  try {
    // Log in both players independently
    await handleLogin(page1, userMail, userPassword)
    await handleLogin(page2, otherMail, userPassword)

    await goToTictactoe(page1)
    await goToTictactoe(page2)

    // Player 1 enters matchmaking
    const join1Promise = page1.waitForResponse(response =>
      response.url().includes('/api/matchmaking/join/') &&
      response.request().method() === 'POST'
    )

    await page1.getByRole('button', { name: 'Trouver une partie' }).click()

    const join1 = await join1Promise
    expect(join1.ok()).toBeTruthy()

    const party1 = await join1.json() as { id: number }

    // Player 2 enters matchmaking
    const join2Promise = page2.waitForResponse(response =>
      response.url().includes('/api/matchmaking/join/') &&
      response.request().method() === 'POST'
    )

    await page2.getByRole('button', { name: 'Trouver une partie' }).click()

    const join2 = await join2Promise
    expect(join2.ok()).toBeTruthy()

    const party2 = await join2.json() as { id: number }

    expect(party2.id).toBe(party1.id)

    // Both players should reach the same game
    const board1 = page1.getByRole('group', { name: 'Grille de morpion' })
    const board2 = page2.getByRole('group', { name: 'Grille de morpion' })

    await expect(board1).toBeVisible()
    await expect(board2).toBeVisible()

    // Identify which player has the first turn
    const turn1 = page1.getByText('Votre tour', { exact: true })
    const turn2 = page2.getByText('Votre tour', { exact: true })

    await expect.poll(async () => {
      return await turn1.isVisible() || await turn2.isVisible()
    }).toBe(true)

    let mover = page1
    let observer = page2

    if (await turn2.isVisible()) {
      mover = page2
      observer = page1
    }

    // Play the first move
    const moveResponsePromise = mover.waitForResponse(response =>
      response.url().includes('/api/sessions/') &&
      response.url().includes('/move/') &&
      response.request().method() === 'POST'
    )

    await mover.getByRole('button', { name: 'Case 1, vide' }).click()

    const moveResponse = await moveResponsePromise
    expect(moveResponse.ok()).toBeTruthy()

    // Verify that the move appears on both boards
    const movedCell = mover.getByRole('button', {
      name: /^Case 1, [XO]$/,
    })

    await expect(movedCell).toBeVisible()

    const cellLabel = await movedCell.getAttribute('aria-label')

    const observedCell = observer.getByRole('button', {
      name: cellLabel!,
    })

    await expect(observedCell).toBeVisible()

  } finally {
    // Leave the game if the players are still playing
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


test('player can retry a move after the request fails', async ({ page }) => {
  await handleLogin(page, userMail, userPassword)
  await goToTictactoe(page)

  await installMockGameApi(page, 'move')

  await page.getByRole('button', {
    name: 'Trouver une partie',
  }).click()

  const board = page.getByRole('group', {
    name: 'Grille de morpion',
  })

  await expect(board).toBeVisible()

  const firstCell = page.getByRole('button', {
    name: 'Case 1, vide',
  })

  // First move is rejected
  await firstCell.click()

  await expect(page.getByRole('alert')).toHaveText(
    'Move rejected for test',
  )

  // The rejected move must not change the board
  await expect(firstCell).toBeVisible()
  await expect(firstCell).toBeEnabled()

  // Retry the same move
  await firstCell.click()

  // The move now succeeds
  await expect(
    page.getByRole('button', {
      name: 'Case 1, X',
    }),
  ).toBeVisible()

  // The error message disappears
  await expect(page.getByRole('alert')).toHaveCount(0)
})


test('player can retry leaving the party after a failure', async ({ page }) => {
  await handleLogin(page, userMail, userPassword)
  await goToTictactoe(page)

  await installMockGameApi(page, 'leave')

  await page.getByRole('button', {
    name: 'Trouver une partie',
  }).click()

  const board = page.getByRole('group', {
    name: 'Grille de morpion',
  })

  await expect(board).toBeVisible()

  const quitButton = page.getByRole('button', {
    name: 'Quitter la partie',
  })

  // First leave request is rejected
  await quitButton.click()

  await expect(page.getByRole('alert')).toHaveText(
    'Leave rejected for test',
  )

  // The player must remain in the game
  await expect(board).toBeVisible()
  await expect(quitButton).toBeVisible()

  // Retry leaving the party
  await quitButton.click()

  // The player successfully returns to the lobby
  await expect(
    page.getByRole('heading', {
      name: 'TIC TAC TOE',
    }),
  ).toBeVisible()

  await expect(
    page.getByRole('button', {
      name: 'Trouver une partie',
    }),
  ).toBeVisible()
})

test('player cannot play when it is not their turn', async ({ page }) => {
  await handleLogin(page, userMail, userPassword)
  await goToTictactoe(page)

  await installMockGameApi(page, 'wrong-turn')

  await page.getByRole('button', {
    name: 'Trouver une partie',
  }).click()

  const board = page.getByRole('group', {
    name: 'Grille de morpion',
  })

  await expect(board).toBeVisible()

  await expect(
    page.getByText("Au tour de l'adversaire"),
  ).toBeVisible()

  for (let cell = 1; cell <= 9; cell++) {
    await expect(
      page.getByRole('button', {
        name: `Case ${cell}, vide`,
      }),
    ).toBeDisabled()
  }
})

test('player cannot play an occupied cell', async ({ page }) => {
  await handleLogin(page, userMail, userPassword)
  await goToTictactoe(page)

  await installMockGameApi(page, 'occupied-cell')

  await page.getByRole('button', {
    name: 'Trouver une partie',
  }).click()

  const board = page.getByRole('group', {
    name: 'Grille de morpion',
  })

  await expect(board).toBeVisible()

  // The occupied cell must remain disabled
  const occupiedCell = page.getByRole('button', {
    name: 'Case 1, X',
  })

  await expect(occupiedCell).toBeVisible()
  await expect(occupiedCell).toBeDisabled()

  // The other empty cells should remain playable
  for (let cell = 2; cell <= 9; cell++) {
    await expect(
      page.getByRole('button', {
        name: `Case ${cell}, vide`,
      }),
    ).toBeEnabled()
  }
})