import { extractBackendMessage } from '@/services/site/extractBackendMessage'
import { sendAuthRequestToBack } from '@/services/site/sendAuthRequestToBack'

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

// calling all 3 lists to not flood with csrf and session
export async function getFriendshipLists(): Promise<{
    friends: Friendship[]
    received: Friendship[]
    sent: Friendship[]
}> {
	// This GET uses the wrapper, which checks the session once.
    const friends = await getFriendships('friends/')
	// These two GETs reuse the session/cookies after that check.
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
	if (!response.ok || hasSuccessFalse) {
        const message = extractBackendMessage(data)
        throw new Error(message ?? `La requête a échoué (HTTP ${response.status}).`)
    }

	return data as Promise<T>
}

async function sendMutation<T>(
    path: string, method: 'POST' | 'DELETE', body?: object,
): Promise<T | undefined> {
    const headers: Record<string, string> = {}
    if (body) {
        headers['Content-Type'] = 'application/json'
    }
    const response = await sendAuthRequestToBack(`/api${path}`, {
        method,
        headers,
        ...(body ? { body: JSON.stringify(body) } : {}),
    })
    if (response.status === 204) {
        return undefined
    }
    return parseResponse<T>(response)
}

export async function getCurrentUserId(): Promise<number> {
	const response = await sendAuthRequestToBack(`/api/me/`)
	const data = await parseResponse<CurrentUserResponse>(response)
	return data.user.id
}

//GET/friendship
export async function getFriendships(path: 'friends/' | 'received/' | 'sent/'): Promise<Friendship[]> {
	const response = await sendAuthRequestToBack(`/api/friendships/${path}`)
	return parseResponse<Friendship[]>(response)
}

// Sending invit by using Backend using POST /friendship using the Id
export function sendFriendRequest(addressee: number): Promise<Friendship> {
	return sendMutation<Friendship>('/friendships/', 'POST', { addressee }) as Promise<Friendship>
}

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

// Accept or reject friend invite POST/friendship/id/accept||reject
export function decideFriendRequest(id: number, decision: 'accept' | 'reject'): Promise<unknown> {
	return sendMutation(`/friendships/${id}/${decision}/`, 'POST')
}

export function deleteFriendship(id: number): Promise<void> {
	return sendMutation(`/friendships/${id}/`, 'DELETE').then(() => undefined)
}