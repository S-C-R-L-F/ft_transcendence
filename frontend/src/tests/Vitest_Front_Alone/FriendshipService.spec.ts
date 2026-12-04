import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { getCookie } from '@/services/site/getCookie'
import { sendAuthRequestToBack } from '@/services/site/sendAuthRequestToBack'
import {
	decideFriendRequest,
	deleteFriendship,
	getCurrentUserId,
	getFriendships,
	sendFriendRequest,
	sendFriendRequestByUsername,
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

	it('récupère l’id du demandeur depuis /me/', async () => {
		vi.mocked(sendAuthRequestToBack).mockResolvedValueOnce(
			jsonResponse(200, { success: true, user: { id: 42 } }),
		)

		await expect(getCurrentUserId()).resolves.toBe(42)

		expect(sendAuthRequestToBack).toHaveBeenCalledWith('/api/me/')
	})

	it('envoie une demande avec le username normalisé et reçoit l’id du destinataire', async () => {
		const createdRequest = {
			id: 7,
			addressee: 42,
			status: 'PENDING' as const,
			created_at: '2026-11-30T12:00:00Z',
		}
		vi.mocked(sendAuthRequestToBack).mockResolvedValueOnce(jsonResponse(201, createdRequest))

		await expect(sendFriendRequestByUsername(' Perceval ')).resolves.toEqual(createdRequest)

		expect(fetchMock).toHaveBeenCalledWith('/api/csrf/', { credentials: 'include' })
		expect(sendAuthRequestToBack).toHaveBeenCalledWith('/api/friendships/', {
			method: 'POST',
			headers: {
				'X-CSRFToken': 'csrf-test',
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({ addressee_username: 'Perceval' }),
		})
	})

	it('refuse un username vide sans envoyer de requête', async () => {
		await expect(sendFriendRequestByUsername('   ')).rejects.toThrow('Saisis un nom d`utilisateur.')

		expect(sendAuthRequestToBack).not.toHaveBeenCalled()
		expect(fetchMock).not.toHaveBeenCalled()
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

	it('transmet le message backend quand le serializer refuse un username inconnu', async () => {
		vi.mocked(sendAuthRequestToBack).mockResolvedValueOnce(
			jsonResponse(202, {
				success: false,
				detail: "La demande d'amitié est invalide.",
				errors: { addressee_username: ['Utilisateur introuvable.'] },
			}),
		)

		await expect(sendFriendRequestByUsername('UnknownUser')).rejects.toThrow('Utilisateur introuvable.')
	})

	it('transmet le message backend lorsqu’une demande existe déjà', async () => {
		vi.mocked(sendAuthRequestToBack).mockResolvedValueOnce(
			jsonResponse(202, {
				success: false,
				detail: "La demande d'amitié est invalide.",
				errors: { addressee: ["Demande d'ajout déjà faite."] },
			}),
		)

		await expect(sendFriendRequestByUsername('Perceval')).rejects.toThrow("Demande d'ajout déjà faite.")
	})

	it('n’envoie pas la mutation si la récupération du cookie CSRF échoue', async () => {
		fetchMock.mockResolvedValueOnce(new Response(null, { status: 403 }))

		await expect(sendFriendRequest(42)).rejects.toThrow(
			"Impossible d'obtenir le jeton CSRF (HTTP 403).",
		)
		expect(sendAuthRequestToBack).not.toHaveBeenCalled()
	})
})
