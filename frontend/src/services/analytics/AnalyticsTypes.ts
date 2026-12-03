
export interface UserStats {
  user_id: number
  games_played: number
  wins: number
  losses: number
  draws: number
  no_result: number
}

export type MatchResult = 'WIN' | 'LOSS' | 'DRAW'

export type GameResult = 'X_WIN' | 'O_WIN' | 'DRAW' | 'FORFEIT'

export type PlayerSymbol = 'X' | 'O'

export interface MatchOpponent {
  id: number
  username: string
}

export interface UserMatch {
  id: number
  party_id: number
  opponent: MatchOpponent
  result: MatchResult
  game_result: GameResult
  my_symbol: PlayerSymbol
  started_at: string
  ended_at: string
}

export interface UserMatches {
  user_id: number
  matches: UserMatch[]
}

export interface LeaderboardEntry {
  user_id: number
  username: string
  games_played: number
  wins: number
  losses: number
  draws: number
  win_rate: number | null
  rank: number
}

export type Leaderboard = LeaderboardEntry[]

export interface LoginActivityDay {
  date: string
  logins: number
}

export interface UserActivitySummary {
  total_logins: number
  active_days: number
}

export interface UserActivitySuccess {
  success: true
  summary: UserActivitySummary
  activity_over_time: LoginActivityDay[]
}

export interface UserActivityError {
  success: false
  detail: string
  errors?: Record<string, unknown>
}

export type UserActivityResponse =
  | UserActivitySuccess
  | UserActivityError
