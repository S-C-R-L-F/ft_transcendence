import router from '@/router'
import { useAuthentificationStore } from '@/stores/site/authentificationState'
import { sendLogOutToBack } from '@/services/site/sendLogOutToBack'

// Signs the user out and redirects to the login page
// Returns null on success; otherwise, returns the message to display to the user
export async function handleLogOut(): Promise<string | null>
{
	// Get the authentication store to manage the user's state
	const authentificationStore = useAuthentificationStore()
	try
	{
		// Wait for the backend response (message or empty body -> catch)
		await sendLogOutToBack()
		// If the response is successful, update the store to the signed-out state
		authentificationStore.setLogOut()
		// Redirect to the login page
		try 
		{
        	await router.push('/login')
    	} 
		catch (error) 
		{
			return 'Déconnexion réussie, mais la redirection a échoué.'
    	}
		return null
	}
	catch (receivedError)
	{
		// The frontend receives a message from the backend but returns a user-facing message
		// If fetch could not reach the server (network, CORS, or server is down)
		if (receivedError instanceof TypeError)
			return 'Impossible de joindre le serveur. Réessaie plus tard.'
		// Backend rejection (Error) or unexpected value: use the same message for both
		return 'Déconnexion impossible. Réessaie plus tard.'
	}
}