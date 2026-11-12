import type { Party, CurrentUser } from './TicTacToeTypes'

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

export async function cancelMatchmaking(): Promise<void> {
  const response = await fetch(`${API_URL}/api/matchmaking/`, {
    method: 'DELETE',
    credentials: 'include',
  })

  if (!response.ok) {
    throw new Error('Impossible d’annuler la recherche')
  }
}

export async function getParty(partyId: number): Promise<Party> {
  const response = await fetch(`${API_URL}/api/parties/${partyId}/`, {
    method: 'GET',
    credentials: 'include',
  })

  if (!response.ok) {
    throw new Error('Impossible de récupérer la partie')
  }

  const party: Party = await response.json()

  return party
}

export async function getCurrentUser(): Promise<CurrentUser> {
  const response = await fetch(`${API_URL}/api/me/`, {
    method: 'GET',
    credentials: 'include',
  })

  if (!response.ok) {
    throw new Error('Impossible de récupérer les informations utilisateur')
  }

  const user: CurrentUser = await response.json()
  return user
}

export async function playMove(
  sessionId: number,
  position: number,
): Promise<Party> {
  const response = await fetch(`${API_URL}/api/sessions/${sessionId}/move/`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ position }),
  })

  if (!response.ok) {
    throw new Error('Impossible de jouer ce coup')
  }

  const updatedParty: Party = await response.json()
  return updatedParty
}