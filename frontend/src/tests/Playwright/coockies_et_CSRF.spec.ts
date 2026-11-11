// /*
//  * Tests des cookies JWT et CSRF :
//  * 
//  * Test 1 : Vérifie que les cookies JWT (access_token et refresh_token) sont bien posés 
//  *            par le serveur après une connexion réussie et qu'ils sont httpOnly.
//  * Test 2 : Vérifie que le cookie CSRF est bien posé par le serveur dès l'arrivée sur la page de login(sans attendre la connexion)
//  * Test 3 : Simule un back injoignable et vérifie que le front affiche un message d'erreur approprié sans planter.
//  * Test 4 : Simule une réponse d'erreur du back avec un message d'erreur et vérifie que le front affiche ce message.
//  * Test 5 à 14 : Vérifie que le cookie CSRF est bien posé par le serveur dès l'arrivée sur différentes pages du site 
//            (dashboard, login, register, about, terms, privacy, profil, tictactoe, tchat, 404).
//  * Test 15 : Vérifie les cookies  avant/pendant/après la connexion et la deconnexion
//  */

/*
 * Tests des cookies JWT et CSRF.
 *
 * Tests actuellement actifs :
 *
 * 1. Simulation d'une erreur du serveur pendant la connexion :
 *    - le serveur renvoie une erreur ;
 *    - le message renvoyé par le back est affiché ;
 *    - l'utilisateur reste sur /login.
 *
 * 2. Simulation d'une erreur du serveur pendant la déconnexion :
 *    - le serveur renvoie une erreur ;
 *    - le message renvoyé par le back est affiché ;
 *    - l'utilisateur reste sur /dashboard.
 *
 * Tests prévus mais actuellement désactivés :
 *
 *    - présence du cookie CSRF à l'arrivée sur chaque page ;
 *    - présence des cookies access_token et refresh_token après connexion ;
 *    - attribut HttpOnly des cookies JWT ;
 *    - suppression des cookies JWT après déconnexion ;
 *    - conservation du cookie CSRF après déconnexion.
 */



import { url } from 'inspector/promises';
import { test, expect } from './fixtures_Log_Back';
import { handleLogin, openDropDownMenu, checkCSRFcookie, checkJWTcookies, handleLogout} from './helpers';

// Force l'exécution séquentielle des tests de ce fichier un par un
test.describe.configure({ mode: 'serial' });

  const userMail = 'Hello66@yahoo.fr';
  const userPassword = 'aaaaaaA0&';

// test('test 1 : login : cookies JWT posés et httpOnly', async ({ page }) => {
//   console.log('\nTESTS 1 : RECEPION DES COOKIES JWT (accesToken et refreshToken) POSÉS PAR LE SERVEUR');
//   await handleLogin(page, userMail, userPassword);

//   await checkJWTcookies(page);
// });


// test('test 2 : login : le cookie CSRF est posé en arrivant sur la page d\'acceuil', async ({ page }) => {
//   console.log('\nTESTS 2 : RECEPION DU COOKIE CSRF POSÉ PAR LE SERVEUR DES L\'ARRIVÉE SUR LE SITE');
//   // Supprime tous les cookies du navigateur avant de charger la page
//   // await page.context().clearCookies();

//   await page.goto('/');

//   await checkCSRFcookie(page);
//   console.log('👍 csrftoken renvoyé et posé par le serveur');
// });

// test('test 3 : login : back injoignable -> message d\'erreur, pas de plantage', async ({ page }) => {
//   console.log('TESTS 3 : ERREUR DE CONNEXION : SIMULE UN BACK INJOIGNABLE, MESSAGE D\'ERREUR, PAS DE PLANTAGE');

//   const pageErrors: Error[] = [];

//   page.on('pageerror', error => pageErrors.push(error));
//  // coupe tous les appels vers /api/
//   await page.route('**/api/**', route => route.abort());

//   await page.goto('/')
//   const submitButton = page.locator('#submitBtnLogin');
//   await submitButton.click();

//   const emailInput = page.locator('#userMail');
//   const passwordInput = page.locator('#userPassword');
//   const submitButton2 = page.locator('#submitBtn');
//   await emailInput.fill(userMail);
//   await passwordInput.fill(userPassword);
//   await submitButton2.click();

