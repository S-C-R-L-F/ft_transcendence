/**
 * Tests unitaires de getCookieInfoFromBack
 *
 * Ces tests vérifient que la fonction
 * - récupère le pseudo lorsque le backend répond avec le statut 200
 * - appelle l'URL me/ avec les bons paramètres
 * - n'effectue pas de refresh lorsque le token est encore valide
 * - demande un refresh lorsque le backend répond avec le statut 401
 * - rejoue la requête me/ après un refresh réussi
 * - renvoie null lorsque le refresh retourne false
 * - renvoie null lorsque le refresh provoque une erreur
 * - n'effectue pas de refresh pour les erreurs 403, 404 et 500
 * - renvoie null lorsque la requête rejouée échoue
 * - n'effectue pas de second refresh afin d'éviter une boucle
 * - renvoie null lorsque la réponse 200 contient un JSON invalide
 * - renvoie null lorsque le backend est inaccessible
 * - renvoie null lorsque le backend devient inaccessible pendant la requête rejouée
 * - renvoie le contenu reçu lorsque la réponse 200 contient un objet vide
 * - renvoie le contenu reçu lorsque la réponse contient un pseudo vide
 * - effectue le refresh avant de rejouer la requête me/
 *
 * Les appels réseau sont simulés avec fetchMock
 * La fonction sendRefreshTokenToBack est remplacée par une fonction simulée
 * Les mocks sont réinitialisés avant chaque test
 * Les erreurs affichées avec console.error sont désactivées pendant les tests
 */

// @cible: src/services/site/getCookieInfoFromBack.ts

import { describe, it, expect, vi, beforeEach, afterEach, } from 'vitest'
import { getCookieInfoFromBack } from '@/services/site/getCookieInfoFromBack'


//simule getcookies
vi.mock('@/services/site/getCookie', () => ({
    getCookie: vi.fn(() => 'fake-csrf-token')
}))

const CSRF_URL = 'https://localhost:8443/api/csrf/'
const SESSION_URL = 'https://localhost:8443/api/auth/session/'
const fetchMock = vi.fn()

// fabrique une fausse réponse du back
function fakeResponse(status: number, body: unknown = null) {
	return new Response(body ? JSON.stringify(body) : null, { status })
}

// Simule le démarrage : le 1er fetch est csrf/ (toujours 200), le 2e est auth/session/
// Plus de refresh côté front : c'est le back qui le fait dans auth/session/
function mockSessionResponse(sessionResponse: Response) {
    fetchMock
        .mockResolvedValueOnce(fakeResponse(200))
        .mockResolvedValueOnce(sessionResponse)
}

beforeEach(() => {
	// supprime les console.error du code
	vi.spyOn(console, 'error').mockImplementation(() => {})
	fetchMock.mockReset()
	vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
	vi.restoreAllMocks()
})

describe('getCookieInfoFromBack', () => {
	// Vérifie que le nom d'utilisateur & le mail sont renvoyés lorsque lorsque l'utilisateur est authentifié
	it('\x1b[36m  et le mail quand le back répond authenticated: true', async () => {
	    mockSessionResponse(fakeResponse(200, { authenticated: true, user: { username: 'machintruc', email: 'machintruc@to.fr' } }))
		const result = await getCookieInfoFromBack()
    	expect(result).toEqual({ name: 'machintruc', email: 'machintruc@to.fr' })
	})
})

