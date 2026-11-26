// src/services/site/updateProfil.ts
// Toutes les modifications du profil qui appellent le back sont ici.
// Même principe que sendRegisterToBack : si le back refuse, on lance une Error avec un message,
// et le composant l'affiche dans son catch.

// TODO : vérifie le chemin et le type d'export (named ou default) de ton wrapper
import { sendAuthRequestToBack } from '@/services/site/sendAuthRequestToBack'

// Forme de l'utilisateur renvoyé par le back après une modification (CurrentUserSerializer)
export interface UpdatedUser
{
	id: number
	username: string
	email: string
	avatar: string | null
}

// Vérifie la réponse du back. Si elle est refusée, lance une Error avec le message du back.
// ATTENTION : le back renvoie 202 + success:false quand les données sont invalides,
// donc response.ok ne suffit pas : on vérifie aussi data.success
async function checkBackendResponse(response: Response, defaultMessage: string)
{
	if (response.status === 401)
		throw new Error('Session expirée, veuillez vous reconnecter.')

	// Back injoignable (le wrapper renvoie une Response 503)
	if (response.status === 503)
		throw new Error('Serveur injoignable, réessayez plus tard.')

	// On lit le JSON, et si le corps est vide ou invalide on continue avec un objet vide
	let data: any = {}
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
		// Le back renvoie les erreurs sous la forme { errors: { username: ["Ce nom ... déjà utilisé."] } }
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
	 NOM D'UTILISATEUR  ->  PATCH me/
	 renvoie l'utilisateur mis à jour { id, username, email, avatar }
	 ------------------------------------------------------------ */
// current_password : mot de passe demandé dans le popup
// TODO back : UserProfileUpdateSerializer ignore pour l'instant ce champ (il ne vérifie pas le mot de passe)
export async function sendUserNameToBack(userName: string, currentPassword: string): Promise<UpdatedUser>
{
	const response = await sendAuthRequestToBack('/api/me/', {
		method: 'PATCH',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ username: userName, current_password: currentPassword }),
	})
	const data = await checkBackendResponse(response, "Impossible de modifier le nom d'utilisateur.")
	return data.user
}

/* ------------------------------------------------------------
	 E-MAIL  ->  PATCH me/
	 ------------------------------------------------------------ */
export async function sendUserMailToBack(userMail: string, currentPassword: string): Promise<UpdatedUser>
{
	const response = await sendAuthRequestToBack('/api/me/', {
		method: 'PATCH',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ email: userMail, current_password: currentPassword }),
	})
	const data = await checkBackendResponse(response, "Impossible de modifier l'e-mail.")
	return data.user
}

/* ------------------------------------------------------------
	 MOT DE PASSE
	 ------------------------------------------------------------ */
// TODO back : cette route n'existe pas encore dans urls.py (à demander à ton collègue back)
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
	 renvoie l'URL de l'avatar
	 ------------------------------------------------------------ */
export async function sendAvatarToBack(file: File): Promise<string>
{
	// FormData = envoi de fichier. On ne met PAS de Content-Type : le navigateur l'ajoute lui-même
	// TODO : vérifie que sendAuthRequestToBack n'impose pas de Content-Type JSON
	const formData = new FormData()
	formData.append('avatar', file)   // "avatar" = le nom du champ attendu par AvatarUploadSerializer
	const response = await sendAuthRequestToBack('/api/me/avatar/', { method: 'PUT', body: formData })
	const data = await checkBackendResponse(response, "Impossible de modifier l'avatar.")
	return data.avatar
}

// Avatar choisi dans la liste : le back n'accepte que des fichiers envoyés,
// on télécharge donc l'image de la liste puis on l'envoie comme si l'utilisateur l'avait téléversée
export async function sendListAvatarToBack(avatarUrl: string, fileName: string): Promise<string>
{
	const imageResponse = await fetch(avatarUrl)
	const blob = await imageResponse.blob()
	const file = new File([blob], fileName, { type: blob.type })
	return await sendAvatarToBack(file)
}