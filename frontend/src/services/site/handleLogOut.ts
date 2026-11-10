import router from '@/router'
import { useAuthentificationStore } from '@/stores/site/authentificationState'
import { sendLogOutToBack } from '@/services/site/sendLogOutToBack'

// déconnecte l'utilisateur et le redirige vers la page de connexion
// renvoie null si tout s'est bien passé, sinon le message à afficher à l'utilisateur
export async function handleLogOut(): Promise<string | null>
{
	// On récupère le store d'authentification pour gérer l'état de l'utilisateur
	const authentificationStore = useAuthentificationStore()
	try
	{
		//on attend la reponse du back (message ou corps vide-> catch)
		await sendLogOutToBack()
		//si la reponse est ok, on met à jour le store à etat déconnecté
		authentificationStore.setLogOut()
		//on redirige vers la page de connexion
		try 
		{
        	await router.push('/login')
    	} 
		catch (error) 
		{
			console.error('DEBUG: Redirection vers login impossible :', error)
			return 'Déconnexion réussie, mais la redirection a échoué.'
    	}
		return null
	}
	catch (receivedError)
	{
		// le front va recevoir un message du back mais renverra pour l'interface utilisateur
		console.error('DEBUG: Déconnexion impossible :', receivedError)
		// Si fetch n'a pas pu joindre le serveur (réseau, CORS, serveur éteint)
		if (receivedError instanceof TypeError)
			return 'Impossible de joindre le serveur. Réessaie plus tard.'
		// Refus du back (Error) ou valeur inattendue : même message pour les deux
		return 'Déconnexion impossible. Réessaie plus tard.'
	// ou
		// return 'Impossible de joindre le serveur. Réessaie plus tard.'
	}
}