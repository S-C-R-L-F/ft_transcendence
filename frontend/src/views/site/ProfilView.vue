 <script setup lang="ts">
	import { ref, onMounted, onUnmounted, computed } from 'vue'
	import { useRouter } from 'vue-router'
	import { useAuthentificationStore } from '@/stores/site/authentificationState'
	import { formattedDate } from '@/services/site/formatted_date'
	import BackLink from '@/components/site/BackLink.vue'
	import { getFriendships } from '@/services/site/friendship'
	import {
		decideFriendRequest,
		deleteFriendship,
		getCurrentUserId,
		findUserByUsername,
		sendFriendRequest,
		type Friendship,
	} from '@/services/site/friendship'

	// In the template, use {{ userName }} and {{ userMail }} to display the logged-in user's information

	const router = useRouter()
	const authentificationStore = useAuthentificationStore()
	// 5 sec de refresh on peut augmenter a 10000 ou 15000 si trop de requete API
	const PROFIL_REFRESH_INTERVAL = 5000
	// on declare une variable dont la valeur peut changer du type setInterval sans etre defini 
	let friendshipRefreshTimer: ReturnType<typeof setInterval> | undefined


	// User information section
	// interface PublicProfile { id: number; username: string; usermail: string; avatar: string | null; date_joined: string }
	const userId = computed(() => authentificationStore.currentUserId)
	const userName = computed(() => authentificationStore.currentUserName)
	const userMail = computed(() => authentificationStore.currentUserMail)
	const userAvatar = computed(() => authentificationStore.currentUserAvatar)
	const userRawDateJoined = computed(() => authentificationStore.currentUserDateJoined)
	const userDateJoined = computed(() => formattedDate(userRawDateJoined.value))


	function handleGoToSettings()
	{
		router.push('/settings')
	}
	function handleGoToPublicProfil()
	{
		router.push(`/users/${userId.value}`)
	}

//Bloc analytics ---------------------------> A remplacer et supprimer par Lyes
import { useProfileAnalytics } from '@/services/analytics/ProfileAnalytics'
import PlayerProgression from '@/components/analytics/PlayerProgression.vue'
import AchievementsList from '@/components/analytics/AchievementsList.vue'
import PlayerStats from '@/components/analytics/PlayerStats.vue'
import MatchHistoryTable from '@/components/analytics/MatchHistoryTable.vue'
import LeaderboardTable from '@/components/analytics/LeaderboardTable.vue'
import ActivityAnalytics from '@/components/analytics/ActivityAnalytics.vue'
import { exportAnalyticsCSV } from '@/services/analytics/AnalyticsExport'

const {
  userStats,
  statsLoading,
  statsError,
  userMatches,
  matchesLoading,
  matchesError,
  leaderboard,
  leaderboardLoading,
  leaderboardError,
  activitySummary,
  activityLoading,
  activityError,
  activityDates,
  activityLogins,
  dailyGameStats,
  selectedActivityRange,
  customActivityFrom,
  customActivityTo,
  activityDatasetVisibility,
  winRate,
  currentRank,
  playerProgression,
  playerAchievements,
  activityChartLabels,
  activityChartDatasets,
  loadUserStats,
  loadUserMatches,
  loadLeaderboard,
  changeActivityRange,
  applyCustomActivityRange
} = useProfileAnalytics()

function handleExportAnalytics() {
  if (!userStats.value || !playerProgression.value) {
    return
  }

  exportAnalyticsCSV({
    stats: userStats.value,
    matches: userMatches.value,
    progression: playerProgression.value,
    achievements: playerAchievements.value,
    activitySummary: activitySummary.value,
    activityDates: activityDates.value,
    activityLogins: activityLogins.value,
    dailyGameStats: dailyGameStats.value
  })
}

onMounted(() => {
  loadUserStats()
  loadUserMatches()
  loadLeaderboard()
  changeActivityRange('7')
})

//Bloc liste d'amis ------------------------>

