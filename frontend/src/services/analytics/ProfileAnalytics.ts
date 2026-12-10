
import { ref, computed, type Ref } from 'vue'
import { useAuthentificationStore } from '@/stores/site/authentificationState'
import {
  getUserStats,
  getUserMatches,
  getLeaderboard,
  getUserActivity
} from './AnalyticsRequests'
import {
  calculateXp,
  calculateProgression,
  calculateAchievements
} from './AnalyticsProgression'
import type {
  UserStats,
  UserMatch,
  LeaderboardEntry,
  MatchResult,
  UserActivityResponse,
  UserActivitySummary,
  LoginActivityDay
} from './AnalyticsTypes'
import type {
  Achievement,
  PlayerProgression
} from './AnalyticsProgression'

type ActivityRange = '7' | '30' | '90' | 'all' | 'custom'

type AnalyticsPollingOptions = {
  includeLeaderboard?: boolean
  includeActivity?: boolean
}

type ActivityDatasetKey =
  | 'logins'
  | 'played'
  | 'wins'
  | 'losses'
  | 'draws'

export function useProfileAnalytics(targetUserId?: Ref<number | null>) {
  const authentificationStore = useAuthentificationStore()

  const analyticsUserId = targetUserId ?? computed(
    () => authentificationStore.currentUserId
  )

  let analyticsPolling: ReturnType<typeof setInterval> | null = null
  let isRefreshing = false

  // Loading and error states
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

  // Activity filters
  const selectedActivityRange = ref<ActivityRange>('30')
  const customActivityFrom = ref('')
  const customActivityTo = ref('')

  const activityDatasetVisibility = ref<
    Record<ActivityDatasetKey, boolean>
  >({
    logins: true,
    played: true,
    wins: true,
    losses: true,
    draws: true
  })

  // Computed statistics
  const winRate = computed(() => {
    if (!userStats.value || userStats.value.games_played === 0) {
      return null
    }

    return (userStats.value.wins / userStats.value.games_played) * 100
  })

  const currentRank = computed(() => {
    const userId = analyticsUserId.value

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
    )
  })

  // Activity chart data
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

  // Load player statistics
  async function loadUserStats(silent = false) {
    const userId = analyticsUserId.value

    if (userId === null) {
      statsError.value = 'Utilisateur non connecté.'
      return
    }

    if (!silent) {
      statsLoading.value = true
      statsError.value = ''
    }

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
    //   console.error('Error loading user statistics:', error)
      statsError.value = 'Une erreur est survenue.'
    }
    finally {
      if (!silent)
        statsLoading.value = false
    }
  }

  // Load match history
  async function loadUserMatches(silent = false) {
    const userId = analyticsUserId.value

    if (userId === null) {
      matchesError.value = 'Utilisateur non connecté.'
      return
    }
    
    if (!silent) {
      matchesLoading.value = true
      matchesError.value = ''
    }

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
    //   console.error('Error loading user matches:', error)
      matchesError.value = 'Une erreur est survenue.'
    }
    finally {
      if (!silent)
        matchesLoading.value = false
    }
  }

  // Load global leaderboard
  async function loadLeaderboard(silent = false) {

    if (!silent) {      
      leaderboardLoading.value = true
      leaderboardError.value = ''
    }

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
    //   console.error('Error loading leaderboard:', error)
      leaderboardError.value = 'Une erreur est survenue.'
    }
    finally {
      if (!silent)
        leaderboardLoading.value = false
    }
  }

  // Load login activity
  async function loadUserActivity(
    from?: string,
    to?: string,
    chartFrom?: string,
    silent = false
  ) {

    if (!silent) {
      activityLoading.value = true
      activityError.value = ''
    }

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
    //   console.error('Error loading user activity:', error)
      activityError.value = 'Une erreur est survenue.'
    }
    finally {
      if (!silent)
        activityLoading.value = false
    }
  }

  // Load full activity history for achievements
  async function loadAchievementActivity() {

    try {
      const response = await getUserActivity()

      if (response.status !== 200) {
        return
      }

      const data = await response.json() as UserActivityResponse

      if (!data.success) {
        return
      }

    }
    catch (error) {
    //   console.error('Error loading achievement activity:', error)
    }
  }

  // Change activity date range
  async function changeActivityRange(range: ActivityRange, silent = false) {
    selectedActivityRange.value = range

    if (range === 'all') {
      await loadUserActivity(undefined, undefined, undefined, silent)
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

    await loadUserActivity(
      requestFrom,
      formatLocalDate(today),
      chartFrom,
      silent
    )
  }

  // Apply custom activity date range
  async function applyCustomActivityRange(silent = false) {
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

      // The entire selected period precedes account creation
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
      customActivityFrom.value,
      silent
    )
  }

  // Refresh activity using the currently selected date range
  async function refreshActivity(silent = false) {
    if (selectedActivityRange.value === 'custom') {
      await applyCustomActivityRange(silent)
      return
    }

    await changeActivityRange(selectedActivityRange.value, silent)
  }

  // Refresh analytics
  async function refreshAnalytics(options: AnalyticsPollingOptions = {}) {
    const includeLeaderboard = options.includeLeaderboard ?? true
    const includeActivity = options.includeActivity ?? true
  
    if (isRefreshing) {
      return
    }
  
    if (statsLoading.value || matchesLoading.value) {
      return
    }
  
    if (includeLeaderboard && leaderboardLoading.value) {
      return
    }
  
    if (includeActivity && activityLoading.value) {
      return
    }
  
    isRefreshing = true
  
    const requests: Promise<void>[] = [
      loadUserStats(true),
      loadUserMatches(true)
    ]
  
    if (includeLeaderboard) {
      requests.push(loadLeaderboard(true))
    }
  
    if (includeActivity) {
      requests.push(refreshActivity(true))
    }
  
    try {
      await Promise.all(requests)
    }
    finally {
      isRefreshing = false
    }
  }

  // Start analytics polling
  function startAnalyticsPolling(options: AnalyticsPollingOptions = {}) {
    stopAnalyticsPolling()

    analyticsPolling = setInterval(() => {
      refreshAnalytics(options)
    }, 10000)
  }

  // Stop analytics polling
  function stopAnalyticsPolling() {
    if (analyticsPolling !== null) {
      clearInterval(analyticsPolling)
      analyticsPolling = null
    }
  }

  // Date helpers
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

  return {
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
    activityDates,
    activityLogins,
    activityLoading,
    activityError,
    selectedActivityRange,
    customActivityFrom,
    customActivityTo,
    activityDatasetVisibility,
    winRate,
    currentRank,
    recentForm,
    playerProgression,
    playerAchievements,
    activityChartLabels,
    dailyGameStats,
    activityChartDatasets,
    startAnalyticsPolling,
    stopAnalyticsPolling,
    loadUserStats,
    loadUserMatches,
    loadLeaderboard,
    loadUserActivity,
    changeActivityRange,
    applyCustomActivityRange
  }
}
