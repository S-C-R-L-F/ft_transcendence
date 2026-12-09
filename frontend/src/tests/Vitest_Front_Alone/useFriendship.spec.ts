// @vitest-environment jsdom

/**
 * Tests unitaires du composable useFriendship
 *
 * Ces tests vérifient que le composable :
 * - charge les listes d'amis et de demandes au montage
 * - affiche les noms des amis quel que soit le sens de la relation
 * - refuse un nom d'utilisateur vide et empêche l'ajout de soi-même
 * - envoie une demande avec le nom nettoyé et recharge les listes
 * - accepte ou refuse une demande puis recharge les listes
 * - supprime une relation, affiche une confirmation et gère les erreurs
 * - affiche une erreur si le chargement des listes échoue
 * - termine le chargement après une réussite ou une erreur
 *
 * Les appels au service Friendship sont remplacés par des mocks contrôlés
 * Les tests montent le composable dans un composant Vue minimal
 * Le composant est démonté après chaque test afin d'arrêter le polling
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
import type { Friendship } from '@/services/site/Friendship'

vi.mock('@/services/site/Friendship', () => ({
	decideFriendRequest: vi.fn(),
	deleteFriendship: vi.fn(),
	getFriendshipLists: vi.fn(),
	sendFriendRequestByUsername: vi.fn(),
}))

// Utilisateur courant utilisé pour distinguer requester et addressee
const currentUserId = 1

let app: App | undefined
let friendshipState: ReturnType<typeof useFriendship> | undefined

// Le composant minimal permet d'utiliser les hooks de cycle de vie du composable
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

// Monte le composant et retourne l'état exposé par useFriendship
function mountComposable() {
	app = createApp(TestComponent)
	app.mount(document.createElement('div'))
	return state()
}

// Attend la fin du chargement initial déclenché au montage
async function waitForInitialLoad() {
	await vi.waitFor(() => expect(getFriendshipLists).toHaveBeenCalledTimes(1))
	await vi.waitFor(() => expect(state().isLoading.value).toBe(false))
}

beforeEach(() => {
	// Réinitialise les mocks et prépare des réponses réussies par défaut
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
	// Démonte le composant pour nettoyer le timer du polling
	app?.unmount()
	app = undefined
	friendshipState = undefined
})

describe('useFriendship', () => {
	// ----- chargement des listes -----
	// Vérifie le chargement des trois listes et le nom de l'ami dans les deux sens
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

	// ----- ajout d'un ami -----
	// Un nom vide ne doit déclencher aucun appel au service
	it('signale un champ vide sans appeler la recherche ni créer une demande', async () => {
		const result = mountComposable()
		await waitForInitialLoad()
		result.newFriendName.value = '   '

		await result.handleAddFriend()

		expect(result.friendError.value).toBe('Saisis un nom d`utilisateur')
		expect(sendFriendRequestByUsername).not.toHaveBeenCalled()
	})

	// Vérifie que le composable transmet l'erreur métier renvoyée par le service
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

	// Vérifie que le nom est nettoyé, que le champ est vidé et que les listes sont rechargées
	it('envoie le username, vide le champ puis recharge les listes', async () => {
		const result = mountComposable()
		await waitForInitialLoad()
		result.newFriendName.value = '  Clyde  '

		await result.handleAddFriend()

		expect(sendFriendRequestByUsername).toHaveBeenCalledWith('Clyde')
		expect(result.newFriendName.value).toBe('')
		expect(getFriendshipLists).toHaveBeenCalledTimes(2)
	})

	// ----- décision sur une demande reçue -----
	// Vérifie les deux décisions possibles et le rechargement des listes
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

	// ----- suppression d'une relation -----
	// Une suppression réussie recharge les listes et affiche une confirmation
	it('supprime une relation, recharge les listes et affiche une confirmation', async () => {
		const result = mountComposable()
		await waitForInitialLoad()

		await result.handleRemoveFriend(10)

		expect(deleteFriendship).toHaveBeenCalledWith(10)
		expect(getFriendshipLists).toHaveBeenCalledTimes(2)
		expect(result.successMessage.value).toBe('Relation supprimée.')
		expect(result.isLoading.value).toBe(false)
	})

	// En cas d'échec, l'erreur est affichée et les listes ne sont pas rechargées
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

	// ----- erreur de chargement -----
	// Vérifie que l'erreur est exposée et que l'état de chargement est réinitialisé
	it('affiche une erreur et termine le chargement si les relations ne peuvent pas être chargées', async () => {
		vi.mocked(getFriendshipLists).mockRejectedValueOnce(new Error('Chargement impossible.'))
		const result = mountComposable()

		await vi.waitFor(() => {
			expect(result.errorMessage.value).toBe('Chargement impossible.')
			expect(result.isLoading.value).toBe(false)
		})

		expect(getFriendshipLists).toHaveBeenCalledTimes(1)
	})

	// ----- erreur lors de l'ajout -----
	// Vérifie que l'erreur renvoyée par le service est affichée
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