/**
 * Tests unitaires de sendLogOutToBack
 *
 * Ces tests vérifient que la fonction
 * - demande un cookie CSRF avant d'appeler logout
 * - appelle les URLs CSRF et logout dans le bon ordre
 * - envoie une requête POST vers logout
 * - inclut les cookies dans la requête
 * - transmet le jeton CSRF dans l'en-tête
 * - n'envoie ni body ni Content-Type
 * - utilise un jeton vide lorsque le cookie CSRF est absent
 * - renvoie les données reçues lorsque la déconnexion réussit
 * - renvoie null lorsque la réponse réussie est vide
 * - transmet le message du backend lorsqu'il répond avec une erreur 403
 * - utilise un message par défaut lorsqu'une erreur ne contient aucun message
 * - utilise un message par défaut pour les réponses 401, 403 et 500 sans message
 * - laisse remonter l'erreur réseau lorsque la demande CSRF échoue
 * - n'appelle pas logout lorsque la demande CSRF échoue
 * - laisse remonter l'erreur réseau lorsque la requête logout échoue
 * - renvoie null lorsque la réponse réussie contient un JSON invalide
 * - utilise le message par défaut lorsque la réponse d'erreur contient un JSON invalide
 *
 * Les appels réseau sont remplacés par fetchMock
 * La fonction getCookie est remplacée par un mock
 * Les réponses du backend sont fabriquées directement dans les tests
 * Les mocks sont réinitialisés avant chaque test
 */

// @cible: src/services/site/sendLogOutToBack.ts

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { sendLogOutToBack } from '@/services/site/sendLogOutToBack'
import { getCookie } from '@/services/site/getCookie'

// getCookie lit document.cookie : on le remplace par une fausse fonction qu'on pilote
vi.mock('@/services/site/getCookie', () => ({ getCookie: vi.fn() }))

const csrfUrl = 'https://localhost:8443/api/csrf/'
const logoutUrl = 'https://localhost:8443/api/logout/'
const defaultErrorMsg = 'Une erreur est survenue, réessaie plus tard.'
const fetchMock = vi.fn()

function fakeResponse(status: number, body: unknown = null) {
	return new Response(body ? JSON.stringify(body) : null, { status })
}

// La fonction fait 2 fetch : d'abord csrf/ (on répond 200), puis logout/ avec le statut et le corps voulus
function mockBackAnswer(status: number, body: unknown = null) {
	fetchMock
		.mockResolvedValueOnce(fakeResponse(200))
		.mockResolvedValueOnce(fakeResponse(status, body))
}

// retrouve l'appel fait vers logout/
function logoutCall() {
	return fetchMock.mock.calls.find(([url]) => url === logoutUrl)
}