// la liste d'amis avec 0 contact dedans on met donc le type que l'on attends initialise a 0
// les acceptedFr /receivedFriend / sentRequests sont fondamentalement identique liste qui doit etre mis a jour etc
	const	acceptedFriendships = ref<Friendship[]>([])
	const	receivedRequests = ref<Friendship[]>([])
	const	sentRequests = ref<Friendship[]>([])
	const	isLoading = ref(false)
	const	errorMessage = ref('')
	const	successMessage = ref('')
	const	newFriendName = ref('')
	const	friendError = ref('')

	// interface Friend { id: number; name: string; online: boolean }
	// // Données brute ==> remplacer par demande et réponse au back
	
// 	const friends = computed(() =>
// 	acceptedFriendships.value.map((friendship) => ({
// 		id: friendship.id,
// 		name: friendship.requester === userId.value
// 		? friendship.addressee_username
// 		: friendship.request_username,
// 	})),
// )

	const friends = computed(() =>
		acceptedFriendships.value.map((friendship) => ({
			id: friendship.id,
			name: friendship.requester === userId.value
			? friendship.addressee_username
			: friendship.requester_username,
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
			getFriendships('sent/')
		])
		acceptedFriendships.value = friends
		receivedRequests.value = received
		sentRequests.value = sent

	} catch(error) {
		errorMessage.value = error instanceof Error ? error.message
		: 'Impossible de charger les relations.'
	} finally {
	isLoading.value = false
	}
}

async function handleAddFriend() {
	const username = newFriendName.value.trim()
	friendError.value = ''
	successMessage.value = ''

	if (!username) {
		friendError.value = 'Saisis un nom d’utilisateur.'
		return
	}

	isLoading.value = true
	try {
		const targetUser = await findUserByUsername(username)
		if (targetUser.id === userId.value) {
			friendError.value = 'Tu ne peux pas t’ajouter toi-même.'
			return
		}

		await sendFriendRequest(targetUser.id)
		newFriendName.value = ''
		successMessage.value = 'Demande envoyée.'
		await loadFriendships()
	} catch (error) {
		friendError.value = error instanceof Error
			? error.message
			: 'Impossible d’envoyer la demande.'
	} finally {
		isLoading.value = false
	}
}

	async function handleRequestDecision(id: number, decision: 'accept' | 'reject',) { 
		isLoading.value = true
		errorMessage.value = ''
		successMessage.value = ''
		try {
			await decideFriendRequest(id, decision)
			successMessage.value = decision === 'accept' ? 'Demande acceptee' : 'demande refusee'
			await loadFriendships()
		} catch (error){
			errorMessage.value = error instanceof Error ? error.message : 'Impossible de traiter la demande.'
		} finally{
			isLoading.value = false
		}
	}

	async function handleRemoveFriend(id: number) {
    isLoading.value = true
	errorMessage.value = ''
	successMessage.value = ''
	try {
		await deleteFriendship(id)
		// successMessage.value = 'Relation supprimee.'
		await loadFriendships()
	} catch (error){
		errorMessage.value = error instanceof Error ? error.message : 'Impossible de supprimer la relation'
	} finally {
		isLoading.value = false
	}
}



// a chaque refresh on charge les differentes "listes d'amis" , amis/en attente/reçue,
//  on lance ensuite un interval régulier pour actualiser les listes
onMounted(() => {void loadFriendships()
	friendshipRefreshTimer = window.setInterval(() => {
		// Évite de lancer un nouveau chargement si le précédent est en cours.
		if (!isLoading.value){
			void loadFriendships()
		}
	}, PROFIL_REFRESH_INTERVAL)
})

// Arrête les prochains rafraîchissements lorsque l'on quitte la page
onUnmounted(() => {
  if (friendshipRefreshTimer !== undefined) {
    window.clearInterval(friendshipRefreshTimer)
  }
})

</script>
<!-- onMounted = Vue function that runs this code once, when the page has finished rendering -->

<template>
	<div class="profil-page flex-grow-1 d-flex flex-column">
		<nav aria-label="Return-home" class="d-flex justify-content-end align-items-end pt-3  py-1 px-3 mb-2">
			<BackLink data-testid="toplink" :to="authentificationStore.isLoggedIn ? '/dashboard' : '/'">
				{{ authentificationStore.isLoggedIn ? ' Retour au dashboard' : " Retour à l'accueil" }}
			</BackLink>
		</nav>
		<!-- <div class="flex-grow-1 d-flex justify-content-center w-100 px-3"> -->
