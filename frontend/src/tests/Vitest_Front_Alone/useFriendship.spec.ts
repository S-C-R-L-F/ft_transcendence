// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, defineComponent, ref, type App } from 'vue'
import {
	decideFriendRequest,
	deleteFriendship,
	// Ancien lookup conservé en commentaire pendant la migration.
	// findUserByUsername,
	getFriendships,
	sendFriendRequest,
} from '@/services/site/Friendship'
import { useFriendship } from '@/services/site/useFriendship'
import type { Friendship } from '@/services/site/Friendship'

vi.mock('@/services/site/Friendship', () => ({
	decideFriendRequest: vi.fn(),
	deleteFriendship: vi.fn(),
	// findUserByUsername: vi.fn(),
	getFriendships: vi.fn(),
	sendFriendRequest: vi.fn(),
}))

const currentUserId = 1
const pendingRequest: Friendship = {
	id: 20,
	requester: currentUserId,
	requester_username: 'Arthur',
	addressee: 2,
	addressee_username: 'Clyde',
	status: 'PENDING',
	created_at: '',
}

let app: App | undefined
let friendshipState: ReturnType<typeof useFriendship> | undefined

const TestComponent = defineComponent({
	setup() {
		friendshipState = useFriendship(ref(currentUserId))
		return () => null
	},
})

function state() {
	if (!friendshipState) {
		throw new Error('Le composable n’a pas été initialisé.')
	}
	return friendshipState
}

function mountComposable() {
	app = createApp(TestComponent)
	app.mount(document.createElement('div'))
	return state()
}

async function waitForInitialLoad() {
	await vi.waitFor(() => expect(getFriendships).toHaveBeenCalledTimes(3))
	await vi.waitFor(() => expect(state().isLoading.value).toBe(false))
}

beforeEach(() => {
	vi.clearAllMocks()
	friendshipState = undefined
	vi.mocked(getFriendships).mockResolvedValue([])
	// vi.mocked(findUserByUsername).mockResolvedValue({ id: 2, username: 'Arthur' })
	vi.mocked(sendFriendRequest).mockResolvedValue(undefined)
	vi.mocked(decideFriendRequest).mockResolvedValue({ detail: 'OK' })
	vi.mocked(deleteFriendship).mockResolvedValue(undefined)
})

afterEach(() => {
	app?.unmount()
	app = undefined
	friendshipState = undefined
})

describe('useFriendship', () => {
	it('charge les trois listes au montage et affiche les noms d’amis dans les deux sens', async () => {
		vi.mocked(getFriendships).mockImplementation(async (path: Parameters<typeof getFriendships>[0]) => {
			if (path === 'friends/') {
				return [
					{
						id: 10,
						requester: currentUserId,
						requester_username: 'Arthur',
						addressee: 2,
						addressee_username: 'Clyde',
						status: 'ACCEPTED',
						created_at: '',
					},
					{
						id: 11,
						requester: 3,
						requester_username: 'Bonney',
						addressee: currentUserId,
						addressee_username: 'Arthur',
						status: 'ACCEPTED',
						created_at: '',
					},
				]
			}
			if (path === 'received/') {
				return [{
					id: 12,
					requester: 4,
					requester_username: 'Dan',
					addressee: currentUserId,
					addressee_username: 'Arthur',
					status: 'PENDING',
					created_at: '',
				}]
			}
			return [{
				id: 13,
				requester: currentUserId,
				requester_username: 'Arthur',
				addressee: 5,
				addressee_username: 'Edgar',
				status: 'PENDING',
				created_at: '',
			}]
		})

		const result = mountComposable()
		await waitForInitialLoad()

		expect(result.friends.value).toEqual([
			{ id: 10, name: 'clyde' },
			{ id: 11, name: 'Bonney' },
		])
		expect(result.receivedRequests.value[0]?.requester_username).toBe('Dan')
		expect(result.sentRequests.value[0]?.addressee_username).toBe('Edgar')
		expect(vi.mocked(getFriendships).mock.calls.map(
			(call: [Parameters<typeof getFriendships>[0]]) => call[0],
		)).toEqual([
			'friends/',
			'received/',
			'sent/',
		])
	})

	it('signale un champ vide sans appeler la recherche ni créer une demande', async () => {
		const result = mountComposable()
		await waitForInitialLoad()
		result.newFriendName.value = '   '

		await result.handleAddFriend()

		expect(result.friendError.value).toBe('Saisis un nom d’utilisateur.')
		// expect(findUserByUsername).not.toHaveBeenCalled()
		expect(sendFriendRequest).not.toHaveBeenCalled()
	})

	it('empêche l’utilisateur de s’ajouter lui-même', async () => {
		vi.mocked(sendFriendRequest).mockRejectedValueOnce(
			new Error('Tu ne peux pas t’ajouter toi-même.'),
		)
		const result = mountComposable()
		await waitForInitialLoad()
		result.newFriendName.value = 'Arthur'

		await result.handleAddFriend()

		expect(result.friendError.value).toBe('Tu ne peux pas t’ajouter toi-même.')
		expect(sendFriendRequest).toHaveBeenCalledWith('Arthur')
		expect(sendFriendRequest).not.toHaveBeenCalled()
	})

	it('cherche le nom, envoie l’id trouvé puis recharge les listes', async () => {
		const result = mountComposable()
		await waitForInitialLoad()
		result.newFriendName.value = '  Clyde  '

		await result.handleAddFriend()

		expect(findUserByUsername).toHaveBeenCalledWith('Clyde')
		expect(sendFriendRequest).toHaveBeenCalledWith(2)
		expect(result.newFriendName.value).toBe('')
		expect(result.successMessage.value).toBe('Demande envoyée.')
		expect(getFriendships).toHaveBeenCalledTimes(6)
	})

	it.each(['accept', 'reject'] as const)(
		'traite une demande avec la décision "%s" puis recharge les listes',
		async (decision: 'accept' | 'reject') => {
			const result = mountComposable()
			await waitForInitialLoad()

			await result.handleRequestDecision(12, decision)

			expect(decideFriendRequest).toHaveBeenCalledWith(12, decision)
			expect(result.successMessage.value).toBe(
				decision === 'accept' ? 'Demande acceptee' : 'demande refusee',
			)
			expect(getFriendships).toHaveBeenCalledTimes(6)
		},
	)

	it('affiche l’erreur renvoyée par le service si l’envoi échoue', async () => {
		vi.mocked(sendFriendRequest).mockRejectedValueOnce(new Error('Demande déjà existante.'))
		const result = mountComposable()
		await waitForInitialLoad()
		result.newFriendName.value = 'Clyde'

		await result.handleAddFriend()

		expect(result.friendError.value).toBe('Demande déjà existante.')
	})
})