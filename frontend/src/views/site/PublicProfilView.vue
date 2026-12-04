<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthentificationStore } from '@/stores/site/authentificationState'
import { sendAuthRequestToBack } from '@/services/site/sendAuthRequestToBack'
import { formattedDate } from '@/services/site/formatted_date'
import BackLink from '@/components/site/BackLink.vue'
import { useFriendship } from '@/services/site/useFriendship'

const userId = computed(() => authentificationStore.currentUserId)
const route = useRoute()
const router = useRouter()
const authentificationStore = useAuthentificationStore()


/*CHARGEMENT DU PROFIL -> id, username, avatar, date_joined, (route profile/<id>/)*/
interface PublicProfile { id: number; username: string; avatar: string; date_joined: string }

// ref crée la valeur reactive
const profile = ref<PublicProfile | null>(null)
const isLoading = ref(true)
const errorMessage = ref('')

// route.params.id = le ":id" de la route /users/:id (toujours du texte -> on le convertit en nombre)
const profileId = computed(() => Number(route.params.id))
// si pas avatar choisi alors avatar par defaut
const profilAvatar = computed(() => profile.value?.avatar)
const joinedDate = computed(() => formattedDate(profile.value?.date_joined))

// Si on regarde son propre profil public : on masque la demande en ami
// On compare avec l'id renvoyé par le back avec celui du store
const isOwnProfile = computed(() =>
	profile.value !== null && profile.value.id === authentificationStore.currentUserId
)
// 
async function loadPublicProfile() {
	// Si id demandée n'est pas un nombre
	if (Number.isNaN(profileId.value)) {
		errorMessage.value = 'L\'utilisateur n\'existe pas.'
		isLoading.value = false
		return
	}
	isLoading.value = true
	errorMessage.value = ''
	profile.value = null
	try {
		const response = await sendAuthRequestToBack(`/api/profile/${profileId.value}/`)
		//code erreur 404 dans console
		if (response.status === 404) {
			errorMessage.value = 'L\'utilisateur n\'existe pas.'
			await router.push('/not-found')
			return
		}
		//pas de code erreur dans console
		if (response.status === 401 || response.status === 403) {
			errorMessage.value = 'Session expirée, veuillez vous reconnecter.'
			return
		}
		//pas de code erreur dans console
		if (response.status === 503) {
			errorMessage.value = 'Service momentanément indisponible.'
			return
		}
		if (!response.ok) throw new Error()
			// UserProfileView renvoie directement { id, username, avatar, date_joined }
			profile.value = await response.json()
	} catch (error) {
		errorMessage.value = 'Impossible de charger ce profil'
	} finally {
		// sans remise a false, chargement sans fin de la page
		isLoading.value = false
	}
}

// watch + immediate : charge au premier affichage ET quand l'id change (ex : /users/3 -> /users/5)
watch(profileId, loadPublicProfile, { immediate: true })

/* **************************************************
   2. STATUT EN LIGNE
   ************************************************** */
// TODO : à remplir quand le back renverra le statut (absent du serializer public pour l'instant)
const {
  acceptedFriendships,
  receivedRequests,
  sentRequests,
  isLoading: isFriendshipLoading,
  newFriendName,
  friendError,
  errorMessage: friendshipErrorMessage,
  handleAddFriend: sendFriendRequest,
  handleRequestDecision,
  handleRemoveFriend: removeFriendship,
} = useFriendship(userId)

const outgoingRequest = computed(() =>
  sentRequests.value.find(request => request.addressee === profile.value?.id),
)

const incomingRequest = computed(() =>
  receivedRequests.value.find(request => request.requester === profile.value?.id),
)

const acceptedFriendship = computed(() =>
  acceptedFriendships.value.find(friendship =>
    (friendship.requester === userId.value && friendship.addressee === profile.value?.id)
    || (friendship.addressee === userId.value && friendship.requester === profile.value?.id),
  ),
)

async function handleAddProfileFriend() {
  if (!profile.value) return
  newFriendName.value = profile.value.username
  await sendFriendRequest()
}


// const isOnline = ref(false)

// /* **************************************************
//    3. RELATION D'AMITIÉ + BOUTONS
//    ************************************************** */
  
//   // quelle est le statut d'amitié -> pas ami / en attente d'acceptation / ami
//   const friendshipStatus= ref<'none' | 'sent' | 'friends'>('none')
//   // état de la demande/suppression d'amitié pour ne pas appuyer plusieurs fois sur le bouton
//   const isAddDeleteFriendLoading = ref(false)

