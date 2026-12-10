/**
 * Fichier de test unitaire pour la fonction `sendAuthRequestToBack`.
 * 
 * Résumé des tests :
 * - Vérifie l'exécution séquentielle (vérification de la session en amont, puis exécution de la requête protégée).
 * - Valide la transmission correcte des options tout en forçant `credentials: 'include'`.
 * - Gère les réponses HTTP standard de la ressource protégée (200, 403, 404, 500, 401).
 * - Valide la gestion des sessions expirées ou invalides (`authenticated: false`) : déconnexion, redirection vers `/login`, blocage de la requête et retour d'un statut 401.
 * - Gère les pannes ou indisponibilités du back-end lors de la vérification de session ou de l'appel protégé (retour d'un statut 503 sans déconnexion intempestive).
 * - Gère les erreurs de navigation du routeur lors d'une redirection de déconnexion.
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
	function sentHeaders(): Headers {
		const init = fetchMock.mock.calls[0]![1] as RequestInit
		return init.headers as Headers
	}
	beforeEach(() =>
	{
		vi.spyOn(console, 'log').mockImplementation(() => {})
		vi.clearAllMocks()
		// mockReset vide aussi les réponses programmées d'un test précédent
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

	// Vérifie qu'en cas de session valide, la vérification s'effectue bien avant la requête protégée et que celle-ci aboutit.
	it('\x1b[36m session valide : vérifie la session AVANT, puis retourne la réponse de la requête', async () =>
	{
		vi.mocked(fetchSessionFromBack).mockResolvedValueOnce(sessionResponse(true))
		fetchMock.mockResolvedValueOnce(new Response(null, { status: 200 }))
		const response = await sendAuthRequestToBack(url)
		expect(response.status).toBe(200)
		expect(fetchSessionFromBack).toHaveBeenCalledTimes(1)
		expect(fetchMock).toHaveBeenCalledTimes(1)
		expect(fetchMock).toHaveBeenCalledWith(url, expect.objectContaining({ credentials: 'include' }))
		// la session est vérifiée avant la requête (c'est ce qui évite le 401 dans la console)
		const sessionCall = vi.mocked(fetchSessionFromBack).mock.invocationCallOrder[0]
		const requestCall = fetchMock.mock.invocationCallOrder[0]
		if (sessionCall === undefined || requestCall === undefined)
			throw new Error('Les appels attendus n ont pas tous été effectués')
		expect(sessionCall).toBeLessThan(requestCall)
		expect(setLogOut).not.toHaveBeenCalled()
		expect(router.push).not.toHaveBeenCalled()
	})

	// Vérifie que le token CSRF lu dans le cookie est envoyé dans l'en-tête X-CSRFToken.
	it('\x1b[36m ajoute le token CSRF du cookie dans le header X-CSRFToken', async () =>
	{
		vi.mocked(fetchSessionFromBack).mockResolvedValueOnce(sessionResponse(true))
		fetchMock.mockResolvedValueOnce(new Response(null, { status: 200 }))
		await sendAuthRequestToBack(url)
		expect(getCookie).toHaveBeenCalledWith('csrftoken')
		expect(sentHeaders().get('X-CSRFToken')).toBe('csrf-test')
	})

	// Vérifie que le token du cookie écrase un X-CSRFToken fourni par l'appelant.
	it('\x1b[36m le token du cookie remplace un X-CSRFToken fourni par l\'appelant', async () =>
	{
		vi.mocked(fetchSessionFromBack).mockResolvedValueOnce(sessionResponse(true))
		fetchMock.mockResolvedValueOnce(new Response(null, { status: 200 }))
		await sendAuthRequestToBack(url, { headers: { 'X-CSRFToken': 'abc' } })
		expect(sentHeaders().get('X-CSRFToken')).toBe('csrf-test')
	})

	// Vérifie qu'un cookie absent donne un header vide, sans planter.
	it('\x1b[36m envoie un X-CSRFToken vide si le cookie csrftoken est absent', async () =>
	{
		vi.mocked(getCookie).mockReturnValue(null)
		vi.mocked(fetchSessionFromBack).mockResolvedValueOnce(sessionResponse(true))
		fetchMock.mockResolvedValueOnce(new Response(null, { status: 200 }))
		const response = await sendAuthRequestToBack(url)
		expect(response.status).toBe(200)
		expect(sentHeaders().get('X-CSRFToken')).toBe('')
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
	// les headers de l'appelant sont conservés
	expect(sentHeaders().get('Content-Type')).toBe('application/json')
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
})