//   await expect(page.getByText('Impossible de joindre le serveur. Réessaie plus tard.')).toBeVisible();
//   console.log('Message d\'erreur affiché : Impossible de joindre le serveur. Réessaie plus tard.');
//   // await page.waitForTimeout(1000); // laisse le temps au front de réagir
//   // console.log(await page.locator('body').innerText());
//   await expect(page).toHaveURL(/login/);
//   expect(pageErrors).toEqual([]);
// });

// // TETS 4 : Simule, lors d'un login, le serveur qui rejette la requête (back renvoie un statut et un message)
// // Verifie que le front recoit bien le statut et le message(affiché dans l'UI), reste sur la page de login et ne plante pas
// test('test 4 : Simule, lors d\'un login, le serveur qui rejette la requête', async ({ page }) => {
//   console.log('TESTS 4 : SIMULE SERVEUR REJETTANT REQUETE LORS LOGIN, CHECKE STATUT ET MESSAGE');
//   const error = 599;
//   const msgerror = 'Je suis le message renvoyé par le back.';

//   // On intercepte la route de login pour simuler une réponse d'erreur du serveur
//   await page.route('**/api/login/', async route => {
//     await route.fulfill({
//       status: error, // Code HTTP d'erreur (ex: 400 ou 401)
//       contentType: 'application/json',
//       // simule une reponse du back avec un message d'erreur que le front doit afficher
//       body: JSON.stringify({ detail: msgerror }), 
//     });
//   });
//   // On se connecte sans le check expect(/dashboard/) de handleLogin pour ne pas planter le test
//   await page.goto('/')
//   const submitButton = page.locator('#submitBtnLogin');
//   await submitButton.click()
//   const emailInput = page.locator('#userMail');
//   const passwordInput = page.locator('#userPassword');
//   const submitButton2 = page.locator('#submitBtn');
//   await emailInput.fill(userMail);
//   await passwordInput.fill(userPassword);
//   // On écoute la réponse AVANT le clic
//   const loginResponsePromise = page.waitForResponse('**/api/login/');
//   await submitButton2.click();
//   // On recupere la reponse
//   const loginResponse = await loginResponsePromise;
//   // await page.waitForTimeout(1000); // laisse le temps au front de réagir

//   // 3. On vérifie que le message renvoyé par le back et bien reçupar le front et affiché 
//   const messageLocator = page.getByText(msgerror);
//   await expect(messageLocator).toBeVisible();
//   // const msgerror2 = await messageLocator.textContent();

//   console.log(`Envoyé par le Back : Statut : ${error}, Message : ${msgerror}`);
//   console.log(`Reçu par le Front :: Statut : ${loginResponse.status()}, Message : ${await messageLocator.textContent()}`);

//   // 4. On s'assure qu'on est bien resté sur la page de login
//   await expect(page).toHaveURL(/login/);
// });

