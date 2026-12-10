/**
 * Unit tests for sendLogInToBack.
 *
 * These tests verify that the function:
 * - requests a CSRF cookie before calling login
 * - calls the correct URLs in the correct order
 * - sends a JSON-formatted POST request
 * - includes cookies in the request
 * - passes the CSRF token in the header
 * - uses an empty token when the CSRF cookie is absent
 * - returns the received data when login succeeds
 * - returns null when a successful response does not contain valid JSON
 * - throws the backend message for a field error
 * - throws the backend message when credentials are incorrect
 * - uses a default message when an error has no message
 * - uses a default message for responses 400, 401, 403, 404, and 500 with no message
 * - propagates a TypeError when the CSRF cookie request fails
 * - does not call login when the CSRF cookie request fails
 * - propagates a TypeError when the login request fails
 * - throws a regular Error when the backend rejects the login
 * - does not convert a backend error into a TypeError
 * - returns null when the backend responds with 204 and no content
 * - uses the default message when the backend returns an error with invalid JSON
 *
 * Network calls are replaced with fetchMock.
 * The getCookie function is replaced with a mock.
 * Backend responses are created directly in the tests.
 * Mocks are reset before each test.
 */

// @target: src/services/site/sendLogInToBack.ts

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { sendLogInToBack } from '@/services/site/sendLogInToBack'
import { getCookie } from '@/services/site/getCookie'

// getCookie reads document.cookie: replace it with a fake function that we control.
// extractBackendMessage is not replaced; it is a simple function that we let run normally.
vi.mock('@/services/site/getCookie', () => ({ getCookie: vi.fn() }))

const csrfUrl = '/api/csrf/'
const loginUrl = '/api/login/'
const userName = 'machintruc'
const userPassword = 'motdepasse'
const defaultErrorMsg = 'Une erreur est survenue, réessaie plus tard.'
const fetchMock = vi.fn()   // Fake version of fetch (no real network requests).

// Create a mock backend response.
function fakeResponse(status: number, body: unknown = null) {
	return new Response(body ? JSON.stringify(body) : null, { status })
}

// The function makes two fetch calls: first csrf/ (respond with 200), then login/ with the desired status and body.
function mockBackAnswer(status: number, body: unknown = null) {
	fetchMock
		.mockResolvedValueOnce(fakeResponse(200))
		.mockResolvedValueOnce(fakeResponse(status, body))
}

