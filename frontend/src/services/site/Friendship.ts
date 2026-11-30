import { extractBackendMessage } from '@/services/site/extractBackendMessage'
import { getCookie } from '@/services/site/getCookie'
import { sendAuthRequestToBack } from '@/services/site/sendAuthRequestToBack'
// import { USERNAME_REGEX } from './regex'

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

// ajout de la fonction pour recuperer l'id depuis un username lien avec la nouvelle route backend
export async function findUserByUsername(username: string) : Promise<UserLookupResult>{
	const cleanUsername = username.trim()
	if (!cleanUsername){
		throw new Error('Saisis un nom d’utilisateur.')
	}
	const params = new URLSearchParams({ username: cleanUsername})
    // envoie un GET vers lookup pour obtenir l'Id
	const response = await sendAuthRequestToBack(`/api/users/lookup/?${params.toString()}`,
	)
    // verifie la réponse et renvoie le résultat
	return parseResponse<UserLookupResult>(response)
}


// 
async function parseResponse<T>(response: Response): Promise<T> {
	let data: any;
	try {
		data = await response.json()
	} catch {
		throw new Error('Reponse invalide')
	}

	// si 202 success false -> error code
	if (data.success === false)  {
		let message: string | null = null

		message = extractBackendMessage(data)
		// throw new Error(
        //     message ?? `La requête a échoué (HTTP ${response.status}).`
        // )

		// let message: string | null = null
		// try {
        //     // si reponse fausse obtention du message backend d'erreur
		// 	message = extractBackendMessage(await response.json())
		// } catch {
		// 	message = null
		// }
        // envoie du message d'erreur

		throw new Error(message ?? `La requête a échoué (HTTP ${response.status}).`)

	}

    // si bonne réponse renvoie le json
	return data as Promise<T>
}

// 
async function sendMutation<T>( path: string, method: 'POST' | 'DELETE', body?: object, ): Promise<T | undefined> {
    // demande de fetch csrf pour envoyer et recevoir cookies
	const csrfResponse = await fetch(`/api/csrf/`, { credentials: 'include' })
	if (!csrfResponse.ok) {
		throw new Error(`Impossible d'obtenir le jeton CSRF (HTTP ${csrfResponse.status}).`)
	}
    // lit le jeton csrf -> x-csrfToken
	const headers: Record<string, string> = {
		'X-CSRFToken': getCookie('csrftoken') ?? '',
	}
    // si contenu alors transforme en json
	if (body) {
		headers['Content-Type'] = 'application/json'
	}

    //  envoie de la requete protegée
	const response = await sendAuthRequestToBack(`/api${path}`, {
		method,
		headers,
		...(body ? { body: JSON.stringify(body) } : {}),
	})

	if (response.status === 204)
		return undefined

    // parsing par la fonction si contenu
	return parseResponse<T>(response)
}

// function getFriendStatus(online: boolean): string {
//   return online ? 'En ligne' : 'Hors ligne'
// }

// function getFriendStatusClass(online: boolean): string {
//   return online ? 'is-online' : 'is-offline'
// }


// A completer pour check V1

// recuperation de l'id ->data.user.id // definition par Backend CurrentUserView
// renaming en getRequesterUserId
export async function getCurrentUserId(): Promise<number> {
	const response = await sendAuthRequestToBack(`/api/me/`)
	const data = await parseResponse<CurrentUserResponse>(response)
	return data.user.id
}

// // obtention de l'id du addressee
// export async function getUserId(addressee_username: string): Promise<number>{
// 	const response = await sendAuthRequestToBack(`/api/addressee`)
// 	const data = await parseResponse<Friendship>(response)
// 	return data.addressee
// }

// appel du GET/friendship
export async function getFriendships(path: 'friends/' | 'received/' | 'sent/'): Promise<Friendship[]> {
	const response = await sendAuthRequestToBack(`/api/friendships/${path}`)
	return parseResponse<Friendship[]>(response)
}

// envoie d'une invitation d'ami par appel au back, POST /friendship en utilisant l'id récupéré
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

// Accepte ou rejette une demande d'ami POST/friendship/id/accept||reject
export function decideFriendRequest(id: number, decision: 'accept' | 'reject'): Promise<unknown> {
	return sendMutation(`/friendships/${id}/${decision}/`, 'POST')
}

// WIP supprime une relation acceptée appel de DELETE/friendship/id
export function deleteFriendship(id: number): Promise<void> {
	return sendMutation(`/friendships/${id}/`, 'DELETE').then(() => undefined)
}