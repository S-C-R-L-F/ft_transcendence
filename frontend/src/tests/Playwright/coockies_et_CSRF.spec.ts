// /*
//  * Tests des cookies JWT et CSRF :
//  * 
//  * Test 1 : Vérifie que les cookies JWT (access_token et refresh_token) sont bien posés 
//  *            par le serveur après une connexion réussie et qu'ils sont httpOnly.
//  * Test 2 : Vérifie que le cookie CSRF est bien posé par le serveur dès l'arrivée sur la page de login(sans attendre la connexion)
//  * Test 3 : Simule un back injoignable et vérifie que le front affiche un message d'erreur approprié sans planter.
//  * Test 4 : Simule une réponse d'erreur du back avec un message d'erreur et vérifie que le front affiche ce message.
//  * Test 5 à 14 : Vérifie que le cookie CSRF est bien posé par le serveur dès l'arrivée sur différentes pages du site 
//            (dashboard, login, register, about, terms, privacy, profil, tictactoe, chat, 404).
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


import { test, expect } from './fixtures_Log_Back';
import { handleLogin, checkCSRFcookie, checkJWTcookies, handleLogout } from './helpers';

const userMail = 'Hello66@yahoo.fr';
const userPassword = 'aaaaaaA0&';
const otherUserID = 1; // ID d'utilisateur pour le test de la page publicprofil

const publicRoutes = ['/', '/login', '/register', '/about', '/terms', '/privacy', '/page-inconnue'];
const privateRoutes = ['/dashboard', '/tictactoe', '/chat', '/profil', '/settings', `/users/${otherUserID}`];


const csrfOf = async (page: import('@playwright/test').Page) =>
	(await page.context().cookies()).find(cookie => cookie.name === 'csrftoken')?.value;


test('test 1 : login : cookies JWT posés et httpOnly', async ({ page }) => {
  console.log('\x1b[36m TESTS 1 : RECEPION DES COOKIES JWT (accesToken et refreshToken) POSÉS PAR LE SERVEUR');
  await handleLogin(page, userMail, userPassword);

  await checkJWTcookies(page);
  console.log('\x1b[36m 👍 csrftoken accces/refresh token renvoyé et posé par le serveur');
});


test('Test 2 : le cookie CSRF est posé dès l\'arrivée sur chaque page publique', async ({ page }) => {
	console.log(`\x1b[36m Test 2 : cookie CSRF posé à l'arrivée sans cookie sur ${publicRoutes.join(', ')}`);
	for (const route of publicRoutes)
	{
		console.log(`\x1b[36m Test 2.1 : cookie CSRF posé à l'arrivée sur ${route}`);
		await test.step(`CSRF à l'arrivée sur ${route}`, async () => {
			await page.context().clearCookies(); // arrivée sans aucun cookie
			await page.goto(route, { waitUntil: 'networkidle' });
			await checkCSRFcookie(page);
			await page.waitForLoadState('networkidle');
		});
	}
});

test('Test 3 : pages privées sans connexion : redirection vers l\'accueil, cookie CSRF posé', async ({ page }) => {
	console.log(`\x1b[36m Test 3 : ${privateRoutes.join(', ')} sans connexion → /, cookie CSRF posé`);
	for (const route of privateRoutes)
	{
		await test.step(`${route} sans connexion`, async () => {
			await page.context().clearCookies();
			await page.goto(route, { waitUntil: 'networkidle' });
			await expect(page).toHaveURL('/');
			await checkCSRFcookie(page);
			await page.waitForLoadState('networkidle');
		});
	}
});

test('Test 4 : cookies avant connexion, après connexion et après déconnexion', async ({ page }) => {
	console.log('\x1b[36m Test 4 : avant login : CSRF seul ; après login : CSRF + access + refresh ; après logout : CSRF seul, inchangé');
	const cookieNames = async () => (await page.context().cookies()).map(cookie => cookie.name);

	// AVANT CONNEXION : le CSRF est posé, pas de cookie JWT
	await page.goto('/');
	await expect.poll(async () => (await cookieNames()).includes('csrftoken')).toBe(true);
	const csrfBefore = await csrfOf(page);
	const namesBefore = await cookieNames();
	console.log('\x1b[36m AVANT CONNEXION :', namesBefore);
	expect(namesBefore).not.toContain('access_token');
	expect(namesBefore).not.toContain('refresh_token');

	// APRES CONNEXION : CSRF + access_token + refresh_token, CSRF inchangé
	await handleLogin(page, userMail, userPassword);
	const namesAfterLogin = await cookieNames();
	console.log('\x1b[36m APRES CONNEXION :', namesAfterLogin);
	expect(namesAfterLogin).toContain('csrftoken');
	expect(namesAfterLogin).toContain('access_token');
	expect(namesAfterLogin).toContain('refresh_token');
	expect(await csrfOf(page), 'CSRF changé par la connexion').toBe(csrfBefore);

	// APRES DECONNEXION : CSRF conservé et inchangé, JWT supprimés
	await handleLogout(page);
	const namesAfterLogout = await cookieNames();
	console.log('\x1b[36m APRES DECONNEXION :', namesAfterLogout);
	expect(namesAfterLogout).toContain('csrftoken');
	expect(namesAfterLogout).not.toContain('access_token');
	expect(namesAfterLogout).not.toContain('refresh_token');
	expect(await csrfOf(page), 'CSRF changé par la déconnexion').toBe(csrfBefore);
});

test('Test 5 : back totalement injoignable : bandeau de session, message au login, pas de plantage', async ({ page }) => {
	console.log('\x1b[36m Test 5 : tous les appels /api/ coupés → bandeau sur l\'accueil, message sur /login, aucune exception');
	console.log('simulation d\'une coupure réseau');
	const pageErrors: Error[] = [];
	page.on('pageerror', error => pageErrors.push(error));
	await page.route('**/api/**', route => route.abort()); // y compris /api/csrf/ et /api/auth/session/

	await page.goto('/');
	// Le bandeau de session (App.vue) prévient dès l'arrivée
	const banner = page.getByTestId('session-error');
	await expect(banner).toBeVisible();
	console.log('\x1b[33m Bandeau de session :\x1b[0m', (await banner.textContent())?.trim());

	await page.locator('#submitBtnLogin').click();
	await page.locator('#userMail').fill(userMail);
	await page.locator('#userPassword').fill(userPassword);
	await page.locator('#submitBtn').click();

	// Message du formulaire (alert-danger) : distinct du bandeau (alert-warning)
	const formAlert = page.locator('.alert.alert-danger');
	await expect(formAlert).toHaveText('Impossible de joindre le serveur. Réessaie plus tard.');
	console.log('\x1b[33m Message du formulaire :\x1b[0m', (await formAlert.textContent())?.trim());

	await expect(page).toHaveURL(/login/);
	await expect(page.locator('#submitBtn')).toBeEnabled();
	expect(pageErrors, 'exceptions non rattrapées dans le front').toEqual([]);
});

