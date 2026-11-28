import { extractBackendMessage } from '@/services/site/extractBackendMessage'
import { getCookie } from '@/services/site/getCookie'
import { sendAuthRequestToBack } from '@/services/site/sendAuthRequestToBack'
import { USERNAME_REGEX } from './regex'


// a changer en api?
const apiUrl = 'https://localhost:8443/api'

// interface de ma Friendship necessaire aux demandes
export interface Friendship {
	id: number
	requester: number
	requester_username: string
	addressee: number
	addressee_username: string
	status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'BLOCKED'
	created_at: string
}

// ajout d'interface pour obtenir le id:number via le username tapee par l'utilisateur
export interface UserLookupResult{
	id: number
	username: string
}

interface CurrentUserResponse {
	user: {
		id: number
	}
}

export async function findUserByUsername(username: string) : Promise<UserLookupResult>{
	const cleanUsername = username.trim()
	if (!cleanUsername){
		throw new Error('Saisis un nom d’utilisateur.')
	}
	const params = new URLSearchParams({ username: cleanUsername})
	const response = await sendAuthRequestToBack(`${apiUrl}/users/lookup/?${params.toString()}`,
	)
	return parseResponse<UserLookupResult>(response)
}



async function parseResponse<T>(response: Response): Promise<T> {
	if (!response.ok) {
		let message: string | null = null
		try {
			message = extractBackendMessage(await response.json())
		} catch {
			message = null
		}
		throw new Error(message ?? `La requête a échoué (HTTP ${response.status}).`)
	}

	return response.json() as Promise<T>
}

async function sendMutation<T>(
	path: string,
	method: 'POST' | 'DELETE',
	body?: object,
): Promise<T | undefined> {
	const csrfResponse = await fetch(`${apiUrl}/csrf/`, { credentials: 'include' })
	if (!csrfResponse.ok) {
		throw new Error(`Impossible d'obtenir le jeton CSRF (HTTP ${csrfResponse.status}).`)
	}

	const headers: Record<string, string> = {
		'X-CSRFToken': getCookie('csrftoken') ?? '',
	}
	if (body) {
		headers['Content-Type'] = 'application/json'
	}

	const response = await sendAuthRequestToBack(`${apiUrl}${path}`, {
		method,
		headers,
		...(body ? { body: JSON.stringify(body) } : {}),
	})

	if (response.status === 204)
		return undefined

	return parseResponse<T>(response)
}

export async function getCurrentUserId(): Promise<number> {
	const response = await sendAuthRequestToBack(`${apiUrl}/me/`)
	const data = await parseResponse<CurrentUserResponse>(response)
	return data.user.id
}

export async function getFriendships(path: 'friends/' | 'received/' | 'sent/'): Promise<Friendship[]> {
	const response = await sendAuthRequestToBack(`${apiUrl}/friendships/${path}`)
	return parseResponse<Friendship[]>(response)
}

export function sendFriendRequest(addressee: number): Promise<Friendship> {
	return sendMutation<Friendship>('/friendships/', 'POST', { addressee }) as Promise<Friendship>
}

export function decideFriendRequest(id: number, decision: 'accept' | 'reject'): Promise<unknown> {
	return sendMutation(`/friendships/${id}/${decision}/`, 'POST')
}

export function deleteFriendship(id: number): Promise<void> {
	return sendMutation(`/friendships/${id}/`, 'DELETE').then(() => undefined)
}