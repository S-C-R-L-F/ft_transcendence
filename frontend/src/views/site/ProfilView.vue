 <script setup lang="ts">
	import { ref, computed, onMounted, onUnmounted } from 'vue'
	import { useRouter } from 'vue-router'
	import { useAuthentificationStore } from '@/stores/site/authentificationState'
	import { formattedDate } from '@/services/site/formatted_date'
	import { USERNAME_REGEX, MAIL_REGEX, PASSWORD_REGEX } from '@/services/site/regex'
	import BackLink from '@/components/site/BackLink.vue'
	import ScrollButton from '@/components/site/scrollTo.vue'
	import UserProfilLink from '@/components/site/UserProfilLink.vue'
	import { useFriendship } from '@/services/site/useFriendship'

	// In the template, use {{ userName }} and {{ userMail }} to display the logged-in user's information

	const router = useRouter()
	const authentificationStore = useAuthentificationStore()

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
//Bloc analytics ---------------------------> 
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
  startAnalyticsPolling,
  stopAnalyticsPolling,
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
  startAnalyticsPolling()
})

onUnmounted(() => {
  stopAnalyticsPolling()
})

//Friendship Bloc ------------------------>
	const {
		friends,
		receivedRequests,
		sentRequests,
		isSubmitting,
		errorMessage,
		successMessage,
		newFriendName,
		friendError,
		handleAddFriend,
		handleRequestDecision,
		handleRemoveFriend,
	} = useFriendship(userId)

	const isUserNameValid = computed(() => USERNAME_REGEX.test(newFriendName.value))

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
				<div class="text-center mb-1">
					<h1 class="display-5 fw-bold">
						Bienvenue sur ton profil
						<img :src="userAvatar" alt="Mon avatar" class="avatar-img" data-testid="current-avatar" />
						{{ authentificationStore.currentUserName }}
					</h1>
					<!-- <h1>{{ authentificationStore.currentUserId }}/{{ authentificationStore.currentUserMail }}</h1> -->
	<!-- shortcuts Section-->
				</div>
				<section class="shortcuts-card profile-shortcuts mb-2" aria-label="Raccourcis du profil">
					<div class="d-flex flex-wrap align-items-center gap-2">
						<h3 class="card-title mb-0">Accès rapide</h3>
						<ScrollButton target="invitationTitle" label="Mes invitations" />
						<ScrollButton target="friendsTitle" label="Mes amis" />
						<ScrollButton class="shortcut-gap-after-friends" target="succes-title" label="Succès" />
						<ScrollButton target="results-distribution-title" label="Répartition des résultats" />
						<ScrollButton target="match-history-title" label="Historique" />
						<ScrollButton target="leaderboard-title" label="Classement général" />
						<ScrollButton target="activity-analytics-title" label="Activité" />
					</div>
				</section>
				<BRow class="g-4">
	<!-- Column 1 - INFORMATION SECTION  + Friend section-->
					<BCol cols="12" lg="4" class="d-flex flex-column gap-4 profile-column">
		<!-- Informations Section-->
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
							<div class="info-row info-row-wrap">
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

		<!-- Invitations Section -->
						<section class="profil-card" aria-labelledby="invitationTitle">
							<h3 id="invitationTitle" class="card-title">
								Mes invitations
							</h3>
							<p v-if="errorMessage" class="text-danger small" role="alert">
								{{ errorMessage }}
							</p>
							<p v-if="successMessage" class="text-success small" role="status">
								{{ successMessage }}
							</p>
							<BRow class="g-3">
								<!-- Sent bloc -->
								<BCol cols="12">
									<div class="text-start  friend-card">
										<h4 class="h6 request-heading ">
											Demandes envoyées
											<span class="text-muted">({{ sentRequests.length }})</span>
											<!-- Pastille du compteur (commentée) :
											<span class="request-count">{{ sentRequests.length }}</span>
											-->
										</h4>
										<p v-if="sentRequests.length === 0" class="text-muted mb-0">
											Aucune demande en attente.
										</p>
										<ul v-else class="friend-list">
											<li v-for="request in sentRequests" :key="request.id" class="friend-item">
												<!-- <span>{{ request.addressee_username }}</span> -->
												<UserProfilLink :user-id="request.addressee" :user-name="request.addressee_username" />
												<BButton variant="outline-danger" size="sm" :disabled="isSubmitting" @click="handleRemoveFriend(request.id)">
													Annuler
												</BButton>
											</li>
										</ul>
									</div>
								</BCol>
								<!-- Receive bloc -->
								<BCol cols="12">
									<div class="text-start friend-card">
										<h4 class="h6 request-heading ">
											Demandes reçues
											<span class="text-muted">({{ receivedRequests.length }})</span>
											<!-- Pastille du compteur (commentée) :
											<span class="request-count">{{ receivedRequests.length }}</span>
											-->
										</h4>
										<p v-if="receivedRequests.length === 0" class="text-muted mb-0"> Aucune demande reçue en attente. </p>
										<ul v-else class="friend-list">
											<li v-for="request in receivedRequests" :key="request.id" class="friend-item">
												<!-- <span>{{ request.requester_username }}</span> -->
												<UserProfilLink :user-id="request.requester" :user-name="request.requester_username" />
												<div class="d-flex gap-2">
													<BButton variant="outline-secondary" size="sm" class="btn-custom" :disabled="isSubmitting" @click="handleRequestDecision(request.id, 'accept')">
														Accepter
													</BButton>
													<BButton variant="outline-danger" size="sm" :disabled="isSubmitting" @click="handleRequestDecision(request.id, 'reject')">
														Refuser
													</BButton>
												</div>
											</li>
										</ul>
									</div>
								</BCol>
							</BRow>
						</section>

		<!-- Friend Section -->
						<section class="profil-card" aria-labelledby="friendsTitle">
							<h3 id="friendsTitle" class="card-title">
								Mes amis
								<span class="text-muted fs-6 ms-2">({{ friends.length }})</span>
							</h3>
							<!-- Add a friend -->
							<form class="d-flex gap-2 mb-1" @submit.prevent="handleAddFriend">
								<label for="newFriendName" class="visually-hidden">Nom d'utilisateur de l'ami</label>
								<input id="newFriendName" v-model="newFriendName" class="form-control" placeholder="Nom d'utilisateur de l'ami" :class="{ 'is-invalid': friendError }"/>
								<BButton variant="outline-secondary" size="sm" class="btn-custom"  type="submit" :disabled="!isUserNameValid" data-testid="add-friend">
									Ajouter
								</BButton>
							</form>
							<div class="text-danger small mb-3" style="min-height: 1rem;">{{ friendError }}</div>
							<!-- Friends list -->
							<p v-if="friends.length === 0" class="text-muted mb-0">Aucun ami pour le moment.</p>
							<ul v-else class="friend-list friend-list--expanded">
								<li v-for="friend in friends" :key="friend.id" class="friend-item" data-testid="friend-item">
									<!-- Badge + text: status is not conveyed by color alone -->
									<!-- <div class="d-flex align-items-center gap-2">
										<span class="status-dot" :class="friend.is_online ? 'is-online' : 'is-offline'" aria-hidden="true"></span>
										<span>{{ friend.name }}</span>
										<span class="text-muted small">{{ friend.is_online ? 'En ligne' : 'Hors ligne' }}</span>
									</div> -->
									<div class="d-flex align-items-center gap-2">
										<!-- Badge alone -->
										<span class="status-dot" :class="friend.is_online ? 'is-online' : 'is-offline'" role="img" :aria-label="friend.is_online ? 'En ligne' : 'Hors ligne'"></span>
										<!-- <span>{{ friend.name }}</span> -->
										<UserProfilLink :user-id="friend.userId" :user-name="friend.name" />
									</div>
									<BButton variant="outline-danger" size="sm" :disabled="isSubmitting" :aria-label="`Supprimer ${friend.name} de mes amis`" @click="handleRemoveFriend(friend.id)">
										Supprimer
									</BButton>
								</li>
							</ul>
						</section>
					</BCol>

	<!-- Column 2 - ANALYTICS SECTION -->
					<BCol cols="12" lg="8">
						<section class="profil-card" aria-label="Statistiques du joueur">
							<div class="d-flex justify-content-between align-items-center mb-2">
							    <BButton
							        class="analytics-export-button"
							        size="sm"
							        :disabled="statsLoading || matchesLoading || activityLoading || !userStats || !playerProgression"
							        @click="handleExportAnalytics"
							    >
							        <i class="bi bi-download me-2"></i>
							        Exporter mes statistiques (CSV)
							    </BButton>
							
							    <ScrollButton target="bottom" />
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
							<div class="d-flex justify-content-end mt-3">
								<ScrollButton target="top" />
							</div>
						</section>
					</BCol>
				</BRow>
			</BContainer>
	</div>
