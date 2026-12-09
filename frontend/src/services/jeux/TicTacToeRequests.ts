
import { sendAuthRequestToBack } from '../site/sendAuthRequestToBack'
import { getCookie } from '../site/getCookie'
import type { Party, CurrentUser } from './TicTacToeTypes'

type RequestError = Error & {
  status: number
}

type ErrorResponse = {
  success?: boolean
  detail?: string
  errors?: unknown
}

async function readJson<T>(response: Response): Promise<T | null> {
  try {
    return await response.json() as T
  } catch {
    return null
  }
}

function createRequestError(message: string, status: number): RequestError {
  const error = new Error(message) as RequestError
  error.status = status
  return error
}

async function checkPartyResponse(
  response: Response,
  fallbackMessage: string,
): Promise<Party> {
  const data = await readJson<Party & ErrorResponse>(response)

  if (!response.ok || response.status === 202)
    throw createRequestError(data?.detail || fallbackMessage, response.status)

  if (data === null || data.success === false)
    throw createRequestError(fallbackMessage, response.status)

  return data
}

async function checkNoContentResponse(
  response: Response,
  fallbackMessage: string,
): Promise<void> {
  if (response.status === 204)
    return

  const data = await readJson<ErrorResponse>(response)

  if (!response.ok || response.status === 202)
    throw createRequestError(data?.detail || fallbackMessage, response.status)

  throw createRequestError(fallbackMessage, response.status)
}

export async function joinMatchmaking(): Promise<Party> {
  const csrfToken = getCookie('csrftoken')
  const response = await sendAuthRequestToBack(
    `/api/matchmaking/join/`,
    {
      method: 'POST',
      headers: {
        'X-CSRFToken': csrfToken ?? '',
      },
    },
  )

  return checkPartyResponse(
    response,
    'Impossible de rejoindre le matchmaking',
  )
}

export async function cancelMatchmaking(partyId: number): Promise<void> {
  const csrfToken = getCookie('csrftoken')
  const response = await sendAuthRequestToBack(
    `/api/matchmaking/${partyId}/cancel/`,
    {
      method: 'DELETE',
      headers: {
        'X-CSRFToken': csrfToken ?? '',
      },
    },
  )

  await checkNoContentResponse(
    response,
    'Impossible d’annuler la recherche',
  )
}

export async function getParty(partyId: number): Promise<Party> {
  const response = await sendAuthRequestToBack(`/api/parties/${partyId}/`, {
    method: 'GET',
  })

  return checkPartyResponse(
    response,
    'Impossible de récupérer la partie',
  )
}

export async function getCurrentUser(): Promise<CurrentUser> {
  const response = await sendAuthRequestToBack(`/api/me/`, {
    method: 'GET',
  })

  if (!response.ok) {
    const data = await readJson<ErrorResponse>(response)
    throw createRequestError(
      data?.detail || 'Impossible de récupérer les informations utilisateur',
      response.status,
    )
  }

  const data = await readJson<{ success?: boolean; user?: CurrentUser }>(response)

  if (data === null || data.success !== true || data.user === undefined)
    throw createRequestError('Réponse invalide lors de la récupération de l’utilisateur', response.status)

  return data.user
}

export async function playMove(
  sessionId: number,
  position: number,
): Promise<Party> {
  const csrfToken = getCookie('csrftoken')
  const response = await sendAuthRequestToBack(`/api/sessions/${sessionId}/move/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRFToken': csrfToken ?? '',
    },
    body: JSON.stringify({ position }),
  })

  return checkPartyResponse(
    response,
    'Impossible de jouer ce coup',
  )
}

export async function requestPartyRematch(partyId: number): Promise<Party> {
  const csrfToken = getCookie('csrftoken')

  const response = await sendAuthRequestToBack(
    `/api/parties/${partyId}/rematch/`,
    {
      method: 'POST',
      headers: {
        'X-CSRFToken': csrfToken ?? '',
      },
    },
  )

  return checkPartyResponse(
    response,
    'Impossible de demander une revanche',
  )
}

export async function leaveParty(partyId: number): Promise<void> {
  const csrfToken = getCookie('csrftoken')

  const response = await sendAuthRequestToBack(
    `/api/parties/${partyId}/leave/`,
    {
      method: 'POST',
      headers: {
        'X-CSRFToken': csrfToken ?? '',
      },
    },
  )

  await checkPartyResponse(
    response,
    'Impossible de quitter la partie',
  )
}

export async function sendHeartbeat(partyId: number): Promise<void> {
  const csrfToken = getCookie('csrftoken')

  const response = await sendAuthRequestToBack(
    `/api/parties/${partyId}/heartbeat/`,
    {
      method: 'POST',
      headers: {
        'X-CSRFToken': csrfToken ?? '',
      },
    },
  )

  await checkNoContentResponse(
    response,
    'Impossible d’envoyer le heartbeat',
  )
}
