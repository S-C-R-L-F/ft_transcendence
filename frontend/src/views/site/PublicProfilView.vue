<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthentificationStore } from '@/stores/site/authentificationState'
import { sendAuthRequestToBack } from '@/services/site/sendAuthRequestToBack'
import { formattedDate } from '@/services/site/formatted_date'
import headerLogo from '@/assets/site/Avatar/AvatarJeton.svg'
import BackLink from '@/components/site/BackLink.vue'
import { useProfileAnalytics } from '@/services/analytics/ProfileAnalytics'
import PlayerProgression from '@/components/analytics/PlayerProgression.vue'
import AchievementsList from '@/components/analytics/AchievementsList.vue'
import PlayerStats from '@/components/analytics/PlayerStats.vue'


import { useFriendship } from '@/services/site/useFriendship'

const route = useRoute()
const router = useRouter()
const authentificationStore = useAuthentificationStore()

const defaultAvatar = headerLogo
/* LOAD PROFILE -> id, username, avatar, date_joined (profile/<id>/ route) */
interface PublicProfile { id: number; username: string; avatar: string | null; date_joined: string }

// ref creates a reactive value
const profile = ref<PublicProfile | null>(null)
const isLoading = ref(true)
const errorMessage = ref('')

// route.params.id = the ":id" from the /users/:id route (always text, so convert it to a number)
const profileId = computed(() => Number(route.params.id))
// If no avatar is selected, use the default avatar
const profilAvatar = computed(() => profile.value?.avatar || defaultAvatar)
const joinedDate = computed(() => formattedDate(profile.value?.date_joined))

const {
  userStats,
  statsLoading,
  statsError,
  matchesLoading,
  winRate,
  playerProgression,
  playerAchievements,
  loadUserStats,
  loadUserMatches
} = useProfileAnalytics(computed(() => {
  if (Number.isNaN(profileId.value)) {
    return null
  }

  return profileId.value
}))

// If viewing your own public profile, hide the friend request option
// Compare the ID returned by the backend with the ID in the store
const isOwnProfile = computed(() =>
	profile.value !== null && profile.value.id === authentificationStore.currentUserId
)
const userId = computed(() => authentificationStore.currentUserId)

async function loadPublicProfile() {
	// If the requested ID is not a number
	if (Number.isNaN(profileId.value)) {
		errorMessage.value = 'L\'utilisateur n\'existe pas.'
		isLoading.value = false
		await router.push('/not-found')
		return
	}
	isLoading.value = true
	errorMessage.value = ''
	profile.value = null
	try {
		const response = await sendAuthRequestToBack(`/api/profile/${profileId.value}/`)
		// Log a 404 error to the console
		if (response.status === 404 || response.status === 202) {
			errorMessage.value = 'L\'utilisateur n\'existe pas.'
			await router.push('/not-found')
			return
		}
		// No error code in the console
		if (response.status === 401 || response.status === 403) {
			errorMessage.value = 'Session expirée, veuillez vous reconnecter.'
			return
		}
		// No error code in the console
		if (response.status === 503) {
			errorMessage.value = 'Service momentanément indisponible.'
			return
		}
		if (!response.ok) throw new Error()
			// UserProfileView directly returns { id, username, avatar, date_joined }
			profile.value = await response.json()
	} catch {
		errorMessage.value = 'Impossible de charger ce profil'
	} finally {
		// Without resetting this to false, the page will load indefinitely
		isLoading.value = false
	}
}

// watch + immediate: loads on the first render AND whenever the ID changes (e.g. /users/3 -> /users/5)
watch(profileId, async (id) => {
	await loadPublicProfile()
	if (Number.isNaN(id)) return

	await Promise.all([

	loadUserStats(),
	loadUserMatches()
])
}, { immediate: true })

/* **************************************************
   2. FRIENDSHIP + BUTTONS
   ************************************************** */
const {
	friends,
	receivedRequests,
	sentRequests,
	isSubmitting: isFriendshipLoading,
	newFriendName,
	friendError,
	errorMessage: friendshipErrorMessage,
	successMessage: friendshipSuccessMessage,
	handleAddFriend: sendFriendRequest,
	handleRequestDecision,
	handleRemoveFriend: removeFriendship,
} = useFriendship(userId)

const acceptedFriendship = computed(() =>
	friends.value.find((friend) => friend.userId === profileId.value)
)
// const isOnline = computed(() => acceptedFriendship.value?.is_online ?? false)
const outgoingRequest = computed(() =>
	sentRequests.value.find((request) => request.addressee === profileId.value)
)
const incomingRequest = computed(() =>
	receivedRequests.value.find((request) => request.requester === profileId.value)
)

async function handleAddProfileFriend() {
	if (!profile.value) return
	newFriendName.value = profile.value.username
	await sendFriendRequest()
}

