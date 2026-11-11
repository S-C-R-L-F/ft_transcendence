// demande à django si un utilisateur est déjà connecté (cookie de session valide) et met à jour le store en conséquence
//imortant si un F5 est fait ou si une adresse est directement tapé dans la barre de recherche du navigateur,
// car le store est réinitialisé et on perd l'information de connexion, donc on doit la récupérer depuis le back

import { sendRefreshTokenToBack } from '@/services/site/sendRefreshTokenToBack'
import { useAuthentificationStore } from '@/stores/site/authentificationState'

// version qui renvoie 401 si user n'et pas connecté 
export async function getCookieInfoFromBack()
{
	const url = 'https://localhost:8443/api/me/'
	
	// try : si fetch échoue (back éteint, réseau coupé...), il lance une erreur au lieu de renvoyer une réponse
	// catch : on attrape cette erreur et on renvoie null (= personne de connecté) au lieu de faire planter l'application
	try
	{
		// credentials: 'include' inclus le cookie à la requête pour que le back puisse vérifier si la session est valide
		// On checke le cookie avec le back
		let response = await fetch(url, {credentials: 'include'})

		//si 401: l'acces token est expiré(ou absent), le back renvoie 401 Unauthorized
		if (response.status === 401)
		{
			console.error('DEBUG: statut 401 acces token expiré, Demande d\'un refresh token :', response.status)
			// On demande un refresh token pour renvoyer un nouveau acces token(si refresh toujours valable/ existant)
			const isRefreshTokenValid = await sendRefreshTokenToBack()
			// Si refresh impossible (expiré, absent...)
			if (!isRefreshTokenValid)
			{
				console.error('DEBUG: refresh token est invalide, on ne peut pas renouveler l\'acces token :', response.status)
				return null
			}
			// Si le refresh token est valide, on recommence la requête d'acces token
			console.error('DEBUG: refresh token est valide, on recommence la requête d\'acces token :', response.status)
			response = await fetch(url, {credentials: 'include'})
		}
		// si response reste null (erreur: user non connecté, refresh token expiré...)
		if (!response.ok)
		{
			console.error('DEBUG: statut 401 refresh token refusé -> erreur :', response.status)
			return null
		}

		// Sinon on renvoie la reponse de django {username: 'machintruc'}
		console.error('DEBUG: refresh token acceppté -> envoie d\'un nouveau acces token', response.status)
		return await response.json().catch(() => null)
	}
	catch (error)
	{
		// filet de sécurité : getCookieInfoFromBack attrape déjà le back injoignable (et renvoie null),
		// ici on évite seulement qu'une erreur inattendue empêche l'application de démarrer (store vide)
		console.error('DEBUG: back injoignable, impossible de vérifier la connexion :', error)
		return null
	}
}

// //version censé ne pqs rencvoyer de 401 si le user est déjà connecté 
// export async function getCookieInfoFromBack()
// {
// 	const url = 'https://localhost:8443/api/me/'
	
// 	// try : si fetch échoue (back éteint, réseau coupé...), il lance une erreur au lieu de renvoyer une réponse
// 	// catch : on attrape cette erreur et on renvoie null (= personne de connecté) au lieu de faire planter l'application
// 	try
// 	{
// 		// credentials: 'include' inclus le cookie à la requête pour que le back puisse vérifier si la session est valide
// 		// On checke le cookie avec le back
// 		let response = await fetch(url, {credentials: 'include'})

// 		//si 401: l'acces token est expiré(ou absent), le back renvoie 401 Unauthorized
// 		if (response.status === 401)
// 		{
// 			console.error('DEBUG: statut 401 acces token expiré, Demande d\'un refresh token :', response.status)
// 			// On demande un refresh token pour renvoyer un nouveau acces token(si refresh toujours valable/ existant)
// 			const isRefreshTokenValid = await sendRefreshTokenToBack()
// 			// Si refresh impossible (expiré, absent...)
// 			if (!isRefreshTokenValid)
// 			{
// 				// on remet le localStorage de useAuthentificationStore() à zéro (authentificationState.ts) pour que l'application sache que personne n'est connecté
// 				useAuthentificationStore().setLogOut()
// 				console.error('DEBUG: refresh token est invalide, on ne peut pas renouveler l\'acces token :', response.status)
// 				return null
// 			}
// 			// Si le refresh token est valide, on recommence la requête d'acces token
// 			if (localStorage.getItem('isLogged') === 'true') {
// 				const refreshOk = await sendRefreshTokenToBack() // à adapter : doit dire si ça a réussi
// 				if (refreshOk) await getCookieInfoFromBack()
// 				else useAuthentificationStore().setLogOut()
// 				}
// 			console.error('DEBUG: refresh token est valide, on recommence la requête d\'acces token :', response.status)
// 			response = await fetch(url, {credentials: 'include'})
// 		}
// 		// si response reste null (erreur: user non connecté, refresh token expiré...)
// 		if (!response.ok)
// 		{
// 			console.error('DEBUG: statut 401 refresh token refusé -> erreur :', response.status)
// 			return null
// 		}

// 		// Sinon on renvoie la reponse de django {username: 'machintruc'}
// 		console.error('DEBUG: refresh token acceppté -> envoie d\'un nouveau acces token', response.status)
// 		return await response.json().catch(() => null)
// 	}
// 	catch (error)
// 	{
// 		// filet de sécurité : getCookieInfoFromBack attrape déjà le back injoignable (et renvoie null),
//         // ici on évite seulement qu'une erreur inattendue empêche l'application de démarrer (store vide)
// 		console.error('DEBUG: back injoignable, impossible de vérifier la connexion :', error)
// 		return null
// 	}
// }

