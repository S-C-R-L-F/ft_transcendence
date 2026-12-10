// Print backend responses in the terminal.
import { test, expect } from './fixtures_Log_Back';
import { handleLogin, gotoAndSettle, waitPageSettled } from './helpers'
import { type Route } from '@playwright/test';
const userMail = 'Hello66@yahoo.fr';
const userPassword = 'aaaaaaA0&';
const otherUserID = 1; 

const menuEntries = [
	{ id: '#tch',  path: '/chat' },
	{ id: '#tic',  path: '/tictactoe' },
	{ id: '#prof', path: '/profil' },
	{ id: '#sett', path: '/settings' },
];

// Press F5 after router navigation: the session AND profile are restored.
test('Test 1 : F5 après navigation dans le site (connecté)', async ({ page }) => {
	console.log('\x1b[36m Test 1 : F5 sur chaque page privée après navigation par le menu');
	test.setTimeout(90000);
	await handleLogin(page, userMail, userPassword); // Navigate to /dashboard through the router.
	await waitPageSettled(page);
	const avatar = page.locator('header img[alt="userAvatar"]');
	const avatarSrc = await avatar.getAttribute('src');

	// Press F5 just after login.
	await page.reload();
	await waitPageSettled(page);
	await expect(page).toHaveURL(/dashboard/);
	await expect(avatar).toHaveAttribute('src', avatarSrc!);

	// Navigate using the menu (without reloading), then press F5 on each page.
	for (const entry of menuEntries)
	{
		await page.locator('#menu').click();
		await page.locator(entry.id).click();
		await expect(page).toHaveURL(new RegExp(`${entry.path}$`));
		await waitPageSettled(page);   // Let the destination page finish loading before pressing F5.
		await page.reload();
		await waitPageSettled(page);
		await expect(page, `redirigé après F5 sur ${entry.path}`).toHaveURL(new RegExp(`${entry.path}$`));
		await expect.soft(avatar, `avatar changé après F5 sur ${entry.path}`).toHaveAttribute('src', avatarSrc!);
	}
});

// Lost session (cookies deleted): F5 returns to the home page, logged out.
test('Test 2 : F5 avec session expirée', async ({ page }) => {
	console.log('\x1b[36m Test 2 : cookies supprimés puis F5 → accueil, non connecté');
	await handleLogin(page, userMail, userPassword);
	await waitPageSettled(page);
	await gotoAndSettle(page, '/chat');
	await expect(page).toHaveURL(/chat/);

	await page.context().clearCookies(); // Simulate an expired session.
	await page.reload();
	await waitPageSettled(page);

	await expect(page).toHaveURL('/');
	await expect(page.locator('header img[alt="headerLogo"]')).toBeVisible();
	await expect(page.locator('#menu')).toHaveCount(0);
});

// Private pages without a session: redirected to the home page (router guard).
test('Test 3 : pages privées sans connexion', async ({ page }) => {
	console.log('\x1b[36m Test 3 : accès direct aux pages privées sans connexion → /');
	test.setTimeout(90000);
	for (const route of ['/dashboard', '/tictactoe', '/chat', '/profil', '/settings', `/users/${otherUserID}`])
	{
		await gotoAndSettle(page, route);
		await expect.soft(page, `${route} accessible sans connexion`).toHaveURL('/');
		await waitPageSettled(page);   // Let the home page (the redirect destination) finish loading.
	}
});

const publicRoutes = ['/', '/login', '/register', '/about', '/terms', '/privacy'];

const sessionFailures = [
	{ label: 'back injoignable', handler: (r: Route) => r.abort('failed'),
	  expected: 'Impossible de joindre le serveur. Réessaie plus tard.' },
	{ label: 'session en erreur (599 simulé)', handler: (r: Route) => r.fulfill({ status: 599, contentType: 'application/json', body: JSON.stringify({ detail: 'erreur simulée' }) }),
	  expected: 'Impossible de vérifier ta session pour le moment. Recharge la page dans un instant.' },
]

// Test 4: backend unavailable during load → message on the home page, site remains usable.
sessionFailures.forEach((failure, index) => {
	test(`Test 4.${index + 1} : ${failure.label} au chargement, message sur toutes les pages`, async ({ page }) => {
		console.log(`\x1b[36m Test 4.${index + 1} : ${failure.label} → message sur ${publicRoutes.join(', ')}`);
		test.setTimeout(90000);
		await page.route('**/api/auth/session/', failure.handler); // Installed BEFORE goto: intercepts startup.

		for (const route of publicRoutes)
		{
			await gotoAndSettle(page, route);
			const banner = page.getByTestId('session-error');
			await expect.soft(banner, `message absent sur ${route}`).toHaveText(failure.expected);
			await expect.soft(page.locator('header img[alt="headerLogo"]'), `logo absent sur ${route}`).toBeVisible();
		}
		console.log('\x1b[33m Message affiché :\x1b[0m', failure.expected);

		// The site remains usable: the home page still shows both buttons.
		await gotoAndSettle(page, '/');
		await expect(page.locator('#submitBtnLogin')).toBeVisible();
		await expect(page.locator('#submitBtnRegister')).toBeVisible();
	});
});

// Test 5: the Close button hides the message, and it does not return during navigation.
test('Test 5 : fermeture du message de session', async ({ page }) => {
	console.log('\x1b[36m Test 5 : bouton Fermer → message masqué, pas de retour en naviguant');
	await page.route('**/api/auth/session/', route => route.abort('failed'));
	await gotoAndSettle(page, '/about');

	const banner = page.getByTestId('session-error');
	await expect(banner).toBeVisible();
	await banner.getByRole('button', { name: 'Fermer' }).click();
	await expect(banner).toBeHidden();

	// Navigate using the footer (without reloading): the message does not reappear.
	await page.locator('#link-terms').click();
	await expect(page).toHaveURL(/terms/);
	await waitPageSettled(page);
	await expect(banner).toBeHidden();
});

// Test 6: no failure, no message.
test('Test 6 : pas de message de session quand tout va bien', async ({ page }) => {
	console.log('\x1b[36m Test 6 : aucun message de session sur les pages publiques (back OK)');
	test.setTimeout(90000);
	for (const route of publicRoutes)
	{
		await gotoAndSettle(page, route);
		await expect.soft(page.getByTestId('session-error'), `message affiché sur ${route}`).toHaveCount(0);
	}
});

// Test 7: press F5 on a private page while the backend is unreachable, then restore it.
test('Test 7 : F5 sur une page privée avec back injoignable', async ({ page }) => {
	console.log('\x1b[36m Test 7 : F5 sur /chat avec session injoignable → accueil + message, puis session retrouvée');
	await handleLogin(page, userMail, userPassword);
	await waitPageSettled(page);
	await gotoAndSettle(page, '/chat');
	await expect(page).toHaveURL(/chat/);

	await page.route('**/api/auth/session/', route => route.abort('failed'));
	await page.reload();
	await waitPageSettled(page);

	await expect(page).toHaveURL('/');
	await expect(page.getByTestId('session-error')).toHaveText('Impossible de joindre le serveur. Réessaie plus tard.');
	await expect(page.locator('header img[alt="headerLogo"]')).toBeVisible();

	// The backend is back: the session (cookie) has not been lost.
	await page.unroute('**/api/auth/session/');
	await gotoAndSettle(page, '/chat');
	await expect(page).toHaveURL(/chat/);
	await expect(page.locator('header img[alt="userAvatar"]')).toBeVisible();
});