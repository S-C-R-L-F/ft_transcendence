
import type {
  UserStats,
  UserMatch,
  UserActivitySummary
} from './AnalyticsTypes'

import type {
  Achievement,
  PlayerProgression
} from './AnalyticsProgression'

interface DailyGameStats {
  date: string
  played: number
  wins: number
  losses: number
  draws: number
}

interface AnalyticsExportData {
  stats: UserStats
  matches: UserMatch[]
  progression: PlayerProgression
  achievements: Achievement[]
  activitySummary: UserActivitySummary | null
  activityDates: string[]
  activityLogins: number[]
  dailyGameStats: DailyGameStats[]
}

// Escape CSV values and protect text cells against spreadsheet formulas
function escapeCSV(value: string | number): string {
  let text = String(value)

  if (
    typeof value === 'string' &&
    /^[=+\-@\t\r]/.test(text)
  ) {
    text = `'${text}`
  }

  return `"${text.replace(/"/g, '""')}"`
}

export function exportAnalyticsCSV(data: AnalyticsExportData) {
  const rows: (string | number)[][] = []

  // 1. Gameplay statistics
  rows.push(['STATISTIQUES DE JEU'])
  rows.push(['Information', 'Valeur'])

  const winRate = data.stats.games_played > 0
    ? `${((data.stats.wins / data.stats.games_played) * 100).toFixed(1)} %`
    : 'N/A'

  rows.push(['Parties jouées', data.stats.games_played])
  rows.push(['Victoires', data.stats.wins])
  rows.push(['Défaites', data.stats.losses])
  rows.push(['Égalités', data.stats.draws])
  rows.push(['Sans résultat', data.stats.no_result])
  rows.push(['Taux de victoire', winRate])
  rows.push([])

  // 2. Progression
  rows.push(['PROGRESSION'])
  rows.push(['Information', 'Valeur'])
  rows.push(['Niveau', data.progression.level])
  rows.push(['Nom du niveau', data.progression.levelName])
  rows.push(['XP total', data.progression.xp])
  rows.push([
	  'XP dans le niveau actuel',
	  data.progression.xp - data.progression.currentLevelXp
	
  ])
  rows.push([
	  'XP restant pour le niveau suivant',
	  data.progression.isMaxLevel
	    ? 0
	    : data.progression.nextLevelXp - data.progression.xp
	
  ])
  rows.push([
    'Progression (%)',
    data.progression.progressPercent.toFixed(1)
  ])
  rows.push([
    'Niveau maximum atteint',
    data.progression.isMaxLevel ? 'Oui' : 'Non'
  ])
  rows.push([])

  // 3. Achievements
  rows.push(['SUCCÈS'])
  rows.push([
    'Succès',
    'Description',
    'Progression',
    'Objectif',
    'Statut'
  ])

  for (const achievement of data.achievements) {
    rows.push([
      achievement.title,
      achievement.description,
      achievement.progress,
      achievement.target,
      achievement.unlocked ? 'Débloqué' : 'Verrouillé'
    ])
  }

  rows.push([])

  // 4. Match history
  rows.push(['HISTORIQUE DES MATCHS'])
  rows.push(['Date', 'Adversaire', 'Résultat', 'Symbole'])

  for (const match of data.matches) {
    rows.push([
      match.ended_at,
      match.opponent.username,
      match.result,
      match.my_symbol
    ])
  }

  rows.push([])

  // 5. Login activity and daily game activity
  rows.push(['ACTIVITÉ QUOTIDIENNE'])

  if (data.activitySummary) {
    rows.push(['Total des connexions', data.activitySummary.total_logins])
    rows.push(['Jours actifs', data.activitySummary.active_days])
  }

  rows.push([
    'Date',
    'Connexions',
    'Parties jouées',
    'Victoires',
    'Défaites',
    'Égalités'
  ])

  const dailyStatsByDate = new Map(
    data.dailyGameStats.map(day => [day.date, day])
  )

  for (let i = 0; i < data.activityDates.length; i++) {
    const date = data.activityDates[i]

	if (!date) {
    continue
  	}

    const gameStats = dailyStatsByDate.get(date)

    rows.push([
      date,
      data.activityLogins[i] ?? 0,
      gameStats?.played ?? 0,
      gameStats?.wins ?? 0,
      gameStats?.losses ?? 0,
      gameStats?.draws ?? 0
    ])
  }

  // Generate CSV content
  const csvContent = rows
    .map(row => row.map(escapeCSV).join(';'))
    .join('\r\n')

  const blob = new Blob(
    ['\uFEFF' + csvContent],
    { type: 'text/csv;charset=utf-8;' }
  )

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = 'mes-statistiques.csv'

  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)

  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
