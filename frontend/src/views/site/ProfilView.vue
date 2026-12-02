
<script setup lang="ts">
	import { ref, computed, onMounted } from 'vue'
	import { useRouter } from 'vue-router'
	import { useAuthentificationStore } from '@/stores/site/authentificationState'
	import { formattedDate } from '@/services/site/formatted_date'
	import BackLink from '@/components/site/BackLink.vue'

	// dans template : {{ userName }} et {{ userMail }} pour afficher les infos de l'utilisateur connecté

	const router = useRouter()
	const authentificationStore = useAuthentificationStore()


	// Bloc Informations user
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
	import { getUserStats, getUserMatches, getLeaderboard } from '@/services/analytics/AnalyticsRequests'
	import type { UserStats, UserMatch, UserMatches, LeaderboardEntry, MatchResult } from '@/services/analytics/AnalyticsTypes'
	import AnalyticsChart from '@/components/analytics/AnalyticsChart.vue'
	import ResultsDistributionChart from '@/components/analytics/ResultsDistributionChart.vue'


	const userStats = ref<UserStats | null>(null)
	const statsLoading = ref(false)
	const statsError = ref('')

	const userMatches = ref<UserMatch[]>([])
	const matchesLoading = ref(false)
	const matchesError = ref('')

	const leaderboard = ref<LeaderboardEntry[]>([])
	const leaderboardLoading = ref(false)
	const leaderboardError = ref('')

	async function loadUserStats() {
	  const userId = authentificationStore.currentUserId

	  if (userId === null) {
	    statsError.value = 'Utilisateur non connecté.'
	    return
	  }

	  statsLoading.value = true
	  statsError.value = ''

	  try {
	    const response = await getUserStats(userId)

	    if (response.status === 200) {
	      userStats.value = await response.json() as UserStats
	    }
	    else if (response.status === 202) {
	      statsError.value = 'Utilisateur introuvable.'
	    }
	    else {
	      statsError.value = 'Impossible de charger les statistiques.'
	    }
	  }
	  catch (error) {
	    console.error('Error loading user statistics:', error)
	    statsError.value = 'Une erreur est survenue.'
	  }
	  finally {
	    statsLoading.value = false
	  }
	}

	async function loadUserMatches() {
  const userId = authentificationStore.currentUserId

  if (userId === null) {
    matchesError.value = 'Utilisateur non connecté.'
    return
  }

  matchesLoading.value = true
  matchesError.value = ''

  try {
    const response = await getUserMatches(userId)

    if (response.status === 200) {
      const data = await response.json()
      userMatches.value = data.matches
    }
    else if (response.status === 202) {
      matchesError.value = 'Utilisateur introuvable.'
    }
    else {
      matchesError.value = 'Impossible de charger l’historique.'
    }
  }
  catch (error) {
    console.error('Error loading user matches:', error)
    matchesError.value = 'Une erreur est survenue.'
  }
  finally {
    matchesLoading.value = false
  }
}

async function loadLeaderboard() {
  leaderboardLoading.value = true
  leaderboardError.value = ''

  try {
    const response = await getLeaderboard()

    if (response.status === 200) {
      leaderboard.value = await response.json() as LeaderboardEntry[]
    }
    else {
      leaderboardError.value = 'Impossible de charger le classement.'
    }
  }
  catch (error) {
    console.error('Error loading leaderboard:', error)
    leaderboardError.value = 'Une erreur est survenue.'
  }
  finally {
    leaderboardLoading.value = false
  }
}

function formatMatchDate(date: string): string {
  return new Date(date).toLocaleDateString('fr-FR')
}

function getMatchResultLabel(result: MatchResult): string {
  if (result === 'WIN') return 'Victoire'
  if (result === 'LOSS') return 'Défaite'
  return 'Égalité'
}

const winRate = computed(() => {
  if (!userStats.value || userStats.value.games_played === 0) {
    return null
  }

  return (userStats.value.wins / userStats.value.games_played) * 100
})

