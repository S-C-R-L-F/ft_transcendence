import { computed, onMounted, onUnmounted, ref, watch, type Ref } from 'vue'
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
	// isRefreshing: the list load (first load & polling)
	const isRefreshing = ref(false)
	// isSubmitting: a user action run (add, accept, reject, remove)
	const isSubmitting = ref(false)
	const isLoading = computed(() => isRefreshing.value || isSubmitting.value)
	//const isLoading = ref(false)
	const errorMessage = ref('')
	const successMessage = ref('')
	const newFriendName = ref('')
	const friendError = ref('')
	//true when errorMessage comes from loading the lists (not on user's action)
	let errorFromLoading = false

	const friends = computed(() =>
		acceptedFriendships.value.map((friendship) => ({
			id: friendship.id, name: friendship.requester === userId.value ? friendship.addressee_username : friendship.requester_username, is_online: friendship.is_online,
		})),
	)

	// "add friend" error stays until the user changes the name (not cleared by polling)
	// flush 'sync' => the error is cleared right away, before a new error can be set
	watch (newFriendName, () => {
			friendError.value = ''
	}, {flush: 'sync' })

	function showActionError(error: unknown, fallback: string){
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
		isRefreshing.value = true
//		isLoading.value = true
//		errorMessage.value = ''
		try {
			const { friends, received, sent } = await getFriendshipLists()
			acceptedFriendships.value = friends
			receivedRequests.value = received
			sentRequests.value = sent
			// the list are back : hide a old loading error, but keep error user action
			if (errorFromLoading) {
					errorMessage.value = ''
					errorFromLoading = false
			}

		} catch (error) {
			errorMessage.value = error instanceof Error ? error.message : 'Impossible de charger les relations.'
			errorFromLoading = true
		} finally {
				isRefreshing.value = false
		}
	}

	// adding user by id or username
	async function handleAddFriend() {
		// action is already running (double click) => do nth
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
				isSubmitting = false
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
		//	errorMessage.value = error instanceof Error ? error.message: 'Impossible de traiter la demande.'
		} finally {
			isSubmitting.value = false
//			isLoading.value = false
		}
	}

	async function handleRemoveFriend(id: number) {
		if (isSubmitting.vlaue)
				return
		isSubmitting.value = true
		clearMessages()
	//	isLoading.value = true
	//	errorMessage.value = ''
	//	successMessage.value = ''
		try {
			await deleteFriendship(id)
			await loadFriendships()
			showSuccessMessage('Relation supprimée.')
		} catch (error) {
			showActionError(error, 'Impossible de supprimer la relation.')
	//			errorMessage.value = error instanceof Error ? error.message : 'Impossible de supprimer la relation.'
		} finally {
			isSubmitting.value = false
//			isLoading.value = false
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
		onBeforeRouteLeave(() => {
			stopFriendshipPolling()
		})

	onMounted(() => {
		void loadFriendships()
		friendshipRefreshTimer = window.setInterval(() => {
			// skip this refresh if a loading or a user action is already running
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
