/**
 * Unit test file for the `getCookieInfoFromBack` function.
 * 
 * Test summary:
 * - Verify correct retrieval of the username when the session is active.
 * - Validate the network call protocol (a `csrf/` request followed by `auth/session/` using POST).
 * - Ensure null is returned when the user is unauthenticated (`authenticated: false`).
 * - Validate handling of HTTP error codes (403, 404, 500, 502).
 * - Handle corrupted or incomplete responses (invalid JSON, missing properties, null objects).
 * - Handle network failures (fetch errors during CSRF or session requests).
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { getCookieInfoFromBack } from '@/services/site/getCookieInfoFromBack'


// Mock getCookies.
vi.mock('@/services/site/getCookie', () => ({
    getCookie: vi.fn(() => 'fake-csrf-token')
}))

const CSRF_URL = '/api/csrf/'
const SESSION_URL = '/api/auth/session/'
const fetchMock = vi.fn()

function fakeResponse(status: number, body: unknown = null) {
    return new Response(body ? JSON.stringify(body) : null, { status })
}

// Simulate startup: the first fetch is csrf/ (always 200), and the second is auth/session/.
// There is no longer a frontend refresh; the backend handles it in auth/session/.
function mockSessionResponse(sessionResponse: Response) {
    fetchMock
        .mockResolvedValueOnce(fakeResponse(200))
        .mockResolvedValueOnce(sessionResponse)
}

beforeEach(() => {
    // The code uses console.log for errors; silence it to keep test output readable.
    vi.spyOn(console, 'log').mockImplementation(() => {})
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
})

describe('getCookieInfoFromBack', () => {
    // Verify that id, name, email, avatar, and date_joined are extracted when the user is authenticated.
    it('\x1b[36m renvoie id, name, email, avatar et date_joined quand le back répond authenticated: true', async () => {
        mockSessionResponse(
            fakeResponse(200, {
                authenticated: true,
                user: {
                    id: 42,
                    username: 'machintruc',
                    email: 'machintruc@to.fr',
                    avatar: '/avatars/machin.png',
                    date_joined: '2026-11-17T07:03:38.379121Z',
                },
            })
        )
        const result = await getCookieInfoFromBack()
        expect(result).toEqual({
            id: 42,
            name: 'machintruc',
            email: 'machintruc@to.fr',
            avatar: '/avatars/machin.png',
            date_joined: '2026-11-17T07:03:38.379121Z',
        })
    })

    // Verify that avatar is null when it is not provided by the backend.
    it('\x1b[36m met avatar à null si data.user.avatar est absent', async () => {
        mockSessionResponse(
            fakeResponse(200, {
                authenticated: true,
                user: {
                    id: 42,
                    username: 'machintruc',
                    email: 'machintruc@to.fr',
                    date_joined: '2026-11-17T07:03:38.379121Z',
                },
            })
        )
        const result = await getCookieInfoFromBack()
        expect(result).toEqual({
            id: 42,
            name: 'machintruc',
            email: 'machintruc@to.fr',
            avatar: null,
            date_joined: '2026-11-17T07:03:38.379121Z',
        })
    })

    // Verify that date_joined is null when it is not provided by the backend.
    it('\x1b[36m met date_joined à null si data.user.date_joined est absent', async () => {
        mockSessionResponse(
            fakeResponse(200, {
                authenticated: true,
                user: {
                    id: 42,
                    username: 'machintruc',
                    email: 'machintruc@to.fr',
                    avatar: '/avatars/machin.png',
                },
            })
        )
        const result = await getCookieInfoFromBack()
        expect(result).toEqual({
            id: 42,
            name: 'machintruc',
            email: 'machintruc@to.fr',
            avatar: '/avatars/machin.png',
            date_joined: null,
        })
    })

    // Verify that the function does not crash and applies default values
    // when all optional fields are missing at the same time.
    it('\x1b[36m ne plante pas et met avatar et date_joined à null quand toutes les infos optionnelles sont vides', async () => {
        mockSessionResponse(
            fakeResponse(200, {
                authenticated: true,
                user: { id: 42, username: 'machintruc', email: 'machintruc@to.fr' },
            })
        )
        const result = await getCookieInfoFromBack()
        expect(result).toEqual({
            id: 42,
            name: 'machintruc',
            email: 'machintruc@to.fr',
            avatar: null,
            date_joined: null,
        })
    })

    // Verify that explicit null values from the backend remain null (and do not cause a crash).
    it('\x1b[36m garde avatar et date_joined à null quand le back les envoie explicitement à null', async () => {
        mockSessionResponse(
            fakeResponse(200, {
                authenticated: true,
                user: { id: 42, username: 'machintruc', email: 'machintruc@to.fr', avatar: null, date_joined: null },
            })
        )
        const result = await getCookieInfoFromBack()
        expect(result).toEqual({
            id: 42,
            name: 'machintruc',
            email: 'machintruc@to.fr',
            avatar: null,
            date_joined: null,
        })
    })
    
    // Verify that requests run in the correct sequence (CSRF first, then the session using POST), without unnecessary calls.
    it('\x1b[36m appelle csrf/ puis auth/session/ en POST, et rien d\'autre', async () => {
    mockSessionResponse(
			fakeResponse(200, { authenticated: true, user: { id: 1, username: 'machintruc', email: 'machintruc@to.fr' },}))
                    await getCookieInfoFromBack()
        expect(fetchMock).toHaveBeenCalledTimes(2)
        // First call: create the csrftoken cookie (useful for a new visitor).
        expect(fetchMock).toHaveBeenNthCalledWith(1, '/api/csrf/', { credentials: 'include' })
        // Second call: POST with cookies (the X-CSRFToken header depends on document.cookie and is not checked here).
        expect(fetchMock).toHaveBeenNthCalledWith(2, '/api/auth/session/', expect.objectContaining({ 
            method: 'POST', 
            credentials: 'include',
            headers: { 'X-CSRFToken': 'fake-csrf-token' }}))
        // No other routes: neither me/ nor token/refresh/ (the backend handles the refresh itself).
        expect(fetchMock.mock.calls.map(call => call[0])).toEqual([CSRF_URL, SESSION_URL])
    })

    // Verify that an unauthenticated user (new visitor or expired session) gets null.
    it('\x1b[36m renvoie null quand le back répond authenticated: false (nouveau visiteur ou session morte)', async () => {
        mockSessionResponse(fakeResponse(200, { authenticated: false, user: null }))
        const result = await getCookieInfoFromBack()
        expect(result).toBeNull()
        expect(fetchMock).toHaveBeenCalledTimes(2)           // No additional request.
    })

    // Verify that HTTP errors !response.ok (403, 404, 500, 502) throw an error without looping.
    it.each([403, 404, 500, 502])('\x1b[36m lance une erreur si auth/session/ répond %i', async (status) => {
        // 403 = CSRF rejected; 502 = backend down behind nginx.
        mockSessionResponse(fakeResponse(status))
        await expect(getCookieInfoFromBack()).rejects.toThrow(`Vérification de la session impossible, statut : ${status}`)
        expect(fetchMock).toHaveBeenCalledTimes(2)           // No retry and no loop.
    })

    // Verify that a non-JSON response body does not crash the application and returns null.
    it('\x1b[36m renvoie null si auth/session/ répond 200 mais que le corps n\'est pas du JSON valide', async () => {
        mockSessionResponse(new Response('pas du json', { status: 200 }))
        const result = await getCookieInfoFromBack()
        expect(result).toBeNull()
    })

    // Verify that a response without the 'authenticated' property is considered invalid (returns null).
    it('\x1b[36m renvoie null si la réponse ne contient pas authenticated', async () => {
        mockSessionResponse(fakeResponse(200, {}))
        const result = await getCookieInfoFromBack()
        expect(result).toBeNull()
    })

    // Verify that without try/catch(getCookieInfoFromBack), user: null with authenticated: true rejects with TypeError.
        it('\x1b[36m rejette avec TypeError si authenticated: true mais user est null', async () => {
            mockSessionResponse(fakeResponse(200, { authenticated: true, user: null }))
            await expect(getCookieInfoFromBack()).rejects.toThrow(TypeError)
        })

    // Verify behavior when the username and email are empty strings.
    it('\x1b[36m gère une réponse contenant un pseudo et un mail vides', async () => {
        mockSessionResponse(fakeResponse(200, { authenticated: true, user: { id: 3, username: '', email: '' } }))
        const result = await getCookieInfoFromBack()
        expect(result).toEqual({ id: 3, name: '', email: '', avatar: null, date_joined: null })
    })

    // Verify that a fetch error is propagated instead of returning null.
    it('\x1b[36m propage l erreur et n\'appelle pas auth/session/ si csrf/ est injoignable', async () => {
        // mockRejectedValueOnce: fetch throws an error, as when the backend is down.
        fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))
        await expect(getCookieInfoFromBack()).rejects.toThrow('Failed to fetch')
        expect(fetchMock).toHaveBeenCalledTimes(1)
    })

    // Verify that a network failure during the second call (auth/session/) is handled correctly.
    it('\x1b[36m propage l erreur si le back devient injoignable pendant auth/session/', async () => {
        fetchMock
            .mockResolvedValueOnce(fakeResponse(200))
            .mockRejectedValueOnce(new TypeError('Failed to fetch'))
        await expect(getCookieInfoFromBack()).rejects.toThrow('Failed to fetch')
                expect(fetchMock).toHaveBeenCalledTimes(2)
    })
})
