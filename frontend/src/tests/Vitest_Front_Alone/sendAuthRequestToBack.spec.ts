/**
 * Unit test file for the `sendAuthRequestToBack` function.
 * 
 * Test summary:
 * - Verify sequential execution (check the session first, then execute the protected request).
 * - Validate that options are passed correctly while forcing `credentials: 'include'`.
 * - Handle standard HTTP responses from the protected resource (200, 403, 404, 500, 401).
 * - Validate handling of expired or invalid sessions (`authenticated: false`): logout, redirect to `/login`, block the request, and return status 401.
 * - Handle backend failures or unavailability during session checks or protected requests (return status 503 without logging out unexpectedly).
 * - Handle router navigation errors during a logout redirect.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import router from '@/router'
import { useAuthentificationStore } from '@/stores/site/authentificationState'
import { getCookie } from '@/services/site/getCookie'
import { fetchSessionFromBack } from '@/services/site/getCookieInfoFromBack'
import { sendAuthRequestToBack } from '@/services/site/sendAuthRequestToBack'

vi.mock('@/router', () => ({ default: { push: vi.fn() } }))
vi.mock('@/stores/site/authentificationState', () => ({ useAuthentificationStore: vi.fn() }))
vi.mock('@/services/site/getCookie', () => ({ getCookie: vi.fn() }))
vi.mock('@/services/site/getCookieInfoFromBack', () => ({ fetchSessionFromBack: vi.fn() }))

// Mock response from auth/session/ (the backend responds with 200 for every session).
function sessionResponse(authenticated: boolean, status = 200) {
	const body = authenticated
		? { authenticated: true, user: { username: 'machintruc' } }
		: { authenticated: false, user: null }
	return new Response(JSON.stringify(body), { status })
}

describe('sendAuthRequestToBack', () =>
{
	const url = '/api/profile'
	const setLogOut = vi.fn()
	const fetchMock = vi.fn()   // Only the real protected request.
	function sentHeaders(): Headers {
		const init = fetchMock.mock.calls[0]![1] as RequestInit
		return init.headers as Headers
	}
	beforeEach(() =>
	{
		vi.spyOn(console, 'log').mockImplementation(() => {})
		vi.clearAllMocks()
		// mockReset also clears responses configured by a previous test.
		fetchMock.mockReset()
		vi.mocked(getCookie).mockReturnValue('csrf-test')
		vi.mocked(fetchSessionFromBack).mockReset()
		const mockedAuthStore: Pick<
		ReturnType<typeof useAuthentificationStore>,
		'setLogOut'
		> = { setLogOut }
		vi.mocked(useAuthentificationStore).mockReturnValue(
 			mockedAuthStore as ReturnType<typeof useAuthentificationStore>,
		)
		vi.stubGlobal('fetch', fetchMock)
	})
	afterEach(() =>
	{
		vi.unstubAllGlobals()
	})

	// Verify that with a valid session, the check happens before the protected request and the request succeeds.
	it('\x1b[36m session valide : vérifie la session AVANT, puis retourne la réponse de la requête', async () =>
	{
		vi.mocked(fetchSessionFromBack).mockResolvedValueOnce(sessionResponse(true))
		fetchMock.mockResolvedValueOnce(new Response(null, { status: 200 }))
		const response = await sendAuthRequestToBack(url)
		expect(response.status).toBe(200)
		expect(fetchSessionFromBack).toHaveBeenCalledTimes(1)
		expect(fetchMock).toHaveBeenCalledTimes(1)
		expect(fetchMock).toHaveBeenCalledWith(url, expect.objectContaining({ credentials: 'include' }))
		// The session is checked before the request (this prevents a 401 in the console).
		const sessionCall = vi.mocked(fetchSessionFromBack).mock.invocationCallOrder[0]
		const requestCall = fetchMock.mock.invocationCallOrder[0]
		if (sessionCall === undefined || requestCall === undefined)
			throw new Error('Les appels attendus n ont pas tous été effectués')
		expect(sessionCall).toBeLessThan(requestCall)
		expect(setLogOut).not.toHaveBeenCalled()
		expect(router.push).not.toHaveBeenCalled()
	})

	// Verify that the CSRF token read from the cookie is sent in the X-CSRFToken header.
	it('\x1b[36m ajoute le token CSRF du cookie dans le header X-CSRFToken', async () =>
	{
		vi.mocked(fetchSessionFromBack).mockResolvedValueOnce(sessionResponse(true))
		fetchMock.mockResolvedValueOnce(new Response(null, { status: 200 }))
		await sendAuthRequestToBack(url)
		expect(getCookie).toHaveBeenCalledWith('csrftoken')
		expect(sentHeaders().get('X-CSRFToken')).toBe('csrf-test')
	})

	// Verify that the cookie token overwrites an X-CSRFToken supplied by the caller.
	it('\x1b[36m le token du cookie remplace un X-CSRFToken fourni par l\'appelant', async () =>
	{
		vi.mocked(fetchSessionFromBack).mockResolvedValueOnce(sessionResponse(true))
		fetchMock.mockResolvedValueOnce(new Response(null, { status: 200 }))
		await sendAuthRequestToBack(url, { headers: { 'X-CSRFToken': 'abc' } })
		expect(sentHeaders().get('X-CSRFToken')).toBe('csrf-test')
	})

	// Verify that a missing cookie results in an empty header without crashing.
	it('\x1b[36m envoie un X-CSRFToken vide si le cookie csrftoken est absent', async () =>
	{
		vi.mocked(getCookie).mockReturnValue(null)
		vi.mocked(fetchSessionFromBack).mockResolvedValueOnce(sessionResponse(true))
		fetchMock.mockResolvedValueOnce(new Response(null, { status: 200 }))
		const response = await sendAuthRequestToBack(url)
		expect(response.status).toBe(200)
		expect(sentHeaders().get('X-CSRFToken')).toBe('')
	})

	// Verify that common HTTP status codes (403, 404, 500) are returned unchanged by the function.
	it.each([403, 404, 500])('\x1b[36m retourne la réponse telle quelle pour un statut %i', async (status) =>
	{
		vi.mocked(fetchSessionFromBack).mockResolvedValueOnce(sessionResponse(true))
		fetchMock.mockResolvedValueOnce(new Response(null, { status }))
		const response = await sendAuthRequestToBack(url)
		expect(response.status).toBe(status)
		expect(fetchMock).toHaveBeenCalledTimes(1)
		expect(setLogOut).not.toHaveBeenCalled()
		expect(router.push).not.toHaveBeenCalled()
	})

	// Verify that the caller's custom options are passed through while ensuring credentials are included.
	it('\x1b[36m transmet les options de l\'appelant et impose credentials: include', async () =>
{
	vi.mocked(fetchSessionFromBack).mockResolvedValueOnce(sessionResponse(true))
	fetchMock.mockResolvedValueOnce(new Response(null, { status: 200 }))
	const options = {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: '{"score":5}',
		credentials: 'omit' as const,
	}
	await sendAuthRequestToBack(url, options)
	expect(fetchMock).toHaveBeenCalledWith(url, expect.objectContaining({
		method: 'POST',
		body: '{"score":5}',
		credentials: 'include',
	}))
	// The caller's headers are preserved.
	expect(sentHeaders().get('Content-Type')).toBe('application/json')
})

	// Verify that an expired session triggers logout, redirects to the login page, and blocks the API call.
	it('\x1b[36m session morte (authenticated: false) : déconnecte, redirige vers /login et n\'envoie PAS la requête', async () =>
	{
		// Invalid access and refresh tokens: the backend responds with 200 + authenticated: false.
		vi.mocked(fetchSessionFromBack).mockResolvedValueOnce(sessionResponse(false))
		const response = await sendAuthRequestToBack(url)
		expect(setLogOut).toHaveBeenCalledTimes(1)
		expect(router.push).toHaveBeenCalledWith('/login')
		expect(fetchMock).not.toHaveBeenCalled()   // No protected request, so no 401 in the console.
		expect(response.status).toBe(401)          // Response created by the code, invisible in the console.
	})

	// Verify the special case where the protected request fails with 401 despite a session check just succeeding.
	it('\x1b[36m renvoie la réponse telle quelle si la requête répond 401 malgré une session valide (access expiré entre les deux)', async () =>
	{
		// Rare case: no retry and no loop.
		vi.mocked(fetchSessionFromBack).mockResolvedValueOnce(sessionResponse(true))
		fetchMock.mockResolvedValueOnce(new Response(null, { status: 401 }))
		const response = await sendAuthRequestToBack(url)
		expect(response.status).toBe(401)
		expect(fetchSessionFromBack).toHaveBeenCalledTimes(1)
		expect(fetchMock).toHaveBeenCalledTimes(1)
		expect(setLogOut).not.toHaveBeenCalled()
		expect(router.push).not.toHaveBeenCalled()
	})

	// Verify that a backend failure (status 500, 502, or 503) during the session check returns 503 without logging out the user.
	it.each([500, 502, 503])('\x1b[36m renvoie 503 sans déconnexion si auth/session/ répond %i (back en panne)', async (status) =>
	{
		vi.mocked(fetchSessionFromBack).mockResolvedValueOnce(new Response(null, { status }))
		const response = await sendAuthRequestToBack(url)
		expect(response.status).toBe(503)
		expect(fetchMock).not.toHaveBeenCalled()
		expect(setLogOut).not.toHaveBeenCalled()       // The user remains logged in.
		expect(router.push).not.toHaveBeenCalled() // No redirect to /login.
	})

	// Verify that a network failure (unreachable backend) during the session check returns a safe 503 status.
	it('\x1b[36m renvoie 503 sans déconnexion si le back est injoignable pendant la vérification de session', async () =>
	{
		vi.mocked(fetchSessionFromBack).mockRejectedValueOnce(new TypeError('Failed to fetch'))
		const response = await sendAuthRequestToBack(url)
		expect(response.status).toBe(503)
		expect(fetchMock).not.toHaveBeenCalled()
		expect(setLogOut).not.toHaveBeenCalled()
		expect(router.push).not.toHaveBeenCalled()
	})

	// Verify that a network failure during the protected request returns status 503.
	it('\x1b[36m renvoie 503 sans déconnexion si le back tombe pendant la requête protégée', async () =>
	{
		vi.mocked(fetchSessionFromBack).mockResolvedValueOnce(sessionResponse(true))
		fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))
		const response = await sendAuthRequestToBack(url)
		expect(response.status).toBe(503)
		expect(setLogOut).not.toHaveBeenCalled()
		expect(router.push).not.toHaveBeenCalled()
	})

	// Verify that if the redirect to the login page fails, the function still returns status 503 after logging out the user.
	it('\x1b[36m renvoie 503 si la redirection vers login échoue', async () =>
	{
		vi.mocked(fetchSessionFromBack).mockResolvedValueOnce(sessionResponse(false))
		vi.mocked(router.push).mockRejectedValueOnce(new Error('Navigation failed'))
		const response = await sendAuthRequestToBack(url)
		expect(response.status).toBe(503)
		expect(setLogOut).toHaveBeenCalledTimes(1)
		expect(router.push).toHaveBeenCalledWith('/login')
	})
})