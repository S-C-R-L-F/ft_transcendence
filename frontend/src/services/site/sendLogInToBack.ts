import { extractBackendMessage } from '@/services/site/extractBackendMessage'
import { getCookie } from '@/services/site/getCookie'


// Sends the credentials to the backend and returns its response (or throws an error)
export async function sendLogInToBack(userMail: string, userPassword: string) 
{
	const url = '/api/login/'
	// 1. Ask the backend to set the CSRF cookie (token)
	await fetch('/api/csrf/', { credentials: 'include' })
	// 2. Send the login request with the token in a header
	const response = await fetch(url, 
	{
	  // Specify a POST request to the server
	  method: 'POST',
	  // Include cookies in the request
	  credentials: 'include',
	  // Specify that the request body is JSON (Content-Type)
	  // and that the CSRF cookie must be sent in the X-CSRFToken header
	  headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCookie('csrftoken') ?? '' },
	  // Add the data to the request body, converting it to JSON with JSON.stringify
	  body: JSON.stringify(
		{ email: userMail, 
		  password: userPassword })
	})

	// Get the backend response and convert it to JSON to display a success message or other information
	// If it is not valid JSON, return null instead of throwing an exception
	const backendResponse = await response.json().catch(() => null)

// console.log(`Retour du backend login`, backendResponse, 'Statut :', response.status)
// console.log('Back succes : ', backendResponse?.success )
// console.log('Back detail : ', backendResponse?.detail )
// console.log('Back status : ', response.status )
// console.log(`Backend login response: ${JSON.stringify(backendResponse)}`,, backendResponse, 'Status:', response.status)

	// If the response status is 202 and success is false
	if (response.status === 202 && !backendResponse?.success)
	{
		// Message to use if backendResponse.detail is null
		const userErrorMsg = 'Une erreur est survenue, réessaie plus tard.'
		throw new Error(extractBackendMessage(backendResponse) ?? userErrorMsg)
		// throw new Error(backendResponse?.detail ?? 'An error occurred. Please try again later.')
	}


	// If the backend rejects the request (invalid credentials, format error, etc.), throw an error for LoginView.vue to catch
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
