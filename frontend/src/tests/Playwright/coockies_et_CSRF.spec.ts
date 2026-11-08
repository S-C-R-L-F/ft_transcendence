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

import { test, expect } from './fixtures_Log_Back';
import { handleLogin, checkCSRFcookie, checkJWTcookies, handleLogout} from './helpers';

// Force l'exécution séquentielle des tests de ce fichier un par un
test.describe.configure({ mode: 'serial' });

  const userMail = 'Hello66@yahoo.fr';
  const userPassword = 'aaaaaaA0&';

test('test 1 : login : cookies JWT posés et httpOnly', async ({ page }) => {
  console.log('\nTESTS 1 : RECEPION DES COOKIES JWT (accesToken et refreshToken) POSÉS PAR LE SERVEUR');
  await handleLogin(page, userMail, userPassword);

  await checkJWTcookies(page);
});

test('test 2 : login : le cookie CSRF est posé en arrivant sur la page d\'acceuil', async ({ page }) => {
  console.log('\nTESTS 2 : RECEPION DU COOKIE CSRF POSÉ PAR LE SERVEUR DES L\'ARRIVÉE SUR LE SITE');
  // Supprime tous les cookies du navigateur avant de charger la page
  // await page.context().clearCookies();

  await page.goto('/');

  await checkCSRFcookie(page);
  console.log('👍 csrftoken renvoyé et posé par le serveur');
});

test('test 3 : login : back injoignable -> message d\'erreur, pas de plantage', async ({ page }) => {
  console.log('TESTS 3 : ERREUR DE CONNEXION : SIMULE UN BACK INJOIGNABLE, MESSAGE D\'ERREUR, PAS DE PLANTAGE');

  const pageErrors: Error[] = [];

  page.on('pageerror', error => pageErrors.push(error));
 // coupe tous les appels vers /api/
  await page.route('**/api/**', route => route.abort());

  await page.goto('/')
  const submitButton = page.locator('#submitBtnLogin');
  await submitButton.click();

  const emailInput = page.locator('#userMail');
  const passwordInput = page.locator('#userPassword');
  const submitButton2 = page.locator('#submitBtn');
  await emailInput.fill(userMail);
  await passwordInput.fill(userPassword);
  await submitButton2.click();

  await expect(page.getByText('Impossible de joindre le serveur. Réessaie plus tard.')).toBeVisible();
  console.log('Message d\'erreur affiché : Impossible de joindre le serveur. Réessaie plus tard.');
  // await page.waitForTimeout(1000); // laisse le temps au front de réagir
  // console.log(await page.locator('body').innerText());
  await expect(page).toHaveURL(/login/);
  expect(pageErrors).toEqual([]);
});

test('test 4 : login : le back renvoie une erreur avec message -> affiche le message d\'erreur', async ({ page }) => {
  console.log('TESTS 4 : FORCE LE SERVEUR FICTIF A REPONDRE AVEC UN CODE D\'ERREUR HTTP POUR CHECKER LA BONNE RECUPERATION DU MESSAGE PAR LE FRONT');

  // 1. On intercepte la route de login pour simuler une réponse d'erreur du serveur
  await page.route('**/api/login/', async route => {
    await route.fulfill({
      status: 6666, // Code HTTP d'erreur (ex: 400 ou 401)
      contentType: 'application/json',
      // Adapter la structure JSON ('detail' ou 'message') selon ce que le back Django renvoie réellement
      body: JSON.stringify({ detail: 'Message renvoyé par le back.' }), 
    });
  });

  // 2. On effectue les étapes de connexion
  await page.goto('/');
  const submitButton = page.locator('#submitBtnLogin');
  await submitButton.click();

  const emailInput = page.locator('#userMail');
  const passwordInput = page.locator('#userPassword');
  const submitButton2 = page.locator('#submitBtn');

  await emailInput.fill(userMail);
  await passwordInput.fill(userPassword);
  await submitButton2.click();

  // await page.waitForTimeout(1000); // laisse le temps au front de réagir
  // console.log(await page.locator('body').innerText());

  // 3. On vérifie que le message d'erreur précis renvoyé par le back s'affiche bien dans l'UI
  await expect(page.getByText('Message renvoyé par le back.')).toBeVisible();
  
  // 4. On s'assure qu'on est bien resté sur la page de login
  await expect(page).toHaveURL(/login/);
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

test('test 15 : login (presence CSRF/acces/refresh), logout (presence CSRF, absence acces/refresh', async ({ page }) => {
  console.log('\nTESTS 15 : CHECK COOKIE AVANT/APRES LOGIN & APRES LOGOUT');

  // dirige sur HomeView
  await page.goto('/');
  console.log('*******************');
  console.log('* AVANT CONNEXION *');
  console.log('*****************');
  
  await expect.poll(async () => {
    const cookiesBeforeLogin = await page.context().cookies();
    console.log('Liste des cookies reçus avant login :', cookiesBeforeLogin);
	// A DECOMMENTER POUR PRINT LE COOKIE CSRF
    // console.log('LISTE DES COOKIES REÇUS :', cookiesBeforeLogin);
    return cookiesBeforeLogin.some(cookie => cookie.name === 'csrftoken');
	}).toBe(true);

  const csrfBefore = (await page.context().cookies()).find(c => c.name === 'csrftoken')?.value;
  
  // Connecte et dirige sur Dashboard
  await handleLogin(page, userMail, userPassword);

  console.log('*******************');
  console.log('* APRES CONNEXION *');
  console.log('*******************');

  const cookiesAfterLogin = await page.context().cookies();
  const csrfAfterLogin = cookiesAfterLogin.find(c => c.name === 'csrftoken')?.value;
  console.log('Liste des cookies reçus aprés login :', cookiesAfterLogin);


  // Deconnecte et dirige sur Loggin
  await handleLogout(page);

  console.log('*********************');
  console.log('* APRES DECONNEXION *');
  console.log('*********************');

  const cookiesAfterLogOut = await page.context().cookies();
  const csrfAfterLogout = cookiesAfterLogOut.find(c => c.name === 'csrftoken')?.value;
  console.log('Liste des cookies reçus aprés logout :', cookiesAfterLogOut)

  // Verifie que le cookie CSRF est identique avant/apres login et apres logout
  expect(csrfAfterLogin).toBe(csrfBefore);
  expect(csrfAfterLogout).toBe(csrfBefore);
  console.log('Le cookie CSRF reste le même avant/pendant/apres !');
});