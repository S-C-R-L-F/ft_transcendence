/*
Tests de la déconnexion (handleLogOut.ts + sendLogOutToBack.ts + DropDownMenu.vue)
  - cookies : access_token et refresh_token supprimés, csrftoken conservé
  - refresh token : refusé après la déconnexion (blacklist), et refusé s'il est invalide
  - menu burger depuis chaque page :
      réussite                        → /login, plus de menu, session terminée côté back
      back qui refuse (599 simulé)    → message, reste sur la page, toujours connecté
      serveur injoignable (simulé)    → message réseau, reste sur la page, toujours connecté
*/
import { test, expect } from './fixtures_Log_Back';
import { type Page } from '@playwright/test'
import { handleLogin, handleLogout, openDropDownMenu } from './helpers'

const userMail = 'Hello66@yahoo.fr';
const userPassword = 'aaaaaaA0&';
const otherUserID = 1; // ID d'un utilisateur existant (page publique de profil)

// Pages où le menu burger est affiché quand on est connecté
const pages = [
	'/dashboard', '/tictactoe', '/chat', '/terms', '/privacy', '/about', '/profil',
	`/users/${otherUserID}`, '/settings',
];

// Rejoue /api/token/refresh/ avec les cookies actuels du navigateur
// (page.request n'apparaît pas dans les événements de la page : la fixture ne voit pas ce 401)
async function callRefresh(page: Page)
{
	await page.request.get('/api/csrf/');
	const csrfToken = (await page.context().cookies()).find(cookie => cookie.name === 'csrftoken')?.value ?? '';
	return page.request.post('/api/token/refresh/', {
		headers: { 'X-CSRFToken': csrfToken, Referer: 'https://localhost:8443/' },
	});
}

test('Test 1 : la déconnexion supprime access/refresh et garde le CSRF', async ({ page }) => {
	console.log('\x1b[36m Test 1 : après la déconnexion, access_token et refresh_token supprimés, csrftoken présent');
	const cookieOf = async (name: string) => (await page.context().cookies()).find(cookie => cookie.name === name);

	await handleLogin(page, userMail, userPassword);
	console.log('\x1b[36m APRES LOGIN - cookies :', (await page.context().cookies()).map(cookie => cookie.name));
	expect(await cookieOf('access_token')).toBeDefined();
	expect(await cookieOf('refresh_token')).toBeDefined();
	expect(await cookieOf('csrftoken')).toBeDefined();

	await handleLogout(page);

	console.log('\x1b[36m APRES LOGOUT - cookies :', (await page.context().cookies()).map(cookie => cookie.name));
	expect(await cookieOf('access_token')).toBeUndefined();
	expect(await cookieOf('refresh_token')).toBeUndefined();
	expect((await cookieOf('csrftoken'))?.value).toBeTruthy(); // présent et non vide
});

test('Test 2 : le refresh token est blacklisté après la déconnexion', async ({ page }) => {
	console.log('\x1b[36m Test 2 : un refresh token volé avant la déconnexion est refusé après');
	await handleLogin(page, userMail, userPassword);

	// copie du refresh token (Playwright lit aussi les cookies httpOnly)
	const oldRefreshCookie = (await page.context().cookies()).find(cookie => cookie.name === 'refresh_token');
	expect(oldRefreshCookie).toBeDefined();

	const logOutResponsePromise = page.waitForResponse('**/api/logout/**');
	await handleLogout(page);
	expect((await logOutResponsePromise).ok()).toBe(true);

	// on remet le vieux refresh token dans le navigateur et on rejoue le refresh
	await page.context().addCookies([oldRefreshCookie!]);
	const refreshResponse = await callRefresh(page);
	console.log('\x1b[36m status :', refreshResponse.status(), '(attendu 401) | body :', await refreshResponse.text());
	expect(refreshResponse.status()).toBe(401);
});

