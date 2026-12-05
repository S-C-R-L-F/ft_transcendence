/*****************************************************************
 *     Fetch wrapper or interceptor                               *
 * to handle access token expiration                              *
 * 	- refresh token OK -> returns a new access token             *
 *  - refresh token KO -> signs out and redirects to /login       *
 *****************************************************************/

// For all fetch requests (placing a game piece, sending a message, loading a profile, etc.),
// use this fetchWithAuth function, which asks the backend to check the authentication status
// The backend recreates an access token if needed
// ! DOES NOT WORK FOR WEBSOCKETS: this wrapper relies on fetch
// ! WebSockets do not work this way:
// Since the access token is stored in a cookie, the browser sends it automatically when opening the WebSocket.
//
// Wrapper use cases
// - Read data (GET) (no body or CSRF): load the profile, dashboard stats, game history, or chat messages
// - Send data (POST) (a body and the X-CSRFToken header): start a game, submit a score, or send a message
// - Update data (PUT/PATCH) (a body and the X-CSRFToken header): change the username or avatar
// - Delete data (DELETE) (the X-CSRFToken header): delete an account, for example

// For a simple GET (no body or CSRF), { credentials: 'include' } is sufficient
// options = the object passed by the caller; ...options (the spread operator) copies its contents into the new object
// e.g.: const options = { method: 'POST', headers: { 'X-CSRFToken': 'abc' } }
// About as const:
// With fetch(url, {credentials: 'include'}), TypeScript infers the type 'include' from the context
// With const request = { ...options, credentials: 'include' }, TypeScript no longer infers the type as 'include'
// With as const, we tell TypeScript that the type is 'include', not string
// fetch only allows 'include', 'omit', and 'same-origin' (cookies are always sent, never sent, or sent only when the frontend and backend share an origin)

import router from '@/router'
import { useAuthentificationStore } from '@/stores/site/authentificationState'
import { fetchSessionFromBack } from '@/services/site/getCookieInfoFromBack'
import { getCookie } from '@/services/site/getCookie'

// New version of the wrapper, after the backend authentication changes
export async function sendAuthRequestToBack(url: string, options: RequestInit = {})
{
	// Get the Pinia store instance (whether the user is authenticated or not)
	const authentificationStore = useAuthentificationStore()

	// Ask the backend for the session status; if the access token has expired and the refresh token is valid, the backend returns a new access token
	// Otherwise, return null and a synthetic response for the calling function
	try
	{
		// Check the session FIRST (the backend renews the access token if needed): always returns 200

		// Check the session and retrieve the CSRF token
		const sessionResponse = await fetchSessionFromBack()

		// Backend failure (502, 500, etc.) is not a session problem; do not sign out or redirect
		// Return a synthetic 503 response when the backend returns an error
		if (!sessionResponse.ok)
			return new Response(null, { status: 503 })

		// Convert the raw response body to a JSON object (or null if parsing fails)
		const sessionData = await sessionResponse.json().catch(() => null)

		// If the user is not authenticated or is no longer authenticated (invalid or missing refresh token)
		if (!sessionData?.authenticated)
		{
			// Remove the user from the store and redirect to /login
			authentificationStore.setLogOut();
			await router.push('/login');
			// Return a synthetic HTTP 401 response that the browser will not intercept as a native error
			return new Response(null, { status: 401 });
		}

		// Create a new Headers object from the headers provided in options.headers
		const headers = new Headers(options.headers)
		// headers.set(name, value) sets the 'X-CSRFToken' header
		headers.set('X-CSRFToken', getCookie('csrftoken') ?? '')

		// A valid access token exists
		// Execute and return the result of the original fetch request to the target URL
		// (HTTP status, headers, and raw body)
		return await fetch(url, { ...options, headers, credentials: 'include' as const })
		}
		catch (error)
		{
			// Backend unreachable: do not sign out or redirect
			// console.log('DEBUG: Error in sendAuthRequestToBack; backend unreachable, returning a 503 response:', error)
			// Return a synthetic HTTP 503 (Service Unavailable) response to indicate that the backend is unavailable
			return new Response(null, { status: 503 })
		}
}

// Why return synthetic HTTP responses?
// The sendAuthRequestToBack() function always returns a promise of type Response
// If an error occurs or the session is invalid, returning a synthetic response
// allows the calling code to keep handling the result consistently
// (without throwing an unhandled exception)

// const request = { ...options, credentials: 'include' as const }
// ... = spread operator
// { ...options } = clone the options
// (...) takes all properties from the options object passed as a parameter (HTTP method,
// custom headers, body, etc.) and copies them into a new request object.
// This avoids directly modifying the original object provided by the caller
// credentials: 'include' as const
// By default, fetch does not send cookies
// Forcing credentials: 'include' ensures the browser always sends
// cookies with the request to the backend
