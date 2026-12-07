import { extractBackendMessage } from '@/services/site/extractBackendMessage'
import { getCookie } from '@/services/site/getCookie'

// Sends the sign-out request to the backend
export async function sendLogOutToBack()
{
  const url = '/api/logout/'
  // Ask the backend to set or refresh the CSRF cookie (token)
  await fetch('/api/csrf/', { credentials: 'include' })
  // Send the sign-out request with the session cookies and CSRF token in the header
  const response = await fetch(url,
  {
	method: 'POST',
	credentials: 'include',
	headers: { 'X-CSRFToken': getCookie('csrftoken') ?? '' }
  })
  // No data to send, so there is no body or Content-Type. The response may be empty, so catch JSON parsing errors.
  const backendResponse = await response.json().catch(() => null)
  // If the backend rejects the request, throw an error for handleLogout to catch
  if (!response.ok)
  {
	// console.error('DEBUG: Réponse du back :', backendResponse, 'Statut :', response.status)
	const userErrorMsg = 'Une erreur est survenue, réessaie plus tard.'
	throw new Error(extractBackendMessage(backendResponse) ?? userErrorMsg)
  }
  return backendResponse
}