test('Test 3 : un refresh token invalide est refusé alors que l\'utilisateur est connecté', async ({ page }) => {
	console.log('\x1b[36m Test 3 : un faux refresh token est refusé');
	await handleLogin(page, userMail, userPassword);

	const refreshCookie = (await page.context().cookies()).find(cookie => cookie.name === 'refresh_token');
	expect(refreshCookie).toBeDefined();
	// même nom, domaine et path : le navigateur remplace l'ancien cookie
	await page.context().addCookies([{ ...refreshCookie!, value: 'faux.token.invalide' }]);

	const refreshResponse = await callRefresh(page);
	console.log('\x1b[36m status :', refreshResponse.status(), '(attendu 401) | body :', await refreshResponse.text());
	expect(refreshResponse.status()).toBe(401);
});

// Test 4 : déconnexion réussie via le menu, depuis chaque page
for (const route of pages)
{
	test(`Test 4 : déconnexion réussie via le menu depuis ${route}`, async ({ page }) => {
		console.log(`\x1b[36m Test 4 : déconnexion depuis ${route} → /login, plus de menu, session terminée`);
		await handleLogin(page, userMail, userPassword);
		await page.goto(route);
		await expect(page).toHaveURL(route); // la route existe : pas de redirection vers la 404
		await openDropDownMenu(page);

		// On prépare l'écoute de la réponse du back AVANT le clic
		const logOutResponse = page.waitForResponse(
			response => response.url().includes('/api/logout/') && response.request().method() === 'POST'
		);
		await page.locator('#out').click();

		expect((await logOutResponse).ok(), 'le back a refusé la déconnexion').toBeTruthy();
		await expect(page).toHaveURL(/login/);
		// Le store est à l'état déconnecté : plus de menu burger, retour du logo
		await expect(page.getByRole('button', { name: 'Menu burger' })).toHaveCount(0);
		await expect(page.locator('header img[alt="headerLogo"]')).toBeVisible();

		// La session est vraiment terminée côté back
		await page.goto('/dashboard');
		await expect(page).not.toHaveURL(/dashboard/);
	});
}

// Test 5 : le back refuse la déconnexion (599 simulé), depuis chaque page
const backMessage = 'Message interne du back à ne pas afficher';

for (const route of pages)
{
	test(`Test 5 : déconnexion refusée par le back (599) depuis ${route}`, async ({ page }) => {
		console.log(`\x1b[36m Test 5 : déconnexion refusée par le back depuis ${route} → message générique + reste sur ${route}`);
		console.log(`simulation d'une erreur 599`);
		await handleLogin(page, userMail, userPassword);
		await page.route('**/api/logout/', apiRoute =>
			apiRoute.fulfill({ status: 599, json: { detail: backMessage } })
		);

		await page.goto(route);
		await openDropDownMenu(page);
		await page.locator('#out').click();

		const alert = page.getByRole('alert');
		await expect(alert).toContainText('Déconnexion impossible. Réessaie plus tard.');
		console.log(`\x1b[33m Envoyé par le back :\x1b[0m ${backMessage}`);
		console.log('\x1b[33m Affiché par le front :\x1b[0m', (await alert.textContent())?.trim());

		// Le message du back n'est jamais montré à l'utilisateur (message générique de handleLogOut.ts)
		await expect(page.getByText(backMessage)).toHaveCount(0);
		await expect(page).toHaveURL(route);
		// Toujours connecté
		await expect(page.locator('header img[alt="userAvatar"]')).toBeVisible();
	});
}

// Test 6 : serveur injoignable (réseau coupé simulé), depuis chaque page
for (const route of pages)
{
	test(`Test 6 : déconnexion avec serveur injoignable depuis ${route}`, async ({ page }) => {
		console.log(`\x1b[36m Test 6 : serveur injoignable depuis ${route} → message réseau + reste sur ${route}`);
		console.log(`simulation d'une coupure réseau`);
		await handleLogin(page, userMail, userPassword);
		await page.route('**/api/logout/', apiRoute => apiRoute.abort()); // fetch lève une TypeError

		await page.goto(route);
		await openDropDownMenu(page);
		await page.locator('#out').click();

		const alert = page.getByRole('alert');
		await expect(alert).toContainText('Impossible de joindre le serveur. Réessaie plus tard.');
		console.log('\x1b[33m Message affiché :\x1b[0m', (await alert.textContent())?.trim());
		await expect(page).toHaveURL(route);
		await expect(page.locator('header img[alt="userAvatar"]')).toBeVisible();
	});
}