// async function handleAddFriend() {
// 	isAddDeleteFriendLoading.value = true
// 	try {}
// 	catch {}
// 	finally {
// 		isAddDeleteFriendLoading.value = false  // <- ICI, il repasse à false
// 	}
// }
// async function handleRemoveFriend() {
// 	isAddDeleteFriendLoading.value = true
// 	try {}
// 	catch {}
// 	finally {
// 		isAddDeleteFriendLoading.value = false  // <- ICI, il repasse à false
// 	}

// }
/* ============================================================
   4. STATS RÉDUITES (valeurs à remplacer par celles du back)
   ============================================================ */
const gameStats = ref([
	{ label: 'Parties jouées', value: '—' },
	{ label: 'Victoires', value: '—' },
])
</script>

<template>
	<div class="profil-page flex-grow-1 pt-2 pb-5 d-flex flex-column">
		<nav aria-label="Return-profil" class="d-flex justify-content-end align-items-end pt-3  py-1 px-3 mb-2">
			<BackLink data-testid="toplink" :to="authentificationStore.isLoggedIn ? '/profil' : '/'">
				{{ 'Retour au profil' }}
			</BackLink>
		</nav>
<!-- BContainer centre le contenu et gère les marges sur mobile -->
		<BContainer class="pb-5 px-3">
			<div class="text-center mb-5">
				<h1 class="display-5 fw-bold">Profil de {{ profile?.username }}</h1>
			</div>

<!-- Chargement / erreur -->
			<p v-if="isLoading" class="text-center text-muted">Chargement…</p>
			<div v-else-if="errorMessage && !profile" class="alert alert-danger text-center">{{ errorMessage }}</div>
<!-- Profil chargé -->
			<BRow v-else-if="profile" class="g-4">
<!-- Col 1 - BLOC INFORMATIONS -->
				<BCol cols="12" md="5" lg="4">
					<section class="profile-card" aria-labelledby="infoTitle">
						<h3 id="infoTitle" class="card-title">Informations</h3>
						<div class="text-center mb-3">
				<!-- Avatar + userName -->
							<img :src="profilAvatar" :alt="`Avatar de ${profile.username}`" class="avatar-img avatar-large" data-testid="public-avatar" />
							<div class="info-value mt-2" data-testid="public-username">
								{{ profile.username }}
							</div>
							<!-- Pastille + texte : le statut ne repose pas que sur la couleur -->
				<!-- in/off line -->
				 
						<!--  check is_online mais pas pour friend uniquement mais pour tout les users --> 
							<!-- <div class="d-flex align-items-center gap-2">
										 Pastille + texte : le statut ne repose pas que sur la couleur 
										<span class="status-dot" :class="friend.is_online ? 'is-online' : 'is-offline'" aria-hidden="true"></span> 
										<span>{{ friend.name }}</span>
										<span class="text-muted small">{{ friend.is_online ? 'En ligne' : 'Hors ligne' }}</span>
									</div> -->

							<div class="d-flex align-items-center justify-content-center gap-2 mt-1" data-testid="public-status">
								<span class="status-dot" :class="isOnline ? 'is-online' : 'is-offline'" aria-hidden="true"></span>
								<span class="text-muted small">{{ isOnline ? 'En ligne' : 'Hors ligne' }}</span>
							</div>
						</div>
				<!-- Membre depuis -->
						<div class="info-row">
							<div class="info-label">Membre depuis</div>
							<div class="info-value">{{ joinedDate }}</div>
						</div>
				<!-- Boutons demande/suppression de la liste d'ami -->
						<div v-if="!isOwnProfile" class="d-grid gap-2 mt-3">
							<div v-if="authentificationStore.isLoggedIn && !isOwnProfile" class="d-grid gap-2 mt-3">
								<BButton v-if="acceptedFriendship" type="button" variant="outline-danger" :disabled="isFriendshipLoading" @click="removeFriendship(acceptedFriendship.id)" >
								Supprimer l'ami
								</BButton>
								<BButton v-else-if="outgoingRequest" type="button" variant="outline-secondary" :disabled="isFriendshipLoading" @click="removeFriendship(outgoingRequest.id)" >
								Annuler la demande
								</BButton>
								<template v-else-if="incomingRequest">
									<BButton type="button" variant="primary" :disabled="isFriendshipLoading" @click="handleRequestDecision(incomingRequest.id, 'accept')" >
										Accepter
									</BButton>
									<BButton type="button" variant="outline-secondary" :disabled="isFriendshipLoading" @click="handleRequestDecision(incomingRequest.id, 'reject')" >
										Refuser
									</BButton>
								</template>
										<BButton v-else type="button" variant="primary" :disabled="isFriendshipLoading" @click="handleAddProfileFriend">
										Ajouter en ami
										</BButton>
									<p v-if="friendError" role="alert" class="text-danger">{{ friendError }}</p>
										<p v-if="friendshipErrorMessage" role="alert" class="text-danger">
											{{ friendshipErrorMessage }}
										</p>
								</div>
							<!-- <BButton v-if="friendshipStatus === 'none'" variant="primary" :disabled="isAddDeleteFriendLoading" data-testid="add-friend" @click="handleAddFriend">
								Ajouter en ami
							</BButton> 
							 si pas ami alors bouton ajouter 
							<BButton v-if type="submit" variant="primary" data-testid="add-friend">
									Ajouter en ami
								</BButton>
								 si demande en cours ajouter le bouton annuler 
								<li v-for="request in sentRequests" :key="request.id" class="friend-item">
									<span>{{ request.addressee_username }}</span>
									<BButton variant="outline-danger" size="sm" :disabled="isLoading" @click="handleRemoveFriend(request.id)">
										Annuler
									</BButton>
								</li>
							 <BButton v-else-if="friendshipStatus === 'sent'" variant="outline-secondary" disabled data-testid="friend-request-sent">
								Demande envoyée
							</BButton> 
							 si ami alors bouton ajouter
							<BButton v-else variant="outline-danger" size="sm" :aria-label="`Supprimer ${friend.name} de mes amis`" @click="handleRemoveFriend(friend.id)"> 
								Supprimer
							</BButton>

							 <BButton v-else variant="outline-danger" :disabled="isAddDeleteFriendLoading" data-testid="remove-friend" @click="handleRemoveFriend">
								Supprimer des amis
							</BButton> -->
						</div>
						<p v-else class=" text-muted small text-center mt-3 mb-0" data-testid="own-profile">
							Voici ce que les autres utilisateurs voient de ton profil
						</p>
						<div v-if="errorMessage" class="alert alert-danger mt-3 mb-0">{{ errorMessage }}</div>
					</section>
				</BCol>

