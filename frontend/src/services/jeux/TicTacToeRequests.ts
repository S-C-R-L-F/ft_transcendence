import type { Party } from './TicTacToeTypes'

const API_URL = 'https://localhost:8443'

export async function joinMatchmaking(): Promise<Party> {
  const response = await fetch(`${API_URL}/api/matchmaking/join/`, {
    method: 'POST',
    credentials: 'include',
  })

  if (!response.ok) {
    throw new Error('Impossible de rejoindre le matchmaking')
  }

  const party: Party = await response.json()

  return party
}