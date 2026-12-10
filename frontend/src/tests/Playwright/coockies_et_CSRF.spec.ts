// /*
//  * JWT and CSRF cookie tests:
//  * 
//  * Test 1: Verify that the server sets the JWT cookies (access_token and refresh_token) after a successful login
//  *         and that they are httpOnly.
//  * Test 2: Verify that the server sets the CSRF cookie as soon as the login page is opened (without waiting for login).
//  * Test 3: Simulate an unreachable backend and verify that the frontend displays an appropriate error without crashing.
//  * Test 4: Simulate a backend error response with a message and verify that the frontend displays that message.
//  * Tests 5–14: Verify that the server sets the CSRF cookie as soon as each site page is opened
//  *             (dashboard, login, register, about, terms, privacy, profile, tictactoe, chat, 404).
//  * Test 15: Verify cookies before, during, and after login and logout.
//  */

/*
 * JWT and CSRF cookie tests.
 *
 * Currently active tests:
 *
 * 1. Simulate a server error during login:
 *    - the server returns an error;
 *    - the backend message is displayed;
 *    - the user stays on /login.
 *
 * 2. Simulate a server error during logout:
 *    - the server returns an error;
 *    - the backend message is displayed;
 *    - the user stays on /dashboard.
 *
 * Planned tests that are currently disabled:
 *
 *    - presence of the CSRF cookie when each page is opened;
 *    - presence of access_token and refresh_token cookies after login;
 *    - HttpOnly attribute on JWT cookies;
 *    - removal of JWT cookies after logout;
 *    - preservation of the CSRF cookie after logout.
 */


import { test, expect } from './fixtures_Log_Back';
import { handleLogin, checkCSRFcookie, checkJWTcookies, handleLogout } from './helpers';

const userMail = 'Hello66@yahoo.fr';
const userPassword = 'aaaaaaA0&';
const otherUserID = 1; // User ID for the public profile page test.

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
			await page.context().clearCookies(); // Start without any cookies.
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

	// BEFORE LOGIN: the CSRF cookie is set; there are no JWT cookies.
	await page.goto('/');
	await expect.poll(async () => (await cookieNames()).includes('csrftoken')).toBe(true);
	const csrfBefore = await csrfOf(page);
	const namesBefore = await cookieNames();
	console.log('\x1b[36m AVANT CONNEXION :', namesBefore);
	expect(namesBefore).not.toContain('access_token');
	expect(namesBefore).not.toContain('refresh_token');

	// AFTER LOGIN: CSRF + access_token + refresh_token; CSRF is unchanged.
	await handleLogin(page, userMail, userPassword);
	const namesAfterLogin = await cookieNames();
	console.log('\x1b[36m APRES CONNEXION :', namesAfterLogin);
	expect(namesAfterLogin).toContain('csrftoken');
	expect(namesAfterLogin).toContain('access_token');
	expect(namesAfterLogin).toContain('refresh_token');
	expect(await csrfOf(page), 'CSRF changé par la connexion').toBe(csrfBefore);

	// AFTER LOGOUT: CSRF is preserved and unchanged; JWT cookies are removed.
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
	await page.route('**/api/**', route => route.abort()); // Including /api/csrf/ and /api/auth/session/.

	await page.goto('/');
	// The session banner (App.vue) notifies the user as soon as they arrive.
	const banner = page.getByTestId('session-error');
	await expect(banner).toBeVisible();
	console.log('\x1b[33m Bandeau de session :\x1b[0m', (await banner.textContent())?.trim());

	await page.locator('#submitBtnLogin').click();
	await page.locator('#userMail').fill(userMail);
	await page.locator('#userPassword').fill(userPassword);
	await page.locator('#submitBtn').click();

	// Form message (alert-danger): distinct from the banner (alert-warning).
	const formAlert = page.locator('.alert.alert-danger');
	await expect(formAlert).toHaveText('Impossible de joindre le serveur. Réessaie plus tard.');
	console.log('\x1b[33m Message du formulaire :\x1b[0m', (await formAlert.textContent())?.trim());

	await expect(page).toHaveURL(/login/);
	await expect(page.locator('#submitBtn')).toBeEnabled();
	expect(pageErrors, 'exceptions non rattrapées dans le front').toEqual([]);
});

