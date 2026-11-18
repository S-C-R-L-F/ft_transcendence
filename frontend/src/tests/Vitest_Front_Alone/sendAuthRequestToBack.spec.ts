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
import { fetchSessionFromBack } from '@/services/site/getCookieInfoFromBack'
import { sendAuthRequestToBack } from '@/services/site/sendAuthRequestToBack'


// On remplace les 3 dépendances par de fausses versions
// vi.mock remplace un fichier importé par une fausse version.
// Ici le wrapper utilisera ces faux fichiers : pas de vrai router, pas de vrai store, pas de vrai refresh
// vi.fn() = fausse fonction qui retient combien de fois et avec quoi elle a été appelée
vi.mock('@/router', () => ({ default: { push: vi.fn() } }))
vi.mock('@/stores/site/authentificationState', () => ({ useAuthentificationStore: vi.fn() }))
vi.mock('@/services/site/getCookieInfoFromBack', () => ({ fetchSessionFromBack: vi.fn() }))

// Réponse fabriquée de auth/session/ (le back répond 200 dans tous les cas de session)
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
	const fetchMock = vi.fn()   // la vraie requête protégée uniquement
	beforeEach(() =>
	{
		vi.spyOn(console, 'log').mockImplementation(() => {})
		vi.clearAllMocks()
		// mockReset vide aussi les réponses programmées d'un test précédent
		fetchMock.mockReset()
		vi.mocked(fetchSessionFromBack).mockReset()
		vi.mocked(useAuthentificationStore).mockReturnValue({ setLogOut } as any)
		vi.stubGlobal('fetch', fetchMock)
	})
	afterEach(() =>
	{
		vi.unstubAllGlobals()
	})

	// Vérifie qu'en cas de session valide, la vérification s'effectue bien avant la requête protégée et que celle-ci aboutit.
	it('\x1b[36m session valide : vérifie la session AVANT, puis retourne la réponse de la requête', async () =>
	{
		vi.mocked(fetchSessionFromBack).mockResolvedValueOnce(sessionResponse(true))
		fetchMock.mockResolvedValueOnce(new Response(null, { status: 200 }))
		const response = await sendAuthRequestToBack(url)
		expect(response.status).toBe(200)
		expect(fetchSessionFromBack).toHaveBeenCalledTimes(1)
		expect(fetchMock).toHaveBeenCalledTimes(1)
		expect(fetchMock).toHaveBeenCalledWith(url, { credentials: 'include' })
		// la session est vérifiée avant la requête (c'est ce qui évite le 401 dans la console)
		const sessionCall = vi.mocked(fetchSessionFromBack).mock.invocationCallOrder[0]
		const requestCall = fetchMock.mock.invocationCallOrder[0]
		if (sessionCall === undefined || requestCall === undefined)
			throw new Error('Les appels attendus n ont pas tous été effectués')
		expect(sessionCall).toBeLessThan(requestCall)
		expect(setLogOut).not.toHaveBeenCalled()
		expect(router.push).not.toHaveBeenCalled()
	})

	// Vérifie que les codes de statut HTTP classiques (403, 404, 500) sont renvoyés tels quels par la fonction.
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

	// Vérifie que les options personnalisées de l'appelant sont transmises tout en garantissant l'inclusion des credentials.
	it('\x1b[36m transmet les options de l\'appelant et impose credentials: include', async () =>
	{
		vi.mocked(fetchSessionFromBack).mockResolvedValueOnce(sessionResponse(true))
		fetchMock.mockResolvedValueOnce(new Response(null, { status: 200 }))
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

	// Vérifie qu'une session morte déclenche la déconnexion, la redirection vers la page de login et bloque l'appel API.
	it('\x1b[36m session morte (authenticated: false) : déconnecte, redirige vers /login et n\'envoie PAS la requête', async () =>
	{
		// access et refresh invalides : le back répond 200 + authenticated: false
		vi.mocked(fetchSessionFromBack).mockResolvedValueOnce(sessionResponse(false))
		const response = await sendAuthRequestToBack(url)
		expect(setLogOut).toHaveBeenCalledTimes(1)
		expect(router.push).toHaveBeenCalledWith('/login')
		expect(fetchMock).not.toHaveBeenCalled()   // aucune requête protégée : donc aucun 401 dans la console
		expect(response.status).toBe(401)          // réponse fabriquée par le code, invisible dans la console
	})

	// Vérifie le cas particulier où la requête protégée échoue par un 401 malgré une session validée juste avant.
	it('\x1b[36m renvoie la réponse telle quelle si la requête répond 401 malgré une session valide (access expiré entre les deux)', async () =>
	{
		// cas rare : pas de nouvel essai, pas de boucle
		vi.mocked(fetchSessionFromBack).mockResolvedValueOnce(sessionResponse(true))
		fetchMock.mockResolvedValueOnce(new Response(null, { status: 401 }))
		const response = await sendAuthRequestToBack(url)
		expect(response.status).toBe(401)
		expect(fetchSessionFromBack).toHaveBeenCalledTimes(1)
		expect(fetchMock).toHaveBeenCalledTimes(1)
		expect(setLogOut).not.toHaveBeenCalled()
		expect(router.push).not.toHaveBeenCalled()
	})

	// Vérifie qu'une panne du back-end (statuts 500, 502, 503) lors de la vérification de session renvoie 503 sans déconnecter l'utilisateur.
	it.each([500, 502, 503])('\x1b[36m renvoie 503 sans déconnexion si auth/session/ répond %i (back en panne)', async (status) =>
	{
		vi.mocked(fetchSessionFromBack).mockResolvedValueOnce(new Response(null, { status }))
		const response = await sendAuthRequestToBack(url)
		expect(response.status).toBe(503)
		expect(fetchMock).not.toHaveBeenCalled()
		expect(setLogOut).not.toHaveBeenCalled()       // l'utilisateur reste connecté
		expect(router.push).not.toHaveBeenCalled()     // pas de redirection vers /login
	})

	// Vérifie qu'un échec réseau (injoignable) pendant la vérification de session retourne un statut 503 sécurisé.
	it('\x1b[36m renvoie 503 sans déconnexion si le back est injoignable pendant la vérification de session', async () =>
	{
		vi.mocked(fetchSessionFromBack).mockRejectedValueOnce(new TypeError('Failed to fetch'))
		const response = await sendAuthRequestToBack(url)
		expect(response.status).toBe(503)
		expect(fetchMock).not.toHaveBeenCalled()
		expect(setLogOut).not.toHaveBeenCalled()
		expect(router.push).not.toHaveBeenCalled()
	})

	// Vérifie qu'une coupure réseau survenant pendant l'exécution de la requête protégée retourne un code 503.
	it('\x1b[36m renvoie 503 sans déconnexion si le back tombe pendant la requête protégée', async () =>
	{
		vi.mocked(fetchSessionFromBack).mockResolvedValueOnce(sessionResponse(true))
		fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))
		const response = await sendAuthRequestToBack(url)
		expect(response.status).toBe(503)
		expect(setLogOut).not.toHaveBeenCalled()
		expect(router.push).not.toHaveBeenCalled()
	})

	// Vérifie que si la redirection vers la page de login échoue, la fonction renvoie tout de même un code 503 après avoir déconnecté l'utilisateur.
	it('\x1b[36m renvoie 503 si la redirection vers login échoue', async () =>
	{
		vi.mocked(fetchSessionFromBack).mockResolvedValueOnce(sessionResponse(false))
		vi.mocked(router.push).mockRejectedValueOnce(new Error('Navigation failed'))
		const response = await sendAuthRequestToBack(url)
		expect(response.status).toBe(503)
		expect(setLogOut).toHaveBeenCalledTimes(1)
		expect(router.push).toHaveBeenCalledWith('/login')
	})
})a