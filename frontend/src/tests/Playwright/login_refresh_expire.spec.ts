/***********************************************************
* TEST A GARDER SEUL ET A LANCER DANS UNE CONSOLE SEPAREE
* RESULTAT AU BOUT DE 24h (par default)
* attend 5minutes que l'acces token expire pour verifier 
* que le back renvoie bien un nouveau acces token
************************************************************/

import { expect, test } from "./fixtures_Log_Back";
import { handleLogin } from "./helpers";

/**************************/
/*   POUR PASSER LE TEST  */
//test.skip()
/**************************/

const userMail = 'Hello66@yahoo.fr';
const userPassword = 'aaaaaaA0&';
/************************************************************************************
 * TEMPS D'ATTENTE POUR QUE LE REFRESH TOKEN EXPIRE									*
 * A ADAPTER AVEC app/transcendance/settings.py : REFRESH_TOKEN_LIFETIME(ligne 180)	*
 * si modif de setting.py ++> doit relancer les containeur pour que le back         *
 * prenne en compte le nouveau setting	                                            *
 ************************************************************************************/
const NbminuteToWait = 1; // a adapter avec app/transcendance/settings.py : REFRESH_TOKEN_LIFETIME(ligne 180)

test.fixme('Test 1 : Apres expiration du refresh token, la session n\'est plus restaurée (authenticated: false)', async ({ page }) =>
{

    // par defaut Playwright coupe un test a 30 s : on laisse NbminuteToWait + 1 minute
    test.setTimeout((NbminuteToWait + 1) * 60 * 1000);
    console.log(`\x1b[36m test : refresh token expire après ${NbminuteToWait} min -> session non restaurée`);

    // 1. Connexion initiale
    await handleLogin(page, userMail, userPassword);

    console.log('\x1b[36m [1/5] user connecté');

    // On récupère les cookies pour s'assurer qu'ils sont bien présents
    const cookiesBefore = await page.context().cookies();
    const oldRefreshCookie = cookiesBefore.find(cookie => cookie.name === 'refresh_token');
    expect(oldRefreshCookie).toBeDefined();
    console.log('\x1b[36m [2/5] valeur refresh token sauvegardé');

    // 2. Attente de l'expiration complète (durée définie + 10s de marge)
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

    // 3. On écoute l'appel à l'endpoint de session AVANT de recharger la page
    console.log('\x1b[36m [4/5] on écoute l\'appel de session (/api/auth/session/) puis on recharge la page');
    const sessionResponsePromise = page.waitForResponse('**/api/auth/session/**', { timeout: 30000 });

    // 4. On recharge la page : les deux tokens sont expirés
    await page.reload();

    // 5. On récupère la réponse du backend
    const sessionResponse = await sessionResponsePromise;
    const status = sessionResponse.status();
    console.log(`\x1b[36m [5/5] réponse reçue, status : ${status} (doit être 200)`);

    // Le backend répond 200 mais indique que l'utilisateur n'est plus authentifié
    expect(sessionResponse.status()).toBe(200);
    
    const body = await sessionResponse.json();
    expect(body.authenticated).toBe(false);
    expect(body.user).toBeNull();
    console.log('\x1b[36m succès : le refresh token a expiré, le back a bien renvoyé authenticated: false');
    await expect(page).toHaveURL('/')
    console.log('\x1b[36m le user est redirigé vers /login après expiration du refresh token et rechargement de la page');
});

test.fixme('Test 2 : Refresh token corrompu -> AuthSessionView renvoie authenticated: false', async ({ page }) =>
{
    test.setTimeout((1 ) * 60 * 1000);
    console.log('\x1b[36m Test 2 : refresh token corrompu -> vérification de la déconnexion logique');

    // 1. On se connecte normalement pour obtenir les cookies valides
    await handleLogin(page, userMail, userPassword);
    console.log('\x1b[36m [1/4] user connecté');

    // On récupère les cookies actuels pour connaître les métriques (domaine, path, etc.)
    const cookies = await page.context().cookies();
    const refreshCookie = cookies.find(cookie => cookie.name === 'refresh_token');
    expect(refreshCookie).toBeDefined();
        // ── NOUVEAU : Récupération et affichage de l'heur d'expiration de l'access token ──
        const accessCookie = cookies.find(cookie => cookie.name === 'access_token'); 
        if (accessCookie && accessCookie.expires) 
		{
            // accessCookie.expires est un timestamp UNIX (en secondes)
            const expirationDate = new Date(accessCookie.expires * 1000);
            const now = new Date();
            const timeLeftSeconds = Math.floor((expirationDate.getTime() - now.getTime()) / 1000);

            console.log(`\x1b[33m [INFO] Access token expire à : ${expirationDate.toLocaleTimeString()} (dans ${timeLeftSeconds} secondes)\x1b[0m`);
        } else {
            console.log('\x1b[33m [INFO] Cookie access_token non trouvé ou sans date d\'expiration explicite (jeton de session ?)\x1b[0m');
        }
    console.log('\x1b[36m Liste des cookies reçus avant login :', cookies);

    // 2. On corrompt volontairement le refresh token en remplaçant sa valeur par un faux jeton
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

    // Attente(70s) que l'accces expire pour que le front envoie le refresh token corrompu au back (10s de marge)
    await page.waitForTimeout(70000);

    // 3. On écoute l'appel à l'endpoint de session AVANT de recharger la page
    const sessionResponsePromise = page.waitForResponse('**/api/auth/session/', { timeout: 20000 });

    // On recharge la page : le front envoie l'access token expiré/invalide et le faux refresh token
    console.log('\x1b[36m [3/4] rechargement de la page pour déclencher la vérification de session');
    await page.reload();

    // 4. On attend la réponse du backend
    const sessionResponse = await sessionResponsePromise;
    const status = sessionResponse.status();
    console.log(`\x1b[36m [4/4] réponse reçue, status : ${status} (doit être 200)`);

    // Le backend doit répondre 200 OK mais indiquer explicitement que l'utilisateur n'est pas authentifié
    expect(sessionResponse.status()).toBe(200);
    
    const body = await sessionResponse.json();
    console.log('\x1b[31m BODY REÇU DU BACKEND :\x1b[0m', JSON.stringify(body, null, 2));
    expect(body.authenticated).toBe(false);
    expect(body.user).toBeNull();
    console.log('\x1b[36m le backend a bien rejeté le refresh token invalide : authenticated = false');
})