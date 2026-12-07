// Asks Django whether a user is already logged in (valid session cookie) and updates the store accordingly
// Important when the page is refreshed(F5) or an address is entered directly in the browser,
// because the store is reset and the login state is lost, so it must be retrieved from the backend

// Requests the user's session status from Django using cookies
// (whether the user is already logged in)
//
import { useAuthentificationStore } from '@/stores/site/authentificationState'
import { getCookie } from '@/services/site/getCookie'

// Version after the authentication changes

// Checks whether a CSRF token exists; if not, creates one and returns 200
// A 4XX or 5XX response indicates an error (backend unreachable, technical issue, etc.)
export async function fetchSessionFromBack()
{
	// If this is a new visitor with no CSRF token, request one (Django returns 200 and creates a cookie if needed)
	await fetch('/api/csrf/', {credentials: 'include'})
	// Authenticate the request to check whether the user is already logged in
	// For a known or unknown user, returns 200 + raw session status data {authenticated: true/false, user: xxx}
	// credentials: 'include' includes the cookie in the request so the backend can validate the session
	const response = await fetch('/api/auth/session/',
		{
			method: 'POST',
			credentials: 'include',
			headers: { 'X-CSRFToken' : getCookie('csrftoken') ?? ''}
		});
	return response;
}

export async function getCookieInfoFromBack()
{
	// If fetch fails (backend is down, network is disconnected, etc.), the error propagates to AtStartInitStore's catch
	const response = await fetchSessionFromBack();
	// For a 4XX or 5XX response, throw an error instead of returning null (the message is not used)
	if (!response.ok)
		throw new Error(`Vérification de la session impossible, statut : ${response.status}`)
	
	const data = await response.json().catch(() => null);
	// If the visitor is not logged in (the normal case), return null without an error
	if (!data?.authenticated)
		return null;
	
	return { id: data.user.id, name: data.user.username, email: data.user.email, avatar: data.user.avatar ?? null, date_joined: data.user.date_joined ?? null };
}
