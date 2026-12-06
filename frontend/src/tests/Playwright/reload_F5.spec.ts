//print les retour du backend dans le terminal
import { test, expect } from './fixtures_Log_Back';
import { handleLogin, gotoAndSettle, waitPageSettled } from './helpers'
import type { Page } from '@playwright/test';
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

// F5 après une navigation du routeur : la session ET le profil sont restaurés
test('Test 1 : F5 après navigation dans le site (connecté)', async ({ page }) => {
	console.log('\x1b[36m Test 1 : F5 sur chaque page privée après navigation par le menu');
	test.setTimeout(90000);
	await handleLogin(page, userMail, userPassword); // arrive sur /dashboard par le routeur
	await waitPageSettled(page);
	const avatar = page.locator('header img[alt="userAvatar"]');
	const avatarSrc = await avatar.getAttribute('src');

	// F5 juste après le login
	await page.reload();
	await waitPageSettled(page);
	await expect(page).toHaveURL(/dashboard/);
	await expect(avatar).toHaveAttribute('src', avatarSrc!);

	// Navigation par le menu (sans rechargement), puis F5 sur chaque page
	for (const entry of menuEntries)
	{
		await page.locator('#menu').click();
		await page.locator(entry.id).click();
		await expect(page).toHaveURL(new RegExp(`${entry.path}$`));
		await waitPageSettled(page);   // la page d'arrivée finit de charger avant le F5
		await page.reload();
		await waitPageSettled(page);
		await expect(page, `redirigé après F5 sur ${entry.path}`).toHaveURL(new RegExp(`${entry.path}$`));
		await expect.soft(avatar, `avatar changé après F5 sur ${entry.path}`).toHaveAttribute('src', avatarSrc!);
	}
});

// Session perdue (cookies supprimés) : F5 renvoie à l'accueil, non connecté
test('Test 2 : F5 avec session expirée', async ({ page }) => {
	console.log('\x1b[36m Test 2 : cookies supprimés puis F5 → accueil, non connecté');
	await handleLogin(page, userMail, userPassword);
	await waitPageSettled(page);
	await gotoAndSettle(page, '/chat');
	await expect(page).toHaveURL(/chat/);

	await page.context().clearCookies(); // simule une session expirée
	await page.reload();
	await waitPageSettled(page);

	await expect(page).toHaveURL('/');
	await expect(page.locator('header img[alt="headerLogo"]')).toBeVisible();
	await expect(page.locator('#menu')).toHaveCount(0);
});

// Pages privées sans connexion : renvoyées vers l'accueil (guard du routeur)
test('Test 3 : pages privées sans connexion', async ({ page }) => {
	console.log('\x1b[36m Test 3 : accès direct aux pages privées sans connexion → /');
	test.setTimeout(90000);
	for (const route of ['/dashboard', '/tictactoe', '/chat', '/profil', '/settings', `/users/${otherUserID}`])
	{
		await gotoAndSettle(page, route);
		await expect.soft(page, `${route} accessible sans connexion`).toHaveURL('/');
		await waitPageSettled(page);   // l'accueil (arrivée de la redirection) finit de charger
	}
});

const publicRoutes = ['/', '/login', '/register', '/about', '/terms', '/privacy'];

const sessionFailures = [
	{ label: 'back injoignable', handler: (r: Route) => r.abort('failed'),
	  expected: 'Impossible de joindre le serveur. Réessaie plus tard.' },
	{ label: 'session en erreur (599 simulé)', handler: (r: Route) => r.fulfill({ status: 599, contentType: 'application/json', body: JSON.stringify({ detail: 'erreur simulée' }) }),
	  expected: 'Impossible de vérifier ta session pour le moment. Recharge la page dans un instant.' },
]

// Test 4 : back en panne au chargement → message sur l'accueil, le site reste utilisable
sessionFailures.forEach((failure, index) => {
	test(`Test 4.${index + 1} : ${failure.label} au chargement, message sur toutes les pages`, async ({ page }) => {
		console.log(`\x1b[36m Test 4.${index + 1} : ${failure.label} → message sur ${publicRoutes.join(', ')}`);
		test.setTimeout(90000);
		await page.route('**/api/auth/session/', failure.handler); // installé AVANT goto : intercepte le démarrage

		for (const route of publicRoutes)
		{
			await gotoAndSettle(page, route);
			const banner = page.getByTestId('session-error');
			await expect.soft(banner, `message absent sur ${route}`).toHaveText(failure.expected);
			await expect.soft(page.locator('header img[alt="headerLogo"]'), `logo absent sur ${route}`).toBeVisible();
		}
		console.log('\x1b[33m Message affiché :\x1b[0m', failure.expected);

		// Le site reste utilisable : l'accueil propose toujours les deux boutons
		await gotoAndSettle(page, '/');
		await expect(page.locator('#submitBtnLogin')).toBeVisible();
		await expect(page.locator('#submitBtnRegister')).toBeVisible();
	});
});

// Test 5 : le bouton Fermer masque le message, et il ne revient pas pendant la navigation
test('Test 5 : fermeture du message de session', async ({ page }) => {
	console.log('\x1b[36m Test 5 : bouton Fermer → message masqué, pas de retour en naviguant');
	await page.route('**/api/auth/session/', route => route.abort('failed'));
	await gotoAndSettle(page, '/about');

	const banner = page.getByTestId('session-error');
	await expect(banner).toBeVisible();
	await banner.getByRole('button', { name: 'Fermer' }).click();
	await expect(banner).toBeHidden();

	// Navigation par le footer (sans rechargement) : le message ne réapparaît pas
	await page.locator('#link-terms').click();
	await expect(page).toHaveURL(/terms/);
	await waitPageSettled(page);
	await expect(banner).toBeHidden();
});

// Test 6 : sans panne, aucun message
test('Test 6 : pas de message de session quand tout va bien', async ({ page }) => {
	console.log('\x1b[36m Test 6 : aucun message de session sur les pages publiques (back OK)');
	test.setTimeout(90000);
	for (const route of publicRoutes)
	{
		await gotoAndSettle(page, route);
		await expect.soft(page.getByTestId('session-error'), `message affiché sur ${route}`).toHaveCount(0);
	}
});

// Test 7 : F5 sur une page privée avec le back injoignable, puis retour à la normale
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

	// Le back revient : la session (cookie) n'a pas été perdue
	await page.unroute('**/api/auth/session/');
	await gotoAndSettle(page, '/chat');
	await expect(page).toHaveURL(/chat/);
	await expect(page.locator('header img[alt="userAvatar"]')).toBeVisible();
});