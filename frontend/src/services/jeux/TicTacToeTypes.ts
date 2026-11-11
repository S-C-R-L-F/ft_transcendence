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