<!-- BContainer centers the content and manages margins on mobile -->
			<BContainer class="pb-5 px-3">
				<div class="text-center mb-5">
					<h1 class="display-5 fw-bold">Bienvenue sur ton profil</h1>
					<h1>
						<img :src="userAvatar" alt="Mon avatar" class="avatar-img" data-testid="current-avatar" />
						{{ authentificationStore.currentUserName }}
					</h1>
					<!-- <h1>{{ authentificationStore.currentUserId }}/{{ authentificationStore.currentUserMail }}</h1> -->
				</div>
				<!-- BRow + BCol Deux cartes côte à côte (empilées sur mobile)          // -->
<!-- Frame the sections by row -->
				<BRow class="g-4">
				<!-- <BRow class="justify-content-center g-4 mb-4"> -->
	<!-- Column 1 - INFORMATION SECTION -->
					<BCol cols="12" md="12" lg="4">
					<!-- <BCol md="5" lg="4"> -->
						<section class="profil-card" aria-labelledby="infoTitle">
							<div class="d-flex justify-content-between align-items-center">
								<h3 id="infoTitle" class="card-title mb-0">
									Mes informations
								</h3>
								<BButton variant="outline-secondary" class="btn-custom" size="sm" data-testid="go-to-public-profil" @click="handleGoToPublicProfil">
									profil public
								</BButton>
							</div>
			<!-- Registration date -->
							<div class="info-row0">
								<div class="info-label">inscrit depuis le </div>
								<div class="info-value" data-testid="profile-DateJoined">{{ userDateJoined }}</div>
							</div>
			<!-- Avatar -->
							<div class="info-row ">
								<!-- <div class="d-flex align-items-center gap-3"> -->
									<div class="info-label">Avatar</div>
									<img :src="userAvatar" alt="Mon avatar" class="avatar-img2" data-testid="current-avatar" />
								<!-- </div> -->
							</div>
			<!-- Username -->
							<div class="info-row">
									<div class="info-label">Nom d'utilisateur</div>
									<div class="info-value" data-testid="profile-username">{{ userName }}</div>
							</div>
			<!-- E-mail -->
							<div class="info-row">
									<div class="info-label">E-mail</div>
									<div class="info-value" data-testid="profile-mail">{{ userMail }}</div>
							</div>
			<!-- Password -->
							<div class="info-row">
								<div class="info-label">Mot de passe</div>
								<div class="info-value">••••••••</div>
							</div>
			<!-- Button to settings -->
							<div class="d-flex justify-content-center">
								<BButton variant="outline-secondary" class="btn-custom" size="sm" data-testid="go-to-settings" @click="handleGoToSettings">
									Modifier mes informations
								</BButton>
							</div>
						</section>
					</BCol>
<!-- Column 2 - ANALYTICS SECTION ----------- > Replace and remove by Lyes -->
					<BCol cols="12" md="12" lg="8">
						<section class="profil-card" aria-label="Statistiques du joueur">							
							<div class="d-flex justify-content-end mb-3">
							  <BButton
							    variant="outline-primary"
							    size="sm"
							    :disabled="statsLoading || matchesLoading || activityLoading || !userStats || !playerProgression"
							    @click="handleExportAnalytics"
							  >
							    <i class="bi bi-download me-2"></i>
							    Exporter mes statistiques (CSV)
							  </BButton>
							</div>
							<!-- Player progression -->
							<PlayerProgression
							  :progression="playerProgression"
							  :loading="statsLoading"
							/>
							<!-- Achievements -->
							<AchievementsList
							  :achievements="playerAchievements"
							  :loading="statsLoading || matchesLoading"
							/>
							<!-- Additional game statistics -->
							<PlayerStats
							  :user-stats="userStats"
							  :win-rate="winRate"
							  :current-rank="currentRank"
							  :stats-loading="statsLoading"
							  :stats-error="statsError"
							  :leaderboard-loading="leaderboardLoading"
							/>
							<!-- Match history -->
							<MatchHistoryTable
							  :matches="userMatches"
							  :loading="matchesLoading"
							  :error="matchesError"
							/>
						    <!-- Global leaderboard -->
							<LeaderboardTable
							  :leaderboard="leaderboard"
							  :loading="leaderboardLoading"
							  :error="leaderboardError"
							/>				
							<!-- User activity analytics -->
							<ActivityAnalytics
							  :activity-summary="activitySummary"
							  :activity-loading="activityLoading"
							  :activity-error="activityError"
							  :selected-activity-range="selectedActivityRange"
							  v-model:custom-activity-from="customActivityFrom"
							  v-model:custom-activity-to="customActivityTo"
							  v-model:activity-dataset-visibility="activityDatasetVisibility"
							  :activity-chart-labels="activityChartLabels"
							  :activity-chart-datasets="activityChartDatasets"
							  :change-activity-range="changeActivityRange"
							  :apply-custom-activity-range="applyCustomActivityRange"
							/>
						</section>
					</BCol>
