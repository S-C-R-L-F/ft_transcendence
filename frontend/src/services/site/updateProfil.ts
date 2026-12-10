// src/services/site/updateProfil.ts
// All profile updates that call the backend are handled here.
// As with sendRegisterToBack, if the backend rejects an update, throw an Error with a message
// for the component to display in its catch block.

import { sendAuthRequestToBack } from '@/services/site/sendAuthRequestToBack'

// Shape of the user returned by the backend after an update (CurrentUserSerializer)
export interface UpdatedUser
{
	id: number
	username: string
	email: string
	avatar: string | null
}
interface BackendResponse {
    success?: boolean
    detail?: string
    errors?: Record<string, unknown>
    user?: UpdatedUser
    avatar?: string
}

// Checks the backend response. If the update is rejected, throws an Error with the backend message.
// NOTE: the backend returns 202 + success:false when the data is invalid,
// so response.ok is not enough; data.success must also be checked.
async function checkBackendResponse(response: Response, defaultMessage: string)
{
	if (response.status === 401)
		throw new Error('Session expirée, veuillez vous reconnecter.')

	// Backend unreachable (the wrapper returns a 503 Response)
	if (response.status === 503)
		throw new Error('Serveur injoignable, réessayez plus tard.')

	// Read the JSON; if the body is empty or invalid, continue with an empty object
	let data: BackendResponse = {}
	try
	{
		data = await response.json()
	}
	catch
	{
		data = {}
	}

	if (!response.ok || data.success === false)
	{
		let message = data.detail ?? defaultMessage
		// The backend returns errors in this format: { errors: { username: ["This name ... is already in use."] } }
		if (data.errors)
		{
			const firstField = Object.values(data.errors)[0]
			if (Array.isArray(firstField) && firstField.length > 0)
				message = String(firstField[0])
		}
		throw new Error(message)
	}
	return data
}

/* ------------------------------------------------------------
	 USERNAME  ->  PATCH me/
	 returns the updated user { id, username, email, avatar }
	 ------------------------------------------------------------ */
// current_password: the password requested in the popup
export async function sendUserNameToBack(userName: string, currentPassword: string): Promise<UpdatedUser>
{
	const response = await sendAuthRequestToBack('/api/me/', {
		method: 'PATCH',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ username: userName, current_password: currentPassword }),
	})
	const data = await checkBackendResponse(response, "Impossible de modifier le nom d'utilisateur.")
	if (!data.user) {
 		throw new Error('Réponse invalide du serveur : user manquant')
	}
	return data.user
}

/* ------------------------------------------------------------
	 EMAIL  ->  PATCH me/
	 ------------------------------------------------------------ */
export async function sendUserMailToBack(userMail: string, currentPassword: string): Promise<UpdatedUser>
{
	const response = await sendAuthRequestToBack('/api/me/', {
		method: 'PATCH',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ email: userMail, current_password: currentPassword }),
	})
	const data = await checkBackendResponse(response, "Impossible de modifier l'e-mail.")
	if (!data.user) {
  		throw new Error('Réponse invalide du serveur : mail manquant')
	}
	return data.user
}

/* ------------------------------------------------------------
	 PASSWORD
	 ------------------------------------------------------------ */
export async function sendPasswordToBack(newPassword: string, newPasswordConfirm: string, currentPassword: string)
{
	const response = await sendAuthRequestToBack('/api/me/password/', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ current_password: currentPassword, new_password: newPassword, new_password_confirm: newPasswordConfirm }),
	})
	await checkBackendResponse(response, 'Impossible de modifier le mot de passe.')
}

/* ------------------------------------------------------------
	 AVATAR  ->  PUT me/avatar/ (multipart)
	 returns the avatar URL
	 ------------------------------------------------------------ */
export async function sendAvatarToBack(file: File): Promise<string>
{
	// FormData = file upload. Do NOT set Content-Type; the browser adds it automatically.
	const formData = new FormData()
	formData.append('avatar', file)   // "avatar" = the field name expected by AvatarUploadSerializer
	const response = await sendAuthRequestToBack('/api/me/avatar/', { method: 'PUT', body: formData })
	const data = await checkBackendResponse(response, "Impossible de modifier l'avatar.")
	if (!data.avatar) {
		throw new Error('Réponse invalide du serveur : avatar manquant')
	}
	return data.avatar
}

// Avatar selected from the list: the backend only accepts uploaded files,
// so download the selected image and send it as if the user had uploaded it
export async function sendListAvatarToBack(avatarUrl: string, fileName: string): Promise<string>
{
	const imageResponse = await fetch(avatarUrl)
	const blob = await imageResponse.blob()
	const file = new File([blob], fileName, { type: blob.type })
	return await sendAvatarToBack(file)
}