
import { test, expect } from './fixtures_Log_Back'
import { handleLogin, goToTictactoe } from './helpers'

test('two players can join the same game and synchronize a move', async ({ browser }) => {
  test.setTimeout(60_000)

  const email1 = process.env.E2E_USER_EMAIL
  const password1 = process.env.E2E_USER_PASSWORD
  const email2 = process.env.E2E_USER2_EMAIL
  const password2 = process.env.E2E_USER2_PASSWORD

  if (!email1 || !password1 || !email2 || !password2) {
    throw new Error('Both test accounts must be configured')
  }

  const context1 = await browser.newContext()
  const context2 = await browser.newContext()

  const page1 = await context1.newPage()
  const page2 = await context2.newPage()

  try {
    // Log in both players independently
    await handleLogin(page1, email1, password1)
    await handleLogin(page2, email2, password2)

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
