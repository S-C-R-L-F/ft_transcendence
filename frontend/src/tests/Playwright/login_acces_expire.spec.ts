/***********************************************************
* TEST A GARDER SEUL ET A LANCER DANS UNE CONSOLE SEPAREE
* RESULTAT AU BOUT DE 5'10'' (par default)
* attend 5minutes que l'acces token expire pour verifier 
* que le back renvoie bien un nouveau acces token
************************************************************/

import { expect, test } from "./fixtures_Log_Back";
import { handleLogin } from "./helpers";

/**************************/
/*   POUR PASSER LE TEST  */
test.skip()
/**************************/

const userMail = 'Hello66@yahoo.fr';
const userPassword = 'aaaaaaA0&';
/************************************************************************************
 * TEMPS D'ATTENTE POUR QUE L'ACCESS TOKEN EXPIRE									*
 * A ADAPTER AVEC app/transcendance/settings.py : ACCESS_TOKEN_LIFETIME(ligne 180)	*
 * si modif de setting.py ++> doit relancer les containeur pour que le back         *
 * prenne en compte le nouveau setting	                                            *
NewWEB0_T/frontend/src/tests ************************************************************************************/
const NbminuteToWait = 1; // a adapter avec app/transcendance/settings.py : ACCESS_TOKEN_LIFETIME(ligne 180)

// Test qui attend 5min que l'access token expire et verifie que le front en redemande un via le refresh
test.fixme('Test  : Apres 5 min, l\'access token expire et le front en redemande un via le refresh', async ({ page }) =>
{
	// par defaut Playwright coupe un test a 30 s : on laisse NbminuteToWait + 1 minute
	test.setTimeout((NbminuteToWait + 1)* 60 * 1000);
	console.log(`\x1b[36m test 1: access token expire après ${NbminuteToWait} min -> renouvellement automatique via AuthSessionView`);
	
	await handleLogin(page, userMail, userPassword);
	console.log('\x1b[36m [1/6] user connecte');

	// on garde l'access token actuel
	const cookiesBefore = await page.context().cookies();
	const oldAccessCookie = cookiesBefore.find(cookie => cookie.name === 'access_token');
	expect(oldAccessCookie).toBeDefined();
	console.log('\x1b[36m [2/6] ancien access token :', oldAccessCookie!.value);

	// on attend NbminuteToWait + 10 s de marge, pour que l'access token soit expire cote back
	console.log(`\x1b[36m [3/6] attente de ${NbminuteToWait} min 10 s...`);
	const totalWaitSeconds = (NbminuteToWait * 60) + 10;
	const stepSeconds = 30;

	for (let elapsedTime = 0; elapsedTime < totalWaitSeconds; elapsedTime += stepSeconds)
	{
		const toWait = Math.min(stepSeconds, totalWaitSeconds - elapsedTime);
		await page.waitForTimeout(toWait * 1000);
		const remaining = totalWaitSeconds - (elapsedTime + toWait);
		console.log(`[3/6] ${elapsedTime + toWait}s ecoulées, il reste ${remaining}s`)
	}
	console.log('\x1b[36m [3/6] attente terminee (access token expirés)');

	// on écoute l'appel à l'endpoint de session AVANT de recharger la page
    console.log('\x1b[36m [4/6] on ecoute l\'appel de session (/api/auth/session/) puis on recharge la page');
    const sessionResponsePromise = page.waitForResponse('**/api/auth/session/**', { timeout: 30000 });

	// on reload la page : le front appelle /api/auth/session/ avec l'access expiré 
    // et le back doit utiliser le refresh token en arrière-plan
	await page.reload();

	// on attend la reponse de la session
    const sessionResponse = await sessionResponsePromise;
    const status = sessionResponse.status();
    console.log(`\x1b[36m [5/6] session response , status : ${status} (doit être 200)`);

	// le back doit accepter le refresh via la vue et renvoyer 200 avec authenticated: true
    expect(sessionResponse.status()).toBe(200);
    const body = await sessionResponse.json();
    expect(body.authenticated).toBe(true);

	// on verifie qu'on a un nouvel access token mis à jour dans les cookies, different de l'ancien
	const cookiesAfter = await page.context().cookies();
	const newAccessCookie = cookiesAfter.find(cookie => cookie.name === 'access_token');
	expect(newAccessCookie).toBeDefined();
	console.log('\x1b[36m [6/6] nouvel access token :', newAccessCookie!.value);

	expect(newAccessCookie!.value).not.toBe(oldAccessCookie!.value);
	console.log('\x1b[36m les deux tokens sont differents : AuthSessionView a bien régénéré l\'access token');
	await expect(page).toHaveURL('/dashboard')
	console.log('\x1b[36m le user est toujours sur la page dashboard apres expiration de l\'access token et renouvèlement via le refresh token');
})