import { computed, onMounted, onUnmounted, ref, type Ref } from 'vue'
import {
	decideFriendRequest,
	deleteFriendship,
	getFriendships,
	sendFriendRequestByUsername,
	type Friendship,
} from '@/services/site/Friendship'
import { onBeforeRouteLeave } from 'vue-router'

// 5 sec de refresh on peut augmenter a 10000 ou 15000 si trop de requete API
const PROFIL_REFRESH_INTERVAL = 5000

export function useFriendship(userId: Readonly<Ref<number | null>>) {
	// la liste d'amis avec 0 contact dedans on met donc le type que l'on attends initialise a 0
	// les acceptedFr /receivedFriend / sentRequests sont fondamentalement identique liste qui doit etre mis a jour etc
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

//  on recupere via les getter pour actualise les 3 listes differentes
	async function loadFriendships() {
		isLoading.value = true
		errorMessage.value = ''
		try {
			const [friends, received, sent] = await Promise.all([
				getFriendships('friends/'),
				getFriendships('received/'),
				getFriendships('sent/'),
			])
			acceptedFriendships.value = friends
			receivedRequests.value = received
			sentRequests.value = sent
		} catch (error) {
			errorMessage.value = error instanceof Error ? error.message : 'Impossible de charger les relations.'
		} finally {
			isLoading.value = false
		}
	}

	// Je dois choper l'addressee avec soit l'id soit le username 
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
			// const requesterId = await getCurrentUserId()
			// const createdRequest = 
			await sendFriendRequestByUsername(username)
			// const addresseId = createdRequest.addressee
			newFriendName.value = ''
			// successMessage.value = 'Demande envoyée.'  //(ID destinataire : ${addresseeId}) a ajouter apres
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
			clearTimeout(successMessageTimer)
		}

		successMessageTimer = setTimeout(() => {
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

	// on declare une variable dont la valeur peut changer du type setInterval sans etre defini 
	let friendshipRefreshTimer: ReturnType<typeof setInterval> | undefined
	// on declare une variable qui nous permettra de refresh les successmessage
	function stopFriendshipPolling() {
			if (friendshipRefreshTimer !== undefined) {
				window.clearInterval(friendshipRefreshTimer)
				friendshipRefreshTimer = undefined
			}
		}

		onBeforeRouteLeave(() => {
			stopFriendshipPolling()
		})
	
	let successMessageTimer: ReturnType<typeof setTimeout> | undefined

	// a chaque refresh on charge les differentes "listes d'amis" , amis/en attente/reçue,
	//  on lance ensuite un interval régulier pour actualiser les listes
	onMounted(() => {
		void loadFriendships()
		friendshipRefreshTimer = window.setInterval(() => {
			// Évite de lancer un nouveau chargement si le précédent est en cours.
			if (!isLoading.value) {
				void loadFriendships()
			}
		}, PROFIL_REFRESH_INTERVAL)
	})

	// Arrête les prochains rafraîchissements lorsque l'on quitte la page
	onUnmounted(() => {
		stopFriendshipPolling()
		// if (friendshipRefreshTimer !== undefined) {
		// 	window.clearInterval(friendshipRefreshTimer)
		// }
		if (successMessageTimer !== undefined){
			clearTimeout(successMessageTimer)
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
