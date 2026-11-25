import { sendAuthRequestToBack } from '../site/sendAuthRequestToBack'
import { getCookie } from '../site/getCookie'
import type { Party, CurrentUser } from './TicTacToeTypes'

const API_URL = 'https://localhost:8443'

export async function joinMatchmaking(): Promise<Party> {
  const csrfToken = getCookie('csrftoken')
  const response = await sendAuthRequestToBack(
    `${API_URL}/api/matchmaking/join/`,
    {
      method: 'POST',
      headers: {
        'X-CSRFToken': csrfToken ?? '',
      },
    },
  )

  const data = await response.json()
  if (!response.ok || (response.status === 202 && data.success === false)) {
    throw new Error(`Impossible de rejoindre le matchmaking (${response.status})`)
  }

  const party: Party = data

  return party
}

export async function cancelMatchmaking(partyId: number): Promise<void> {
  const csrfToken = getCookie('csrftoken')
  const response = await sendAuthRequestToBack(
    `${API_URL}/api/matchmaking/${partyId}/cancel/`,
    {
      method: 'DELETE',
      headers: {
        'X-CSRFToken': csrfToken ?? '',
      },
    },
  )

  if (!response.ok) {
    throw new Error('Impossible d’annuler la recherche')
  }
}

export async function getParty(partyId: number): Promise<Party> {
  const response = await sendAuthRequestToBack(`${API_URL}/api/parties/${partyId}/`, {
    method: 'GET',
  })

  if (!response.ok) {
    const error = new Error('Impossible de récupérer la partie') as Error & {
      status: number
    }
    error.status = response.status
    throw error
  }

  const party: Party = await response.json()

  return party
}

export async function getCurrentUser(): Promise<CurrentUser> {
  const response = await sendAuthRequestToBack(`${API_URL}/api/me/`, {
    method: 'GET',
  })

  if (!response.ok) {
    throw new Error('Impossible de récupérer les informations utilisateur')
  }

  const data = await response.json()
  if (!data.success) {
    throw new Error('Impossible de récupérer les informations utilisateur')
  }
  const user: CurrentUser = data.user
  return user
}

export async function playMove(
  sessionId: number,
  position: number,
): Promise<Party> {
  const csrfToken = getCookie('csrftoken')
  const response = await sendAuthRequestToBack(`${API_URL}/api/sessions/${sessionId}/move/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRFToken': csrfToken ?? '',
    },
    body: JSON.stringify({ position }),
  })

  if (!response.ok) {
    throw new Error('Impossible de jouer ce coup')
  }

  const updatedParty: Party = await response.json()
  return updatedParty
}


export async function requestPartyRematch(partyId: number): Promise<Party> {
  const csrfToken = getCookie('csrftoken')

  const response = await sendAuthRequestToBack(
    `${API_URL}/api/parties/${partyId}/rematch/`,
    {
      method: 'POST',
      headers: {
        'X-CSRFToken': csrfToken ?? '',
      },
    },
  )

  const data = await response.json()

  if (!response.ok || data.success === false) {
    throw new Error(data.detail || 'Impossible de demander une revanche')
  }

  const updatedParty: Party = data
  return updatedParty
}


export async function leaveParty(partyId: number): Promise<void> {
  const csrfToken = getCookie('csrftoken')

  const response = await sendAuthRequestToBack(
    `${API_URL}/api/parties/${partyId}/leave/`,
    {
      method: 'POST',
      headers: {
        'X-CSRFToken': csrfToken ?? '',
      },
    },
  )

  if (!response.ok) {
    throw new Error('Impossible de quitter la partie')
  }
}

export async function sendHeartbeat(partyId: number): Promise<void> {
  const csrfToken = getCookie('csrftoken')

  const response = await sendAuthRequestToBack(
    `${API_URL}/api/parties/${partyId}/heartbeat/`,
    {
      method: 'POST',
      headers: {
        'X-CSRFToken': csrfToken ?? '',
      },
    },
  )

  if (!response.ok) {
    throw new Error('Impossible d’envoyer le heartbeat')
  }
}