<!-- Column 3 - FRIENDS SECTION ---------------- > Replace and remove by Ferdinand -->
					<BCol cols="12" md="12" lg="4">
						<section class="profil-card" aria-labelledby="friendsTitle">
							<h3 id="friendsTitle" class="card-title">
								Mes amis
								<span class="text-muted fs-6 ms-2">{{ onlineCount }} en ligne sur {{ friends.length }}</span>
							</h3>
		<!-- Add a friend -->
							<form class="d-flex gap-2 mb-1" @submit.prevent="handleAddFriend">
								<label for="newFriendName" class="visually-hidden">Nom d'utilisateur de l'ami</label>
								<input id="newFriendName" v-model="newFriendName" class="form-control" placeholder="Nom d'utilisateur de l'ami" :class="{ 'is-invalid': friendError }"/>
								<BButton type="submit" variant="primary" data-testid="add-friend">
									Ajouter
								</BButton>
							</form>
							<div class="text-danger small mb-3" style="min-height: 1rem;">{{ friendError }}</div>
		<!-- Friends list -->
							<!-- <FriendRequests @accepted="handleRequestAccepted" /> -->
							<p v-if="friends.length === 0" class="text-muted mb-0">Aucun ami pour le moment.</p>
							<ul v-else class="friend-list">
								<li v-for="friend in friends" :key="friend.id" class="friend-item" data-testid="friend-item">
									<div class="d-flex align-items-center gap-2">
										<!-- Badge + text: status is not conveyed by color alone -->
										<span class="status-dot" :class="friend.online ? 'is-online' : 'is-offline'" aria-hidden="true"></span>
										<span>{{ friend.name }}</span>
										<span class="text-muted small">{{ friend.online ? 'En ligne' : 'Hors ligne' }}</span>
									</div>
									<BButton variant="outline-danger" size="sm" :aria-label="`Supprimer ${friend.name} de mes amis`" @click="handleRemoveFriend(friend.id)"> 
										Supprimer
									</BButton>
								</li>
							</ul>
						</section>
					</BCol>
		<!-- Bloc invitations  -->
		 <!-- en dessous du bloc analytics on peut le changer si besoin -->
						<BCol cols="12" md="12" lg="8">
							<section class="profil-card" aria-labelledby="invitationTitle">
								<h3 id="invitationTitle" class="card-title">
									Mes invitations
								</h3>
								<!-- texte en rouge pour errorMessage -->
								<p v-if="errorMessage" class="text-danger small" role="alert">
									{{ errorMessage }}
								</p>
								<!-- texte en vert pour success Message -->
								<p v-if="successMessage" class="text-success small" role="status">
									{{ successMessage }}
								</p>
								<BRow class="g-3">
		<!-- Colonnes Demandes envoyées -->
									<BCol cols="12" md="6">
										<div class="friend-card h-100 text-start">
											<h4 class="h6">
												Demandes envoyées
												<span class="text-muted">({{ sentRequests.length }})</span>
											</h4>
											<p v-if="sentRequests.length === 0" class="text-muted mb-0">
												Aucune demande en attente.
											</p>
											<ul v-else class="friend-list">
												<li v-for="request in sentRequests" :key="request.id" class="friend-item">
													<span>{{ request.addressee_username }}</span>
													<BButton variant="outline-danger" size="sm" :disabled="isLoading" @click="handleRemoveFriend(request.id)">
														Annuler
													</BButton>
												</li>
											</ul>
										</div>
									</BCol>
		<!-- Colonnes Demandes reçues -->
									<BCol cols="12" md="6">
										<div class="friend-card h-100 text-start">
											<h4 class="h6">
												Demandes reçues
												<span class="text-muted">({{ receivedRequests.length }})</span>
											</h4>
											<p v-if="receivedRequests.length === 0" class="text-muted mb-0"> Aucune demande reçue en attente. </p>
											<ul v-else class="friend-list">
												<li v-for="request in receivedRequests" :key="request.id" class="friend-item">
													<span>{{ request.requester_username }}</span>
													<div class="d-flex gap-2">
														<BButton variant="primary" size="sm" class="flex-column" :disabled="isLoading" @click="handleRequestDecision(request.id, 'accept')">
															Accepter
														</BButton>
														<BButton variant="outline-secondary" size="sm" class="flex-column" :disabled="isLoading" @click="handleRequestDecision(request.id, 'reject')">
															Refuser
														</BButton>
													</div>
												</li>
											</ul>
										</div>
									</BCol>
								</BRow>
							</section>
						</BCol>
				</BRow>
			</BContainer>
	</div>