</template>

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
}
.shortcuts-card {
	/* --page-bg: #e6965c;
	background: var(--page-bg);
	--card-bg: #ffffff;
	--card-border: #f1721d; 
	--text-muted: #6b7280;
	--accent: #3b5bdb;
	--online: #2f9e44;
	--offline: #adb5bd; */
	background: #fff4e8;
	border: 1px solid var(--card-border);
	border-radius: 12px;
	padding: 1.5rem;
	
}
.shortcut-gap-after-friends {
	margin-left: 8rem !important;
}
@media (max-width: 991.98px) {
	.shortcut-gap-after-friends {
		margin-left: 0 !important;
	}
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
.info-row-wrap {
	flex-wrap: wrap;
	gap: 0.25rem 1rem;
}
.info-row-wrap .info-value {
	flex: 0 0 auto;
	min-width: 0;
	max-width: 100%;
	margin-left: auto;
	text-align: right;
	overflow-wrap: anywhere;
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

/* Tuiles de statistiques */
.stat-tile {
	background: #f8f9fb;
	border-radius: 10px;
	padding: 1rem;
	text-align: center;
}
.stat-value { font-size: 1.6rem; font-weight: 600; color: var(--accent); }
.stat-label { font-size: 0.85rem; color: var(--text-muted); }

.analytics-export-button {
    color: #bd6b35;
    background-color: #fbd5b5;
    border: 1px solid #b84d06;
}

.analytics-export-button:hover:not(:disabled) {
    color: #ffffff;
    background-color: #e6965c;
    border-color: #b84d06;
}

.analytics-export-button:focus-visible {
    box-shadow: 0 0 0 0.2rem rgba(241, 114, 29, 0.25);
}

.analytics-export-button:active:not(:disabled) {
    color: #ffffff;
    background-color: #ee7727;
    border-color: #963d03;
}

.analytics-export-button:disabled {
    opacity: 0.6;
}

/* friends invitation section title */
.request-heading {
	padding-bottom: 0.5rem;
	border-bottom: 2px solid;
	border-color: #d97706;
}

/*
Variante 2 (commentée) : remplacer le soulignement par une barre à gauche.
.request-heading {
	padding: 0.25rem 0 0.25rem 0.65rem;
	border-bottom: 0;
	border-left: 3px solid;
}
*/

/*
Style de la pastille, à activer avec le balisage commenté dans le template.
.request-heading { display: flex; justify-content: space-between; align-items: center; }
.request-count {
	padding: 0.15rem 0.5rem;
	border-radius: 999px;
	background: #f1f3f5;
	color: #495057;
	font-size: 0.75rem;
}
*/

/* Liste d'amis */
/* ajout de scroll au bout de 3 contacts dans chacune des listes pour eviter des listes trop longue dans la page profil  */
.friend-list {
	list-style: none;
	padding: 0;
	text-align: left;
	margin: 0;
	max-height: 9.75rem;
	overflow-y: auto;
	overscroll-behavior: contain;
}
.friend-list--expanded {
	max-height: none;
	overflow-y: visible;
	overscroll-behavior: auto;
}
.friend-item {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: space-between;
	box-sizing: border-box;
	min-height: 3.25rem;
	height: auto;
	padding: 0.35rem 0;
	border-top: 1px solid var(--card-border);
}
.friend-item > :first-child {
	flex: 1 1 max-content;
	min-width: 0;
	max-width: 100%;
	overflow-wrap: anywhere;
}
.friend-item > :first-child span:not(.status-dot) {
	min-width: 0;
	overflow-wrap: anywhere;
}
.friend-item > :last-child {
	flex: 0 0 auto;
	margin-left: auto;
}
.friend-list > .friend-item:first-child {
    border-top: none;
}

.status-dot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }
.status-dot.is-online { background: var(--online); }
.status-dot.is-offline { background: var(--offline); }

/* Same mechanism as RegisterView: the error message is displayed with the is-visible class */
.invalid-feedback.is-visible { display: block; }
</style>

