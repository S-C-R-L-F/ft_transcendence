/*****************************************************************
 *     Wrapper ou intercepteur fetch                             *
 * pour gérer l’expiration de l’access token                     *
 * 	- refresh token OK -> renvoie un nouvel acces token          *
 *  - refresh token KO -> déconnexion et redirection vers /login *
 *****************************************************************/

//Pour toute les requêtes fetch(poser un pion, envoyer un message, charger le profil, etc)
// on utilise cette fonction fetchWithAuth qui demande au back de verifier l'etat d'authentification
// si besoin le back recrée un acces
// ! NE FONCTIONNE PAS POUR LES WEBSOCKETS : le wrapper repose sur fetch
// ! Un websocket n'a pas ce fonctionnement : 
// L'access token étant dans un cookie, le navigateur l'envoie tout seul à l'ouverture du websocket.
//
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
import { fetchSessionFromBack } from '@/services/site/getCookieInfoFromBack'
import { getCookie } from '@/services/site/getCookie'

// Nouvelle version du wrapper, apres modif du back auth
export async function sendAuthRequestToBack(url: string, options: RequestInit = {})
{
	// Récupère l'instance du store Pinia (user authentifié ou non)
	const authentificationStore = useAuthentificationStore()

	// on demande au back où en est la session, si access expiré et refresh valide, le back renvoie un nouveau access token
	// sinnon on retourn null et un état fabriqué pour la fonction appelante
	try
	{
		// On vérifie la session AVANT (le back renouvelle l'access token si besoin) : toujours 200

		// vérifie session et récupère token CSRF
		const sessionResponse = await fetchSessionFromBack()
		
		// back en panne (502, 500...) : ce n'est pas un problème de session, ni déconnexion ni redirection
		// retourne 503 synthétique, avec un statut 200 du back
		if (!sessionResponse.ok)
			return new Response(null, { status: 503 })

		// Transforme le corps de la réponse brute en objet JSON (ou null si le parsing échoue)
		const sessionData = await sessionResponse.json().catch(() => null)

		// Si l'utilisateur n'est pas ou plus authentifié (refresh token invalide ou inexistant)
		if (!sessionData?.authenticated)
		{
			// on supprime le user du store et on redirige vers /login
			authentificationStore.setLogOut();
			await router.push('/login');
			// Retourne une réponse HTTP 401 synthétique non interceptée comme erreur native par le navigateur
			return new Response(null, { status: 401 });
		}

		// crée un nouvel objet Headers à partir des en-têtes fournis dans options.headers
		const headers = new Headers(options.headers)
		// headers.set(nom, valeur) définit l'en-tête 'X-CSRFToken'
		headers.set('X-CSRFToken', getCookie('csrftoken') ?? '')

		// Un access token valide existe 
		// Exécute et retourne le résultat de la requête fetch initiale vers l'URL cible
		// (statut http(200 + OK) + headers + body brut)
		return await fetch(url, { ...options, headers, credentials: 'include' as const })
		}
		catch (error)
		{
			// back injoignable : ni déconnexion ni redirection
			console.log('DEBUG: Erreur dans sendAuthRequestToBack, back injoignable, on renvoie une réponse 503 :', error)
			// Retourne une réponse HTTP 503 (Service Unavailable) fabriquée pour indiquer l'indisponibilité du back
			return new Response(null, { status: 503 })
		}
}

// Pourquoi renvoyer des reponses http fabriquées
// La fonction sendAuthRequestToBack() renvoie toujours une promesse de type Response
// Si une erreur survient ou si la session est invalide, renvoyer une fausse réponse 
// permet au code qui appelle cette fonction de continuer à traiter le résultat de 
// manière homogène (sans lever d'exception non gérée)

// const request = { ...options, credentials: 'include' as const }
// ... = opérateur de décomposition 
// { ...options } = clone les options
// (...) prend toutes les propriétés de l'objet options passé en paramètre (méthode HTTP, 
// headers personnalisés, body, etc.) et les copie dans un nouvel objet request.
// Cela évite de modifier directement l'objet d'origine fourni par l'appelant
// credentials: 'include' as const
// par defaut, un fetch ne transmet pas les cookies
// Forcer credentials: 'include' garantit que le navigateur envoie toujours 
// les cookies avec la requête vers le backend
