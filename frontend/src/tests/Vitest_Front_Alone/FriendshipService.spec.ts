import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { getCookie } from '@/services/site/getCookie'
import { sendAuthRequestToBack } from '@/services/site/sendAuthRequestToBack'
import {
	decideFriendRequest,
	deleteFriendship,
	findUserByUsername,
	getFriendships,
	sendFriendRequest,
} from '@/services/site/Friendship'

vi.mock('@/services/site/getCookie', () => ({ getCookie: vi.fn() }))
vi.mock('@/services/site/sendAuthRequestToBack', () => ({ sendAuthRequestToBack: vi.fn() }))

const fetchMock = vi.fn()

function jsonResponse(status: number, body: unknown) {
	return new Response(JSON.stringify(body), {
		status,
		headers: { 'Content-Type': 'application/json' },
	})
}

beforeEach(() => {
	vi.clearAllMocks()
	vi.mocked(getCookie).mockReturnValue('csrf-test')
	fetchMock.mockReset()
	fetchMock.mockResolvedValue(new Response(null, { status: 200 }))
	vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
	vi.unstubAllGlobals()
})

describe('Friendship service', () => {
	it('charge la liste d’amis depuis le bon endpoint', async () => {
		const friendships = [{ id: 4, requester: 1, addressee: 2 }]
		vi.mocked(sendAuthRequestToBack).mockResolvedValueOnce(jsonResponse(200, friendships))

		await expect(getFriendships('friends/')).resolves.toEqual(friendships)

		expect(sendAuthRequestToBack).toHaveBeenCalledWith('/api/friendships/friends/')
	})

	it('recherche un utilisateur avec un GET et encode son nom dans l’URL', async () => {
		vi.mocked(sendAuthRequestToBack).mockResolvedValueOnce(
			jsonResponse(200, { id: 42, username: 'Perceval' }),
		)

		await expect(findUserByUsername(' Perceval ')).resolves.toEqual({
			id: 42,
			username: 'Perceval',
		})

		expect(sendAuthRequestToBack).toHaveBeenCalledWith('/api/users/lookup/?username=Perceval')
	})

	it('charge les demandes reçues et envoyées sur leurs endpoints respectifs', async () => {
		vi.mocked(sendAuthRequestToBack)
			.mockResolvedValueOnce(jsonResponse(200, []))
			.mockResolvedValueOnce(jsonResponse(200, []))

		await getFriendships('received/')
		await getFriendships('sent/')

		expect(sendAuthRequestToBack).toHaveBeenNthCalledWith(1, '/api/friendships/received/')
		expect(sendAuthRequestToBack).toHaveBeenNthCalledWith(2, '/api/friendships/sent/')
	})

	it('envoie une demande en POST avec l’id du destinataire et le jeton CSRF', async () => {
		vi.mocked(sendAuthRequestToBack).mockResolvedValueOnce(jsonResponse(201, { id: 7 }))

		await sendFriendRequest(42)

		expect(fetchMock).toHaveBeenCalledWith('/api/csrf/', { credentials: 'include' })
		expect(getCookie).toHaveBeenCalledWith('csrftoken')
		expect(sendAuthRequestToBack).toHaveBeenCalledWith('/api/friendships/', {
			method: 'POST',
			headers: {
				'X-CSRFToken': 'csrf-test',
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({ addressee: 42 }),
		})
	})

	it.each(['accept', 'reject'] as const)(
		'envoie la décision "%s" en POST',
		async (decision: 'accept' | 'reject') => {
			vi.mocked(sendAuthRequestToBack).mockResolvedValueOnce(jsonResponse(200, { detail: 'OK' }))

			await decideFriendRequest(7, decision)

			expect(sendAuthRequestToBack).toHaveBeenCalledWith(`/api/friendships/7/${decision}/`, {
				method: 'POST',
				headers: { 'X-CSRFToken': 'csrf-test' },
			})
		},
	)

	it('supprime ou annule une relation avec DELETE', async () => {
		vi.mocked(sendAuthRequestToBack).mockResolvedValueOnce(new Response(null, { status: 204 }))

		await expect(deleteFriendship(7)).resolves.toBeUndefined()

		expect(sendAuthRequestToBack).toHaveBeenCalledWith('/api/friendships/7/', {
			method: 'DELETE',
			headers: { 'X-CSRFToken': 'csrf-test' },
		})
	})

	it('transmet le message du backend lorsqu’une demande échoue en 400', async () => {
		vi.mocked(sendAuthRequestToBack).mockResolvedValueOnce(
			jsonResponse(400, { addressee: ["Demande d'ajout déjà faite."] }),
		)

		await expect(sendFriendRequest(42)).rejects.toThrow("Demande d'ajout déjà faite.")
	})

	it('n’envoie pas la mutation si la récupération du cookie CSRF échoue', async () => {
		fetchMock.mockResolvedValueOnce(new Response(null, { status: 403 }))

		await expect(sendFriendRequest(42)).rejects.toThrow(
			'Impossible d’obtenir le jeton CSRF (HTTP 403).',
		)
		expect(sendAuthRequestToBack).not.toHaveBeenCalled()
	})
})

// import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
// import { sendLogOutToBack } from '@/services/site/sendLogOutToBack'
// import { getCookie } from '@/services/site/getCookie'

// // getCookie lit document.cookie : on le remplace par une fausse fonction qu'on pilote
// vi.mock('@/services/site/getCookie', () => ({ getCookie: vi.fn() }))

// const csrfUrl = '/api/csrf/'
// const logoutUrl = '/api/logout/'
// const defaultErrorMsg = 'Une erreur est survenue, réessaie plus tard.'
// const fetchMock = vi.fn()

// function fakeResponse(status: number, body: unknown = null) {
//     return new Response(body ? JSON.stringify(body) : null, { status })
// }

// // La fonction fait 2 fetch : d'abord csrf/ (on répond 200), puis logout/ avec le statut et le corps voulus
// function mockBackAnswer(status: number, body: unknown = null) {
//     fetchMock
//         .mockResolvedValueOnce(fakeResponse(200))
//         .mockResolvedValueOnce(fakeResponse(status, body))
// }

// // retrouve l'appel fait vers logout/
// function logoutCall() {
//     return fetchMock.mock.calls.find(([url]) => url === logoutUrl)
// }

// beforeEach(() => {
//     // supprime les console.error du code
//     vi.spyOn(console, 'error').mockImplementation(() => {})
//     fetchMock.mockReset()
//     vi.mocked(getCookie).mockReset()
//     vi.mocked(getCookie).mockReturnValue('faux-jeton-csrf')
//     vi.stubGlobal('fetch', fetchMock)
// })

// afterEach(() => {
//     vi.unstubAllGlobals()
//     vi.restoreAllMocks()
// })

// describe('sendLogOutToBack', () => {
//     // ----- les requêtes envoyées -----
//     // Vérifie que le cookie CSRF est demandé avant la requête de déconnexion
//     // Vérifie que les deux requêtes utilisent les bonnes URLs
//     it('\x1b[36m demande le cookie CSRF (csrf/) avant d\'appeler logout/', async () => {
//         mockBackAnswer(200, { detail: 'Déconnexion réussie' })

//         await sendLogOutToBack()

//         expect(fetchMock).toHaveBeenCalledTimes(2)
//         expect(fetchMock).toHaveBeenNthCalledWith(1, csrfUrl, { credentials: 'include' })
//         expect(fetchMock.mock.calls[1][0]).toBe(logoutUrl)
//     })

//     // Vérifie que la déconnexion utilise POST avec les cookies et le jeton CSRF
//     // Vérifie qu'aucun body ni Content-Type n'est envoyé
//     it('\x1b[36m envoie un POST avec les cookies et le jeton CSRF, sans body ni Content-Type', async () => {
//         mockBackAnswer(200, { detail: 'Déconnexion réussie' })

//         await sendLogOutToBack()

//         // toEqual vérifie l'objet en entier : s'il y avait un body ou un Content-Type en plus, le test échouerait
//         expect(logoutCall()?.[1]).toEqual({
//             method: 'POST',
//             credentials: 'include',
//             headers: { 'X-CSRFToken': 'faux-jeton-csrf' },
//         })
//         expect(getCookie).toHaveBeenCalledWith('csrftoken')
//     })

//     // Vérifie qu'un jeton vide est envoyé si le cookie csrftoken est absent
//     it('\x1b[36m envoie un jeton vide si le cookie csrftoken est absent', async () => {
//         vi.mocked(getCookie).mockReturnValue(null)
//         mockBackAnswer(200, { detail: 'Déconnexion réussie' })

//         await sendLogOutToBack()

//         expect(logoutCall()?.[1]).toMatchObject({ headers: { 'X-CSRFToken': '' } })
//     })

//     // ----- réponse OK -----
//     // Vérifie que les données JSON du backend sont renvoyées après une déconnexion réussie
//     it('\x1b[36m renvoie la réponse du back quand logout/ répond 200', async () => {
//         mockBackAnswer(200, { detail: 'Déconnexion réussie' })

//         const result = await sendLogOutToBack()

//         // si la fonction lançait une erreur, ce test échouerait ici
//         expect(result).toEqual({ detail: 'Déconnexion réussie' })
//     })

//     // Vérifie qu'une réponse réussie sans contenu renvoie null
//     it('\x1b[36m renvoie null quand logout/ répond 200 avec une réponse vide', async () => {
//         mockBackAnswer(200)

//         const result = await sendLogOutToBack()

//         expect(result).toBeNull()
//     })

//     // ----- réponse refusée : on lance une Error pour le catch de handleLogout -----
//     // Vérifie que le message fourni par le backend est transmis à l'appelant
//     it('\x1b[36m lance le message du back quand il répond 403 (CSRF refusé)', async () => {
//         mockBackAnswer(403, { detail: 'CSRF Failed' })

//         // rejects.toThrow('texte') vérifie que la promesse échoue avec une erreur dont le message contient ce texte
//         await expect(sendLogOutToBack()).rejects.toThrow('CSRF Failed')
//     })

//     // Vérifie qu'un message par défaut est utilisé lorsqu'aucun message n'est fourni
//     it.each([401, 403, 500])('\x1b[36m lance le message par défaut si le back répond %i sans message', async (status) => {
//         mockBackAnswer(status)

//         await expect(sendLogOutToBack()).rejects.toThrow(defaultErrorMsg)
//     })

//     // ----- back injoignable : fetch lance une erreur, on la laisse remonter -----
//     // Vérifie qu'une erreur réseau pendant la demande CSRF est bien propagée
//     // Vérifie que la requête logout n'est pas appelée
//     it('\x1b[36m lance l\'erreur réseau sans appeler logout/ si csrf/ est injoignable', async () => {
//         fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))

//         await expect(sendLogOutToBack()).rejects.toThrow('Failed to fetch')
//         expect(fetchMock).toHaveBeenCalledTimes(1)
//     })

//     // Vérifie qu'une erreur réseau pendant la requête logout est bien propagée²
//     it('\x1b[36m lance l\'erreur réseau si logout/ est injoignable', async () => {
//         fetchMock
//             .mockResolvedValueOnce(fakeResponse(200))
//             .mockRejectedValueOnce(new TypeError('Failed to fetch'))

//         await expect(sendLogOutToBack()).rejects.toThrow('Failed to fetch')
//     })

//     // Vérifie qu'une réponse 204 sans contenu est considérée comme réussie
//     // Vérifie que l'absence de contenu renvoie null
//     it('\x1b[36m renvoie null quand logout/ répond 204 sans contenu', async () => {
//         fetchMock
//             .mockResolvedValueOnce(fakeResponse(200))
//             .mockResolvedValueOnce(new Response(null, { status: 204 }))

//         const result = await sendLogOutToBack()

//         expect(result).toBeNull()
//     })

//     // Vérifie qu'un corps JSON invalide produit le message par défaut
//     it('\x1b[36m lance le message par défaut si une erreur contient un JSON invalide', async () => {
//         fetchMock
//             .mockResolvedValueOnce(fakeResponse(200))
//             .mockResolvedValueOnce(new Response('pas du json', { status: 403 }))

//         await expect(sendLogOutToBack()).rejects.toThrow(defaultErrorMsg)
//     })
// })