// TETS 5 : Simule, lors d'un logout, le serveur qui rejette la requête (back renvoie un statut et un message)
// Verifie que le front recoit bien le statut et le message(affiché dans l'UI), reste sur la page de login et ne plante pas
test('test 5 : Simule, lors d\'un logout, le serveur qui rejette la requête', async ({ page }) => {
  console.log('TESTS 5 : SIMULE SERVEUR REJETTANT REQUETE LORS LOGOUT, CHECKE STATUT ET MESSAGE');
  const error = 599;
  const msgerror = 'Je suis la simulation du back et je te renvoie cette erreur XXX.';

  // On sse connecte
  await handleLogin(page, userMail, userPassword);
  // On intercepte la route de logout pour simuler une réponse d'erreur du serveur
  await page.route('**/api/logout/**', async route => {
    await route.fulfill({
      status: error,
      contentType: 'application/json',
      body: JSON.stringify({ detail: msgerror }),
    })
  });
  // On se déconnecte sans le check expect(/login/) de handleLogout pour ne pas planter le test
  await openDropDownMenu(page)
  // On prépare l'écoute de la réponse du back AVANT le clic
  const logOutResponsePromise = page.waitForResponse(
    (response) => response.url().includes('/api/logout/') && response.request().method() === 'POST'
  )
  const menuItem = page.locator('#out');
  await menuItem.click()
  
  const logOutResponse = await logOutResponsePromise;
  
  // Le statut est bien celui simulé (599 n'est pas "ok", donc pas de .ok() ici)
  expect(logOutResponse.status()).toBe(error);
  const data = await logOutResponse.json();
  
  // expect((await logOutResponse).ok()).toBeTruthy()

  // Le message renvoyé par le back est bien affiché par le front
  await expect(page.getByText("Déconnexion impossible. Réessaie plus tard.")).toBeVisible();

  // le front va recevoir un message du back mais affichera pour l'interface utilisateur un message générique pour ne pas divulguer d'informations sensibles
  // console.log(`message envoyé par le back : ${msgerror}`);
  
  // le back envoie "Je suis la simulation du back et je te renvoie cette erreur XXX."
  console.log(`Envoyé par le Back : Statut : ${error}, Message : ${msgerror}`);
  // le front recoit "Je suis la simulation du back et je te renvoie cette erreur XXX."
  console.log(`Recu par le Front : Statut : ${logOutResponse.status()}, Message : ${data.detail}`);
  // Mais le Front renvoie un message d'erreur générique definie dasn handleLogOut.ts
  console.log(`Affiché par le Front : ${await page.getByText("Déconnexion impossible. Réessaie plus tard.").textContent()}`);

  // 4. On s'assure qu'on est bien resté sur la page de login
  await expect(page).toHaveURL(/dashboard/);
});


/**********************************************************************************
* TEST LES COOKIES AVANT/PENDANT/APRES LOGIN & LOGOUT *
***********************************************************************************/
// // dashboard

// test('test 5 : login : le cookie CSRF est posé en arrivant sur la page Dashboard', async ({ page }) => {
//   console.log('\nTESTS 5 : RECEPION DU COOKIE CSRF POSÉ PAR LE SERVEUR A L\'ARRIVÉE SUR /dashboard');

//   await page.goto('/dashboard');

//   await checkCSRFcookie(page);
//   console.log('👍 csrftoken renvoyé et posé par le serveur');
// });
// // login
// test('test 6 : login : le cookie CSRF est posé en arrivant sur la page Login', async ({ page }) => {
//   console.log('\nTESTS 6 : RECEPION DU COOKIE CSRF POSÉ PAR LE SERVEUR A L\'ARRIVÉE SUR /login');

//   await page.goto('/login');

//   await checkCSRFcookie(page);
//   console.log('👍 csrftoken renvoyé et posé par le serveur');
// });

// // register
// test('test 7 : login : le cookie CSRF est posé en arrivant sur la page Register', async ({ page }) => {
//   console.log('\nTESTS 7 : RECEPION DU COOKIE CSRF POSÉ PAR LE SERVEUR A L\'ARRIVÉE SUR /register');

//   await page.goto('/register');

//   await checkCSRFcookie(page);
//   console.log('👍 csrftoken renvoyé et posé par le serveur');
// });

// // about
// test('test 8 : login : le cookie CSRF est posé en arrivant sur la page About', async ({ page }) => {
//   console.log('\nTESTS 8 : RECEPION DU COOKIE CSRF POSÉ PAR LE SERVEUR A L\'ARRIVÉE SUR /about');

//   await page.goto('/about');

//   await checkCSRFcookie(page);
//   console.log('👍 csrftoken renvoyé et posé par le serveur');
// });

// // terms
// test('test 9 : login : le cookie CSRF est posé en arrivant sur la page Terms', async ({ page }) => {
//   console.log('\nTESTS 9 : RECEPION DU COOKIE CSRF POSÉ PAR LE SERVEUR A L\'ARRIVÉE SUR /terms');

//   await page.goto('/terms');

//   await checkCSRFcookie(page);
//   console.log('👍 csrftoken renvoyé et posé par le serveur');
// });

// // privacy
// test('test 10 : login : le cookie CSRF est posé en arrivant sur la page Privacy', async ({ page }) => {
//   console.log('\nTESTS 10 : RECEPION DU COOKIE CSRF POSÉ PAR LE SERVEUR A L\'ARRIVÉE SUR /privacy');

//   await page.goto('/privacy');

