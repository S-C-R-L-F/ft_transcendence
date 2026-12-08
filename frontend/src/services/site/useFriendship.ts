import { computed, onMounted, onUnmounted, ref, watch, type Ref } from 'vue'
import {
	decideFriendRequest,
	deleteFriendship,
	getFriendshipLists,
	sendFriendRequestByUsername,
	type Friendship,
} from '@/services/site/Friendship'

const PROFIL_REFRESH_INTERVAL = 7000

export function useFriendship(userId: Readonly<Ref<number | null>>) {
	const acceptedFriendships = ref<Friendship[]>([])
	const receivedRequests = ref<Friendship[]>([])
	const sentRequests = ref<Friendship[]>([])
	// isRefreshing: the lists are loading (first load or polling)
	// isSubmitting: a user action is running (add, accept, reject, remove)
	// Only isSubmitting disables the buttons, so they no longer blink with the polling
	const isRefreshing = ref(false)
	const isSubmitting = ref(false)
	const isLoading = computed(() => isRefreshing.value || isSubmitting.value)
	const errorMessage = ref('')
	const successMessage = ref('')
	const newFriendName = ref('')
	const friendError = ref('')
	// true when errorMessage comes from loading the lists (not from a user action)
	let errorFromLoading = false
	// Number of the last started loading: an older answer that arrives late is ignored
	let latestLoadId = 0

	const friends = computed(() =>
		acceptedFriendships.value.map((friendship) => ({
			// id: friendship.id, name: friendship.requester === userId.value ? friendship.addressee_username : friendship.requester_username, is_online: friendship.is_online,
			id: friendship.id,
			userId: friendship.requester === userId.value ? friendship.addressee : friendship.requester,
			name: friendship.requester === userId.value ? friendship.addressee_username : friendship.requester_username,
			is_online: friendship.is_online,
		})),
	)

	// The "add friend" error stays until the user changes the name (no longer cleared by the polling)
	// flush 'sync': the error is cleared right away, before a new error can be set
	watch(newFriendName, () => {
		friendError.value = ''
	}, { flush: 'sync' })

	function showActionError(error: unknown, fallback: string) {
		errorMessage.value = error instanceof Error ? error.message : fallback
		errorFromLoading = false
	}

	function clearMessages() {
		errorMessage.value = ''
		errorFromLoading = false
		successMessage.value = ''
	}

//  We get all the value for all the lists, and we actualise it
	async function loadFriendships() {
		const loadId = ++latestLoadId
		isRefreshing.value = true
		try {
			const { friends, received, sent } = await getFriendshipLists()
			// A newer loading started meanwhile (polling during an action): keep its result
			if (loadId !== latestLoadId)
				return
			acceptedFriendships.value = friends
			receivedRequests.value = received
			sentRequests.value = sent
			// The lists are back: hide an old loading error, but keep the errors of user actions
			if (errorFromLoading) {
				errorMessage.value = ''
				errorFromLoading = false
			}
		} catch (error) {
			if (loadId !== latestLoadId)
				return
			errorMessage.value = error instanceof Error ? error.message : 'Impossible de charger les relations.'
			errorFromLoading = true
		} finally {
			if (loadId === latestLoadId)
				isRefreshing.value = false
		}
	}

	// adding user by id or username
	async function handleAddFriend() {
		// An action is already running (double click): do nothing
		if (isSubmitting.value)
			return
		const username = newFriendName.value.trim()
		if (!username){
			friendError.value = 'Saisis un nom d`utilisateur'
			return
		}
		isSubmitting.value = true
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
			isSubmitting.value = false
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
		if (isSubmitting.value)
			return
		isSubmitting.value = true
		clearMessages()
		try {
			await decideFriendRequest(id, decision)
			await loadFriendships()

			showSuccessMessage(
				decision === 'accept' ? 'Demande acceptée.' : 'Demande refusée.',
			)
		} catch (error) {
			showActionError(error, 'Impossible de traiter la demande.')
		} finally {
			isSubmitting.value = false
		}
	}

	async function handleRemoveFriend(id: number) {
		if (isSubmitting.value)
			return
		isSubmitting.value = true
		clearMessages()
		try {
			await deleteFriendship(id)
			await loadFriendships()
			showSuccessMessage('Relation supprimée.')
		} catch (error) {
			showActionError(error, 'Impossible de supprimer la relation.')
		} finally {
			isSubmitting.value = false
		}
	}

	let friendshipRefreshTimer: number | undefined
	//  declaring a variable to refresh the success messages of different action (removing/adding,etc.)
	let successMessageTimer: number | undefined

	function stopFriendshipPolling() {
		if (friendshipRefreshTimer !== undefined) {
			window.clearInterval(friendshipRefreshTimer)
			friendshipRefreshTimer = undefined
		}
	}

	onMounted(() => {
		void loadFriendships()
		friendshipRefreshTimer = window.setInterval(() => {
			// skip this refresh if a loading or a user action is already running
			if (!isLoading.value) {
				friendError.value = '' 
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
		isSubmitting,
		errorMessage,
		successMessage,
		newFriendName,
		friendError,
		handleAddFriend,
		handleRequestDecision,
		handleRemoveFriend,
	}
}
