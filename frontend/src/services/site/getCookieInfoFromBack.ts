// demande à django si un utilisateur est déjà connecté (cookie de session valide) et met à jour le store en conséquence
//imortant si un F5 est fait ou si une adresse est directement tapé dans la barre de recherche du navigateur,
// car le store est réinitialisé et on perd l'information de connexion, donc on doit la récupérer depuis le back

// Demande a Django l'etat de la session utilisateur via les cookies 
// (utilisateur est déjà connecté ou non)
//
import { useAuthentificationStore } from '@/stores/site/authentificationState'
import { getCookie } from '@/services/site/getCookie'

// Version apres modif auth

// Verifie si un CSRF existe, sinon en cree un et retourne 200
// si retourne un 4XX ou 5XX => erreur (back injoignable, problème technique...)
export async function fetchSessionFromBack()
{
	// Si nouveau visiteur = pas de token CSRF => Demande de csrf (django retourne 200 et crée cookie si besoin)
	await fetch('https://localhost:8443/api/csrf/', {credentials: 'include'})
	// demaonde d'authentification pour vérifier si user déjà connecté ou non
	// si user connu/inconnu retourne 200 + donnée brute de l'etat de la session {authenticated: true/false, user: xxx}
	// credentials: 'include' inclus le cookie à la requête pour que le back puisse vérifier si la session est valide
	const response = await fetch('https://localhost:8443/api/auth/session/',
		{
			method: 'POST',
			credentials: 'include',
			headers: { 'X-CSRFToken' : getCookie('csrftoken') ?? ''}
		});		
	return response;
}

export async function getCookieInfoFromBack()
{
	// si fetch échoue (back éteint, réseau coupé...), erreur remonte au catch de AtStartInitStore
	const response = await fetchSessionFromBack();
	// si 4XX ou 5XX, on lance une erreur au lieu de retourner null(msg non utilisé)
	if (!response.ok)
		throw new Error(`Vérification de la session impossible, statut : ${response.status}`)
	
	const data = await response.json().catch(() => null);
	// Si visiteur non connecté (cas normal) : null, sans erreur
	if (!data?.authenticated)
		return null;
	
	return { id: data.user.id, name: data.user.username, email: data.user.email, avatar: data.user.avatar ?? null, date_joined: data.user.date_joined ?? null };
}


// export async function getCookieInfoFromBack()
// {
	
// 	// try : si fetch échoue (back éteint, réseau coupé...), il lance une erreur au lieu de renvoyer une réponse
// 	// catch : on attrape cette erreur et on renvoie null (= personne de connecté) au lieu de faire planter l'application
// 	try
// 	{
// 		const response = await fetchSessionFromBack();
// 		// si 4XX ou 5XX
// 		if (!response.ok)
// 			return null;

// 		// Transforme le corps de la réponse brute en objet JSON (ou null si le parsing échoue)
// 		// contenant les propiriétés authenticated et user
// 		// si user connu/inconnu retourne {"authenticated": true, "user":{id: X, username: 'truc', email: 'truc@to.fr}}
// 		// si user inconnu retourne { "authenticated": false, "user": null} 
// 		const data = await response.json().catch(() => null);

// 		// si personne n'est connecté, on renvoie null
// 		if (!data?.authenticated)
// 			return null;

// 		// Si user authentifié (authenticated = true) retourne le pseudo et le mail (des textes, pas des objets)
// 		return { name: data.user.username, email: data.user.email };
// 	}
// 	catch (error)
// 	{
// 		console.log('DEBUG: back injoignable, impossible de vérifier la connexion :', error);
//         return null; // Retourne proprement null puisque la vérification n'a pas pu aboutir.
//     }
// }