/* ============================================================
   3. SUMMARY STATISTICS (replace placeholder values with data from the backend)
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
<!-- BContainer centers the content and manages margins on mobile -->
		<BContainer class="pb-5 px-3">
			<div class="text-center mb-5">
				<h1 class="display-5 fw-bold">Profil de {{ profile?.username }}</h1>
			</div>

<!-- Loading / error -->
			<p v-if="isLoading" class="text-center text-muted">Chargement…</p>
			<div v-else-if="errorMessage && !profile" class="alert alert-danger text-center">{{ errorMessage }}</div>
<!-- Profile loaded -->
			<BRow v-else-if="profile" class="g-4">
<!-- Column 1 - INFORMATION SECTION -->
				<BCol cols="12" md="5" lg="4">
					<section class="profile-card" aria-labelledby="infoTitle">
						<h3 id="infoTitle" class="card-title">Informations</h3>
						<div class="text-center mb-3">
				<!-- Avatar + username -->
							<img :src="profilAvatar" :alt="`Avatar de ${profile.username}`" class="avatar-img avatar-large" data-testid="public-avatar" />
							<div class="info-value mt-2" data-testid="public-username">
								{{ profile.username }}
							</div>
							<!-- Badge + text: status is not conveyed by color alone -->
				<!-- in/off line -->
							<div v-if="isOwnProfile" class="d-flex align-items-center justify-content-center gap-2 mt-1" data-testid="public-status">
								<span class="status-dot is-online" aria-hidden="true"></span>
								<span class="text-muted small">En ligne</span>
							</div>
							<div v-if="acceptedFriendship" class="d-flex align-items-center justify-content-center gap-2 mt-1" data-testid="public-status">
								<span class="status-dot" :class="acceptedFriendship.is_online ? 'is-online' : 'is-offline'" aria-hidden="true"></span>
								<span class="text-muted small">{{ acceptedFriendship.is_online ? 'En ligne' : 'Hors ligne' }}</span>
							</div>
						</div>
				<!-- Member since -->
						<div class="info-row">
							<div class="info-label">Membre depuis</div>
							<div class="info-value">{{ joinedDate }}</div>
						</div>
				<!-- Friend request/removal buttons -->
						<div v-if="authentificationStore.isLoggedIn && !isOwnProfile" class="d-grid gap-2 mt-3">
								<BButton v-if="acceptedFriendship" type="button" variant="danger" :disabled="isFriendshipLoading" @click="removeFriendship(acceptedFriendship.id)" >
								Supprimer l'ami
								</BButton>
								<BButton v-else-if="outgoingRequest" type="button"variant="outline-primary" class="btn-custom mt-4" :disabled="isFriendshipLoading" @click="removeFriendship(outgoingRequest.id)" >
								Annuler la demande
								</BButton>
								<template v-else-if="incomingRequest">
									<BButton type="button" variant="outline-primary" class="btn-custom"  :disabled="isFriendshipLoading" @click="handleRequestDecision(incomingRequest.id, 'accept')" >
										Accepter
									</BButton>
									<BButton type="button" variant="danger" :disabled="isFriendshipLoading" @click="handleRequestDecision(incomingRequest.id, 'reject')" >
										Refuser
									</BButton>
								</template>
										<BButton v-else type="button" variant="outline-primary" class="btn-custom mt-4" :disabled="isFriendshipLoading" @click="handleAddProfileFriend">
										Ajouter en ami
										</BButton>
									<p v-if="friendError" role="alert" class="text-danger">{{ friendError }}</p>
										<p v-if="friendshipErrorMessage" role="alert" class="text-danger">
											{{ friendshipErrorMessage }}
										</p>
										<p v-if="friendshipSuccessMessage" role="status" class="text-success">
											{{ friendshipSuccessMessage }}
										</p>
							</div>
								<p v-else class=" text-muted small text-center mt-3 mb-0" data-testid="own-profile">
									Voici ce que les autres utilisateurs voient de ton profil
								</p>
						<div v-if="errorMessage" class="alert alert-danger mt-3 mb-0">{{ errorMessage }}</div>
					</section>
				</BCol>

<!-- Column 2 - PUBLIC PROFILE ANALYTICS -->
				<BCol cols="12" md="7" lg="8">
				  <section class="profile-card" aria-labelledby="statsTitle">
				    <h3 id="statsTitle" class="card-title">Statistiques de jeu</h3>
				
				    <PlayerProgression
				      :progression="playerProgression"
				      :loading="statsLoading"
				    />
				
				    <AchievementsList
				      :achievements="playerAchievements"
				      :loading="statsLoading || matchesLoading"
				    />
				
				    <PlayerStats
				      :user-stats="userStats"
				      :win-rate="winRate"
				      :current-rank="null"
				      :stats-loading="statsLoading"
				      :stats-error="statsError"
				      :leaderboard-loading="false"
				      :show-rank="false"
				    />
				  </section>
				</BCol>
			</BRow>
		</BContainer>
	</div>
</template>

<style scoped>
/* Subtle palette: light background, thin borders, a single accent color (blue) */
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

/* Circular avatar */
.avatar-img {
	width: 72px;
	height: 72px;
	border-radius: 50%;
	object-fit: cover;
}
.avatar-large { width: 112px; height: 112px; }

/* Statistics tiles */
.stat-tile {
	background: #f8f9fb;
	border-radius: 10px;
	padding: 1rem;
	text-align: center;
}
.stat-value { font-size: 1.6rem; font-weight: 600; color: var(--accent); }
.stat-label { font-size: 0.85rem; color: var(--text-muted); }

/* Status badge */
.status-dot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }
.status-dot.is-online { background: var(--online); }
.status-dot.is-offline { background: var(--offline); }
</style>