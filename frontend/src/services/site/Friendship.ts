import { extractBackendMessage } from '@/services/site/extractBackendMessage'
import { sendAuthRequestToBack } from '@/services/site/sendAuthRequestToBack'

// interface de ma Friendship necessaire aux demandes
export interface Friendship {
	id: number
	requester: number
	requester_username: string
	addressee: number
	addressee_username: string
	status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'BLOCKED'
	created_at: string
	is_online?: boolean
}

interface CreatedFriendRequest {
  id: number
  addressee: number
  status: Friendship['status']
  created_at: string
}

interface CurrentUserResponse {
	user: {
		id: number
	}
}

// allègement des appels
export async function getFriendshipLists(): Promise<{
    friends: Friendship[]
    received: Friendship[]
    sent: Friendship[]
}> {
    // Ce GET passe par le wrapper : il vérifie la session une seule fois.
    const friends = await getFriendships('friends/')

    // Ces deux GET utilisent la session/cookies déjà vérifiés.
    const [receivedResponse, sentResponse] = await Promise.all([
        fetch('/api/friendships/received/', { credentials: 'include' }),
        fetch('/api/friendships/sent/', { credentials: 'include' }),
    ])

    const [received, sent] = await Promise.all([
        parseResponse<Friendship[]>(receivedResponse),
        parseResponse<Friendship[]>(sentResponse),
    ])

    return { friends, received, sent }
}

async function parseResponse<T>(response: Response): Promise<T> {
	let data: any;
	try {
		data = await response.json()
	} catch {
		 if (!response.ok) {
            throw new Error(`La requête a échoué (HTTP ${response.status}).`)
        }
		throw new Error('Reponse invalide')
	}
	const hasSuccessFalse = typeof data === 'object' && data !== null && 'success' in data && data.success === false
	// si 202 success false -> error code
	if (!response.ok || hasSuccessFalse) {
        const message = extractBackendMessage(data)
        throw new Error(message ?? `La requête a échoué (HTTP ${response.status}).`)
    }

    // si mauvaise réponse renvoie le json
	return data as Promise<T>
}

async function sendMutation<T>(
    path: string, method: 'POST' | 'DELETE', body?: object,
): Promise<T | undefined> {
	// Prépare les en-têtes de la requête
    const headers: Record<string, string> = {}

    if (body) {
        headers['Content-Type'] = 'application/json'
    }

	// Le wrapper vérifie la session, récupère le CSRF et envoie la requête
    const response = await sendAuthRequestToBack(`/api${path}`, {
        method,
        headers,
        ...(body ? { body: JSON.stringify(body) } : {}),
    })

	// Une réponse 204 indique que la requête a réussi sans contenu à parser
    if (response.status === 204) {
        return undefined
    }

	// Parse le contenu et transforme les réponses d'erreur en exceptions
    return parseResponse<T>(response)
}

// recuperation de l'id ->data.user.id // definition par Backend CurrentUserView
// renaming en getRequesterUserId
export async function getCurrentUserId(): Promise<number> {
	const response = await sendAuthRequestToBack(`/api/me/`)
	const data = await parseResponse<CurrentUserResponse>(response)
	return data.user.id
}

// appel du GET/friendship
export async function getFriendships(path: 'friends/' | 'received/' | 'sent/'): Promise<Friendship[]> {
	const response = await sendAuthRequestToBack(`/api/friendships/${path}`)
	return parseResponse<Friendship[]>(response)
}

// envoie d'une invitation d'ami par appel au back, POST /friendship en utilisant l'id récupéré
export function sendFriendRequest(addressee: number): Promise<Friendship> {
	return sendMutation<Friendship>('/friendships/', 'POST', { addressee }) as Promise<Friendship>
}

// nouvel appel au backend au lieu de passer par lookup
export async function sendFriendRequestByUsername(username: string,) : Promise<CreatedFriendRequest>{
	const cleanUsername = username.trim()
	if (!cleanUsername){
		throw new Error('Saisis un nom d`utilisateur.')
	}

	const result = await sendMutation<CreatedFriendRequest>( '/friendships/', 'POST', {addressee_username: cleanUsername},)
	if (!result){
		throw new Error('Le backend n`a pas renvoye la demande creee')
	}
	return result
}

// Accepte ou rejette une demande d'ami POST/friendship/id/accept||reject
export function decideFriendRequest(id: number, decision: 'accept' | 'reject'): Promise<unknown> {
	return sendMutation(`/friendships/${id}/${decision}/`, 'POST')
}

// WIP supprime une relation acceptée appel de DELETE/friendship/id
export function deleteFriendship(id: number): Promise<void> {
	return sendMutation(`/friendships/${id}/`, 'DELETE').then(() => undefined)
}