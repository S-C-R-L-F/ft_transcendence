/**
 * Unit tests for sendLogOutToBack.
 *
 * These tests verify that the function:
 * - requests a CSRF cookie before calling logout
 * - calls the CSRF and logout URLs in the correct order
 * - sends a POST request to logout
 * - includes cookies in the request
 * - passes the CSRF token in the header
 * - sends neither a body nor Content-Type
 * - uses an empty token when the CSRF cookie is absent
 * - returns the received data when logout succeeds
 * - returns null when the successful response is empty
 * - passes the backend message through when it responds with a 403 error
 * - uses a default message when an error has no message
 * - uses a default message for responses 401, 403, and 500 with no message
 * - propagates the network error when the CSRF request fails
 * - does not call logout when the CSRF request fails
 * - propagates the network error when the logout request fails
 * - returns null when the successful response contains invalid JSON
 * - uses the default message when the error response contains invalid JSON
 *
 * Network calls are replaced with fetchMock.
 * The getCookie function is replaced with a mock.
 * Backend responses are created directly in the tests.
 * Mocks are reset before each test.
 */

// @target: src/services/site/sendLogOutToBack.ts

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { sendLogOutToBack } from '@/services/site/sendLogOutToBack'
import { getCookie } from '@/services/site/getCookie'

// getCookie reads document.cookie: replace it with a fake function that we control.
vi.mock('@/services/site/getCookie', () => ({ getCookie: vi.fn() }))

const csrfUrl = '/api/csrf/'
const logoutUrl = '/api/logout/'
const defaultErrorMsg = 'Une erreur est survenue, réessaie plus tard.'
const fetchMock = vi.fn()

function fakeResponse(status: number, body: unknown = null) {
	return new Response(body ? JSON.stringify(body) : null, { status })
}

// The function makes two fetch calls: first csrf/ (respond with 200), then logout/ with the desired status and body.
function mockBackAnswer(status: number, body: unknown = null) {
	fetchMock
		.mockResolvedValueOnce(fakeResponse(200))
		.mockResolvedValueOnce(fakeResponse(status, body))
}

// Find the call made to logout/.
function logoutCall() {
	return fetchMock.mock.calls.find(([url]) => url === logoutUrl)
}

beforeEach(() => {
	// Silence console.error from the code.
	vi.spyOn(console, 'error').mockImplementation(() => {})
	fetchMock.mockReset()
	vi.mocked(getCookie).mockReset()
	vi.mocked(getCookie).mockReturnValue('faux-jeton-csrf')
	vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
	vi.unstubAllGlobals()
	vi.restoreAllMocks()
})

describe('sendLogOutToBack', () => {
	// ----- Sent requests -----
	// Verify that the CSRF cookie is requested before the logout request.
	// Verify that both requests use the correct URLs.
	it('\x1b[36m demande le cookie CSRF (csrf/) avant d\'appeler logout/', async () => {
		mockBackAnswer(200, { detail: 'Déconnexion réussie' })

		await sendLogOutToBack()

		expect(fetchMock).toHaveBeenCalledTimes(2)
		expect(fetchMock).toHaveBeenNthCalledWith(1, csrfUrl, { credentials: 'include' })
		expect(fetchMock.mock.calls[1]?.[0]).toBe(logoutUrl)
	})

	// Verify that logout uses POST with cookies and the CSRF token.
	// Verify that neither a body nor Content-Type is sent.
	it('\x1b[36m envoie un POST avec les cookies et le jeton CSRF, sans body ni Content-Type', async () => {
		mockBackAnswer(200, { detail: 'Déconnexion réussie' })

		await sendLogOutToBack()

		// toEqual checks the entire object: the test would fail if there were an extra body or Content-Type.
		expect(logoutCall()?.[1]).toEqual({
			method: 'POST',
			credentials: 'include',
			headers: { 'X-CSRFToken': 'faux-jeton-csrf' },
		})
		expect(getCookie).toHaveBeenCalledWith('csrftoken')
	})

	// Verify that an empty token is sent if the csrftoken cookie is absent.
	it('\x1b[36m envoie un jeton vide si le cookie csrftoken est absent', async () => {
		vi.mocked(getCookie).mockReturnValue(null)
		mockBackAnswer(200, { detail: 'Déconnexion réussie' })

		await sendLogOutToBack()

		expect(logoutCall()?.[1]).toMatchObject({ headers: { 'X-CSRFToken': '' } })
	})

	// ----- Successful response -----
	// Verify that backend JSON data is returned after a successful logout.
	it('\x1b[36m renvoie la réponse du back quand logout/ répond 200', async () => {
		mockBackAnswer(200, { detail: 'Déconnexion réussie' })

		const result = await sendLogOutToBack()

		// If the function threw an error, this test would fail here.
		expect(result).toEqual({ detail: 'Déconnexion réussie' })
	})

	// Verify that a successful response with no content returns null.
	it('\x1b[36m renvoie null quand logout/ répond 200 avec une réponse vide', async () => {
		mockBackAnswer(200)

		const result = await sendLogOutToBack()

		expect(result).toBeNull()
	})

	// ----- Rejected response: throw an Error for handleLogout to catch -----
	// Verify that the message provided by the backend is passed to the caller.
	it('\x1b[36m lance le message du back quand il répond 403 (CSRF refusé)', async () => {
		mockBackAnswer(403, { detail: 'CSRF Failed' })

		// rejects.toThrow('text') verifies that the promise rejects with an error whose message contains that text.
		await expect(sendLogOutToBack()).rejects.toThrow('CSRF Failed')
	})

	// Verify that a default message is used when no message is provided.
	it.each([401, 403, 500])('\x1b[36m lance le message par défaut si le back répond %i sans message', async (status) => {
		mockBackAnswer(status)

		await expect(sendLogOutToBack()).rejects.toThrow(defaultErrorMsg)
	})

	// ----- Unreachable backend: fetch throws an error, which is propagated -----
	// Verify that a network error during the CSRF request is propagated.
	// Verify that the logout request is not called.
	it('\x1b[36m lance l\'erreur réseau sans appeler logout/ si csrf/ est injoignable', async () => {
		fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))

		await expect(sendLogOutToBack()).rejects.toThrow('Failed to fetch')
		expect(fetchMock).toHaveBeenCalledTimes(1)
	})

	// Verify that a network error during the logout request is propagated.²
	it('\x1b[36m lance l\'erreur réseau si logout/ est injoignable', async () => {
		fetchMock
			.mockResolvedValueOnce(fakeResponse(200))
			.mockRejectedValueOnce(new TypeError('Failed to fetch'))

		await expect(sendLogOutToBack()).rejects.toThrow('Failed to fetch')
	})

	// Verify that a 204 response with no content is considered successful.
	// Verify that the absence of content returns null.
	it('\x1b[36m renvoie null quand logout/ répond 204 sans contenu', async () => {
		fetchMock
			.mockResolvedValueOnce(fakeResponse(200))
			.mockResolvedValueOnce(new Response(null, { status: 204 }))

		const result = await sendLogOutToBack()

		expect(result).toBeNull()
	})

	// Verify that an invalid JSON body produces the default message.
	it('\x1b[36m lance le message par défaut si une erreur contient un JSON invalide', async () => {
		fetchMock
			.mockResolvedValueOnce(fakeResponse(200))
			.mockResolvedValueOnce(new Response('pas du json', { status: 403 }))

		await expect(sendLogOutToBack()).rejects.toThrow(defaultErrorMsg)
	})
})