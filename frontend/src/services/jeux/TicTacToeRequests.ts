import { sendAuthRequestToBack } from '../site/sendAuthRequestToBack'
import { getCookie } from '../site/getCookie'
import type { Party, CurrentUser } from './TicTacToeTypes'

type RequestError = Error & {
  status: number
}

async function readJson<T>(response: Response): Promise<T | null> {
  try {
    return await response.json() as T
  } catch {
    return null
  }
}

function createRequestError(message: string, status: number): RequestError {
  const error = new Error(`${message} (${status})`) as RequestError
  error.status = status
  return error
}

export async function joinMatchmaking(): Promise<Party>
{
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

  const data = await readJson<Party & { success?: boolean }>(response)
  
  if (!response.ok || data === null || (response.status === 202 && data.success === false))
    throw createRequestError('Impossible de rejoindre le matchmaking', response.status)

  return data
}

export async function cancelMatchmaking(partyId: number): Promise<void>
{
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

  if (!response.ok)
    throw createRequestError('Impossible d’annuler la recherche', response.status)}

export async function getParty(partyId: number): Promise<Party>
{
  const response = await sendAuthRequestToBack(`/api/parties/${partyId}/`, {
    method: 'GET',
  })

  if (!response.ok)
    throw createRequestError('Impossible de récupérer la partie', response.status)

  const party = await readJson<Party>(response)

  if (party === null)
    throw createRequestError('Réponse invalide lors de la récupération de la partie', response.status)

  return party
}

export async function getCurrentUser(): Promise<CurrentUser>
{
  const response = await sendAuthRequestToBack(`/api/me/`, {
    method: 'GET',
  })

  if (!response.ok)
    throw createRequestError('Impossible de récupérer les informations utilisateur', response.status)

  const data = await readJson<{ success?: boolean; user?: CurrentUser }>(response)

  if (data === null || !data.success || data.user === undefined)
    throw createRequestError('Réponse invalide lors de la récupération de l’utilisateur', response.status)

  return data.user
}

export async function playMove(sessionId: number, position: number,): Promise<Party>
{
  const csrfToken = getCookie('csrftoken')
  const response = await sendAuthRequestToBack(`/api/sessions/${sessionId}/move/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRFToken': csrfToken ?? '',
    },
    body: JSON.stringify({ position }),
  })

  if (!response.ok)
    throw createRequestError('Impossible de jouer ce coup', response.status)

  const party = await readJson<Party>(response)

  if (party === null)
    throw createRequestError('Réponse invalide après le coup', response.status)

  return party
}


export async function requestPartyRematch(partyId: number): Promise<Party>
{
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

  const data = await readJson<Party & { success?: boolean; detail?: string }>(response)

  if (!response.ok || data === null || data.success === false)
    throw createRequestError(data?.detail || 'Impossible de demander une revanche', response.status)

  return data
}


export async function leaveParty(partyId: number): Promise<void>
{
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

  if (!response.ok)
        throw createRequestError('Impossible de quitter la partie', response.status)
}

export async function sendHeartbeat(partyId: number): Promise<void>
{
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

  if (!response.ok)
    throw createRequestError('Impossible d’envoyer le heartbeat', response.status)
  }