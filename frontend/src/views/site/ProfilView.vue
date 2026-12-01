
<script setup lang="ts">
	import { ref, computed } from 'vue'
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
	import AnalyticsChart from '@/components/analytics/AnalyticsChart.vue'
	import ResultsDistributionChart from '@/components/analytics/ResultsDistributionChart.vue'

	const demoResults = {
	  wins: 18,
	  losses: 7,
	  draws: 3
	}

	const gameStats = ref([
	{ label: 'Parties jouées', value: '—' },
	{ label: 'Victoires', value: '—' },
	{ label: 'Défaites', value: '—' },
	])

	const demoLoginActivity = {
	  dates: [
	    '25 Nov',
	    '26 Nov',
	    '27 Nov',
	    '28 Nov',
	    '29 Nov',
	    '30 Nov'
	  ],
	  logins: [2, 1, 4, 0, 3, 2]
	}

	const demoGameDates = ['Nov 25', 'Nov 26', 'Nov 27', 'Nov 28', 'Nov 29']
	const demoGamesPlayed = [5, 8, 3, 7, 4]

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
							<h3 id="statsTitle" class="card-title">Mes statistiques de jeu</h3>
							<BRow class="g-3">
								<div class="mt-4">
								  <h4 class="mb-3">Parties jouées au fil du temps</h4>

								  <AnalyticsChart
								    type="line"
								    :labels="demoGameDates"
								    :datasets="[
								      {
								        label: 'Parties jouées',
								        data: demoGamesPlayed,
								        borderColor: '#3b5bdb',
								        backgroundColor: 'rgba(59, 91, 219, 0.15)',
								        tension: 0.3
								      }
								    ]"
								  />
								</div>
								<div class="mt-4">
								  <h4 class="mb-3">Répartition des résultats</h4>

								  <ResultsDistributionChart
								    :wins="demoResults.wins"
								    :losses="demoResults.losses"
								    :draws="demoResults.draws"
								  />
								</div>
								<div class="mt-4">
								  <h4 class="mb-3">Activité de connexion</h4>
																
								  <LoginActivityChart
								    :dates="demoLoginActivity.dates"
								    :logins="demoLoginActivity.logins"
								  />
								</div>
								<!-- v-for = une tuile par élément de gameStats ; :key = identifiant unique pour Vue -->
								<BCol v-for="stat in gameStats" :key="stat.label" cols="6">
										<!-- v-for="stat in gameStats"> génère 1 col de grille Bootstrap par élément présent dans tableau gameStats. -->
									<div class="stat-tile">
										<div class="stat-value">{{ stat.value }}</div>
										<div class="stat-label">{{ stat.label }}</div>
									</div>
								</BCol>
							</BRow>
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

