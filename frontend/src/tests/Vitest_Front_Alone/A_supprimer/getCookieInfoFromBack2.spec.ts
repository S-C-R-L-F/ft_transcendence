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
import { sendRefreshTokenToBack } from '@/services/site/sendRefreshTokenToBack'

// on remplace sendRefreshTokenToBack par une fausse fonction qu'on pilote
vi.mock('@/services/site/sendRefreshTokenToBack')

const fetchMock = vi.fn()

// fabrique une fausse réponse du back
function fakeResponse(status: number, body: unknown = null) {
	return new Response(body ? JSON.stringify(body) : null, { status })
}

beforeEach(() => {
	// supprime les console.error du code
	vi.spyOn(console, 'error').mockImplementation(() => {})
	fetchMock.mockReset()
	vi.mocked(sendRefreshTokenToBack).mockReset()
	vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
	vi.restoreAllMocks()
})

describe('getCookieInfoFromBack', () => {
	// Vérifie qu'un pseudo est renvoyé lorsque le backend répond correctement
	it('\x1b[36m renvoie le pseudo quand me/ répond 200', async () => {
	    fetchMock.mockResolvedValueOnce(fakeResponse(200, { username: 'machintruc' }))
	    
		const result = await getCookieInfoFromBack()
		
		// vérifie l'URL exacte appelée
		expect(fetchMock).toHaveBeenCalledWith('https://localhost:8443/api/me/', { credentials: 'include' })
		expect(fetchMock).toHaveBeenCalledTimes(1)
		expect(result).toEqual({ username: 'machintruc' })
		expect(sendRefreshTokenToBack).not.toHaveBeenCalled()
	})

	// Vérifie que le token est renouvelé après une réponse 401
	// Vérifie ensuite que la requête me/ est rejouée avec les mêmes paramètres
	it('\x1b[36m renouvelle puis rejoue me/ quand le premier appel répond 401', async () => {
		fetchMock
		.mockResolvedValueOnce(fakeResponse(401))
		.mockResolvedValueOnce(fakeResponse(200, { username: 'machintruc' }))
		vi.mocked(sendRefreshTokenToBack).mockResolvedValue(true)

		const result = await getCookieInfoFromBack()

		expect(result).toEqual({ username: 'machintruc' })
		expect(sendRefreshTokenToBack).toHaveBeenCalledTimes(1)   // un seul refresh
		expect(fetchMock).toHaveBeenCalledTimes(2)                // requête initiale + requête rejouée
		// la 2e requête utilise la même URL et les mêmes paramètres que la 1re
		expect(fetchMock).toHaveBeenNthCalledWith(2, 'https://localhost:8443/api/me/', { credentials: 'include' })
	})

	// Vérifie que la fonction renvoie null lorsque le renouvellement du token échoue
	// Vérifie également qu'aucune nouvelle requête me/ n'est effectuée
	it('\x1b[36m renvoie null quand le refresh échoue', async () => {
		fetchMock.mockResolvedValueOnce(fakeResponse(401))
		vi.mocked(sendRefreshTokenToBack).mockResolvedValue(false)

		const result = await getCookieInfoFromBack()

		expect(result).toBeNull()
		expect(sendRefreshTokenToBack).toHaveBeenCalledTimes(1)
		expect(fetchMock).toHaveBeenCalledTimes(1)                // pas de requête rejouée
	})

	// Vérifie que les erreurs 403, 404 et 500 ne déclenchent pas de renouvellement du token
	it.each([403, 404, 500])('\x1b[36m renvoie null sans tenter de refresh pour une autre erreur (%i)', async (status) => {
		fetchMock.mockResolvedValueOnce(fakeResponse(status))

		const result = await getCookieInfoFromBack()

		expect(result).toBeNull()
		expect(sendRefreshTokenToBack).not.toHaveBeenCalled()
		expect(fetchMock).toHaveBeenCalledTimes(1)
	})

	// Vérifie qu'une erreur lors de la seconde requête renvoie null
	// Vérifie également qu'un seul renouvellement du token est effectué
	it.each([401, 500])('\x1b[36m renvoie null si le second appel répond %i après un refresh réussi', async (status) => {
		fetchMock
			.mockResolvedValueOnce(fakeResponse(401))
			.mockResolvedValueOnce(fakeResponse(status))
		vi.mocked(sendRefreshTokenToBack).mockResolvedValue(true)

		const result = await getCookieInfoFromBack()

		expect(result).toBeNull()
		expect(sendRefreshTokenToBack).toHaveBeenCalledTimes(1)   // pas de 2e refresh : pas de boucle
		expect(fetchMock).toHaveBeenCalledTimes(2)
	})

	// Vérifie que la fonction renvoie null lorsque la réponse du backend n'est pas un JSON valide
	it('\x1b[36m renvoie null si me/ répond 200 mais que le corps n\'est pas du JSON valide', async () => {
		// response.json() échoue sur ce texte : le .catch(() => null) du code renvoie null
		fetchMock.mockResolvedValueOnce(new Response('pas du json', { status: 200 }))

		const result = await getCookieInfoFromBack()

		expect(result).toBeNull()
	})

	// Vérifie que la fonction gère une erreur réseau lors de la première requête
	it('\x1b[36m renvoie null si le back est injoignable (erreur réseau)', async () => {
		// mockRejectedValueOnce : fetch lance une erreur, comme quand le back est éteint
		fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))

		const result = await getCookieInfoFromBack()

		expect(result).toBeNull()
		expect(sendRefreshTokenToBack).not.toHaveBeenCalled()
	})

	// Vérifie qu'une erreur réseau pendant la requête rejouée renvoie null
	it('\x1b[36m renvoie null si le back devient injoignable pendant la requête rejouée après refresh', async () => {
		fetchMock
			.mockResolvedValueOnce(fakeResponse(401))
			.mockRejectedValueOnce(new TypeError('Failed to fetch'))
		vi.mocked(sendRefreshTokenToBack).mockResolvedValue(true)

		const result = await getCookieInfoFromBack()

		expect(result).toBeNull()
		expect(fetchMock).toHaveBeenCalledTimes(2)
	})

	// Vérifie que la fonction renvoie null si le renouvellement du token provoque une erreur
	it('\x1b[36m renvoie null si le refresh provoque une erreur', async () => {
		fetchMock.mockResolvedValueOnce(fakeResponse(401))
		vi.mocked(sendRefreshTokenToBack).mockRejectedValueOnce(new Error('Refresh failed'),)

		const result = await getCookieInfoFromBack()

		expect(result).toBeNull()
		expect(sendRefreshTokenToBack).toHaveBeenCalledTimes(1)
		expect(fetchMock).toHaveBeenCalledTimes(1)
	})

	// Vérifie le comportement lorsque le backend répond 200 sans pseudo
	it('\x1b[36m renvoie un objet vide lorsque la réponse ne contient pas de pseudo', async () => {
		fetchMock.mockResolvedValueOnce(fakeResponse(200, {}))

		const result = await getCookieInfoFromBack()

		expect(result).toEqual({})
	})

	// Vérifie le comportement lorsque le backend renvoie un pseudo vide
	it('\x1b[36m gère une réponse contenant un pseudo vide', async () => {
		fetchMock.mockResolvedValueOnce( fakeResponse(200, { username: '' }), )

		const result = await getCookieInfoFromBack()

		expect(result).toEqual({ username: '' })
	})

	// Vérifie que le refresh est effectué avant la requête rejouée
	it('\x1b[36m effectue le refresh avant de rejouer la requête', async () => {
		fetchMock
		.mockResolvedValueOnce(fakeResponse(401))
		.mockResolvedValueOnce(fakeResponse(200, { username: 'machintruc' }))

		vi.mocked(sendRefreshTokenToBack).mockResolvedValueOnce(true)

		await getCookieInfoFromBack()

		// Vérifie que le refresh arrive après le premier fetch et avant le second
		const firstFetchCall = fetchMock.mock.invocationCallOrder[0]
		const refreshCall = vi.mocked(sendRefreshTokenToBack).mock.invocationCallOrder[0]
		const secondFetchCall = fetchMock.mock.invocationCallOrder[1]

		if (firstFetchCall === undefined || refreshCall === undefined || secondFetchCall === undefined)
		{
			throw new Error('Les appels attendus n ont pas tous été effectués')
		}

		expect(firstFetchCall).toBeLessThan(refreshCall)
		expect(refreshCall).toBeLessThan(secondFetchCall)
	})


})