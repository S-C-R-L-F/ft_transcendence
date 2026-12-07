import { computed, onMounted, onUnmounted, ref, type Ref } from 'vue'
import {
	decideFriendRequest,
	deleteFriendship,
	getFriendshipLists,
	sendFriendRequestByUsername,
	type Friendship,
} from '@/services/site/Friendship'
import { onBeforeRouteLeave } from 'vue-router'

const PROFIL_REFRESH_INTERVAL = 7000

export function useFriendship(userId: Readonly<Ref<number | null>>) {
	const acceptedFriendships = ref<Friendship[]>([])
	const receivedRequests = ref<Friendship[]>([])
	const sentRequests = ref<Friendship[]>([])
	const isLoading = ref(false)
	const errorMessage = ref('')
	const successMessage = ref('')
	const newFriendName = ref('')
	const friendError = ref('')

	const friends = computed(() =>
		acceptedFriendships.value.map((friendship) => ({
			id: friendship.id, name: friendship.requester === userId.value ? friendship.addressee_username : friendship.requester_username, is_online: friendship.is_online,
		})),
	)

//  We get all the value for all the lists, and we actualise it
	async function loadFriendships() {
		isLoading.value = true
		errorMessage.value = ''
		try {
			const { friends, received, sent } = await getFriendshipLists()
			acceptedFriendships.value = friends
			receivedRequests.value = received
			sentRequests.value = sent
		} catch (error) {
			errorMessage.value = error instanceof Error ? error.message : 'Impossible de charger les relations.'
		} finally {
			isLoading.value = false
		}
	}

	// adding user by id or username
	async function handleAddFriend() {
		const username = newFriendName.value.trim()
		if (!username){
			friendError.value = 'Saisis un nom d`utilisateur'
			return
		}
		isLoading.value = true
		friendError.value = ''
		successMessage.value = ''
		try {

			await sendFriendRequestByUsername(username)
			newFriendName.value = ''
			await loadFriendships()
			showSuccessMessage('Demande envoyée.')
		} catch (error) {
			friendError.value = error instanceof Error ? error.message : 'Impossible d’envoyer la demande.'
		} finally {
			isLoading.value = false
		}
	}

	function showSuccessMessage(message: string) {
		successMessage.value = message

		if (successMessageTimer !== undefined) {
			window.clearTimeout(successMessageTimer)
		}

		successMessageTimer = window.setTimeout(() => {
			successMessage.value = ''
			successMessageTimer = undefined
		}, 3000)
	}

	async function handleRequestDecision(id: number, decision: 'accept' | 'reject') {
		isLoading.value = true
		errorMessage.value = ''
		successMessage.value = ''
		try {
			await decideFriendRequest(id, decision)
			await loadFriendships()

			showSuccessMessage(
				decision === 'accept' ? 'Demande acceptée.' : 'Demande refusée.',
			)
		} catch (error) {
			errorMessage.value = error instanceof Error ? error.message: 'Impossible de traiter la demande.'
		} finally {
			isLoading.value = false
		}
	}

	async function handleRemoveFriend(id: number) {
		isLoading.value = true
		errorMessage.value = ''
		successMessage.value = ''
		try {
			await deleteFriendship(id)
			await loadFriendships()
			showSuccessMessage('Relation supprimée.')
		} catch (error) {
			errorMessage.value = error instanceof Error ? error.message : 'Impossible de supprimer la relation.'
		} finally {
			isLoading.value = false
		}
	}

	let friendshipRefreshTimer: ReturnType<typeof setInterval> | undefined
	//  declaring a variable to refresh the success messages of different action (removing/adding,etc.)
	let successMessageTimer: ReturnType<typeof window.setTimeout> | undefined

	function stopFriendshipPolling() {
			if (friendshipRefreshTimer !== undefined) {
				window.clearInterval(friendshipRefreshTimer)
				friendshipRefreshTimer = undefined
			}
		}
		onBeforeRouteLeave(() => {
			stopFriendshipPolling()
		})

	onMounted(() => {
		void loadFriendships()
		friendshipRefreshTimer = window.setInterval(() => {
			// stop a new loading if another one is already on
			if (!isLoading.value) {
				void loadFriendships()
			}
		}, PROFIL_REFRESH_INTERVAL)
	})

	// Stop the polling when leaving Profil page
	onUnmounted(() => {
		stopFriendshipPolling()

		if (successMessageTimer !== undefined){
			window.clearTimeout(successMessageTimer)
		}
	})

	return {
		friends,
		receivedRequests,
		sentRequests,
		isLoading,
		errorMessage,
		successMessage,
		newFriendName,
		friendError,
		handleAddFriend,
		handleRequestDecision,
		handleRemoveFriend,
	}
}
