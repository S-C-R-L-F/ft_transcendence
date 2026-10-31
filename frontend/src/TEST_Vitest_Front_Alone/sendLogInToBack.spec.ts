/**
 * Tests unitaires de sendLogInToBack
 *
 * Ces tests vérifient que la fonction
 * - demande un cookie CSRF avant d'appeler login
 * - appelle les bonnes URLs dans le bon ordre
 * - envoie une requête POST au format JSON
 * - inclut les cookies dans la requête
 * - transmet le jeton CSRF dans l'en-tête
 * - utilise un jeton vide lorsque le cookie CSRF est absent
 * - renvoie les données reçues lorsque la connexion réussit
 * - renvoie null lorsque la réponse réussie ne contient pas de JSON valide
 * - lance le message du backend pour une erreur de champ
 * - lance le message du backend lorsque les identifiants sont incorrects
 * - utilise un message par défaut lorsqu'une erreur ne contient aucun message
 * - utilise un message par défaut pour les réponses 400, 401, 403, 404 et 500 sans message
 * - laisse remonter un TypeError lorsque la demande du cookie CSRF échoue
 * - n'appelle pas login lorsque la demande du cookie CSRF échoue
 * - laisse remonter un TypeError lorsque la requête login échoue
 * - lance une Error ordinaire lorsque le backend refuse la connexion
 * - ne transforme pas une erreur du backend en TypeError
 * - renvoie null lorsque le backend répond 204 sans contenu
 * - utilise le message par défaut lorsque le backend renvoie une erreur avec un JSON invalide
 *
 * Les appels réseau sont remplacés par fetchMock
 * La fonction getCookie est remplacée par un mock
 * Les réponses du backend sont fabriquées directement dans les tests
 * Les mocks sont réinitialisés avant chaque test
 */

// @cible: src/services/site/sendLogInToBack.ts

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { sendLogInToBack } from '@/services/site/sendLogInToBack'
import { getCookie } from '@/services/site/getCookie'

// getCookie lit document.cookie : on le remplace par une fausse fonction qu'on pilote
// (extractBackendMessage n'est pas remplacé : c'est une fonction simple, on la laisse travailler pour de vrai)
vi.mock('@/services/site/getCookie', () => ({ getCookie: vi.fn() }))

const csrfUrl = 'https://localhost:8443/api/csrf/'
const loginUrl = 'https://localhost:8443/api/login/'
const userName = 'machintruc'
const userPassword = 'motdepasse'
const defaultErrorMsg = 'Une erreur est survenue, réessaie plus tard.'
const fetchMock = vi.fn()   // fausse version de fetch (aucune vraie requête réseau)

// fabrique une fausse réponse du back
function fakeResponse(status: number, body: unknown = null) {
	return new Response(body ? JSON.stringify(body) : null, { status })
}

// La fonction fait 2 fetch : d'abord csrf/ (on répond 200), puis login/ avec le statut et le corps voulus
function mockBackAnswer(status: number, body: unknown = null) {
	fetchMock
		.mockResolvedValueOnce(fakeResponse(200))
		.mockResolvedValueOnce(fakeResponse(status, body))
}

