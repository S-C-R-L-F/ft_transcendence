/**
 * Tests unitaires de sendAuthRequestToBack
 *
 * Ces tests vérifient que la fonction
 * - envoie une requête avec les cookies inclus
 * - retourne directement la réponse lorsque le token est valide
 * - retourne directement les réponses 403, 404 et 500 sans refresh
 * - transmet les options fournies par l'appelant
 * - impose toujours credentials à include
 * - demande un refresh lorsque le backend répond 401
 * - rejoue la requête initiale après un refresh réussi
 * - conserve la même URL et les mêmes options lors de la requête rejouée
 * - retourne la réponse obtenue après la requête rejouée
 * - retourne la réponse 401 lorsque le refresh échoue
 * - déconnecte l'utilisateur lorsque le refresh échoue
 * - redirige l'utilisateur vers login lorsque le refresh échoue
 * - ne rejoue pas la requête lorsque le refresh échoue
 * - retourne la réponse obtenue lorsque la requête rejouée échoue encore
 * - ne déclenche pas de second refresh après un nouvel échec 401
 * - retourne une réponse 503 lorsque le backend est inaccessible
 * - ne déconnecte pas l'utilisateur lors d'une erreur réseau
 * - ne redirige pas l'utilisateur lors d'une erreur réseau
 * - retourne une réponse 503 lorsque le refresh provoque une erreur
 * - retourne une réponse 503 lorsque la requête rejouée provoque une erreur
 *
 * Les appels réseau sont remplacés par fetchMock
 * La fonction sendRefreshTokenToBack est remplacée par un mock
 * Le store d'authentification et le router sont également remplacés par des mocks
 * Les mocks sont réinitialisés avant chaque test
 */
	
// @cible: src/services/site/sendAuthRequestToBack.ts

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import router from '@/router'
import { useAuthentificationStore } from '@/stores/site/authentificationState'
import { sendRefreshTokenToBack } from '@/services/site/sendRefreshTokenToBack'
import { sendAuthRequestToBack } from '@/services/site/sendAuthRequestToBack'

// On remplace les 3 dépendances par de fausses versions
// vi.mock remplace un fichier importé par une fausse version.
// Ici le wrapper utilisera ces faux fichiers : pas de vrai router, pas de vrai store, pas de vrai refresh
// vi.fn() = fausse fonction qui retient combien de fois et avec quoi elle a été appelée
vi.mock('@/router', () => ({ default: { push: vi.fn() } }))
vi.mock('@/stores/site/authentificationState', () => ({ useAuthentificationStore: vi.fn() }))
vi.mock('@/services/site/sendRefreshTokenToBack', () => ({ sendRefreshTokenToBack: vi.fn() }))