// Vérifie le bon enchaînement séquentiel des requêtes (d'abord CSRF, puis la session en POST) sans appels superflus.
    it('\x1b[36m appelle csrf/ puis auth/session/ en POST, et rien d\'autre', async () => {
        mockSessionResponse(fakeResponse(200, { authenticated: true, user: { username: 'machintruc' } }))
        await getCookieInfoFromBack()
        expect(fetchMock).toHaveBeenCalledTimes(2)
        // 1er appel : création du cookie csrftoken (utile pour un nouveau visiteur)
        expect(fetchMock).toHaveBeenNthCalledWith(1, CSRF_URL, { credentials: 'include' })
        // 2e appel : POST avec les cookies (le header X-CSRFToken dépend de document.cookie, non vérifié ici)
        expect(fetchMock).toHaveBeenNthCalledWith(2, SESSION_URL, expect.objectContaining({ 
            method: 'POST', 
            credentials: 'include',
            headers: { 'X-CSRFToken': 'fake-csrf-token' }}))
        // aucune autre route : ni me/ ni token/refresh/ (le back fait le refresh lui-même)
        expect(fetchMock.mock.calls.map(call => call[0])).toEqual([CSRF_URL, SESSION_URL])
    })

    // Vérifie qu'un utilisateur non authentifié (nouveau visiteur ou session expirée) renvoie null.
    it('\x1b[36m renvoie null quand le back répond authenticated: false (nouveau visiteur ou session morte)', async () => {
        mockSessionResponse(fakeResponse(200, { authenticated: false, user: null }))
        const result = await getCookieInfoFromBack()
        expect(result).toBeNull()
        expect(fetchMock).toHaveBeenCalledTimes(2)   // pas de requête en plus
    })

    // Vérifie que les erreurs HTTP (403, 404, 500, 502) retournent null proprement sans boucler.
    it.each([403, 404, 500, 502])('\x1b[36m renvoie null si auth/session/ répond %i', async (status) => {
        // 403 = CSRF refusé, 502 = back éteint derrière nginx
        mockSessionResponse(fakeResponse(status))
        const result = await getCookieInfoFromBack()
        expect(result).toBeNull()
        expect(fetchMock).toHaveBeenCalledTimes(2)   // pas de nouvel essai, pas de boucle
    })

    // Vérifie qu'un corps de réponse non-JSON ne fait pas crasher l'application et renvoie null.
    it('\x1b[36m renvoie null si auth/session/ répond 200 mais que le corps n\'est pas du JSON valide', async () => {
        mockSessionResponse(new Response('pas du json', { status: 200 }))
        const result = await getCookieInfoFromBack()
        expect(result).toBeNull()
    })

    // Vérifie qu'une réponse sans la propriété 'authenticated' est considérée comme invalide (retourne null).
    it('\x1b[36m renvoie null si la réponse ne contient pas authenticated', async () => {
        mockSessionResponse(fakeResponse(200, {}))
        const result = await getCookieInfoFromBack()
        expect(result).toBeNull()
    })

    // Vérifie la gestion de l'exception (try/catch) si l'objet 'user' est manquant alors que authenticated vaut true.
    it('\x1b[36m renvoie null (sans planter) si authenticated: true mais user est absent', async () => {
        // data.user.username lève une TypeError : le try/catch doit l'attraper
        mockSessionResponse(fakeResponse(200, { authenticated: true, user: null }))
        const result = await getCookieInfoFromBack()
        expect(result).toBeNull()
    })

    // Vérifie le comportement lorsque le mail est une chaîne vide.
    it('gère une réponse contenant un pseudo vide', async () => {
        mockSessionResponse(fakeResponse(200, { authenticated: true, user: { username: '', email: '' } }))
        const result = await getCookieInfoFromBack()
        expect(result).toEqual({ name: '', email: '' })
    })

    // Vérifie qu'en cas d'échec réseau sur l'appel CSRF, la fonction s'arrête immédiatement et renvoie null.
    it('\x1b[36m renvoie null et n\'appelle pas auth/session/ si csrf/ est injoignable', async () => {
        // mockRejectedValueOnce : fetch lance une erreur, comme quand le back est éteint
        fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))
        const result = await getCookieInfoFromBack()
        expect(result).toBeNull()
        expect(fetchMock).toHaveBeenCalledTimes(1)
    })

    // Vérifie qu'une coupure réseau survenant pendant le second appel (auth/session/) est gérée proprement.
    it('\x1b[36m renvoie null si le back devient injoignable pendant auth/session/', async () => {
        fetchMock
            .mockResolvedValueOnce(fakeResponse(200))
            .mockRejectedValueOnce(new TypeError('Failed to fetch'))
        const result = await getCookieInfoFromBack()
        expect(result).toBeNull()
        expect(fetchMock).toHaveBeenCalledTimes(2)
    })
