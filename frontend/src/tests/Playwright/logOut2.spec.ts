/***********************************************************
* TEST A GARDER SEUL ET A LANCER DANS UNE CONSOLE SEPAREE
* RESULTAT AU BOUT DE 5'10''
* attend 5minutes que l'acces token expire pour verifier 
* que le front en redemande un via le refresh
************************************************************/

import { expect, test } from "./fixtures_Log_Back";
import { handleLogin } from "./helpers";

const userMail = 'Hello66@yahoo.fr';
const userPassword = 'aaaaaaA0&';

// Test qui attend 5min que l'access token expire et verifie que le front en redemande un via le refresh
test('Test  : Apres 5 min, l\'access token expire et le front en redemande un via le refresh', async ({ page }) =>
{
	// par defaut Playwright coupe un test a 30 s : on laisse 6 min
	test.setTimeout(6 * 60 * 1000);
	console.log('test 11 : access token expire -> refresh automatique');

	await handleLogin(page, userMail, userPassword);
	console.log('[1/6] user connecte');

	// on garde l'access token actuel (adapte le nom du cookie si besoin)
	const cookiesBefore = await page.context().cookies();
	const oldAccessCookie = cookiesBefore.find(cookie => cookie.name === 'access_token');
	expect(oldAccessCookie).toBeDefined();
	console.log('[2/6] ancien access token :', oldAccessCookie!.value);

	// on attend 5 min + 10 s de marge, pour que l'access token soit expire cote back
	console.log('[3/6] attente de 5 min 10 s...');
	// await page.waitForTimeout((5 * 60 * 1000) + (10 * 1000));
	const totalWaitSeconds = 5 * 60 + 10;
	const stepSeconds = 60;
	for (let elapsedTime = 0; elapsedTime < totalWaitSeconds; elapsedTime += stepSeconds)
	{
		const toWait = Math.min(stepSeconds, totalWaitSeconds - elapsedTime);
		await page.waitForTimeout(toWait * 1000);
		const remaining = totalWaitSeconds - (elapsedTime + toWait);
		console.log(`[3/6] ${elapsedTime + toWait}s ecoulées, il reste ${remaining}s`)
	}
	console.log('[3/6] attente terminee');

	// on ecoute le refresh AVANT de declencher l'action
	console.log('[4/6] on ecoute le refresh puis on recharge la page');
	const refreshResponsePromise = page.waitForResponse('**/api/token/refresh/**', { timeout: 30000 });

	// on reload la page pour declenche une action qui appelle le back : 
	// le front doit recevoir un 401, puis appeler le refresh tout seul
	await page.reload();

	// on attend la reponse du refresh
	const refreshResponse = await refreshResponsePromise;
	const status = refreshResponse.status();
	console.log('[5/6] refresh , status : ${status} ( doit être 200)');

	// le back doit accepter le refresh
	expect(refreshResponse.status()).toBe(200);

	// on verifie qu'on a un nouvel access token, different de l'ancien
	const cookiesAfter = await page.context().cookies();
	const newAccessCookie = cookiesAfter.find(cookie => cookie.name === 'access_token');
	expect(newAccessCookie).toBeDefined();
	console.log('[6/6] nouvel access token :', newAccessCookie!.value);

	expect(newAccessCookie!.value).not.toBe(oldAccessCookie!.value);
	console.log('les deux tokens sont differents : le refresh a bien fonctionne');
})