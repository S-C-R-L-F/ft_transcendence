/*****************************************************************
 *     Wrapper ou intercepteur fetch                             *
 * pour gérer l’expiration de l’access token                     *
 * 	- refresh token OK -> renvoie un nouvel acces token          *
 *  - refresh token KO -> déconnexion et redirection vers /login *
 *****************************************************************/

//Pour toute les requêtes fetch(poser un pion, envoyer un message, charger le profil, etc)
// on utilise cette fonction fetchWithAuth qui vérifie si l'access token est valide, 
// et tente un refresh si nécessaire
// ! NE FONCTIONNE PAS POUR LES WEBSOCKETS : le wrapper repose sur fetch, qui renvoie
// ! une réponse HTTP (ex: 401) qu'on peut analyser, puis rejouer après un refresh.
// ! Un websocket n'a pas ce fonctionnement : si l'access token est expiré, la connexion est
// ! simplement refusée, sans réponse à rejouer.
// L'access token étant dans un cookie, le navigateur l'envoie tout seul à l'ouverture du websocket.
// => Avant d'ouvrir un websocket, faire un appel via fetchWithAuth (ou sendRefreshTokenToBack)
// pour s'assurer que l'access token est valide.
// Qui va utiliser le Wrapper
// - Lire des données (GET) (Pas de body ni de CSRF): charger le profil, les stats du dashboard, l’historique des parties, les messages du chat
// - Envoyer des données (POST) (un body et le header X-CSRFToken): lancer une partie, envoyer un score, envoyer un message
// - Modifier (PUT/PATCH) (un body et le header X-CSRFToken): changer le pseudo ou l’avatar.
// - Supprimer (DELETE) (le header X-CSRFToken): supprimer son compte, par exemple.

// Pour un simple GET(ni body ni CSRF), { credentials: 'include' } suffit
// options = l’objet que l’appelant passe, et ...options (le « spread ») recopie tout son contenu dans le nouvel objet
// ex: const options = { method: 'POST', headers: { 'X-CSRFToken': 'abc' } }
// Pour as const
// si fetch(url, {credentials: 'include'}) typeScript comprend tout seul grâce au contexte que le type est 'include'
// Si const request = { ...options, credentials: 'include' } alors TypeScript ne comprend plus que le type est 'include'
// avec as const, on dit à TypeScript que le type est 'include' et pas string
//fetch n'autorise que 'include' , 'omit' et 'same-origin' (cookies envoyés: toujours, jamais, si front et back ont la même origine)

import router from '@/router'
import { useAuthentificationStore } from '@/stores/site/authentificationState'
import { sendRefreshTokenToBack } from '@/services/site/sendRefreshTokenToBack'


// Envoie la requête(le cookie est il valide), et si le back répond 401, tente un refresh puis rejoue la requête »
export async function sendAuthRequestToBack(url: string, options: RequestInit = {})
{
	const authentificationStore = useAuthentificationStore()
	const request = { ...options, credentials: 'include' as const }

	// try : si fetch échoue (back éteint, réseau coupé...), il lance une erreur au lieu de renvoyer une réponse
	// catch : on attrape cette erreur et on renvoie une réponse 503 (service indisponible) :
	// les appelants gèrent déjà les réponses non-OK, ils n'ont pas de cas supplémentaire à écrire
	try
	{
		// On inclut les cookies dans la 1ere requête pour envoyer l'access token
		let response = await fetch(url, request)
// si la reponse n'est pas 401 = l'acces token est valide, on retourne la reponse 200(OK) ou autre (403, 404, 500...)
		if (response.status !== 401)
			return response

// Sinon etat 401 acces token expiré ou invalide, on tente un refresh token
		console.log('DEBUG: Statut 401 : access token expiré ou invalide, on demande un refresh token')
		const isRefreshTokenValid = await sendRefreshTokenToBack()

// Si le refresh token est invalide, on deconnecte l'utilisateur et on le renvoie sur la page de login
		if (!isRefreshTokenValid)
		{
			console.log('DEBUG: Statut 401 : refresh token expiré ou invalide, Deconnexion user et redirection vers la page de login')
			authentificationStore.setLogOut()
			// Redirection vers la page de login
			// await attend que la redirection soit effective pour continuer
			await router.push('/login')
			// response 401(KO)
			return response
		}
// Si refresh token est valide, on refait la requete initiale avec le nouveau acces token
		response = await fetch(url, request)
		// response 200(OK) 401(KO) ou autre (403, 404, 500...)
		return response
	}
	catch (error)
	{
		// back injoignable : ce n'est pas un problème de session, donc ni déconnexion ni redirection vers /login
		console.log('DEBUG: back injoignable, on renvoie une réponse 503 :', error)
		return new Response(null, { status: 503 })
	}
}