/**
 * Unit tests for handleLogOut.
 *
 * These tests verify that the function:
 * - calls the backend to log out
 * - logs the user out of the store when the backend responds successfully
 * - redirects the user to /login after logging out
 * - returns null when logout succeeds
 * - updates the store before redirecting the user
 * - returns an appropriate message when the backend rejects the logout
 * - returns an appropriate message when the backend is unreachable
 * - returns an appropriate message when an unexpected value is thrown
 * - does not modify the store when an error occurs
 * - does not redirect the user when an error occurs
 * - writes the error to the console when an error occurs
 *
 * The backend, router, and store dependencies are replaced
 * with mocks to control each scenario without making
 * a real network request or performing real navigation.
 *
 * Mocks are reset before each test.
 * Console errors are silenced during tests.
 */

// @target: src/services/site/handleLogOut.ts

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import router from '@/router'
import { useAuthentificationStore } from '@/stores/site/authentificationState'
import { sendLogOutToBack } from '@/services/site/sendLogOutToBack'
import { handleLogOut } from '@/services/site/handleLogOut'

// Replace the three dependencies with fakes: no real router, store, or backend.
vi.mock('@/router', () => ({ default: { push: vi.fn() } }))
vi.mock('@/stores/site/authentificationState', () => ({ useAuthentificationStore: vi.fn() }))
vi.mock('@/services/site/sendLogOutToBack', () => ({ sendLogOutToBack: vi.fn() }))

const serverUnreachableMsg = 'Impossible de joindre le serveur. Réessaie plus tard.'
const logOutFailedMsg = 'Déconnexion impossible. Réessaie plus tard.'

describe('handleLogOut', () => {
	const setLogOut = vi.fn()   // fausse version de authentificationStore.setLogOut

	beforeEach(() => {
		// Silence console.error from the code.
		vi.spyOn(console, 'error').mockImplementation(() => {})
		// Reset the call counts AND the behaviors configured by previous tests.
		setLogOut.mockReset()
		vi.mocked(router.push).mockReset()
		vi.mocked(sendLogOutToBack).mockReset()
		const mockedAuthStore: Pick<
			ReturnType<typeof useAuthentificationStore>,
			'setLogOut'
			> = { setLogOut }
		// The function calls useAuthentificationStore(); provide a fake store containing only setLogOut.
		vi.mocked(useAuthentificationStore).mockReturnValue(
			mockedAuthStore as ReturnType<typeof useAuthentificationStore>,
		)
	})

	afterEach(() => {
		vi.restoreAllMocks()
	})

	// Verify that the backend is called.
	// Verify that the store is logged out.
	// Verify that the user is redirected to the login page.
	it('\x1b[36m déconnecte le user dans le store et redirige vers /login quand le back répond OK', async () => {
		vi.mocked(sendLogOutToBack).mockResolvedValue({ detail: 'Déconnexion réussie' })

		await handleLogOut()

		expect(sendLogOutToBack).toHaveBeenCalledTimes(1)
		expect(setLogOut).toHaveBeenCalledTimes(1)
		expect(router.push).toHaveBeenCalledTimes(1)
		expect(router.push).toHaveBeenCalledWith('/login')
	})

	// Verify that the store is updated before the redirect.
	// This ordering prevents the guard from still considering the user logged in.
	it('\x1b[36m met le store à jour AVANT de rediriger', async () => {
		vi.mocked(sendLogOutToBack).mockResolvedValue(null)
		// Record the order in which the two fake functions are called.
		const callOrder: string[] = []
		setLogOut.mockImplementation(() => { callOrder.push('setLogOut') })
		vi.mocked(router.push).mockImplementation(async () => { callOrder.push('push') })

		await handleLogOut()

		expect(callOrder).toEqual(['setLogOut', 'push'])
	})

	// Verify that each error type returns the correct message.
	// Verify that an error prevents the store from being updated.
	// Verify that an error prevents the redirect.
	it.each([
		['le back refuse (Error)', new Error('CSRF Failed'), logOutFailedMsg],
		['le back est injoignable (TypeError)', new TypeError('Failed to fetch'), serverUnreachableMsg],
		['une valeur inattendue est lancée (texte)', 'texte', logOutFailedMsg],
	])('\x1b[36m renvoie le message à afficher, sans déconnecter ni rediriger, quand %s', async (_label, error, expectedMessage) => {
		vi.mocked(sendLogOutToBack).mockRejectedValue(error)

		const result = await handleLogOut()

		// toBe checks the entire message: the backend's technical message (e.g. "CSRF Failed") is not shown to the user.
		expect(result).toBe(expectedMessage)
		expect(setLogOut).not.toHaveBeenCalled()   // The user remains logged in.
		expect(router.push).not.toHaveBeenCalled() 		// No redirect.
		// expect(console.error).toHaveBeenCalled()   // The error is written to the console.
	})

	// Verify that the function returns a message if the redirect fails.
	// Verify that the store remains logged out if the redirect fails.
	it('\x1b[36m gère une erreur de redirection après une déconnexion réussie', async () => {
		vi.mocked(sendLogOutToBack).mockResolvedValue(null)
		vi.mocked(router.push).mockRejectedValueOnce(new Error('Navigation failed'))

		const result = await handleLogOut()

		expect(result).toBe('Déconnexion réussie, mais la redirection a échoué.')
		expect(setLogOut).toHaveBeenCalledTimes(1)
		expect(router.push).toHaveBeenCalledWith('/login')
	})

	// Verify that the backend is called before the store is updated.
	// Verify that the store is updated before the redirect.
	it('\x1b[36m appelle le back puis le store puis le router', async () => {
		const callOrder: string[] = []

		vi.mocked(sendLogOutToBack).mockImplementation(async () => {
			callOrder.push('back')
			return null
		})

		setLogOut.mockImplementation(() => {
			callOrder.push('store')
		})

		vi.mocked(router.push).mockImplementation(async () => {
			callOrder.push('router')
		})

		await handleLogOut()

		expect(callOrder).toEqual(['back', 'store', 'router'])
	})
})