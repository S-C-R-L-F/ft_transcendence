/***********************************************************
* KEEP THIS TEST SEPARATE AND RUN IT IN A SEPARATE CONSOLE
* RESULT AFTER 5'10'' (by default)
* Wait 5 minutes for the access token to expire and verify
* that the backend returns a new access token.
************************************************************/

import { expect, test } from "./fixtures_Log_Back";
import { handleLogin } from "./helpers";

/**************************/
/*   TO RUN THE TEST  */
test.skip()
/**************************/

const userMail = 'Hello66@yahoo.fr';
const userPassword = 'aaaaaaA0&';
/************************************************************************************
 * WAIT TIME FOR THE ACCESS TOKEN TO EXPIRE                                         *
 * ADJUST app/transcendance/settings.py: ACCESS_TOKEN_LIFETIME(line 180)             *
 * if settings.py is changed, restart the containers so the backend                 *
 * picks up the new setting                                                        *
NewWEB0_T/frontend/src/tests ************************************************************************************/
const NbminuteToWait = 1; // Adjust app/transcendance/settings.py: ACCESS_TOKEN_LIFETIME (line 180).

// Test that waits 5 minutes for the access token to expire and verifies that the frontend requests a new one via refresh.
test('Test  : Apres 5 min, l\'access token expire et le front en redemande un via le refresh', async ({ page }) =>
{
	// By default, Playwright stops a test after 30 seconds: allow NbminuteToWait + 1 minute.
	test.setTimeout((NbminuteToWait + 1)* 60 * 1000);
	console.log(`\x1b[36m test 1: access token expire après ${NbminuteToWait} min -> renouvellement automatique via AuthSessionView`);
	
	await handleLogin(page, userMail, userPassword);
	console.log('\x1b[36m [1/6] user connecte');

	// Save the current access token.
	const cookiesBefore = await page.context().cookies();
	const oldAccessCookie = cookiesBefore.find(cookie => cookie.name === 'access_token');
	expect(oldAccessCookie).toBeDefined();
	console.log('\x1b[36m [2/6] ancien access token :', oldAccessCookie!.value);

	// Wait NbminuteToWait + a 10-second margin for the access token to expire on the backend.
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

	// Listen for the session endpoint request BEFORE reloading the page.
    console.log('\x1b[36m [4/6] on ecoute l\'appel de session (/api/auth/session/) puis on recharge la page');
    const sessionResponsePromise = page.waitForResponse('**/api/auth/session/**', { timeout: 30000 });

	// Reload the page: the frontend calls /api/auth/session/ with the expired access token,
    // and the backend should use the refresh token in the background.
	await page.reload();

	// Wait for the session response.
    const sessionResponse = await sessionResponsePromise;
    const status = sessionResponse.status();
    console.log(`\x1b[36m [5/6] session response , status : ${status} (doit être 200)`);

	// The backend should accept the refresh through the view and return 200 with authenticated: true.
    expect(sessionResponse.status()).toBe(200);
    const body = await sessionResponse.json();
    expect(body.authenticated).toBe(true);

	// Verify that the cookies contain a new access token, different from the old one.
	const cookiesAfter = await page.context().cookies();
	const newAccessCookie = cookiesAfter.find(cookie => cookie.name === 'access_token');
	expect(newAccessCookie).toBeDefined();
	console.log('\x1b[36m [6/6] nouvel access token :', newAccessCookie!.value);

	expect(newAccessCookie!.value).not.toBe(oldAccessCookie!.value);
	console.log('\x1b[36m les deux tokens sont differents : AuthSessionView a bien régénéré l\'access token');
	await expect(page).toHaveURL('/dashboard')
	console.log('\x1b[36m le user est toujours sur la page dashboard apres expiration de l\'access token et renouvèlement via le refresh token');
})