// retrouve l'appel fait vers login/
function loginCall() {
	return fetchMock.mock.calls.find(([url]) => url === loginUrl)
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

describe('sendLogInToBack', () => {
	// ----- les requêtes envoyées -----
	// Vérifie que le cookie CSRF est demandé avant la requête de connexion
	// Vérifie que les deux requêtes utilisent les bonnes URLs
	it('\x1b[36m demande le cookie CSRF (csrf/) avant d\'appeler login/', async () => {
		mockBackAnswer(200, { username: userName })

		await sendLogInToBack(userName, userPassword)

		expect(fetchMock).toHaveBeenCalledTimes(2)
		expect(fetchMock).toHaveBeenNthCalledWith(1, csrfUrl, { credentials: 'include' })
		expect(fetchMock.mock.calls[1][0]).toBe(loginUrl)
	})

	// Vérifie que les identifiants sont envoyés avec la méthode POST
	// Vérifie que les cookies et le jeton CSRF sont inclus dans la requête
	it('\x1b[36m envoie un POST JSON avec les cookies, le jeton CSRF et les identifiants', async () => {
		mockBackAnswer(200, { username: userName })

		await sendLogInToBack(userName, userPassword)

		// toEqual vérifie l'objet en entier : rien de plus, rien de moins
		expect(loginCall()?.[1]).toEqual({
			method: 'POST',
			credentials: 'include',
			headers: { 'Content-Type': 'application/json', 'X-CSRFToken': 'faux-jeton-csrf' },
			body: JSON.stringify({ username: userName, password: userPassword }),
		})
		expect(getCookie).toHaveBeenCalledWith('csrftoken')
	})

	// Vérifie qu'un jeton CSRF vide est envoyé lorsque le cookie est absent
	it('\x1b[36m envoie un jeton vide si le cookie csrftoken est absent', async () => {
		vi.mocked(getCookie).mockReturnValue(null)
		mockBackAnswer(200, { username: userName })

		await sendLogInToBack(userName, userPassword)

		expect(loginCall()?.[1]).toMatchObject({ headers: { 'X-CSRFToken': '' } })
	})

	// ----- réponse OK -----
	// Vérifie que les données JSON du backend sont renvoyées après une connexion réussie
	it('\x1b[36m renvoie la réponse du back quand login/ répond 200', async () => {
		mockBackAnswer(200, { username: userName })

		const result = await sendLogInToBack(userName, userPassword)

		expect(result).toEqual({ username: userName })
	})

	// Vérifie qu'une réponse réussie contenant un JSON invalide renvoie null
	it('\x1b[36m renvoie null quand login/ répond 200 mais que le corps n\'est pas du JSON valide', async () => {
		fetchMock
			.mockResolvedValueOnce(fakeResponse(200))
			.mockResolvedValueOnce(new Response('pas du json', { status: 200 }))

		const result = await sendLogInToBack(userName, userPassword)

		expect(result).toBeNull()
	})

	// ----- réponse refusée : on lance une Error pour le catch de LoginView.vue -----
	// rejects.toThrow('texte') vérifie que la promesse échoue avec une erreur dont le message contient ce texte
	// Vérifie que le message associé à un champ est transmis à l'appelant
	it('\x1b[36m lance le message du back pour une erreur de champ (400)', async () => {
		mockBackAnswer(400, { username: ['Pseudo déjà utilisé.'] })

		await expect(sendLogInToBack(userName, userPassword)).rejects.toThrow('Pseudo déjà utilisé.')
	})

	// Vérifie que le message d'identifiants incorrects est transmis à l'appelant
	it('\x1b[36m lance le message du back pour de mauvais identifiants (401)', async () => {
		mockBackAnswer(401, { detail: 'No active account found with the given credentials' })

		await expect(sendLogInToBack(userName, userPassword)).rejects.toThrow('No active account found with the given credentials')
	})

	// Vérifie qu'un message par défaut est utilisé lorsqu'aucun message n'est fourni
	it.each([400, 401, 403, 404, 500])('\x1b[36m lance le message par défaut si le back répond %i sans message', async (status) => {
		mockBackAnswer(status)

		await expect(sendLogInToBack(userName, userPassword)).rejects.toThrow(defaultErrorMsg)
	})

	// ----- back injoignable : fetch lance un TypeError, on le laisse remonter tel quel -----
	// LoginView.vue repose sur "receivedError instanceof TypeError" pour afficher "Impossible de joindre le serveur"
	// toThrow(TypeError) vérifie que l'erreur lancée est bien un TypeError (et pas seulement qu'elle a le bon texte)
	// Vérifie qu'une erreur réseau pendant la demande CSRF est bien identifiée comme un TypeError
	// Vérifie que la requête login n'est pas appelée
	it('\x1b[36m lance un TypeError sans appeler login/ si csrf/ est injoignable', async () => {
		fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))

		await expect(sendLogInToBack(userName, userPassword)).rejects.toThrow(TypeError)
		expect(fetchMock).toHaveBeenCalledTimes(1)
	})

	// Vérifie qu'une erreur réseau pendant la requête login est bien identifiée comme un TypeError
	it('\x1b[36m lance un TypeError si login/ est injoignable', async () => {
		fetchMock
			.mockResolvedValueOnce(fakeResponse(200))
			.mockRejectedValueOnce(new TypeError('Failed to fetch'))

		await expect(sendLogInToBack(userName, userPassword)).rejects.toThrow(TypeError)
	})

	// Un refus du back (401...) doit lancer une Error ordinaire : si c'était un TypeError,
	// LoginView.vue afficherait "Impossible de joindre le serveur" au lieu du message du back
	// Vérifie qu'une erreur du backend est une Error ordinaire
	// Vérifie qu'elle n'est pas confondue avec une erreur réseau
	it('\x1b[36m lance une Error ordinaire (pas un TypeError) quand le back refuse', async () => {
		mockBackAnswer(401, { detail: 'No active account found with the given credentials' })

		// .catch(...) récupère l'erreur au lieu de la laisser faire échouer le test
		const receivedError = await sendLogInToBack(userName, userPassword).catch((error) => error)

		expect(receivedError).toBeInstanceOf(Error)
		// un TypeError est aussi une Error : il faut donc vérifier explicitement que ce n'en est pas un
		expect(receivedError).not.toBeInstanceOf(TypeError)
		expect(receivedError.message).toBe('No active account found with the given credentials')
	})

	// Vérifie qu'une réponse 204 sans contenu est considérée comme réussie
	// Vérifie que l'absence de contenu renvoie null
	it('\x1b[36m renvoie null quand login/ répond 204 sans contenu', async () => {
		fetchMock
			.mockResolvedValueOnce(fakeResponse(200))
			.mockResolvedValueOnce(new Response(null, { status: 204 }))

		const result = await sendLogInToBack(userName, userPassword)

		expect(result).toBeNull()
	})

	// Vérifie qu'un corps JSON invalide produit le message d'erreur par défaut
	it('\x1b[36m lance le message par défaut si une erreur contient un JSON invalide', async () => {
		fetchMock
			.mockResolvedValueOnce(fakeResponse(200))
			.mockResolvedValueOnce(new Response('pas du json', { status: 400 }))

		await expect(
			sendLogInToBack(userName, userPassword),
		).rejects.toThrow(defaultErrorMsg)
	})
})