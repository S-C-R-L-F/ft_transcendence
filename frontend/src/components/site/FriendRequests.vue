<script setup lang="ts">
import { ref, onMounted } from 'vue'

// Ce que le composant renvoie au parent : une demande vient d'être acceptée
// (le parent en profite pour recharger sa liste d'amis)
const emit = defineEmits<{
	(e: 'accepted'): void
}>()

/* ============================================================
   DEMANDES D'AMI REÇUES
   Chaque élément renvoyé par friendships/received/ ressemble à
   { id: <id de la demande>, requester: <id>, requester_username: "...", status, ... }
   ============================================================ */
interface FriendRequest { id: number; requester: number; requester_username: string; status: string }

const requests = ref<FriendRequest[]>([])
const processingId = ref<number | null>(null)   // id de la demande en cours de traitement (boutons grisés)
const errorMessage = ref('')

// TODO : remplace ces 2 fonctions par ton wrapper (sendAuthRequestToBack), il gère déjà le CSRF
function getCsrfToken() {
	return document.cookie.split('; ').find(cookie => cookie.startsWith('csrftoken='))?.split('=')[1] ?? ''
}
function callBack(url: string, method = 'GET') {
	return fetch(url, {
		method,
		credentials: 'include',
		headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCsrfToken() },
	})
}

async function loadRequests() {
	try {
		const response = await callBack('/api/friendships/received/')
		if (!response.ok) return
		const data = await response.json()
		// liste simple ou liste paginée ({ results: [...] })
		// TODO : si le back renvoie aussi les demandes déjà traitées, filtre sur le status "en attente"
		requests.value = Array.isArray(data) ? data : (data.results ?? [])
	} catch (error) {
		errorMessage.value = 'Impossible de charger les demandes.'
	}
}

// decision = 'accept' ou 'reject' : correspond aux routes friendships/<id>/accept/ et /reject/
async function handleDecision(request: FriendRequest, decision: 'accept' | 'reject') {
	processingId.value = request.id
	errorMessage.value = ''
	try {
		// TODO : vérifie la méthode attendue par FriendshipDecisionView (POST ici)
		const response = await callBack(`/api/friendships/${request.id}/${decision}/`, 'POST')
		const data = await response.json().catch(() => ({}))
		if (!response.ok || data.success === false) {
			errorMessage.value = 'Action impossible pour le moment.'
			return
		}
		// la demande est traitée : on la retire de la liste
		requests.value = requests.value.filter(item => item.id !== request.id)
		if (decision === 'accept') emit('accepted')
	} catch (error) {
		errorMessage.value = 'Action impossible pour le moment.'
	} finally {
		processingId.value = null
	}
}

// onMounted = exécute ce code une seule fois, quand le composant vient de s'afficher
onMounted(loadRequests)
</script>

<template>
	<!-- Rien à afficher s'il n'y a aucune demande -->
	<div v-if="requests.length > 0" class="friend-requests mb-3" data-testid="friend-requests">
		<h4 class="requests-title">Demandes reçues ({{ requests.length }})</h4>
		<ul class="request-list">
			<li v-for="request in requests" :key="request.id" class="request-item" data-testid="friend-request-item">
				<!-- Lien vers le profil public de la personne qui a envoyé la demande -->
				<RouterLink :to="`/users/${request.requester}`">{{ request.requester_username }}</RouterLink>
				<div class="d-flex gap-2">
					<BButton
						variant="success"
						size="sm"
						:disabled="processingId === request.id"
						:aria-label="`Accepter la demande de ${request.requester_username}`"
						data-testid="accept-request"
						@click="handleDecision(request, 'accept')"
					>Accepter</BButton>
					<BButton
						variant="outline-danger"
						size="sm"
						:disabled="processingId === request.id"
						:aria-label="`Refuser la demande de ${request.requester_username}`"
						data-testid="reject-request"
						@click="handleDecision(request, 'reject')"
					>Refuser</BButton>
				</div>
			</li>
		</ul>
		<div v-if="errorMessage" class="text-danger small mt-2">{{ errorMessage }}</div>
	</div>
</template>

<style scoped>
/* Les styles du parent ne s'appliquent pas à l'intérieur d'un composant enfant : on les remet ici */
.requests-title {
	font-size: 0.95rem;
	font-weight: 600;
	margin-bottom: 0.5rem;
}
.request-list { list-style: none; padding: 0; margin: 0; }
.request-item {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 0.5rem;
	padding: 0.6rem 0;
	border-top: 1px solid var(--card-border, #e3e6ec);
}
</style>