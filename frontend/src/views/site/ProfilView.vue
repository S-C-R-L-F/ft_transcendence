
<script setup lang="ts">
	import { ref, computed, onMounted } from 'vue'
	import { useRouter } from 'vue-router'
	import { useAuthentificationStore } from '@/stores/site/authentificationState'
	import { formattedDate } from '@/services/site/formatted_date'
	import BackLink from '@/components/site/BackLink.vue'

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

//Bloc analytics ---------------------------> A remplacer et supprimer par Lyes
	import { getUserStats, getUserMatches, getLeaderboard, getUserActivity } from '@/services/analytics/AnalyticsRequests'
	import AnalyticsChart from '@/components/analytics/AnalyticsChart.vue'
	import ResultsDistributionChart from '@/components/analytics/ResultsDistributionChart.vue'
	import { calculateXp, calculateProgression, calculateAchievements } from '@/services/analytics/AnalyticsProgression'
	import type { UserStats, UserMatch, UserMatches, LeaderboardEntry, MatchResult, UserActivityResponse, UserActivitySummary, LoginActivityDay } from '@/services/analytics/AnalyticsTypes'
	import type { Achievement, PlayerProgression } from '@/services/analytics/AnalyticsProgression'
	type ActivityRange = '7' | '30' | '90' | 'all' | 'custom'
	type ActivityDatasetKey = 'logins' | 'played' | 'wins' | 'losses' | 'draws'

	const userStats = ref<UserStats | null>(null)
	const statsLoading = ref(false)
	const statsError = ref('')

	const userMatches = ref<UserMatch[]>([])
	const matchesLoading = ref(false)
	const matchesError = ref('')

	const leaderboard = ref<LeaderboardEntry[]>([])
	const leaderboardLoading = ref(false)
	const leaderboardError = ref('')

	const activitySummary = ref<UserActivitySummary | null>(null)
	const activityDates = ref<string[]>([])
	const activityLogins = ref<number[]>([])

	const activityLoading = ref(false)
	const activityError = ref('')

	const allTimeActivityDays = ref<LoginActivityDay[]>([])
	const achievementActivityLoading = ref(true)

	const selectedActivityRange = ref<ActivityRange>('30')

	const customActivityFrom = ref('')
	const customActivityTo = ref('')

	const activityDatasetVisibility = ref<Record<ActivityDatasetKey, boolean>>({
	  logins: true,
	  played: true,
	  wins: true,
	  losses: true,
	  draws: true
	})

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

	const playerProgression = computed<PlayerProgression | null>(() => {
	  if (!userStats.value) {
	    return null
	  }

	  const xp = calculateXp(userStats.value)

	  return calculateProgression(xp)
	})

	const playerAchievements = computed<Achievement[]>(() => {
	  if (!userStats.value) {
	    return []
	  }

	  return calculateAchievements(
	    userStats.value,
	    userMatches.value,
		allTimeActivityDays.value
	  )
	})

	const activityChartLabels = computed(() => {
	  return activityDates.value.map(date => {
	    const [year, month, day] = date.split('-')
	    return `${day}/${month}`
	  })
	})

	const dailyGameStats = computed(() => {
	  const dailyStats = new Map<string, {
	    played: number
	    wins: number
	    losses: number
	    draws: number
	  }>()

	  // Initialize every date in the selected activity range
	  for (const date of activityDates.value) {
	    dailyStats.set(date, {
	      played: 0,
	      wins: 0,
	      losses: 0,
	      draws: 0
	    })
	  }

	  // Group completed matches by their ending date
	  for (const match of userMatches.value) {
	    const matchDate = new Date(match.ended_at)

	    if (Number.isNaN(matchDate.getTime())) {
	      continue
	    }

	    const date = matchDate.toISOString().slice(0, 10)
	    const dayStats = dailyStats.get(date)

	    if (!dayStats) {
	      continue
	    }

	    dayStats.played++

	    if (match.result === 'WIN') {
	      dayStats.wins++
	    }

	    if (match.result === 'LOSS') {
	      dayStats.losses++
	    }

	    if (match.result === 'DRAW') {
	      dayStats.draws++
	    }
	  }

	  return activityDates.value.map(date => ({
	    date,
	    ...dailyStats.get(date)!
	  }))
	})

	const activityChartDatasets = computed(() => {
	  const datasets: {
	    label: string
	    data: number[]
	    backgroundColor: string
	    borderRadius: number
	  }[] = []

	  if (activityDatasetVisibility.value.logins) {
	    datasets.push({
	      label: 'Connexions',
	      data: activityLogins.value,
	      backgroundColor: '#4c6ef5',
	      borderRadius: 5
	    })
	  }

	  if (activityDatasetVisibility.value.played) {
	    datasets.push({
	      label: 'Parties jouées',
	      data: dailyGameStats.value.map(day => day.played),
	      backgroundColor: '#7950f2',
	      borderRadius: 5
	    })
	  }

	  if (activityDatasetVisibility.value.wins) {
	    datasets.push({
	      label: 'Victoires',
	      data: dailyGameStats.value.map(day => day.wins),
	      backgroundColor: '#2f9e44',
	      borderRadius: 5
	    })
	  }

	  if (activityDatasetVisibility.value.losses) {
	    datasets.push({
	      label: 'Défaites',
	      data: dailyGameStats.value.map(day => day.losses),
	      backgroundColor: '#e03131',
	      borderRadius: 5
	    })
	  }

	  if (activityDatasetVisibility.value.draws) {
	    datasets.push({
	      label: 'Égalités',
	      data: dailyGameStats.value.map(day => day.draws),
	      backgroundColor: '#868e96',
	      borderRadius: 5
	    })
	  }

	  return datasets
	})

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

	async function loadUserActivity(from?: string, to?: string, chartFrom?: string) {
	  activityLoading.value = true
	  activityError.value = ''

	  try {
	    const response = await getUserActivity(from, to)

	    if (response.status !== 200 && response.status !== 202) {
	      activityError.value = 'Impossible de charger l’activité.'
	      return
	    }

	    const data = await response.json() as UserActivityResponse

	    if (!data.success) {
	      activityError.value = data.detail
	      return
	    }

	    activitySummary.value = data.summary

		const accountDate = authentificationStore.currentUserDateJoined
		const today = formatLocalDate(new Date())

		let startDate = chartFrom ?? from

		if (!startDate && accountDate) {
		  startDate = accountDate.split('T')[0]
		}

		if (!startDate) {
		  startDate = data.activity_over_time[0]?.date ?? today
		}

		const endDate = to ?? today

		const completeActivity = fillMissingActivityDays(
		  data.activity_over_time,
		  startDate,
		  endDate
		)

		activityDates.value = completeActivity.map(day => day.date)
		activityLogins.value = completeActivity.map(day => day.logins)
	  }
	  catch (error) {
	    console.error('Error loading user activity:', error)
	    activityError.value = 'Une erreur est survenue.'
	  }
	  finally {
	    activityLoading.value = false
	  }
	}

	async function loadAchievementActivity() {
	  achievementActivityLoading.value = true

	  try {
	    // No date parameters: retrieve the full available history
	    const response = await getUserActivity()

	    if (response.status !== 200) {
	      return
	    }

	    const data = await response.json() as UserActivityResponse

	    if (!data.success) {
	      return
	    }

	    allTimeActivityDays.value = data.activity_over_time
	  }
	  catch (error) {
	    console.error('Error loading achievement activity:', error)
	  }
	  finally {
	    achievementActivityLoading.value = false
	  }
	}

	async function changeActivityRange(range: ActivityRange) {
	  selectedActivityRange.value = range

	  if (range === 'all') {
	    await loadUserActivity()
	    return
	  }

	  if (range === 'custom') {
	    return
	  }

	  const today = new Date()
	  const from = new Date(today)

	  from.setDate(today.getDate() - Number(range) + 1)

	  const chartFrom = formatLocalDate(from)
	  let requestFrom = chartFrom

	  const accountDate = authentificationStore.currentUserDateJoined

	  if (accountDate) {
	    const accountCreationDate = accountDate.split('T')[0]

		if (accountCreationDate && requestFrom < accountCreationDate) {
		  requestFrom = accountCreationDate
		}
	  }

	  await loadUserActivity(requestFrom, formatLocalDate(today), chartFrom)
	}

	async function applyCustomActivityRange() {
	  if (!customActivityFrom.value || !customActivityTo.value) {
	    activityError.value = 'Veuillez sélectionner les deux dates.'
	    return
	  }

	  if (customActivityFrom.value > customActivityTo.value) {
	    activityError.value = 'La date de début doit précéder la date de fin.'
	    return
	  }

	  const today = formatLocalDate(new Date())

	  if (customActivityTo.value > today) {
	    activityError.value = 'La date de fin ne peut pas être dans le futur.'
	    return
	  }

	  selectedActivityRange.value = 'custom'

	  const accountDate = authentificationStore.currentUserDateJoined
	  let requestFrom = customActivityFrom.value

	  if (accountDate) {
	    const accountCreationDate = accountDate.split('T')[0]

	    if (accountCreationDate && requestFrom < accountCreationDate) {
	      requestFrom = accountCreationDate
	    }

	    // The entire selected period precedes account creation.
	    if (accountCreationDate && customActivityTo.value < accountCreationDate) {
	      activityLoading.value = false
	      activityError.value = ''

	      activitySummary.value = {
	        total_logins: 0,
	        active_days: 0
	      }

	      const completeActivity = fillMissingActivityDays(
	        [],
	        customActivityFrom.value,
	        customActivityTo.value
	      )

	      activityDates.value = completeActivity.map(day => day.date)
	      activityLogins.value = completeActivity.map(day => day.logins)

	      return
	    }
	  }

	  await loadUserActivity(
	    requestFrom,
	    customActivityTo.value,
	    customActivityFrom.value
	  )
	}

	function formatMatchDate(date: string): string {
	  return new Date(date).toLocaleDateString('fr-FR')
	}

	function getMatchResultLabel(result: MatchResult): string {
	  if (result === 'WIN') return 'Victoire'
	  if (result === 'LOSS') return 'Défaite'
	  return 'Égalité'
	}

	function getMatchResultClass(result: MatchResult): string {
	  if (result === 'WIN') return 'bg-success'
	  if (result === 'LOSS') return 'bg-danger'
	  return 'bg-secondary'
	}

	function formatLocalDate(date: Date): string {
	  const year = date.getFullYear()
	  const month = String(date.getMonth() + 1).padStart(2, '0')
	  const day = String(date.getDate()).padStart(2, '0')

	  return `${year}-${month}-${day}`
	}

	function fillMissingActivityDays(
	  activityData: LoginActivityDay[],
	  from: string,
	  to: string
	): LoginActivityDay[] {
	  const loginsByDate = new Map(
	    activityData.map(day => [day.date, day.logins])
	  )

	  const completeActivity: LoginActivityDay[] = []

	  const currentDate = new Date(`${from}T00:00:00Z`)
	  const endDate = new Date(`${to}T00:00:00Z`)

	  while (currentDate <= endDate) {
	    const date = currentDate.toISOString().split('T')[0]

	    if (date) {
	      completeActivity.push({
	        date,
	        logins: loginsByDate.get(date) ?? 0
	      })
	    }

	    currentDate.setUTCDate(currentDate.getUTCDate() + 1)
	  }

	  return completeActivity
	}

