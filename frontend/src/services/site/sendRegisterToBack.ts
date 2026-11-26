import { extractBackendMessage } from '@/services/site/extractBackendMessage'

export async function sendRegisterToBack(userName: string, 
			userMail: string, userPassword: string, userConfPassword: string) 
{
	const url = 'https://localhost:8443/api/register/' // (l'URL dépend de l'API) '/api/register'
	// const response = await fetch(url,

	// le back ne le demande pascd CSRF pour l'inscription, donc pas besoin de fetch('https://localhost:8443/api/csrf/', { credentials: 'include' }) 
	const response = await fetch(url, 
	{
	  // on precise un envoie au serveur avec POST
	  method: 'POST',
	  // on precise au serveur que le corps de la requête est en JSON(Content-Type)
	  headers: { 'Content-Type': 'application/json' },
	  // on fourni les données dans body de la requête, on les convertit en JSON avec JSON.stringify
	  body: JSON.stringify(
	  {
	    username: userName,
	    email: userMail,
	    password: userPassword,
	    password_confirm: userConfPassword
	  })
	})
	// On récupere la reponse du backend, on la convertit en JSON pour l'utiliser pour afficher un message de succès ou autre
	// si n'est pas du JSON valide, donne null à la place d'une exception
	const backendResponse = await response.json().catch(() => null);

	console.log(`Retour du backend register`, backendResponse, 'Statut :', response.status)
// console.log('Back succes : ', backendResponse?.success )
// console.log('Back detail : ', backendResponse?.detail )
// console.log('Back status : ', response.status )

	if (response.status === 202 && !backendResponse?.success)
	{
		//msg pour le cas ou backendResponse.detail soit null
		const userErrorMsg = 'Une erreur est survenue, réessaie plus tard.'
		throw new Error(extractBackendMessage(backendResponse) ?? userErrorMsg)
		// throw new Error(backendResponse?.detail ?? 'Une erreur est survenue, réessaie plus tard.')
	}
	if (!response.ok) 
	{
	  // Renvoie sur la console la reponse du back et le statut HTTP(400, 404, 500 ...) pour debug
	  console.error('DEBUG: Réponse du back :', backendResponse, 'Statut :', response.status)
	  //ou console.error('DEBUG: Réponse du back :', backendResponse, `Statut : ${ response.status }`)
	  // si extractBackendMessage(backendResponse) est défini, on l'utilise sinon on utilise le message par défaut 'Une erreur est survenue...'
	  const userErrorMsg = 'Une erreur est survenue, réessaie plus tard.'
	  throw new Error(extractBackendMessage(backendResponse) ?? userErrorMsg)
	}
	//renvoie la reponse du back pour l'utiliser dans le composant LoginView.vue
	return backendResponse
}