// Find the call made to login/.
function loginCall() {
	return fetchMock.mock.calls.find(([url]) => url === loginUrl)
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

describe('sendLogInToBack', () => {
	// ----- Sent requests -----
	// Verify that the CSRF cookie is requested before the login request.
	// Verify that both requests use the correct URLs.
	it('\x1b[36m demande le cookie CSRF (csrf/) avant d\'appeler login/', async () => {
		mockBackAnswer(200, { username: userName })

		await sendLogInToBack(userName, userPassword)

		expect(fetchMock).toHaveBeenCalledTimes(2)
		expect(fetchMock).toHaveBeenNthCalledWith(1, csrfUrl, { credentials: 'include' })
		expect(fetchMock.mock.calls[1]?.[0]).toBe(loginUrl)
	})

	// Verify that credentials are sent using the POST method.
	// Verify that cookies and the CSRF token are included in the request.
	it('\x1b[36m envoie un POST JSON avec les cookies, le jeton CSRF et les identifiants', async () => {
		mockBackAnswer(200, { username: userName })

		await sendLogInToBack(userName, userPassword)

		// toEqual checks the entire object: nothing more and nothing less.
		expect(loginCall()?.[1]).toEqual({
			method: 'POST',
			credentials: 'include',
			headers: { 'Content-Type': 'application/json', 'X-CSRFToken': 'faux-jeton-csrf' },
			body: JSON.stringify({ email: userName, password: userPassword }),
		})
		expect(getCookie).toHaveBeenCalledWith('csrftoken')
	})

	// Verify that an empty CSRF token is sent when the cookie is absent.
	it('\x1b[36m envoie un jeton vide si le cookie csrftoken est absent', async () => {
		vi.mocked(getCookie).mockReturnValue(null)
		mockBackAnswer(200, { username: userName })

		await sendLogInToBack(userName, userPassword)

		expect(loginCall()?.[1]).toMatchObject({ headers: { 'X-CSRFToken': '' } })
	})

	// ----- Successful response -----
	// Verify that the backend JSON data is returned after a successful login.
	it('\x1b[36m renvoie la réponse du back quand login/ répond 200', async () => {
		mockBackAnswer(200, { username: userName })

		const result = await sendLogInToBack(userName, userPassword)

		expect(result).toEqual({ username: userName })
	})

	// Verify that a successful response containing invalid JSON returns null.
	it('\x1b[36m renvoie null quand login/ répond 200 mais que le corps n\'est pas du JSON valide', async () => {
		fetchMock
			.mockResolvedValueOnce(fakeResponse(200))
			.mockResolvedValueOnce(new Response('pas du json', { status: 200 }))

		const result = await sendLogInToBack(userName, userPassword)

		expect(result).toBeNull()
	})

	// ----- Rejected response: throw an Error for LoginView.vue to catch -----
	// rejects.toThrow('text') verifies that the promise rejects with an error whose message contains that text.
	// Verify that the message associated with a field is passed to the caller.
	it('\x1b[36m lance le message du back pour une erreur de champ (400)', async () => {
		mockBackAnswer(400, { username: ['Pseudo déjà utilisé.'] })

		await expect(sendLogInToBack(userName, userPassword)).rejects.toThrow('Pseudo déjà utilisé.')
	})

	// Verify that the incorrect-credentials message is passed to the caller.
	it('\x1b[36m lance le message du back pour de mauvais identifiants (401)', async () => {
		mockBackAnswer(401, { detail: 'No active account found with the given credentials' })

		await expect(sendLogInToBack(userName, userPassword)).rejects.toThrow('No active account found with the given credentials')
	})

	// Verify that a default message is used when no message is provided.
	it.each([400, 401, 403, 404, 500])('\x1b[36m lance le message par défaut si le back répond %i sans message', async (status) => {
		mockBackAnswer(status)

		await expect(sendLogInToBack(userName, userPassword)).rejects.toThrow(defaultErrorMsg)
	})

	// ----- Unreachable backend: fetch throws a TypeError, which is propagated unchanged -----
	// LoginView.vue relies on "receivedError instanceof TypeError" to display "Impossible de joindre le serveur".
	// toThrow(TypeError) verifies that the thrown error is a TypeError (not just one with matching text).
	// Verify that a network error during the CSRF request is identified as a TypeError.
	// Verify that the login request is not called.
	it('\x1b[36m lance un TypeError sans appeler login/ si csrf/ est injoignable', async () => {
		fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))

		await expect(sendLogInToBack(userName, userPassword)).rejects.toThrow(TypeError)
		expect(fetchMock).toHaveBeenCalledTimes(1)
	})

	// Verify that a network error during the login request is identified as a TypeError.
	it('\x1b[36m lance un TypeError si login/ est injoignable', async () => {
		fetchMock
			.mockResolvedValueOnce(fakeResponse(200))
			.mockRejectedValueOnce(new TypeError('Failed to fetch'))

		await expect(sendLogInToBack(userName, userPassword)).rejects.toThrow(TypeError)
	})

	// A backend rejection (401...) must throw a regular Error. If it were a TypeError,
	// LoginView.vue would display "Impossible de joindre le serveur" instead of the backend message.
	// Verify that a backend error is a regular Error.
	// Verify that it is not mistaken for a network error.
	it('\x1b[36m lance une Error ordinaire (pas un TypeError) quand le back refuse', async () => {
		mockBackAnswer(401, { detail: 'No active account found with the given credentials' })

		// .catch(...) captures the error instead of letting it fail the test.
		const receivedError = await sendLogInToBack(userName, userPassword).catch((error) => error)

		expect(receivedError).toBeInstanceOf(Error)
		// A TypeError is also an Error, so explicitly verify that this is not one.
		expect(receivedError).not.toBeInstanceOf(TypeError)
		expect(receivedError.message).toBe('No active account found with the given credentials')
	})

	// Verify that a 204 response with no content is considered successful.
	// Verify that the absence of content returns null.
	it('\x1b[36m renvoie null quand login/ répond 204 sans contenu', async () => {
		fetchMock
			.mockResolvedValueOnce(fakeResponse(200))
			.mockResolvedValueOnce(new Response(null, { status: 204 }))

		const result = await sendLogInToBack(userName, userPassword)

		expect(result).toBeNull()
	})

	// Verify that an invalid JSON body produces the default error message.
	it('\x1b[36m lance le message par défaut si une erreur contient un JSON invalide', async () => {
		fetchMock
			.mockResolvedValueOnce(fakeResponse(200))
			.mockResolvedValueOnce(new Response('pas du json', { status: 400 }))

		await expect(
			sendLogInToBack(userName, userPassword),
		).rejects.toThrow(defaultErrorMsg)
	})
})
