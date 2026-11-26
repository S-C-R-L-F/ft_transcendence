export type Player = 'X' | 'O'

export type Cell = Player | null

export type MatchResult = {
  winner: Player | null
  winnerName: string | null
  isDraw: boolean
}

export type RematchStatus =
  | 'idle'
  | 'pending'
  | 'opponent-left'

export type PartyStatus =
  | 'WAITING'
  | 'PLAYING'
  | 'REMATCH'
  | 'CLOSED'

export type GameSessionStatus =
  | 'RUNNING'
  | 'FINISHED'

export type MatchPlayer = {
  id: number
  username: string
  avatar: string | null
}

export type GameSession = {
  id: number
  status: GameSessionStatus
  board: string
  current_turn: Player
  x_player_slot: number
  winner_slot: number | null
  result: string
}

export type Party = {
  id: number
  player_1: MatchPlayer
  player_2: MatchPlayer | null
  status: PartyStatus
  session: GameSession | null
  created_at: string
  player_1_wants_rematch: boolean
  player_2_wants_rematch: boolean
}

export type CurrentUser = {
  id: number
  username: string
  avatar: string | null
  date_joined: string
  email: string
}