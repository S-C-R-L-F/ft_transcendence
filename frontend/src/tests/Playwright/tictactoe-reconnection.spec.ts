
import { test, expect } from './fixtures_Log_Back'
import { handleLogin, goToTictactoe } from './helpers'

test('player can reconnect to an ongoing match', async ({ browser }) => {
  test.setTimeout(90_000)

  const email1 = process.env.E2E_USER_EMAIL
  const password1 = process.env.E2E_USER_PASSWORD
  const email2 = process.env.E2E_USER2_EMAIL
  const password2 = process.env.E2E_USER2_PASSWORD

  if (!email1 || !password1 || !email2 || !password2) {
    throw new Error('Both test accounts must be configured')
  }

  let context1 = await browser.newContext()
  const context2 = await browser.newContext()

  let page1 = await context1.newPage()
  const page2 = await context2.newPage()

  try {
    // Log in both players
    await handleLogin(page1, email1, password1)
    await handleLogin(page2, email2, password2)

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
    context1 = await browser.newContext()
    page1 = await context1.newPage()

    await handleLogin(page1, email1, password1)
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