</template>


<!-- <Avatar_Essai
  v-if="currentUser"
  :user-id="currentUser.id"
  :is-current-user="true"
  @avatar-updated="loadCurrentUser"
/> -->


<style scoped>
/* Page: light background, thin borders, a single accent color (blue) */
.profil-page {
	--page-bg: #e6965c;
	background: var(--page-bg);
	--card-bg: #ffffff;
	--card-border: #f1721d; 
	--text-muted: #6b7280;
	--accent: #3b5bdb;
	--online: #2f9e44;
	--offline: #adb5bd;
}
/* Frame around the sections */
.profil-card {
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

.info-row0 {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 0.75rem 0;

}
.info-row {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 0.75rem 0;
	border-top: 1px solid var(--card-border);

}
/* All Edit buttons have the same width and align with the right edge of the section */
.btn-edit { min-width: 6rem; flex-shrink: 0; margin-left: 1rem; }
.info-label { font-size: 0.85rem; color: var(--text-muted); }
.avatar-img {
	width: 72px;
	height: 72px;
	border-radius: 50%;
	object-fit: cover;
	background: var(--page-bg);
}
.info-value { font-weight: 500; word-break: break-all; }

/* Circular avatar */
.avatar-img2 {
	width: 72px;
	height: 72px;
	border-radius: 50%;
	object-fit: cover;
}
.avatar-preview { width: 112px; height: 112px; }

.avatar-grid {
	display: grid;
	grid-template-columns: repeat(auto-fill, minmax(64px, 1fr));
	gap: 0.5rem;
}
.avatar-choice {
	border: 2px solid transparent;
	border-radius: 50%;
	padding: 2px;
	background: none;
	line-height: 0;
}
.avatar-choice .avatar-img { width: 100%; height: auto; aspect-ratio: 1; }
.avatar-choice:hover { border-color: var(--card-border); }
.avatar-choice:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.avatar-choice.is-selected { border-color: var(--accent); }

/* Tuiles de statistiques */
.stat-tile {
	background: #f8f9fb;
	border-radius: 10px;
	padding: 1rem;
	text-align: center;
}
.stat-value { font-size: 1.6rem; font-weight: 600; color: var(--accent); }
.stat-label { font-size: 0.85rem; color: var(--text-muted); }

/* Liste d'amis */
/* ajout de scroll au bout de 3 contacts dans chacune des listes pour eviter des listes trop longue dans la page profil  */
.friend-card {
	background:  #edeef1;
	/* border: 1px solid var(--card-border); */
	border-radius: 12px;
	padding: 1.5rem;
	height: 100%;
}


.friend-list {
	background: #edeef1;
	list-style: none;
	border-radius: 10px;
	padding: 1rem;
	text-align: center;
	margin: 0;
	max-height: 9.75rem;
	overflow-y: auto;
	overscroll-behavior: contain;
}
.friend-item {
	display: flex;
	align-items: center;
	justify-content: space-between;
	box-sizing: border-box;
	height: 3.25rem;
	padding: 0.35rem 0;
	border-top: 1px solid var(--card-border);
}
.status-dot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }
.status-dot.is-online { background: var(--online); }
.status-dot.is-offline { background: var(--offline); }

/* Same mechanism as RegisterView: the error message is displayed with the is-visible class */
.invalid-feedback.is-visible { display: block; }
</style>