const currentRank = computed(() => {
  const userId = authentificationStore.currentUserId

  if (userId === null) {
    return null
  }

  const player = leaderboard.value.find(
    entry => entry.user_id === userId
  )

  if (!player) {
    return null
  }

  return player.rank
})

const recentForm = computed(() => {
  return userMatches.value.slice(0, 5)
})

function getMatchResultClass(result: MatchResult): string {
  if (result === 'WIN') return 'bg-success'
  if (result === 'LOSS') return 'bg-danger'
  return 'bg-secondary'
}

onMounted(() => {
  loadUserStats()
  loadUserMatches()
  loadLeaderboard()
})



//Bloc liste d'amis ------------------------> A remplacer et supprimer par Ferdinand
	interface Friend { id: number; name: string; online: boolean }
	// Données brute ==> remplacer par demande et réponse au back
	const friends = ref<Friend[]>([
		{ id: 1, name: 'Celine42', online: true },
		{ id: 2, name: 'Lyes2024', online: false },
	])
	const newFriendName = ref('')
	const friendError = ref('')
	const onlineCount = computed(() => friends.value.filter(friend => friend.online).length)

	function handleAddFriend(){

	}
	function handleRequestAccepted() { 
		// TODO : recharger la liste d'amis depuis le back (le nouvel ami doit apparaître)
	}
	function handleRemoveFriend() {

	}
</script>
<!-- onMounted = fonction de Vue qui dit : exécute ce code une seule fois, quand la page vient de s’afficher -->

<template>
	<div class="profil-page flex-grow-1 d-flex flex-column">
		<nav aria-label="Return-home" class="d-flex justify-content-end align-items-end pt-3  py-1 px-3 mb-2">
			<BackLink data-testid="toplink" :to="authentificationStore.isLoggedIn ? '/dashboard' : '/'">
				{{ authentificationStore.isLoggedIn ? ' Retour au dashboard' : " Retour à l'accueil" }}
			</BackLink>
		</nav>
		<!-- <div class="flex-grow-1 d-flex justify-content-center w-100 px-3"> -->
<!-- BContainer centre le contenu et gère les marges sur mobile -->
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
<!--  Encadrement des blocs par ligne -->
				<BRow class="g-4">
				<!-- <BRow class="justify-content-center g-4 mb-4"> -->
	<!-- Col 1 - BLOC INFORMATIONS  -->
					<BCol cols="12" md="12" lg="4">
					<!-- <BCol md="5" lg="4"> -->
						<section class="profil-card" aria-labelledby="infoTitle">
							<div class="d-flex justify-content-between align-items-center">
								<h3 id="infoTitle" class="card-title mb-0">
									Mes informations
								</h3>
								<BButton variant="outline-secondary btn-custom" size="sm" data-testid="go-to-settings" @click="handleGoToPublicProfil">
									profil public
								</BButton>
							</div>
			<!-- Date d'inscription  -->						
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
			<!-- Nom d'utilisateur -->
							<div class="info-row">
									<div class="info-label">Nom d'utilisateur</div>
									<div class="info-value" data-testid="profile-username">{{ userName }}</div>
							</div>
			<!-- E-mail -->
							<div class="info-row">
									<div class="info-label">E-mail</div>
									<div class="info-value" data-testid="profile-mail">{{ userMail }}</div>
							</div>
			<!-- Mot de passe  -->						
							<div class="info-row">
								<div class="info-label">Mot de passe</div>
								<div class="info-value">••••••••</div>
							</div>
			<!-- Bouton vers settings -->												
							<div class="d-flex justify-content-center">
								<BButton variant="outline-secondary btn-custom" size="sm" data-testid="go-to-settings" @click="handleGoToSettings">
									Modifier mes informations
								</BButton>
							</div>
						</section>
					</BCol>
