import { getCookie } from '@/services/site/getCookie'

export async function getUserInfoFromBack()
{
	// même try/catch que getCookieInfoFromBack : si le back est injoignable, on renvoie null
	try
	{
		// Si nouveau visiteur = pas de token CSRF => Demande de csrf (django retourne 200 et crée cookie si besoin)
		// await fetch('https://localhost:8443/api/csrf/', {credentials: 'include'})

		const response = await fetch('https://localhost:8443/api/auth/session/',
		{
			method: 'POST',
			credentials: 'include',
			headers: { 'X-CSRFToken' : getCookie('csrftoken') ?? ''}
		});	
		// si 4XX ou 5XX
		if (!response.ok)
			return null;

		const data = await response.json().catch(() => null);

		// si user non authentifié retourne null
		if (!data?.authenticated)
			return null;
		// si user authentifié retourne son pseudo et son mail
		return { userName: data.user.username, userMail: data.user.email };
	}
	catch (error)
	{
		console.log('DEBUG: back injoignable, impossible de récupérer le profil :', error);
		return null;
	}
}