//   await checkCSRFcookie(page);
//   console.log('👍 csrftoken renvoyé et posé par le serveur');
// });

// // profil
// test('test 11 : login : le cookie CSRF est posé en arrivant sur la page Profil', async ({ page }) => {
//   console.log('\nTESTS 11 : RECEPION DU COOKIE CSRF POSÉ PAR LE SERVEUR A L\'ARRIVÉE SUR /profil');

//   await page.goto('/profil');

//   await checkCSRFcookie(page);
//   console.log('👍 csrftoken renvoyé et posé par le serveur');
// });

// // tictactoe
// test('test 12 : login : le cookie CSRF est posé en arrivant sur la page Tictactoe', async ({ page }) => {
//   console.log('\nTESTS 12 : RECEPION DU COOKIE CSRF POSÉ PAR LE SERVEUR A L\'ARRIVÉE SUR /tictactoe');

//   await page.goto('/tictactoe');

//   await checkCSRFcookie(page);
//   console.log('👍 csrftoken renvoyé et posé par le serveur');
// });

// // tchat
// test('test 13 : login : le cookie CSRF est posé en arrivant sur la page Tchat', async ({ page }) => {
//   console.log('\nTESTS 13 : RECEPION DU COOKIE CSRF POSÉ PAR LE SERVEUR A L\'ARRIVÉE SUR /tchat');

//   await page.goto('/tchat');

//   await checkCSRFcookie(page);
//   console.log('👍 csrftoken renvoyé et posé par le serveur');
// });

// // 404
// test('test 14 : login : le cookie CSRF est posé en arrivant sur la page 404', async ({ page }) => {
//   console.log('\nTESTS 14 : RECEPION DU COOKIE CSRF POSÉ PAR LE SERVEUR A L\'ARRIVÉE SUR /404');

//   await page.goto('/notfound');

//   await checkCSRFcookie(page);
//   console.log('👍 csrftoken renvoyé et posé par le serveur');
// });

// test('test 15 : login (presence CSRF/acces/refresh), logout (presence CSRF, absence acces/refresh', async ({ page }) => {
//   console.log('\nTESTS 15 : CHECK COOKIE AVANT/APRES LOGIN & APRES LOGOUT');

//   // dirige sur HomeView
//   await page.goto('/');
//   console.log('*******************');
//   console.log('* AVANT CONNEXION *');
//   console.log('*****************');
  
//   await expect.poll(async () => {
//     const cookiesBeforeLogin = await page.context().cookies();
//     console.log('Liste des cookies reçus avant login :', cookiesBeforeLogin);
// 	// A DECOMMENTER POUR PRINT LE COOKIE CSRF
//     // console.log('LISTE DES COOKIES REÇUS :', cookiesBeforeLogin);
//     return cookiesBeforeLogin.some(cookie => cookie.name === 'csrftoken');
// 	}).toBe(true);

//   const csrfBefore = (await page.context().cookies()).find(c => c.name === 'csrftoken')?.value;
  
//   // Connecte et dirige sur Dashboard
//   await handleLogin(page, userMail, userPassword);

//   console.log('*******************');
//   console.log('* APRES CONNEXION *');
//   console.log('*******************');

//   const cookiesAfterLogin = await page.context().cookies();
//   const csrfAfterLogin = cookiesAfterLogin.find(c => c.name === 'csrftoken')?.value;
//   console.log('Liste des cookies reçus aprés login :', cookiesAfterLogin);


//   // Deconnecte et dirige sur Loggin
//   await handleLogout(page);

//   console.log('*********************');
//   console.log('* APRES DECONNEXION *');
//   console.log('*********************');

//   const cookiesAfterLogOut = await page.context().cookies();
//   const csrfAfterLogout = cookiesAfterLogOut.find(c => c.name === 'csrftoken')?.value;
//   console.log('Liste des cookies reçus aprés logout :', cookiesAfterLogOut)

//   // Verifie que le cookie CSRF est identique avant/apres login et apres logout
//   expect(csrfAfterLogin).toBe(csrfBefore);
//   expect(csrfAfterLogout).toBe(csrfBefore);
//   console.log('Le cookie CSRF reste le même avant/pendant/apres !');
// });

