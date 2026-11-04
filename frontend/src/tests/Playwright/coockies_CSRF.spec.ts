/*
 * Tests des cookies JWT et CSRF :
 * 
 * - Test 1 : Vérifie que les cookies JWT (access_token et refresh_token) sont bien posés 
 *            par le serveur après une connexion réussie et qu'ils sont httpOnly.
 * Test 2 : Vérifie que le cookie CSRF est bien posé par le serveur dès l'arrivée sur la page de login(sans attendre la connexion)
 * Test 3 : Simule un back injoignable et vérifie que le front affiche un message d'erreur approprié sans planter.
 * Test 4 : Simule une réponse d'erreur du back avec un message d'erreur et vérifie que le front affiche ce message.
 * 
 * A FAIRE
 * Test  apres deconnection  : vérifie que les cookies JWT sont bien supprimés du navigateur
 */


import { test, expect } from './fixtures_Log_Back';
import { handleLogin } from './connect_Helpers';

  const userName = 'hello00';
  const userMail = 'hello000@hello.fr';
  const userPassword = 'aaaaaaA0&';

test('login : cookies JWT posés et httpOnly', async ({ page }) => {
  console.log('\nTESTS 1 : RECEPION DES COOKIES JWT (accesToken et refreshToken) POSÉS PAR LE SERVEUR');
  await handleLogin(page, userName, userPassword);
  await expect(page).toHaveURL(/dashboard/);

  const cookies = await page.context().cookies();
  const accessCookie = cookies.find(cookie => cookie.name === 'access_token');
  const refreshCookie = cookies.find(cookie => cookie.name === 'refresh_token');

  // console.log('LISTE DES COOKIES REÇUS :', cookies);

  // s'assure que le serveur a bien renvoyé et posé
  //  - l' access_token
  expect(accessCookie).toBeDefined();
  console.log('access_token renvoyé et posé par le serveur :', accessCookie);
  //  - le refresh_token
  expect(refreshCookie).toBeDefined();
  console.log('refresh_token renvoyé et posé par le serveur :', refreshCookie);

  // vérifie l'option de sécurité HttpOnly sur les cookies
  // ? = retourna  undefined si cookie pas trouvé (evite plantage)
  expect(accessCookie?.httpOnly).toBe(true);
  console.log('access_token httpOnly :', accessCookie?.httpOnly);
  expect(refreshCookie?.httpOnly).toBe(true);
  console.log('refresh_token httpOnly :', refreshCookie?.httpOnly);
  console.log('\n');
});

test('login : le cookie CSRF est posé en arrivant sur la page', async ({ page }) => {
  console.log('\nTESTS 2 : RECEPION DU COOKIE CSRF POSÉ PAR LE SERVEUR DES L\'ARRIVÉE SUR LA PAGE LOGIN');
  await page.goto('/');
  await page.getByRole('button', { name: 'Se connecter' }).click();

  // poll teste en boucle pendant 5s(par defaut) la fonction async pour vérifier si le cookie CSRF est bien posé par le serveur
  // laisse le temps au code d'^etre lu et a l'API de renvoyer le cookie CSRF
  await expect.poll(async () => {
    const cookies = await page.context().cookies();
    console.log('LISTE DES COOKIES REÇUS :', cookies);
    return cookies.some(cookie => cookie.name === 'csrftoken');
    console.log('csrftoken renvoyé et posé par le serveur :', cookies.find(cookie => cookie.name === 'csrftoken'));
  }).toBe(true);
});

test('login : back injoignable -> message d\'erreur, pas de plantage', async ({ page }) => {
  console.log('TESTS 3 : ERREUR DE CONNEXION : SIMULE UN BACK INJOIGNABLE, MESSAGE D\'ERREUR, PAS DE PLANTAGE');

  const pageErrors: Error[] = [];

  page.on('pageerror', error => pageErrors.push(error));
 // coupe tous les appels vers /api/
  await page.route('**/api/**', route => route.abort());

  await page.goto('/')
  await page.getByRole('button', { name: 'Se connecter' }).click()
  const usernameInput = page.getByRole('textbox', { name: 'nom d\'utilisateur' });
  await usernameInput.click();
  await usernameInput.fill(userName);
  // const userMailInput = page.getByRole('textbox', { name: 'e-mail' });
  // await userMailInput.click();
  // await userMailInput.fill(userMail);
  const userPasswordInput = page.getByRole('textbox', { name: 'Mot de passe' });
  await userPasswordInput.click();
  await userPasswordInput.fill(userPassword);
  await page.getByRole('button', { name: 'Envoyer' }).click()

  await expect(page.getByText('Impossible de joindre le serveur. Réessaie plus tard.')).toBeVisible();
  console.log('Message d\'erreur affiché : Impossible de joindre le serveur. Réessaie plus tard.');
  await expect(page).toHaveURL(/login/);
  expect(pageErrors).toEqual([]);
});

test('login : le back renvoie une erreur avec message -> affiche le message d\'erreur', async ({ page }) => {
  console.log('TESTS 4 : FORCE LE SERVEUR FICTIF A REPONDRE AVEC UN CODE D\'ERREUR HTTP POUR CHECKER LA BONNE RECUPERATION DU MESSAGE PAR LE FRONT');

  // 1. On intercepte la route de login pour simuler une réponse d'erreur du serveur
  await page.route('**/api/login/', async route => {
    await route.fulfill({
      status: 6666, // Code HTTP d'erreur (ex: 400 ou 401)
      contentType: 'application/json',
      // Adapte la structure JSON ('detail' ou 'message') selon ce que ton back Django renvoie réellement
      body: JSON.stringify({ detail: 'Une erreur technique est survenue. Réessaie plus tard.' }), 
    });
  });

  // 2. On effectue les étapes de connexion
  await page.goto('/');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  const usernameInput = page.getByRole('textbox', { name: 'nom d\'utilisateur' });
  await usernameInput.click();
  await usernameInput.fill(userName);
  // const userMailInput = page.getByRole('textbox', { name: 'e-mail' });
  // await userMailInput.click();
  // await userMailInput.fill(userMail);
  const userPasswordInput = page.getByRole('textbox', { name: 'Mot de passe' });
  await userPasswordInput.click();
  await userPasswordInput.fill(userPassword);
  await page.getByRole('button', { name: 'Envoyer' }).click()

  // 3. On vérifie que le message d'erreur précis renvoyé par le back s'affiche bien dans l'UI
  await expect(page.getByText('Identifiants incorrects ou compte inactif.')).toBeVisible();
  
  // 4. On s'assure qu'on est bien resté sur la page de login
  await expect(page).toHaveURL(/login/);
});