/**
 * Fichier de test unitaire pour la fonction `getCookieInfoFromBack`.
 * 
 * Résumé des tests :
 * - Vérifie la récupération correcte du nom d'utilisateur lorsque la session est active.
 * - Valide le protocole d'appel réseau (requête `csrf/` puis `auth/session/` en POST).
 * - S'assure d'un retour `null` en cas d'absence d'authentification (`authenticated: false`).
 * - Valide la robustesse face aux codes d'erreur HTTP (403, 404, 500, 502).
 * - Gère les réponses corrompues ou incomplètes (JSON invalide, propriétés manquantes, objets nuls).
 * - Gère les pannes réseau (erreurs de fetch au niveau CSRF ou session).
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { getCookieInfoFromBack } from '@/services/site/getCookieInfoFromBack'


//simule getcookies
vi.mock('@/services/site/getCookie', () => ({
    getCookie: vi.fn(() => 'fake-csrf-token')
}))

const CSRF_URL = 'https://localhost:8443/api/csrf/'
const SESSION_URL = 'https://localhost:8443/api/auth/session/'
const fetchMock = vi.fn()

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
    // le code utilise console.log pour les erreurs : on le coupe pour garder des tests lisibles
    vi.spyOn(console, 'log').mockImplementation(() => {})
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
})

describe('getCookieInfoFromBack', () => {
    // Vérifie que id, name, email, avatar et date_joined sont extraits quand l'utilisateur est authentifié.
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

    // Vérifie que avatar vaut null quand il n'est pas fourni par le back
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

    // Vérifie que date_joined vaut null quand il n'est pas fourni par le back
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

    // Vérifie que la fonction ne plante pas et applique les valeurs par défaut
    // quand tous les champs optionnels sont absents en même temps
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

    // Vérifie que des valeurs null explicites du back restent null (et ne plantent pas).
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
    
    // Vérifie le bon enchaînement séquentiel des requêtes (d'abord CSRF, puis la session en POST) sans appels superflus.
    it('\x1b[36m appelle csrf/ puis auth/session/ en POST, et rien d\'autre', async () => {
    mockSessionResponse(
			fakeResponse(200, { authenticated: true, user: { id: 1, username: 'machintruc', email: 'machintruc@to.fr' },}))
                    await getCookieInfoFromBack()
        expect(fetchMock).toHaveBeenCalledTimes(2)
        // 1er appel : création du cookie csrftoken (utile pour un nouveau visiteur)
        expect(fetchMock).toHaveBeenNthCalledWith(1, '/api/csrf/', { credentials: 'include' })
        // 2e appel : POST avec les cookies (le header X-CSRFToken dépend de document.cookie, non vérifié ici)
        expect(fetchMock).toHaveBeenNthCalledWith(2, '/api/auth/session/', expect.objectContaining({ 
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

    // Vérifie que les erreurs HTTP !response.ok(403, 404, 500, 502) lèvent une erreur sans boucler
    it.each([403, 404, 500, 502])('\x1b[36m lance une erreur si auth/session/ répond %i', async (status) => {
        // 403 = CSRF refusé, 502 = back éteint derrière nginx
        mockSessionResponse(fakeResponse(status))
        await expect(getCookieInfoFromBack()).rejects.toThrow(`Vérification de la session impossible, statut : ${status}`)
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

    // Vérifie sans try/catch(getCookieInfoFromBack), user: null avec authenticated: true rejette avec TypeError
        it('\x1b[36m rejette avec TypeError si authenticated: true mais user est null', async () => {
            mockSessionResponse(fakeResponse(200, { authenticated: true, user: null }))
            await expect(getCookieInfoFromBack()).rejects.toThrow(TypeError)
        })

    // Vérifie le comportement lorsque le pseudo et le mail sont des chaînes vides.
    it('\x1b[36m gère une réponse contenant un pseudo et un mail vides', async () => {
        mockSessionResponse(fakeResponse(200, { authenticated: true, user: { id: 3, username: '', email: '' } }))
        const result = await getCookieInfoFromBack()
        expect(result).toEqual({ id: 3, name: '', email: '', avatar: null, date_joined: null })
    })

    // Vérifie l'erreur fetch remonte au lieu de retourner null
    it('\x1b[36m propage l erreur et n\'appelle pas auth/session/ si csrf/ est injoignable', async () => {
        // mockRejectedValueOnce : fetch lance une erreur, comme quand le back est éteint
        fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))
        await expect(getCookieInfoFromBack()).rejects.toThrow('Failed to fetch')
        expect(fetchMock).toHaveBeenCalledTimes(1)
    })

    // Vérifie qu'une coupure réseau survenant pendant le second appel (auth/session/) est gérée proprement.
    it('\x1b[36m propage l erreur si le back devient injoignable pendant auth/session/', async () => {
        fetchMock
            .mockResolvedValueOnce(fakeResponse(200))
            .mockRejectedValueOnce(new TypeError('Failed to fetch'))
        await expect(getCookieInfoFromBack()).rejects.toThrow('Failed to fetch')
                expect(fetchMock).toHaveBeenCalledTimes(2)
    })
})
