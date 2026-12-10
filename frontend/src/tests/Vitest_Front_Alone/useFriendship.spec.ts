// @vitest-environment jsdom

/**
 * Unit tests for the useFriendship composable.
 *
 * These tests verify that the composable:
 * - loads friend and request lists on mount
 * - displays friend names regardless of the relationship direction
 * - rejects an empty username and prevents adding oneself
 * - sends a request with the trimmed name and reloads the lists
 * - accepts or rejects a request, then reloads the lists
 * - removes a relationship, displays a confirmation, and handles errors
 * - displays an error if loading the lists fails
 * - completes loading after either success or an error
 *
 * Calls to the Friendship service are replaced with controlled mocks.
 * The tests mount the composable in a minimal Vue component.
 * The component is unmounted after each test to stop polling.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, defineComponent, ref, type App } from 'vue'
import {
	decideFriendRequest,
	deleteFriendship,
	getFriendshipLists,
	sendFriendRequestByUsername,
} from '@/services/site/Friendship'
import { useFriendship } from '@/services/site/useFriendship'

vi.mock('@/services/site/Friendship', () => ({
	decideFriendRequest: vi.fn(),
	deleteFriendship: vi.fn(),
	getFriendshipLists: vi.fn(),
	sendFriendRequestByUsername: vi.fn(),
}))

// Current user used to distinguish requester from addressee.
const currentUserId = 1

let app: App | undefined
let friendshipState: ReturnType<typeof useFriendship> | undefined

// The minimal component lets us use the composable's lifecycle hooks.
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

// Mount the component and return the state exposed by useFriendship.
function mountComposable() {
	app = createApp(TestComponent)
	app.mount(document.createElement('div'))
	return state()
}

// Wait for the initial loading triggered on mount to finish.
async function waitForInitialLoad() {
	await vi.waitFor(() => expect(getFriendshipLists).toHaveBeenCalledTimes(1))
	await vi.waitFor(() => expect(state().isLoading.value).toBe(false))
}

beforeEach(() => {
	// Reset mocks and prepare successful default responses.
	vi.clearAllMocks()
	friendshipState = undefined
	vi.mocked(getFriendshipLists).mockResolvedValue({
		friends: [],
		received: [],
		sent: [],
	})
	vi.mocked(sendFriendRequestByUsername).mockResolvedValue({
		id: 20,
		addressee: 2,
		status: 'PENDING',
		created_at: '',
	})
	vi.mocked(decideFriendRequest).mockResolvedValue({ detail: 'OK' })
	vi.mocked(deleteFriendship).mockResolvedValue(undefined)
})

afterEach(() => {
	// Unmount the component to clean up the polling timer.
	app?.unmount()
	app = undefined
	friendshipState = undefined
})

describe('useFriendship', () => {
	// ----- Loading lists -----
	// Verify that all three lists load and that the friend's name appears in both directions.
	it('charge les trois listes au montage et affiche les noms d’amis dans les deux sens', async () => {
		vi.mocked(getFriendshipLists).mockResolvedValue({
			friends: [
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
			],
			received: [{
				id: 12,
				requester: 4,
				requester_username: 'Dan',
				addressee: currentUserId,
				addressee_username: 'Arthur',
				status: 'PENDING',
				created_at: '',
			}],
			sent: [{
				id: 13,
				requester: currentUserId,
				requester_username: 'Arthur',
				addressee: 5,
				addressee_username: 'Edgar',
				status: 'PENDING',
				created_at: '',
			}],
		})

		const result = mountComposable()
		await waitForInitialLoad()

		expect(result.friends.value).toEqual([
			{ id: 10, name: 'Clyde', is_online: undefined, userId: 2 },
			{ id: 11, name: 'Bonney', is_online: undefined, userId: 3 },
		])
		expect(result.receivedRequests.value[0]?.requester_username).toBe('Dan')
		expect(result.sentRequests.value[0]?.addressee_username).toBe('Edgar')
		expect(getFriendshipLists).toHaveBeenCalledTimes(1)
	})

	// ----- Adding a friend -----
	// An empty name must not trigger a service call.
	it('signale un champ vide sans appeler la recherche ni créer une demande', async () => {
		const result = mountComposable()
		await waitForInitialLoad()
		result.newFriendName.value = '   '

		await result.handleAddFriend()

		expect(result.friendError.value).toBe('Saisis un nom d`utilisateur')
		expect(sendFriendRequestByUsername).not.toHaveBeenCalled()
	})

	// Verify that the composable passes through the business error returned by the service.
	it('empêche l’utilisateur de s’ajouter lui-même', async () => {
		vi.mocked(sendFriendRequestByUsername).mockRejectedValueOnce(
			new Error('Tu ne peux pas t’ajouter toi-même.'),
		)
		const result = mountComposable()
		await waitForInitialLoad()
		result.newFriendName.value = 'Arthur'

		await result.handleAddFriend()

		expect(result.friendError.value).toBe('Tu ne peux pas t’ajouter toi-même.')
		expect(sendFriendRequestByUsername).toHaveBeenCalledWith('Arthur')
	})

	// Verify that the name is trimmed, the field is cleared, and the lists are reloaded.
	it('envoie le username, vide le champ puis recharge les listes', async () => {
		const result = mountComposable()
		await waitForInitialLoad()
		result.newFriendName.value = '  Clyde  '

		await result.handleAddFriend()

		expect(sendFriendRequestByUsername).toHaveBeenCalledWith('Clyde')
		expect(result.newFriendName.value).toBe('')
		expect(getFriendshipLists).toHaveBeenCalledTimes(2)
	})

	// ----- Responding to a received request -----
	// Verify both possible decisions and the reloading of the lists.
	it.each(['accept', 'reject'] as const)(
		'traite une demande avec la décision "%s" puis recharge les listes',
		async (decision: 'accept' | 'reject') => {
			const result = mountComposable()
			await waitForInitialLoad()

			await result.handleRequestDecision(12, decision)

			expect(decideFriendRequest).toHaveBeenCalledWith(12, decision)
			expect(result.successMessage.value).toBe(
				decision === 'accept' ? 'Demande acceptée.' : 'Demande refusée.',
			)
			expect(getFriendshipLists).toHaveBeenCalledTimes(2)
		},
	)

	// ----- Removing a relationship -----
	// A successful removal reloads the lists and displays a confirmation.
	it('supprime une relation, recharge les listes et affiche une confirmation', async () => {
		const result = mountComposable()
		await waitForInitialLoad()

		await result.handleRemoveFriend(10)

		expect(deleteFriendship).toHaveBeenCalledWith(10)
		expect(getFriendshipLists).toHaveBeenCalledTimes(2)
		expect(result.successMessage.value).toBe('Relation supprimée.')
		expect(result.isLoading.value).toBe(false)
	})

	// On failure, the error is displayed and the lists are not reloaded.
	it('affiche une erreur si la suppression échoue sans recharger les listes', async () => {
		vi.mocked(deleteFriendship).mockRejectedValueOnce(new Error('Suppression impossible.'))
		const result = mountComposable()
		await waitForInitialLoad()

		await result.handleRemoveFriend(10)

		expect(deleteFriendship).toHaveBeenCalledWith(10)
		expect(getFriendshipLists).toHaveBeenCalledTimes(1)
		expect(result.errorMessage.value).toBe('Suppression impossible.')
		expect(result.isLoading.value).toBe(false)
	})

	// ----- Loading error -----
	// Verify that the error is exposed and the loading state is reset.
	it('affiche une erreur et termine le chargement si les relations ne peuvent pas être chargées', async () => {
		vi.mocked(getFriendshipLists).mockRejectedValueOnce(new Error('Chargement impossible.'))
		const result = mountComposable()

		await vi.waitFor(() => {
			expect(result.errorMessage.value).toBe('Chargement impossible.')
			expect(result.isLoading.value).toBe(false)
		})

		expect(getFriendshipLists).toHaveBeenCalledTimes(1)
	})

	// ----- Error while adding -----
	// Verify that the error returned by the service is displayed.
	it('affiche l’erreur renvoyée par le service si l’envoi échoue', async () => {
		vi.mocked(sendFriendRequestByUsername).mockRejectedValueOnce(new Error('Demande déjà existante.'))
		const result = mountComposable()
		await waitForInitialLoad()
		result.newFriendName.value = 'Clyde'

		await result.handleAddFriend()

		expect(result.friendError.value).toBe('Demande déjà existante.')
		expect(sendFriendRequestByUsername).toHaveBeenCalledWith('Clyde')
	})

	it('transmet sans modification l’erreur spécifique renvoyée par le backend', async () => {
		vi.mocked(sendFriendRequestByUsername).mockRejectedValueOnce(
			new Error("Demande d'ajout déjà faite."),
		)
		const result = mountComposable()
		await waitForInitialLoad()
		result.newFriendName.value = 'Clyde'

		await result.handleAddFriend()

		expect(result.friendError.value).toBe(
			"Demande d'ajout déjà faite.",
		)
		expect(getFriendshipLists).toHaveBeenCalledTimes(1)
	})
})