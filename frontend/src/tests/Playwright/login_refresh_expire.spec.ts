/***********************************************************
* KEEP THIS TEST SEPARATE AND RUN IT IN A SEPARATE CONSOLE
* RESULT AFTER 24h (by default)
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
 * WAIT TIME FOR THE REFRESH TOKEN TO EXPIRE                                        *
 * ADJUST app/transcendance/settings.py: REFRESH_TOKEN_LIFETIME(line 180)            *
 * if settings.py is changed, restart the containers so the backend                 *
 * picks up the new setting                                                        *
 ************************************************************************************/
const NbminuteToWait = 2; // Adjust app/transcendance/settings.py: REFRESH_TOKEN_LIFETIME (line 180).

test('Test 1 : Apres expiration du refresh token, la session n\'est plus restaurée (authenticated: false)', async ({ page }) =>
{

    // By default, Playwright stops a test after 30 seconds: allow NbminuteToWait + 1 minute.
    test.setTimeout((NbminuteToWait + 1) * 60 * 1000);
    console.log(`\x1b[36m test : refresh token expire après ${NbminuteToWait} min -> session non restaurée`);

    // 1. Initial login.
    await handleLogin(page, userMail, userPassword);

    console.log('\x1b[36m [1/5] user connecté');

    // Retrieve the cookies to make sure they are present.
    const cookiesBefore = await page.context().cookies();
    const oldRefreshCookie = cookiesBefore.find(cookie => cookie.name === 'refresh_token');
    expect(oldRefreshCookie).toBeDefined();
    console.log('\x1b[36m [2/5] valeur refresh token sauvegardé');

    // 2. Wait for full expiration (configured duration + 10-second margin).
    const totalWaitSeconds = (NbminuteToWait * 60) + 10;
    const stepSeconds = 30;
    console.log(`\x1b[36m [3/5] attente de ${NbminuteToWait} min et 10s pour l'expiration du refresh token...`);
    
    for (let elapsedTime = 0; elapsedTime < totalWaitSeconds; elapsedTime += stepSeconds)
    {
        const toWait = Math.min(stepSeconds, totalWaitSeconds - elapsedTime);
        await page.waitForTimeout(toWait * 1000);
        const remaining = totalWaitSeconds - (elapsedTime + toWait);
        console.log(`[3/5] ${elapsedTime + toWait}s écoulées, il reste ${remaining}s`);
    }
    console.log('\x1b[36m [3/5] attente terminée (access token et refresh token expirés)');

    // 3. Listen for the session endpoint request BEFORE reloading the page.
    console.log('\x1b[36m [4/5] on écoute l\'appel de session (/api/auth/session/) puis on recharge la page');
    const sessionResponsePromise = page.waitForResponse('**/api/auth/session/**', { timeout: 30000 });

    // 4. Reload the page: both tokens have expired.
    await page.reload();

    // 5. Retrieve the backend response.
    const sessionResponse = await sessionResponsePromise;
    const status = sessionResponse.status();
    console.log(`\x1b[36m [5/5] réponse reçue, status : ${status} (doit être 200)`);

    // The backend responds with 200 but indicates that the user is no longer authenticated.
    expect(sessionResponse.status()).toBe(200);
    
    const body = await sessionResponse.json();
    expect(body.authenticated).toBe(false);
    expect(body.user).toBeNull();
    console.log('\x1b[36m succès : le refresh token a expiré, le back a bien renvoyé authenticated: false');
    await expect(page).toHaveURL('/login')
    console.log('\x1b[36m le user est redirigé vers /login après expiration du refresh token et rechargement de la page');
});

test('Test 2 : Refresh token corrompu -> AuthSessionView renvoie authenticated: false', async ({ page }) =>
{
    test.setTimeout(120000);
    console.log('\x1b[36m Test 2 : refresh token corrompu -> vérification de la déconnexion logique');

    // 1. Log in normally to obtain valid cookies.
    await handleLogin(page, userMail, userPassword);
    console.log('\x1b[36m [1/4] user connecté');

    // Retrieve the current cookies to check their attributes (domain, path, etc.).
    const cookies = await page.context().cookies();
    const refreshCookie = cookies.find(cookie => cookie.name === 'refresh_token');
    expect(refreshCookie).toBeDefined();
        // ── NEW: Retrieve and display the access token expiration time ──
        const accessCookie = cookies.find(cookie => cookie.name === 'access_token'); 
        if (accessCookie && accessCookie.expires) 
		{
            // accessCookie.expires is a UNIX timestamp (in seconds).
            const expirationDate = new Date(accessCookie.expires * 1000);
            const now = new Date();
            const timeLeftSeconds = Math.floor((expirationDate.getTime() - now.getTime()) / 1000);

            console.log(`\x1b[33m [INFO] Access token expire à : ${expirationDate.toLocaleTimeString()} (dans ${timeLeftSeconds} secondes)\x1b[0m`);
        } else {
            console.log('\x1b[33m [INFO] Cookie access_token non trouvé ou sans date d\'expiration explicite (jeton de session ?)\x1b[0m');
        }
    console.log('\x1b[36m Liste des cookies reçus avant login :', cookies);

    // 2. Intentionally corrupt the refresh token by replacing its value with a fake token.
    await page.context().addCookies([{
        name: 'refresh_token',
        value: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.invalid_or_fake_refresh_token_payload',
        domain: refreshCookie!.domain,
        path: refreshCookie!.path,
        secure: refreshCookie!.secure,
        httpOnly: refreshCookie!.httpOnly,
        sameSite: refreshCookie!.sameSite,
    }]);
    console.log('\x1b[36m [2/4] refresh token corrompu dans le navigateur');

    // Wait (70s) for the access token to expire so the frontend sends the corrupted refresh token to the backend (10-second margin).
    await page.waitForTimeout(70000);

    // 3. Listen for the session endpoint request BEFORE reloading the page.
    const sessionResponsePromise = page.waitForResponse('**/api/auth/session/', { timeout: 20000 });

    // Reload the page: the frontend sends the expired/invalid access token and the fake refresh token.
    console.log('\x1b[36m [3/4] rechargement de la page pour déclencher la vérification de session');
    await page.reload();

    // 4. Wait for the backend response.
    const sessionResponse = await sessionResponsePromise;
    const status = sessionResponse.status();
    console.log(`\x1b[36m [4/4] réponse reçue, status : ${status} (doit être 200)`);

    // The backend should respond with 200 OK but explicitly indicate that the user is unauthenticated.
    expect(sessionResponse.status()).toBe(200);
    
    const body = await sessionResponse.json();
    console.log('\x1b[31m BODY REÇU DU BACKEND :\x1b[0m', JSON.stringify(body, null, 2));
    expect(body.authenticated).toBe(false);
    expect(body.user).toBeNull();
    console.log('\x1b[36m le backend a bien rejeté le refresh token invalide : authenticated = false');
})