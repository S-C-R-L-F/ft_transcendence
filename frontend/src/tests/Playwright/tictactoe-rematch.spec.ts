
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

test('two players can request and play a rematch', async ({ browser }) => {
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

    console.log('Both players joined the match')

    // Play a game where X wins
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

      await expect(emptyCell).toBeEnabled()
      await emptyCell.click()

      const moveResponse = await moveResponsePromise
      expect(moveResponse.ok()).toBeTruthy()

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

    // Verify the result on both screens
    await expect(
      page1.getByRole('heading', { name: 'Partie terminée' })
    ).toBeVisible()

    await expect(
      page2.getByRole('heading', { name: 'Partie terminée' })
    ).toBeVisible()

    const result1 = page1.locator('.match-result .result')
    const result2 = page2.locator('.match-result .result')

    await expect(result1).toContainText('a gagné !')
    await expect(result2).toHaveText((await result1.textContent())!.trim())

    console.log('Initial match finished:', (await result1.textContent())!.trim())

    
    // Simulate a failed rematch request for Player X
    let firstRematchRequest = true
      
    await playerX.route('**/api/parties/*/rematch/', async route => {
      if (firstRematchRequest) {
        firstRematchRequest = false
      
        await route.fulfill({
          status: 202,
          contentType: 'application/json',
          body: JSON.stringify({
            success: false,
            detail: 'Rematch rejected for test',
          }),
        })
      
        return
      }
    
      await route.continue()
    })
    
    // Player X requests a rematch (first attempt fails)
    const failedRematchPromise = playerX.waitForResponse(response =>
      response.url().includes('/rematch/') &&
      response.request().method() === 'POST'
    )
    
    await playerX.getByRole('button', {
      name: 'Demander une revanche',
    }).click()
    
    const failedRematch = await failedRematchPromise
    expect(failedRematch.status()).toBe(202)
    
    await expect(playerX.getByRole('alert')).toHaveText(
      'Rematch rejected for test',
    )
    
    // The finished match must remain visible
    await expect(
      playerX.getByRole('heading', { name: 'Partie terminée' })
    ).toBeVisible()
    
    // Player X retries the rematch
    const rematch1Promise = playerX.waitForResponse(response =>
      response.url().includes('/rematch/') &&
      response.request().method() === 'POST'
    )
    
    await playerX.getByRole('button', {
      name: 'Demander une revanche',
    }).click()
    
    const rematch1 = await rematch1Promise
    expect(rematch1.ok()).toBeTruthy()
    
    // Player O requests a rematch too
    const rematch2Promise = playerO.waitForResponse(response =>
      response.url().includes('/rematch/') &&
      response.request().method() === 'POST'
    )
    
    await playerO.getByRole('button', {
      name: 'Demander une revanche',
    }).click()
    
    const rematch2 = await rematch2Promise
    expect(rematch2.ok()).toBeTruthy()

    // Both players should see a fresh board
    for (const page of [page1, page2]) {
      await expect(
        page.getByRole('heading', { name: 'Partie terminée' })
      ).toBeHidden()

      for (let cell = 1; cell <= 9; cell++) {
        await expect(
          page.getByRole('button', { name: `Case ${cell}, vide` })
        ).toBeVisible()
      }
    }

    console.log('Both players entered a new game with an empty board')

    // Verify that the new game is playable
    const newTurn1 = page1.getByText('Votre tour', { exact: true })
    const newTurn2 = page2.getByText('Votre tour', { exact: true })

    await expect.poll(async () => {
      return (await newTurn1.isVisible()) !== (await newTurn2.isVisible())
    }).toBe(true)

    let rematchPlayer = page1
    let rematchObserver = page2

    if (await newTurn2.isVisible()) {
      rematchPlayer = page2
      rematchObserver = page1
    }

    const rematchMovePromise = rematchPlayer.waitForResponse(response =>
      response.url().includes('/api/sessions/') &&
      response.url().includes('/move/') &&
      response.request().method() === 'POST'
    )

    await rematchPlayer.getByRole('button', {
      name: 'Case 1, vide',
    }).click()

    const rematchMove = await rematchMovePromise
    expect(rematchMove.ok()).toBeTruthy()

    await expect(
      rematchObserver.getByRole('button', {
        name: /^Case 1, [XO]$/,
      })
    ).toBeVisible()

    console.log('Rematch is playable and the first move synchronized')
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