<!-- Col 2 - BLOC ANALYTIQUES  ----------- > A remplacer et supprimer par Lyes  -->	
					<BCol cols="12" md="12" lg="8">
						<section class="profil-card" aria-labelledby="statsTitle">							
							<h3 class="mb-3">Répartition des résultats</h3>
							<BRow class="g-3">
								<div class="mt-4">
									<div v-if="userStats && !statsLoading" class="stat-tile mb-4">
									  <div class="stat-value">{{ userStats.games_played }}</div>
									  <div class="stat-label">Total parties jouées</div>
									</div>
									  <p v-if="statsLoading">
									    Chargement des statistiques...
									  </p>
								  
									  <p v-else-if="statsError">
									    {{ statsError }}
									  </p>
								  
									  <ResultsDistributionChart
									    v-else-if="userStats"
									    :wins="userStats.wins"
									    :losses="userStats.losses"
									    :draws="userStats.draws"
									  />
								</div>
							</BRow>
							<!-- Additional game statistics -->
							<BRow class="g-3 mt-3">
							
							  <!-- Win rate -->
							  <BCol cols="6" md="4">
							    <div class="stat-tile h-100">
							      <div class="stat-value">
							        <span v-if="statsLoading">—</span>
							        <span v-else-if="winRate !== null">
							          {{ winRate.toFixed(1) }}%
							        </span>
							        <span v-else>—</span>
							      </div>
							      <div class="stat-label">Taux de victoire</div>
							    </div>
							  </BCol>
						  
							  <!-- Current rank -->
							  <BCol cols="6" md="4">
							    <div class="stat-tile h-100">
							      <div class="stat-value">
							        <span v-if="leaderboardLoading">—</span>
							        <span v-else-if="currentRank !== null">
							          #{{ currentRank }}
							        </span>
							        <span v-else>—</span>
							      </div>
							      <div class="stat-label">Classement actuel</div>
							    </div>
							  </BCol>
						  
							  <!-- Recent form -->
							  <BCol cols="12" md="4">
							    <div class="stat-tile h-100">
							      <div class="stat-label mb-3">Forme récente</div>
								
							      <p v-if="matchesLoading">Chargement...</p>
								
							      <p v-else-if="recentForm.length === 0">
							        Aucun match
							      </p>
							  
							      <div v-else class="d-flex flex-wrap gap-2">
							        <span
							          v-for="match in recentForm"
							          :key="match.id"
							          class="badge"
							          :class="getMatchResultClass(match.result)"
							          :title="`${getMatchResultLabel(match.result)} contre ${match.opponent.username}`"
							        >
							          {{ getMatchResultLabel(match.result) }}
							        </span>
							      </div>
							    </div>
							  </BCol>
						  
							</BRow>
							<!-- Match history -->
						    <h3 class="mt-5 mb-3">Historique des matchs</h3>

						    <p v-if="matchesLoading">
						      Chargement de l'historique...
						    </p>
						
						    <p v-else-if="matchesError">
						      {{ matchesError }}
						    </p>
						
						    <p v-else-if="userMatches.length === 0">
						      Aucun match terminé pour le moment.
						    </p>
						
						    <div v-else class="table-responsive">
						      <table class="table">
						        <thead>
						          <tr>
						            <th>Date</th>
						            <th>Adversaire</th>
						            <th>Résultat</th>
						            <th>Symbole</th>
						          </tr>
						        </thead>
							
						        <tbody>
						          <tr v-for="match in userMatches" :key="match.id">
						            <td>{{ formatMatchDate(match.ended_at) }}</td>
						            <td>{{ match.opponent.username }}</td>
						            <td>{{ getMatchResultLabel(match.result) }}</td>
						            <td>{{ match.my_symbol }}</td>
						          </tr>
						        </tbody>
						      </table>
						    </div>
						
						    <!-- Global leaderboard -->
						    <h3 class="mt-5 mb-3">Classement général</h3>
						
						    <p v-if="leaderboardLoading">
						      Chargement du classement...
						    </p>
						
						    <p v-else-if="leaderboardError">
						      {{ leaderboardError }}
						    </p>
						
						    <p v-else-if="leaderboard.length === 0">
						      Aucun joueur dans le classement.
						    </p>
						
						    <div v-else class="table-responsive">
						      <table class="table">
						        <thead>
						          <tr>
						            <th>Rang</th>
						            <th>Joueur</th>
						            <th>Parties</th>
						            <th>Victoires</th>
						            <th>Taux de victoire</th>
						          </tr>
						        </thead>
							
						        <tbody>
						          <tr v-for="player in leaderboard" :key="player.user_id">
						            <td>{{ player.rank }}</td>
						            <td>{{ player.username }}</td>
						            <td>{{ player.games_played }}</td>
						            <td>{{ player.wins }}</td>
						            <td>
						              <span v-if="player.win_rate !== null">
						                {{ player.win_rate }} %
						              </span>
						              <span v-else>N/A</span>
						            </td>
						          </tr>
						        </tbody>
						      </table>
						    </div>
						</section>
					</BCol>
