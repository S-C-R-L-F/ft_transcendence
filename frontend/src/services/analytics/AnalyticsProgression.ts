
import type {
  UserStats,
  UserMatch,
//   LoginActivityDay
} from './AnalyticsTypes'

export interface Achievement {
  id: string
  title: string
  description: string
  unlocked: boolean
  progress: number
  target: number
}

export interface PlayerProgression {
  xp: number
  level: number
  levelName: string
  currentLevelXp: number
  nextLevelXp: number
  progressPercent: number
  isMaxLevel: boolean
}

// Calculate XP from the player's statistics
export function calculateXp(stats: UserStats): number {
  return (
    stats.games_played * 10 +
    stats.wins * 15 +
    stats.draws * 5
  )
}

// Calculate the player's level and progress
export function calculateProgression(xp: number): PlayerProgression {
  let level = 1
  let levelName = 'Débutant'
  let currentLevelXp = 0
  let nextLevelXp = 100
  let isMaxLevel = false

  if (xp >= 450) {
    level = 4
    levelName = 'Maître'
    currentLevelXp = 450
    nextLevelXp = 450
    isMaxLevel = true
  }
  else if (xp >= 250) {
    level = 3
    levelName = 'Challenger'
    currentLevelXp = 250
    nextLevelXp = 450
  }
  else if (xp >= 100) {
    level = 2
    levelName = 'Apprenti'
    currentLevelXp = 100
    nextLevelXp = 250
  }

  let progressPercent = 100

  if (!isMaxLevel) {
    progressPercent =
      ((xp - currentLevelXp) / (nextLevelXp - currentLevelXp)) * 100
  }

  return {
    xp,
    level,
    levelName,
    currentLevelXp,
    nextLevelXp,
    progressPercent,
    isMaxLevel
  }
}


function calculateLongestWinStreak(matches: UserMatch[]): number {
  let streak = 0
  let longestStreak = 0

  for (const match of matches) {
    if (match.result === 'WIN') {
      streak++
      longestStreak = Math.max(longestStreak, streak)
    }
    else {
      streak = 0
    }
  }

  return longestStreak
}

function calculateLongestLoseStreak(matches: UserMatch[]): number {
  let streak = 0
  let longestStreak = 0

  for (const match of matches) {
    if (match.result === 'LOSS') {
      streak++
      longestStreak = Math.max(longestStreak, streak)
    }
    else {
      streak = 0
    }
  }

  return longestStreak
}


// Calculate achievement progress
export function calculateAchievements(
  stats: UserStats,
  matches: UserMatch[],
//   activityDays: LoginActivityDay[] = []
): Achievement[] {
//   const latestMatches = [...matches].sort((a, b) => {
//     return new Date(b.ended_at).getTime() - new Date(a.ended_at).getTime()
//   })

  const chronologicalMatches = [...matches].sort((a, b) => {
    return new Date(a.ended_at).getTime() - new Date(b.ended_at).getTime()
  })
  
  const winStreak = calculateLongestWinStreak(chronologicalMatches)
  const loseStreak = calculateLongestLoseStreak(chronologicalMatches)
  
  return [
     {
      id: 'premiers-pas',
      title: 'Ce n\'était pas si horrible que ça, si ?',
      description: 'Terminer votre premier match',
      unlocked: stats.games_played >= 1,
      progress: Math.min(stats.games_played, 1),
      target: 1
    },
    {
      id: 'premiere-victoire',
      title: 'Quelle belle couronne !',
      description: 'Remporter votre premier match',
      unlocked: stats.wins >= 1,
      progress: Math.min(stats.wins, 1),
      target: 1
    },
    {
      id: 'premiere-defaite',
      title: 'Ne désespérez pas.',
      description: 'Perdre un match',
      unlocked: stats.losses >= 1,
      progress: Math.min(stats.losses, 1),
      target: 1
    },
    {
      id: 'veteran',
      title: 'Quel acharnement !',
      description: 'Terminer 5 matchs',
      unlocked: stats.games_played >= 5,
      progress: Math.min(stats.games_played, 5),
      target: 5
    },
    {
      id: 'champion',
      title: 'CHAMPIOOOOON !!',
      description: 'Remporter 5 matchs',
      unlocked: stats.wins >= 5,
      progress: Math.min(stats.wins, 5),
      target: 5
    },
    {
      id: 'on-fire',
      title: 'N\'y a-t-il donc personne pour l\'arrêter ?!',
      description: 'Remporter 3 matchs consécutifs',
      unlocked: winStreak >= 3,
      progress: Math.min(winStreak, 3),
      target: 3
    },
    {
      id: 'on-water',
      title: 'Bon à un moment il faut gagner quand même. :)',
      description: 'Perdre 3 matchs consécutifs',
      unlocked: loseStreak >= 3,
      progress: Math.min(loseStreak, 3),
      target: 3
    }
  ]
}