onMounted(() => {
  loadUserStats()
  loadUserMatches()
  loadLeaderboard()
  changeActivityRange('7')
  loadAchievementActivity()
})



//Bloc liste d'amis ------------------------> A remplacer et supprimer par Ferdinand
	interface Friend { id: number; name: string; online: boolean }
	// Raw data ==> replace with a request to and response from the backend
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
		// TODO: reload the friends list from the backend (the new friend should appear)
	}
	function handleRemoveFriend() {

	}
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
						<section class="profil-card" aria-labelledby="statsTitle">							
							<!-- Player progression -->
							<h3 class="mt-4 mb-3">Progression</h3>

							<div v-if="statsLoading" class="mb-3">
							  Chargement de la progression...
							</div>

							<div v-else-if="playerProgression" class="stat-tile mb-4">
							  <div class="d-flex justify-content-between align-items-center mb-3">
							    <div>
							      <div class="stat-label">Niveau {{ playerProgression.level }}</div>
							      <div class="stat-value">{{ playerProgression.levelName }}</div>
							    </div>
							
							    <div class="text-end">
							      <div class="stat-value">{{ playerProgression.xp }}</div>
							      <div class="stat-label">XP</div>
							    </div>
							  </div>
						  
							  <div class="progress" style="height: 12px;">
							    <div
							      class="progress-bar"
							      role="progressbar"
							      :style="{ width: `${playerProgression.progressPercent}%` }"
							      :aria-valuenow="playerProgression.progressPercent"
							      aria-valuemin="0"
							      aria-valuemax="100"
							    ></div>
							  </div>
						  
							  <p v-if="playerProgression.isMaxLevel" class="mt-2 mb-0">
							    Niveau maximum atteint !
							  </p>
						  
							  <p v-else class="mt-2 mb-0 text-muted">
							    {{ playerProgression.xp }} / {{ playerProgression.nextLevelXp }} XP
							    pour atteindre le niveau suivant
							  </p>
							</div>
							<!-- Achievements -->
							<h3 class="mt-4 mb-3">Succès</h3>

							<p v-if="statsLoading || matchesLoading || achievementActivityLoading">
							  Chargement des succès...
							</p>

							<div v-else-if="playerAchievements.length > 0">
							  <BRow class="g-3">
							    <BCol
							      v-for="achievement in playerAchievements"
							      :key="achievement.id"
							      cols="12"
							      md="6"
							    >
							      <div
							        class="stat-tile h-100"
							        :class="{ 'border border-success': achievement.unlocked }"
							      >
							        <div class="d-flex justify-content-between align-items-center mb-2">
							          <strong>{{ achievement.title }}</strong>
									
							          <span
							            v-if="achievement.unlocked"
							            class="badge bg-success"
							          >
							            Débloqué
							          </span>
								  
							          <span
							            v-else
							            class="badge bg-secondary"
							          >
							            Verrouillé
							          </span>
							        </div>
								
							        <p class="mb-2">{{ achievement.description }}</p>
								
							        <div class="progress" style="height: 8px;">
							          <div
							            class="progress-bar"
							            role="progressbar"
							            :style="{
							              width: `${(achievement.progress / achievement.target) * 100}%`
							            }"
							            :aria-valuenow="achievement.progress"
							            :aria-valuemin="0"
							            :aria-valuemax="achievement.target"
							          ></div>
							        </div>
								
							        <small class="text-muted">
							          {{ achievement.progress }} / {{ achievement.target }}
							        </small>
							      </div>
							    </BCol>
							  </BRow>
							</div>
							<h3 class="mt-4 mb-1">Répartition des résultats</h3>
							<!-- Additional game statistics -->
							<BRow class="g-3 mb-4 mt-0">
							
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
						  
							  <!-- Total matches played -->
								<BCol cols="6" md="4">
								  <div class="stat-tile h-100">
								    <div class="stat-value">
								      <span v-if="statsLoading">—</span>
								      <span v-else-if="userStats">
								        {{ userStats.games_played }}
								      </span>
								      <span v-else>—</span>
								    </div>
								    <div class="stat-label">Total parties jouées</div>
								  </div>
								</BCol>
						  
							</BRow>
							<BRow class="g-3">
							  <BCol cols="12">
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
							  </BCol>
							</BRow>
							<!-- Match history -->
						    <h3 class="mt-4 mb-3">Historique des matchs</h3>

						    <p v-if="matchesLoading">
						      Chargement de l'historique...
						    </p>
						
						    <p v-else-if="matchesError">
						      {{ matchesError }}
						    </p>
						
						    <p v-else-if="userMatches.length === 0">
						      Aucun match terminé pour le moment.
						    </p>
						
						    <div v-else class="table-responsive table-scroll match-history-scroll">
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
						    <h3 class="mt-4 mb-3">Classement général</h3>
						
						    <p v-if="leaderboardLoading">
						      Chargement du classement...
						    </p>
						
						    <p v-else-if="leaderboardError">
						      {{ leaderboardError }}
						    </p>
						
						    <p v-else-if="leaderboard.length === 0">
						      Aucun joueur dans le classement.
						    </p>
						
						    <div v-else class="table-responsive table-scroll leaderboard-scroll">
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
							<!-- User activity analytics -->
							<h3 class="mt-4 mb-3">Activité de connexion</h3>

							<!-- Activity date filters: always visible -->
							<div class="mb-4">
							  <div class="d-flex flex-wrap gap-2 mb-3">
							    <BButton
							      size="sm"
							      :variant="selectedActivityRange === '7' ? 'primary' : 'outline-secondary'"
							      @click="changeActivityRange('7')"
							    >
							      7 jours
							    </BButton>
							
							    <BButton
							      size="sm"
							      :variant="selectedActivityRange === '30' ? 'primary' : 'outline-secondary'"
							      @click="changeActivityRange('30')"
							    >
							      30 jours
							    </BButton>
							
							    <BButton
							      size="sm"
							      :variant="selectedActivityRange === '90' ? 'primary' : 'outline-secondary'"
							      @click="changeActivityRange('90')"
							    >
							      90 jours
							    </BButton>
							
							    <BButton
							      size="sm"
							      :variant="selectedActivityRange === 'all' ? 'primary' : 'outline-secondary'"
							      @click="changeActivityRange('all')"
							    >
							      Tout l'historique
							    </BButton>
							  </div>
						  
							  <!-- Custom date range -->
							  <div class="d-flex flex-wrap align-items-end gap-2">
							    <div>
							      <label for="activity-from" class="form-label">Du</label>
							      <input
							        id="activity-from"
							        v-model="customActivityFrom"
							        type="date"
							        class="form-control form-control-sm"
							      />
							    </div>
							
							    <div>
							      <label for="activity-to" class="form-label">Au</label>
							      <input
							        id="activity-to"
							        v-model="customActivityTo"
							        type="date"
							        class="form-control form-control-sm"
							      />
							    </div>
							
							    <BButton
							      size="sm"
							      variant="outline-primary"
							      @click="applyCustomActivityRange"
							    >
							      Appliquer
							    </BButton>
							  </div>
							</div>

							<!-- Loading and error messages: independent of the chart -->
							<p v-if="activityLoading">
							  Chargement de l'activité...
							</p>

							<p v-if="activityError" class="text-danger">
							  {{ activityError }}
							</p>

							<!-- Activity summary and chart: keep previous valid data visible -->
							<template v-if="activitySummary">
							  <!-- Activity summary -->
							  <BRow class="g-3 mb-4">
							    <BCol cols="6" md="6">
							      <div class="stat-tile h-100">
							        <div class="stat-value">
							          {{ activitySummary.total_logins }}
							        </div>
							        <div class="stat-label">Total connexions</div>
							      </div>
							    </BCol>
							
							    <BCol cols="6" md="6">
							      <div class="stat-tile h-100">
							        <div class="stat-value">
							          {{ activitySummary.active_days }}
							        </div>
							        <div class="stat-label">Jours actifs</div>
							      </div>
							    </BCol>
							  </BRow>
							  
								<!-- Activity dataset filters -->
								<div class="d-flex flex-wrap gap-3 mb-3">
								  <div class="form-check">
								    <input
								      id="filter-logins"
								      v-model="activityDatasetVisibility.logins"
								      class="form-check-input"
								      type="checkbox"
								    />
								    <label class="form-check-label" for="filter-logins">
								      Connexions
								    </label>
								  </div>
							  
								  <div class="form-check">
								    <input
								      id="filter-played"
								      v-model="activityDatasetVisibility.played"
								      class="form-check-input"
								      type="checkbox"
								    />
								    <label class="form-check-label" for="filter-played">
								      Parties jouées
								    </label>
								  </div>
							  
								  <div class="form-check">
								    <input
								      id="filter-wins"
								      v-model="activityDatasetVisibility.wins"
								      class="form-check-input"
								      type="checkbox"
								    />
								    <label class="form-check-label" for="filter-wins">
								      Victoires
								    </label>
								  </div>
							  
								  <div class="form-check">
								    <input
								      id="filter-losses"
								      v-model="activityDatasetVisibility.losses"
								      class="form-check-input"
								      type="checkbox"
								    />
								    <label class="form-check-label" for="filter-losses">
								      Défaites
								    </label>
								  </div>
							  
								  <div class="form-check">
								    <input
								      id="filter-draws"
								      v-model="activityDatasetVisibility.draws"
								      class="form-check-input"
								      type="checkbox"
								    />
								    <label class="form-check-label" for="filter-draws">
								      Égalités
								    </label>
								  </div>
								</div>

							  <!-- Login activity chart -->
							  <AnalyticsChart
							    type="bar"
							    :labels="activityChartLabels"
								:datasets="activityChartDatasets"
							  />
							</template>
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

/* Friends list */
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

.table-scroll {
  overflow-x: auto;
  overflow-y: auto;
}

.match-history-scroll {
  max-height: 300px;
}

.leaderboard-scroll {
  max-height: 450px;
}

.table-scroll thead th {
  position: sticky;
  top: 0;
  z-index: 2;
  background-color: #ffffff;
}

.table-scroll {
  overflow-x: auto;
  overflow-y: auto;
}

.match-history-scroll {
  max-height: 300px;
}

.leaderboard-scroll {
  max-height: 450px;
}

.table-scroll thead th {
  position: sticky;
  top: 0;
  z-index: 2;
  background-color: #ffffff;
}

/* Same mechanism as RegisterView: the error message is displayed with the is-visible class */
.invalid-feedback.is-visible { display: block; }
</style>

