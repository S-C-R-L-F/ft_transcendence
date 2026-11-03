/**
 * Tests unitaires de sendRefreshTokenToBack
 *
 * Ces tests vérifient que la fonction
 * - demande un cookie CSRF avant d'appeler token refresh
 * - appelle les URLs CSRF et refresh dans le bon ordre
 * - envoie une requête POST vers token refresh
 * - inclut les cookies dans la requête
 * - transmet le jeton CSRF dans l'en-tête
 * - lit le cookie avec le nom csrftoken
 * - utilise un jeton vide lorsque le cookie CSRF est absent
 * - renvoie true lorsque le refresh token est accepté
 * - renvoie false lorsque le refresh token est refusé
 * - renvoie false pour les réponses 400, 401, 403 et 500
 * - laisse remonter l'erreur réseau lorsque la demande CSRF échoue
 * - n'appelle pas token refresh lorsque la demande CSRF échoue
 * - laisse remonter l'erreur réseau lorsque la requête token refresh échoue
 * - renvoie true lorsque le backend répond avec le statut 204
 * - conserve le comportement attendu lorsque la réponse CSRF est en erreur
 *
 * Les appels réseau sont remplacés par fetchMock
 * La fonction getCookie est remplacée par un mock
 * Les réponses du backend sont fabriquées directement dans les tests
 * Les mocks sont réinitialisés avant chaque test
 */

// @cible: src/services/site/sendRefreshTokenToBack.ts

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { sendRefreshTokenToBack } from '@/services/site/sendRefreshTokenToBack'
import { getCookie } from '@/services/site/getCookie'

// getCookie lit document.cookie : on le remplace par une fausse fonction qu'on pilote
vi.mock('@/services/site/getCookie', () => ({ getCookie: vi.fn() }))

const csrfUrl = 'https://localhost:8443/api/csrf/'
const refreshUrl = 'https://localhost:8443/api/token/refresh/'
const fetchMock = vi.fn()

// La fonction fait 2 fetch : d'abord csrf/ (on répond 200), puis token/refresh/ avec le statut voulu
function mockBackAnswer(status: number) {
	fetchMock
		.mockResolvedValueOnce(new Response(null, { status: 200 }))
		.mockResolvedValueOnce(new Response(null, { status }))
}

beforeEach(() => {
	fetchMock.mockReset()
	vi.mocked(getCookie).mockReset()
	vi.mocked(getCookie).mockReturnValue('faux-jeton-csrf')
	vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
	vi.unstubAllGlobals()
})

describe('sendRefreshTokenToBack', () => {
	// ----- les requêtes envoyées -----
	// Vérifie que le cookie CSRF est demandé avant le refresh token
	// Vérifie que les deux requêtes utilisent les bonnes URLs
	it('\x1b[36m demande le cookie CSRF (csrf/) avant d\'appeler token/refresh/', async () => {
		mockBackAnswer(200)

		await sendRefreshTokenToBack()

		expect(fetchMock).toHaveBeenCalledTimes(2)
		expect(fetchMock).toHaveBeenNthCalledWith(1, csrfUrl, { credentials: 'include' })
		expect(fetchMock.mock.calls[1][0]).toBe(refreshUrl)
	})

	// Vérifie que la requête de refresh utilise POST avec les cookies et le jeton CSRF
	it('\x1b[36m envoie un POST avec les cookies et le jeton CSRF', async () => {
		mockBackAnswer(200)

		await sendRefreshTokenToBack()

		expect(fetchMock).toHaveBeenNthCalledWith(2, refreshUrl, {
			method: 'POST',
			credentials: 'include',
			headers: { 'X-CSRFToken': 'faux-jeton-csrf' },
		})
	})

	// ÉCHOUE tant que sendRefreshTokenToBack.ts lit 'csrfToken' au lieu de 'csrftoken'
	// Vérifie que le nom du cookie utilisé est csrftoken
	it('\x1b[36m lit le cookie csrftoken (même nom que dans les autres fichiers)', async () => {
		mockBackAnswer(200)

		await sendRefreshTokenToBack()

		expect(getCookie).toHaveBeenCalledWith('csrftoken')
	})

	// Vérifie qu'un jeton CSRF vide est envoyé lorsque le cookie est absent
	it('\x1b[36m envoie un jeton vide si le cookie csrftoken est absent', async () => {
		vi.mocked(getCookie).mockReturnValue(null)
		mockBackAnswer(200)

		await sendRefreshTokenToBack()

		expect(fetchMock).toHaveBeenNthCalledWith(2, refreshUrl, expect.objectContaining({ headers: { 'X-CSRFToken': '' } }))
	})

	// ----- résultat : true si le refresh token est valide, false sinon -----
	// Vérifie qu'un statut réussi renvoie true
	it('\x1b[36m renvoie true quand le back répond 200 (refresh token valide)', async () => {
		mockBackAnswer(200)

		expect(await sendRefreshTokenToBack()).toBe(true)
	})

	// la fonction renvoie response.ok : tout statut hors 200-299 donne false
	// Vérifie qu'un statut d'erreur renvoie false
	it.each([400, 401, 403, 500])('\x1b[36m renvoie false quand le back répond %i', async (status) => {
		mockBackAnswer(status)

		expect(await sendRefreshTokenToBack()).toBe(false)
	})

	// ----- back injoignable : on laisse l'erreur remonter (voulu) -----
	// Si la fonction renvoyait false ici, sendAuthRequestToBack déconnecterait l'utilisateur
	// alors que son refresh token est peut-être valide
	// Vérifie qu'une erreur réseau pendant la demande CSRF est propagée
	// Vérifie que la requête token refresh n'est pas appelée
	it('\x1b[36m lance l\'erreur réseau sans appeler token/refresh/ si csrf/ est injoignable', async () => {
		fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))

		await expect(sendRefreshTokenToBack()).rejects.toThrow('Failed to fetch')
		expect(fetchMock).toHaveBeenCalledTimes(1)
	})

	// Vérifie qu'une erreur réseau pendant la requête token refresh est propagée
	it('\x1b[36m lance l\'erreur réseau si token/refresh/ est injoignable', async () => {
		fetchMock
			.mockResolvedValueOnce(new Response(null, { status: 200 }))
			.mockRejectedValueOnce(new TypeError('Failed to fetch'))

		await expect(sendRefreshTokenToBack()).rejects.toThrow('Failed to fetch')
	})

	// Vérifie que le statut 204 est considéré comme une réponse réussie
	it('\x1b[36m renvoie true quand le back répond 204', async () => {
		mockBackAnswer(204)

		expect(await sendRefreshTokenToBack()).toBe(true)
	})

	// Le statut de csrf/ est ignoré volontairement : le cookie csrftoken existe peut-être déjà,
	// c'est la réponse de token/refresh/ qui décide du résultat
	it.each([403, 500])('\x1b[36m appelle quand même token/refresh/ si csrf/ répond %i', async (status) => {
		fetchMock
			.mockResolvedValueOnce(new Response(null, { status }))       // csrf/ en erreur
			.mockResolvedValueOnce(new Response(null, { status: 200 })) // token/refresh/ OK

		expect(await sendRefreshTokenToBack()).toBe(true)
		expect(fetchMock).toHaveBeenCalledTimes(2)
	})
})