<!-- Col 2 - BLOC STATISTIQUES RÉDUITES ----------- > A remplacer et supprimer par Lyes -->
				<BCol cols="12" md="7" lg="8">
					<section class="profile-card" aria-labelledby="statsTitle">
						<h3 id="statsTitle" class="card-title">Statistiques de jeu</h3>
						<BRow class="g-3">
							<!-- v-for = une tuile par élément de gameStats -->
							<BCol v-for="stat in gameStats" :key="stat.label" cols="6">
								<div class="stat-tile">
									<div class="stat-value">{{ stat.value }}</div>
									<div class="stat-label">{{ stat.label }}</div>
								</div>
							</BCol>
						</BRow>
					</section>
				</BCol>
			</BRow>
		</BContainer>
	</div>
</template>

<style scoped>
/* Palette sobre : fond clair, bordures fines, un seul accent (bleu) */
.profil-page {
	--page-bg: #e6965c;
	background: var(--page-bg);
	--card-bg: #ffffff;
	--card-border: #e3e6ec;
	--text-muted: #6b7280;
	--accent: #3b5bdb;
	--online: #2f9e44;
	--offline: #adb5bd;
}

.profile-card {
	background: #fff4e8;
	border: 1px solid var(--card-border);
	border-radius: 12px;
	padding: 1.5rem;
	height: 100%;
}

.card-title {
	font-size: 1.1rem;
	font-weight: 600;
	margin-bottom: 1.25rem;
}

.info-row {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 0.75rem 0;
	border-top: 1px solid var(--card-border);
}
.info-label { font-size: 0.85rem; color: var(--text-muted); }
.info-value { font-weight: 500; word-break: break-all; }

/* Avatar rond */
.avatar-img {
	width: 72px;
	height: 72px;
	border-radius: 50%;
	object-fit: cover;
}
.avatar-large { width: 112px; height: 112px; }

/* Tuiles de statistiques */
.stat-tile {
	background: #f8f9fb;
	border-radius: 10px;
	padding: 1rem;
	text-align: center;
}
.stat-value { font-size: 1.6rem; font-weight: 600; color: var(--accent); }
.stat-label { font-size: 0.85rem; color: var(--text-muted); }

/* Pastille de statut */
.status-dot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }
.status-dot.is-online { background: var(--online); }
.status-dot.is-offline { background: var(--offline); }
</style>