describe('sendAuthRequestToBack', () =>
{
	const url = '/api/profile'
	const setLogOut = vi.fn()   // fausse version de authentificationStore.setLogOut
	const fetchMock = vi.fn()   // fausse version de fetch (aucune vraie requête réseau)

	// beforeEach s'exécute avant CHAQUE test : on repart d'un état propre
	beforeEach(() =>
	{
		// supprime les console.log du code
		vi.spyOn(console, 'log').mockImplementation(() => {})
		vi.clearAllMocks() // remet à zéro les compteurs d'appels
		// Le wrapper appelle useAuthentificationStore() : on lui donne un faux store
		// qui contient seulement setLogOut
		vi.mocked(useAuthentificationStore).mockReturnValue({ setLogOut } as any)
		// Le wrapper appelle fetch : on met notre fausse fonction à la place du vrai fetch
		vi.stubGlobal('fetch', fetchMock)
	})

	// afterEach s'exécute après CHAQUE test : on remet le vrai fetch
	afterEach(() =>
	{
		vi.unstubAllGlobals()
	})
	
	// Vérifie qu'une réponse valide est retournée directement (le back ne répond pas 401)
	// Vérifie que le token n'est pas renouvelé
	it('\x1b[36m retourne la réponse directement, l\'access token est valide (le back ne répond pas 401)', async () =>
	{
		// mockResolvedValueOnce : le prochain appel à fetch renverra cette réponse (200)
		fetchMock.mockResolvedValueOnce(new Response(null, { status: 200 }))

		const response = await sendAuthRequestToBack(url)

		expect(response.status).toBe(200)               // on a bien reçu le 200
		expect(fetchMock).toHaveBeenCalledTimes(1)      // une seule requête envoyée
		// sans options, la requête contient uniquement credentials: 'include' (pour envoyer les cookies)
		expect(fetchMock).toHaveBeenCalledWith(url, { credentials: 'include' })
		expect(sendRefreshTokenToBack).not.toHaveBeenCalled() // aucun refresh demandé
	})

	// it.each lance le même test une fois par valeur de la liste : 403, 404 puis 500
	// Vérifie que les réponses différentes de 401 sont retournées directement
	// Vérifie qu'aucun refresh ni aucune déconnexion ne sont effectués
	it.each([403, 404, 500])('\x1b[36m retourne la réponse telle quelle sans refresh pour un statut %i', async (status) =>
	{
		fetchMock.mockResolvedValueOnce(new Response(null, { status }))

		const response = await sendAuthRequestToBack(url)

		expect(response.status).toBe(status)
		expect(fetchMock).toHaveBeenCalledTimes(1)
		expect(sendRefreshTokenToBack).not.toHaveBeenCalled()
		expect(setLogOut).not.toHaveBeenCalled()
		expect(router.push).not.toHaveBeenCalled()
	})

	// Vérifie que les options fournies par l'appelant sont conservées
	// Vérifie que credentials est toujours défini sur include
	it('\x1b[36m transmet les options de l\'appelant et impose credentials: include', async () =>
	{
		fetchMock.mockResolvedValueOnce(new Response(null, { status: 200 }))
		// l'appelant passe 'omit' : le wrapper doit le remplacer par 'include'
		const options = {
			method: 'POST',
			headers: { 'X-CSRFToken': 'abc' },
			body: '{"score":5}',
			credentials: 'omit' as const,
		}

		await sendAuthRequestToBack(url, options)

		expect(fetchMock).toHaveBeenCalledWith(url, {
			method: 'POST',
			headers: { 'X-CSRFToken': 'abc' },
			body: '{"score":5}',
			credentials: 'include',
		})
	})

	// Vérifie qu'un access token expiré déclenche un refresh
	// Vérifie que la requête initiale est rejouée après un refresh réussi
	it('\x1b[36m access token expiré (401) mais refresh token valide', async () =>
	{
		fetchMock
			.mockResolvedValueOnce(new Response(null, { status: 401 })) // 1er appel de fetch : 401
			.mockResolvedValueOnce(new Response(null, { status: 200 })) // 2e appel (requête rejouée) : 200
		// le faux sendRefreshTokenToBack répond "refresh token valide"
		vi.mocked(sendRefreshTokenToBack).mockResolvedValue(true)

		const response = await sendAuthRequestToBack(url, { method: 'POST', body: 'x' })

		expect(sendRefreshTokenToBack).toHaveBeenCalledTimes(1) // un refresh a été demandé
		expect(fetchMock).toHaveBeenCalledTimes(2)              // requête initiale + requête rejouée
		// la requête rejouée est identique à la requête initiale (même url, mêmes options)
		expect(fetchMock.mock.calls[1]).toEqual(fetchMock.mock.calls[0])
		expect(response.status).toBe(200)                       // l'utilisateur reçoit le 200 final
		expect(setLogOut).not.toHaveBeenCalled()                // il n'est pas déconnecté
		expect(router.push).not.toHaveBeenCalled()              // il n'est pas redirigé
	})

	// refresh réussi mais la requête rejouée échoue encore
	// Vérifie que la réponse de la requête rejouée est retournée
	// Vérifie qu'aucun second refresh n'est effectué
	it.each([401, 500])('\x1b[36m renvoie la réponse telle quelle si la requête rejouée répond %i', async (status) =>
	{
		fetchMock
			.mockResolvedValueOnce(new Response(null, { status: 401 }))
			.mockResolvedValueOnce(new Response(null, { status }))
		vi.mocked(sendRefreshTokenToBack).mockResolvedValue(true)

		const response = await sendAuthRequestToBack(url)

		expect(response.status).toBe(status)
		expect(sendRefreshTokenToBack).toHaveBeenCalledTimes(1) // pas de 2e refresh : pas de boucle
		expect(fetchMock).toHaveBeenCalledTimes(2)
		expect(setLogOut).not.toHaveBeenCalled()
		expect(router.push).not.toHaveBeenCalled()
	})

	// access token expiré (401) ET refresh token invalide
	// Vérifie que l'utilisateur est déconnecté lorsque le refresh échoue
	// Vérifie qu'il est redirigé vers la page de connexion
	// Vérifie que la requête initiale n'est pas rejouée
	it('\x1b[36m access token expiré (401) ET refresh token invalide: déconnecte et redirige vers /login', async () =>
	{
		fetchMock.mockResolvedValueOnce(new Response(null, { status: 401 }))
		// le faux sendRefreshTokenToBack répond "refresh token invalide"
		vi.mocked(sendRefreshTokenToBack).mockResolvedValue(false)

		const response = await sendAuthRequestToBack(url)

		expect(setLogOut).toHaveBeenCalledTimes(1)      // l'utilisateur est déconnecté
		expect(router.push).toHaveBeenCalledWith('/login') // et redirigé vers /login
		expect(fetchMock).toHaveBeenCalledTimes(1)      // la requête n'est PAS rejouée
		expect(response.status).toBe(401)               // la réponse retournée est la 401
	})

	// Vérifie qu'une erreur réseau lors de la première requête renvoie une réponse 503
	// Vérifie que l'utilisateur reste connecté
	it('\x1b[36m renvoie 503 sans refresh ni déconnexion si le back est injoignable', async () =>
	{
		// mockRejectedValueOnce : fetch lance une erreur, comme quand le back est éteint
		fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))

		const response = await sendAuthRequestToBack(url)

		expect(response.status).toBe(503)
		expect(sendRefreshTokenToBack).not.toHaveBeenCalled()
		expect(setLogOut).not.toHaveBeenCalled()         // l'utilisateur reste connecté
		expect(router.push).not.toHaveBeenCalled()       // pas de redirection vers /login
	})

	// Vérifie qu'une erreur pendant le refresh renvoie une réponse 503
	// Vérifie que l'utilisateur n'est pas déconnecté lors d'une erreur réseau
	it('\x1b[36m renvoie 503 sans déconnexion si le back tombe pendant le refresh', async () =>
	{
		fetchMock.mockResolvedValueOnce(new Response(null, { status: 401 }))
		// le faux sendRefreshTokenToBack lance une erreur au lieu de répondre true/false
		vi.mocked(sendRefreshTokenToBack).mockRejectedValue(new TypeError('Failed to fetch'))

		const response = await sendAuthRequestToBack(url)

		expect(response.status).toBe(503)
		expect(setLogOut).not.toHaveBeenCalled()
		expect(router.push).not.toHaveBeenCalled()
	})

	// Vérifie qu'une erreur pendant la requête rejouée renvoie une réponse 503
	// Vérifie que l'utilisateur n'est pas déconnecté lors d'une erreur réseau
	it('\x1b[36m renvoie 503 sans déconnexion si le back tombe pendant la requête rejouée', async () =>
	{
		fetchMock
			.mockResolvedValueOnce(new Response(null, { status: 401 }))
			.mockRejectedValueOnce(new TypeError('Failed to fetch'))
		vi.mocked(sendRefreshTokenToBack).mockResolvedValue(true)

		const response = await sendAuthRequestToBack(url)

		expect(response.status).toBe(503)
		expect(fetchMock).toHaveBeenCalledTimes(2)
		expect(setLogOut).not.toHaveBeenCalled()
		expect(router.push).not.toHaveBeenCalled()
	})

	// Vérifie qu'une erreur de navigation est transformée en réponse 503
	// Vérifie que le store reste déconnecté après l'échec du refresh
	it('\x1b[36m renvoie 503 si la redirection vers login échoue', async () => {
		fetchMock.mockResolvedValueOnce(new Response(null, { status: 401 }))
		vi.mocked(sendRefreshTokenToBack).mockResolvedValue(false)
		vi.mocked(router.push).mockRejectedValueOnce(new Error('Navigation failed'))

		const response = await sendAuthRequestToBack(url)

		expect(response.status).toBe(503)
		expect(setLogOut).toHaveBeenCalledTimes(1)
		expect(router.push).toHaveBeenCalledWith('/login')
	})
})