
import { test, expect } from './fixtures_Log_Back'
import {
  handleLogin,
  goToTictactoe,
} from './helpers'

const userName = 'hello66'
const userMail = 'Hello66@yahoo.fr'

const otherUserName = 'hello'
const otherMail = 'hello@yahoo.fr'

const userPassword = 'aaaaaaA0&'

test('two players can complete a game and see the same winner', async ({ browser }) => {
  test.setTimeout(90_000)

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

    // Player 2 enters matchmaking
    const join2Promise = page2.waitForResponse(response =>
      response.url().includes('/api/matchmaking/join/') &&
      response.request().method() === 'POST'
    )

    await page2.getByRole('button', { name: 'Trouver une partie' }).click()

    const join2 = await join2Promise
    expect(join2.ok()).toBeTruthy()

    // Wait for both players to reach the board
    const board1 = page1.getByRole('group', { name: 'Grille de morpion' })
    const board2 = page2.getByRole('group', { name: 'Grille de morpion' })

    await expect(board1).toBeVisible()
    await expect(board2).toBeVisible()
    console.log('Both players reached the game board')

    // Identify which browser controls X and which controls O
    const turn1 = page1.getByText('Votre tour', { exact: true })
    const turn2 = page2.getByText('Votre tour', { exact: true })

    await expect.poll(async () => {
      return (await turn1.isVisible()) !== (await turn2.isVisible())
    }).toBe(true)

    let playerX = page1
    let playerO = page2

    if (await turn2.isVisible()) {
      playerX = page2
      playerO = page1
    }

    // X wins by completing the top row
    const moves = [
      { page: playerX, cell: 1 },
      { page: playerO, cell: 4 },
      { page: playerX, cell: 2 },
      { page: playerO, cell: 5 },
      { page: playerX, cell: 3 },
    ]

    for (const move of moves) {
      const emptyCell = move.page.getByRole('button', {
        name: `Case ${move.cell}, vide`,
      })

      const moveResponsePromise = move.page.waitForResponse(response =>
        response.url().includes('/api/sessions/') &&
        response.url().includes('/move/') &&
        response.request().method() === 'POST'
      )

      await expect(emptyCell).toBeVisible()
      await expect(emptyCell).toBeEnabled()
      await emptyCell.click()

      const moveResponse = await moveResponsePromise
      expect(moveResponse.ok()).toBeTruthy()

      // Verify that both players see the move
      const markedCell = move.page.getByRole('button', {
        name: new RegExp(`^Case ${move.cell}, [XO]$`),
      })

      await expect(markedCell).toBeVisible()

      const cellLabel = await markedCell.getAttribute('aria-label')
      expect(cellLabel).not.toBeNull()

      await expect(
        page1.getByRole('button', { name: cellLabel! })
      ).toBeVisible()

      await expect(
        page2.getByRole('button', { name: cellLabel! })
      ).toBeVisible()

      // Wait until the opponent's board has synchronized
      if (move.page === playerX && move.cell !== 3) {
        await expect(
          playerO.getByText('Votre tour', { exact: true })
        ).toBeVisible()
      }

      if (move.page === playerO) {
        await expect(
          playerX.getByText('Votre tour', { exact: true })
        ).toBeVisible()
      }
    }

    // Both players should see the finished match
    await expect(
      page1.getByRole('heading', { name: 'Partie terminée' })
    ).toBeVisible()

    await expect(
      page2.getByRole('heading', { name: 'Partie terminée' })
    ).toBeVisible()

    // X should be the winner on both screens
    const result1 = page1.locator('.match-result .result')
    const result2 = page2.locator('.match-result .result')

    await expect(result1).toContainText('a gagné !')
    await expect(result2).toContainText('a gagné !')

    const winnerText = await result1.textContent()

    expect(winnerText).not.toBeNull()
    await expect(result2).toHaveText(winnerText!.trim())
    console.log('Both players see the finished match')
    console.log('Winner displayed:', winnerText!.trim())
  } finally {
    // Leave the game if either player is still in it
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


test('two players can finish a game in a draw', async ({ browser }) => {
  test.setTimeout(90_000)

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

    // Wait for both boards
    const board1 = page1.getByRole('group', { name: 'Grille de morpion' })
    const board2 = page2.getByRole('group', { name: 'Grille de morpion' })

    await expect(board1).toBeVisible()
    await expect(board2).toBeVisible()

    // Identify X and O
    const turn1 = page1.getByText('Votre tour', { exact: true })
    const turn2 = page2.getByText('Votre tour', { exact: true })

    await expect.poll(async () => {
      return (await turn1.isVisible()) !== (await turn2.isVisible())
    }).toBe(true)

    let playerX = page1
    let playerO = page2

    if (await turn2.isVisible()) {
      playerX = page2
      playerO = page1
    }

    // Play a game that ends in a draw
    const moves = [
      { page: playerX, cell: 1 },
      { page: playerO, cell: 2 },
      { page: playerX, cell: 3 },
      { page: playerO, cell: 5 },
      { page: playerX, cell: 4 },
      { page: playerO, cell: 6 },
      { page: playerX, cell: 8 },
      { page: playerO, cell: 7 },
      { page: playerX, cell: 9 },
    ]

    for (const move of moves) {
      const emptyCell = move.page.getByRole('button', {
        name: `Case ${move.cell}, vide`,
      })

      const moveResponsePromise = move.page.waitForResponse(response =>
        response.url().includes('/api/sessions/') &&
        response.url().includes('/move/') &&
        response.request().method() === 'POST'
      )

      await expect(emptyCell).toBeEnabled()
      await emptyCell.click()

      const moveResponse = await moveResponsePromise
      expect(moveResponse.ok()).toBeTruthy()

      // Verify that both players see the move
      const markedCell = move.page.getByRole('button', {
        name: new RegExp(`^Case ${move.cell}, [XO]$`),
      })

      await expect(markedCell).toBeVisible()

      const cellLabel = await markedCell.getAttribute('aria-label')
      expect(cellLabel).not.toBeNull()

      await expect(
        page1.getByRole('button', { name: cellLabel! })
      ).toBeVisible()

      await expect(
        page2.getByRole('button', { name: cellLabel! })
      ).toBeVisible()
    }

    // Both players should see the draw
    for (const page of [page1, page2]) {
      await expect(
        page.getByRole('heading', { name: 'Partie terminée' })
      ).toBeVisible()

      await expect(
        page.locator('.match-result .result')
      ).toHaveText('Match nul !')
    }

    const result1 = page1.locator('.match-result .result')
    const result2 = page2.locator('.match-result .result')

    await expect(result2).toHaveText((await result1.textContent())!.trim())

    console.log('Both players see the draw result')
  } finally {
    // Leave the game if either player is still in it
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
