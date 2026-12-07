import { extractBackendMessage } from '@/services/site/extractBackendMessage'

export async function sendRegisterToBack(userName: string, 
			userMail: string, userPassword: string, userConfPassword: string) 
{
	const url = '/api/register/' // (The URL depends on the API.) '/api/register'
	// const response = await fetch(url,

	// The backend does not require CSRF for registration, so there is no need to call fetch('/api/csrf/', { credentials: 'include' })
	const response = await fetch(url, 
	{
	  // Specify a POST request to the server
	  method: 'POST',
	  // Specify that the request body is JSON (Content-Type)
	  headers: { 'Content-Type': 'application/json' },
	  // Add the data to the request body, converting it to JSON with JSON.stringify
	  body: JSON.stringify(
	  {
	    username: userName,
	    email: userMail,
	    password: userPassword,
	    password_confirm: userConfPassword
	  })
	})
	// Get the backend response and convert it to JSON to display a success message or other information
	// If it is not valid JSON, return null instead of throwing an exception
	const backendResponse = await response.json().catch(() => null);

	// console.log(`Retour du backend register`, backendResponse, 'Statut :', response.status)
	// console.log('Back succes : ', backendResponse?.success )
	// console.log('Back detail : ', backendResponse?.detail )
	// console.log('Back status : ', response.status )

	if (response.status === 202 && !backendResponse?.success)
	{
		// Message to use if backendResponse.detail is null
		const userErrorMsg = 'Une erreur est survenue, réessaie plus tard.'
		throw new Error(extractBackendMessage(backendResponse) ?? userErrorMsg)
		// throw new Error(backendResponse?.detail ?? 'An error occurred. Please try again later.')
	}
	if (!response.ok) 
	{
	  // Log the backend response and HTTP status (400, 404, 500, etc.) to the console for debugging
	  // console.error('DEBUG: Réponse du back :', backendResponse, 'Statut :', response.status)
	  // Or: console.error('DEBUG: Backend response:', backendResponse, `Status: ${ response.status }`)
	  // If extractBackendMessage(backendResponse) is defined, use it; otherwise, use the default message 'An error occurred...'
	  const userErrorMsg = 'Une erreur est survenue, réessaie plus tard.'
	  throw new Error(extractBackendMessage(backendResponse) ?? userErrorMsg)
	}
	// Return the backend response for use in LoginView.vue
	return backendResponse
}