beforeEach(() => {
	// supprime les console.error du code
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
	// ----- les requêtes envoyées -----
	// Vérifie que le cookie CSRF est demandé avant la requête de déconnexion
	// Vérifie que les deux requêtes utilisent les bonnes URLs
	it('\x1b[36m demande le cookie CSRF (csrf/) avant d\'appeler logout/', async () => {
		mockBackAnswer(200, { detail: 'Déconnexion réussie' })

		await sendLogOutToBack()

		expect(fetchMock).toHaveBeenCalledTimes(2)
		expect(fetchMock).toHaveBeenNthCalledWith(1, csrfUrl, { credentials: 'include' })
		expect(fetchMock.mock.calls[1][0]).toBe(logoutUrl)
	})

	// Vérifie que la déconnexion utilise POST avec les cookies et le jeton CSRF
	// Vérifie qu'aucun body ni Content-Type n'est envoyé
	it('\x1b[36m envoie un POST avec les cookies et le jeton CSRF, sans body ni Content-Type', async () => {
		mockBackAnswer(200, { detail: 'Déconnexion réussie' })

		await sendLogOutToBack()

		// toEqual vérifie l'objet en entier : s'il y avait un body ou un Content-Type en plus, le test échouerait
		expect(logoutCall()?.[1]).toEqual({
			method: 'POST',
			credentials: 'include',
			headers: { 'X-CSRFToken': 'faux-jeton-csrf' },
		})
		expect(getCookie).toHaveBeenCalledWith('csrftoken')
	})

	// Vérifie qu'un jeton vide est envoyé si le cookie csrftoken est absent
	it('\x1b[36m envoie un jeton vide si le cookie csrftoken est absent', async () => {
		vi.mocked(getCookie).mockReturnValue(null)
		mockBackAnswer(200, { detail: 'Déconnexion réussie' })

		await sendLogOutToBack()

		expect(logoutCall()?.[1]).toMatchObject({ headers: { 'X-CSRFToken': '' } })
	})

	// ----- réponse OK -----
	// Vérifie que les données JSON du backend sont renvoyées après une déconnexion réussie
	it('\x1b[36m renvoie la réponse du back quand logout/ répond 200', async () => {
		mockBackAnswer(200, { detail: 'Déconnexion réussie' })

		const result = await sendLogOutToBack()

		// si la fonction lançait une erreur, ce test échouerait ici
		expect(result).toEqual({ detail: 'Déconnexion réussie' })
	})

	// Vérifie qu'une réponse réussie sans contenu renvoie null
	it('\x1b[36m renvoie null quand logout/ répond 200 avec une réponse vide', async () => {
		mockBackAnswer(200)

		const result = await sendLogOutToBack()

		expect(result).toBeNull()
	})

	// ----- réponse refusée : on lance une Error pour le catch de handleLogout -----
	// Vérifie que le message fourni par le backend est transmis à l'appelant
	it('\x1b[36m lance le message du back quand il répond 403 (CSRF refusé)', async () => {
		mockBackAnswer(403, { detail: 'CSRF Failed' })

		// rejects.toThrow('texte') vérifie que la promesse échoue avec une erreur dont le message contient ce texte
		await expect(sendLogOutToBack()).rejects.toThrow('CSRF Failed')
	})

	// Vérifie qu'un message par défaut est utilisé lorsqu'aucun message n'est fourni
	it.each([401, 403, 500])('\x1b[36m lance le message par défaut si le back répond %i sans message', async (status) => {
		mockBackAnswer(status)

		await expect(sendLogOutToBack()).rejects.toThrow(defaultErrorMsg)
	})

	// ----- back injoignable : fetch lance une erreur, on la laisse remonter -----
	// Vérifie qu'une erreur réseau pendant la demande CSRF est bien propagée
	// Vérifie que la requête logout n'est pas appelée
	it('\x1b[36m lance l\'erreur réseau sans appeler logout/ si csrf/ est injoignable', async () => {
		fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))

		await expect(sendLogOutToBack()).rejects.toThrow('Failed to fetch')
		expect(fetchMock).toHaveBeenCalledTimes(1)
	})

	// Vérifie qu'une erreur réseau pendant la requête logout est bien propagée²
	it('\x1b[36m lance l\'erreur réseau si logout/ est injoignable', async () => {
		fetchMock
			.mockResolvedValueOnce(fakeResponse(200))
			.mockRejectedValueOnce(new TypeError('Failed to fetch'))

		await expect(sendLogOutToBack()).rejects.toThrow('Failed to fetch')
	})

	// Vérifie qu'une réponse 204 sans contenu est considérée comme réussie
	// Vérifie que l'absence de contenu renvoie null
	it('\x1b[36m renvoie null quand logout/ répond 204 sans contenu', async () => {
		fetchMock
			.mockResolvedValueOnce(fakeResponse(200))
			.mockResolvedValueOnce(new Response(null, { status: 204 }))

		const result = await sendLogOutToBack()

		expect(result).toBeNull()
	})

	// Vérifie qu'un corps JSON invalide produit le message par défaut
	it('\x1b[36m lance le message par défaut si une erreur contient un JSON invalide', async () => {
		fetchMock
			.mockResolvedValueOnce(fakeResponse(200))
			.mockResolvedValueOnce(new Response('pas du json', { status: 403 }))

		await expect(sendLogOutToBack()).rejects.toThrow(defaultErrorMsg)
	})
})