<!-- col 3 - BLOC AMIS   ---------------- > A remplacer et supprimer par Ferdinand  -->
					<BCol cols="12" md="12" lg="4">
						<section class="profil-card" aria-labelledby="friendsTitle">
							<h3 id="friendsTitle" class="card-title">
								Mes amis
								<span class="text-muted fs-6 ms-2">{{ onlineCount }} en ligne sur {{ friends.length }}</span>
							</h3>
		<!-- Ajout d'un ami -->
							<form class="d-flex gap-2 mb-1" @submit.prevent="handleAddFriend">
								<label for="newFriendName" class="visually-hidden">Nom d'utilisateur de l'ami</label>
								<input
									id="newFriendName"
									v-model="newFriendName"
									class="form-control"
									placeholder="Nom d'utilisateur de l'ami"
									:class="{ 'is-invalid': friendError }"
								/>
								<BButton type="submit" variant="primary" data-testid="add-friend">Ajouter</BButton>
							</form>
							<div class="text-danger small mb-3" style="min-height: 1.25rem;">{{ friendError }}</div>
		<!-- Liste d'amis -->
							<FriendRequests @accepted="handleRequestAccepted" />
							<p v-if="friends.length === 0" class="text-muted mb-0">Aucun ami pour le moment.</p>
							<ul v-else class="friend-list">
								<li v-for="friend in friends" :key="friend.id" class="friend-item" data-testid="friend-item">
									<div class="d-flex align-items-center gap-2">
										<!-- Pastille + texte : le statut ne repose pas que sur la couleur -->
										<span class="status-dot" :class="friend.online ? 'is-online' : 'is-offline'" aria-hidden="true"></span>
										<span>{{ friend.name }}</span>
										<span class="text-muted small">{{ friend.online ? 'En ligne' : 'Hors ligne' }}</span>
									</div>
									<BButton
										variant="outline-danger"
										size="sm"
										:aria-label="`Supprimer ${friend.name} de mes amis`"
										@click="handleRemoveFriend()"
									>Supprimer</BButton>
								</li>
							</ul>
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
/* Page: fond clair, bordures fines, un seul accent (bleu) */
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
/* cadre autour des blocs */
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
/* Tous les boutons Modifier ont la même largeur et sont collés au bord droit du bloc */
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

/* Avatar rond */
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
.friend-list { list-style: none; padding: 0; margin: 0; }
.friend-item {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 0.6rem 0;
	border-top: 1px solid var(--card-border);
}
.status-dot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }
.status-dot.is-online { background: var(--online); }
.status-dot.is-offline { background: var(--offline); }

/* Même mécanisme que RegisterView : le message d'erreur s'affiche avec la classe is-visible */
.invalid-feedback.is-visible { display: block; }
</style>

