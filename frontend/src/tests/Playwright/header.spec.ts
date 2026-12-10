import { test, expect } from './fixtures_Log_Back';
import { type Page } from '@playwright/test';
import { handleLogin, gotoAndSettle, waitPageSettled} from './helpers';

const userMail = 'Hello66@yahoo.fr';
const userPassword = 'aaaaaaA0&';
const otherUserID = 1; 

const publicRoutes = ['/', '/login', '/register', '/privacy', '/terms', '/about'];
const loggedRoutes = [
	'/dashboard', '/tictactoe', '/chat', '/profil', `/users/${otherUserID}`, '/settings',
	'/about', '/terms', '/privacy', // Public pages viewed by a logged-in user.
];

// DropDownMenu entries (component IDs).
const menuEntries = [
	{ id: '#dash', path: '/dashboard' },
	{ id: '#tch',  path: '/chat' },
	{ id: '#tic',  path: '/tictactoe' },
	{ id: '#prof', path: '/profil' },
	{ id: '#sett', path: '/settings' },
];

const menuToggle = (page: Page) => page.locator('#menu');
const logout     = (page: Page) => page.locator('#out');
const logo       = (page: Page) => page.locator('header img[alt="headerLogo"]');
const avatar     = (page: Page) => page.locator('header img[alt="userAvatar"]');

// Verify that the image is actually loaded (src is present AND decoded by the browser).
async function expectImageLoaded(img: ReturnType<typeof avatar>)
{
	await expect(img).toBeVisible();
	await expect(img).toHaveAttribute('src', /.+/);
	await expect
		.poll(() => img.evaluate(el => (el as { naturalWidth?: number }).naturalWidth ?? 0))
		.toBeGreaterThan(0);
}

// Load the route and return the avatar sent by the backend (null if the user has none).
async function gotoAndGetBackendAvatar(page: Page, route: string)
{
	// // Promise.all starts the listener AND navigation together:
	// // .json() is called as soon as the response arrives, before leaving the page.
	// const [data] = await Promise.all([
	// 	page.waitForResponse(r => r.url().includes('/api/auth/session/')).then(r => r.json()),
	// 	page.goto(route),
	// ]);
	// return data.user?.avatar ?? null;
	// // const sessionResponse = page.waitForResponse(r => r.url().includes('/api/auth/session/'));
	// // await page.goto(route);
	// // const data = await (await sessionResponse).json();
	// // return data.user?.avatar ?? null;

	// Requests from the previous page (after login) must be finished,
	// otherwise waitForResponse catches one of them and its body disappears during navigation.
	await waitPageSettled(page);
	const [data] = await Promise.all([
		page.waitForResponse(r => r.url().includes('/api/auth/session/') && r.request().method() === 'POST')
			.then(r => r.json()),
		page.goto(route),
	]);
	return data.user?.avatar ?? null;
}


// ---------- Header test (SiteHeader.vue) — LOGGED OUT ----------

test('test 1.1 : header non connecté = logo, sans avatar ni menu', async ({ page }) =>
{
	console.log('\x1b[36m test 1.1 : logo visible, pas d\'avatar, pas de menu sur les routes publiques');
	for (const route of publicRoutes)
	{
		console.log(`\x1b[36m test 1.1 | route : ${route}`);
		await page.goto(route);
		await expectImageLoaded(logo(page));
		await expect.soft(avatar(page), `avatar présent sur ${route}`).toHaveCount(0);
		await expect.soft(menuToggle(page), `menu présent sur ${route}`).toHaveCount(0);
	}
});

test('test 1.2 : header absent sur une page 404', async ({ page }) =>
{
	const notFoundRoute = '/cette-route-n-existe-pas';
	console.log(`\x1b[36m test 1.2 : header absent sur une route inconnue (not-found) | route : ${notFoundRoute}`);
	await page.goto(notFoundRoute);
	await expect(page.locator('header')).toHaveCount(0);
});

// ---------- Header test (SiteHeader.vue) — LOGGED IN ----------

test('test 2.1 : header connecté = avatar + menu, sans logo', async ({ page }) =>
{
	console.log('\x1b[36m test 2.1 : avatar chargé, menu visible, logo absent sur toutes les pages (connecté)');
	await handleLogin(page, userMail, userPassword);
	for (const route of loggedRoutes)
	{
		console.log(`\x1b[36m test 2.1 | route : ${route}`);
		await gotoAndSettle(page, route);
		console.log('DEBUG : ', page.url());
		await expectImageLoaded(avatar(page));
		await expect.soft(menuToggle(page), `menu absent sur ${route}`).toBeVisible();
		await expect.soft(logo(page), `logo présent sur ${route}`).toHaveCount(0);
	}
});

test('test 2.2 : le menu affiche toutes les entrées sauf celle de la page courante', async ({ page }) =>
{
	console.log('\x1b[36m test 2.2 : entrées visibles sauf la page courante, + Déconnexion');
	await handleLogin(page, userMail, userPassword);

	const menuRoutes = [...menuEntries.map(e => e.path), `/users/${otherUserID}`];
	for (const route of menuRoutes)
	{
		console.log(`\x1b[36m test 2.2 | route : ${route}`);
		await page.goto(route);
		await menuToggle(page).click();
		const hiddenId = menuEntries.find(e => e.path === route)?.id;
		for (const entry of menuEntries)
		{
			if (entry.id === hiddenId)
				await expect.soft(page.locator(entry.id), `${entry.id} présent sur ${route}`).toHaveCount(0);
			else
				await expect.soft(page.locator(entry.id), `${entry.id} invisible sur ${route}`).toBeVisible();
		}
		await expect.soft(logout(page), `déconnexion invisible sur ${route}`).toBeVisible();
	}

	// Close the menu.
	await menuToggle(page).click();
	await expect(logout(page)).toBeHidden();
});

test('test 2.3 : chaque entrée du menu redirige vers la bonne page', async ({ page }) =>
{
	console.log('\x1b[36m test 2.3 : clic sur chaque entrée du menu');
	await handleLogin(page, userMail, userPassword);

	for (const entry of menuEntries)
	{
		// Start on a different page from the target (its menu entry would be hidden).
		const startRoute = entry.path === '/dashboard' ? '/chat' : '/dashboard';
		console.log(`\x1b[36m test 2.3 | départ : ${startRoute} -> cible : ${entry.path}`);
		await page.goto(startRoute);
		await menuToggle(page).click();
		await page.locator(entry.id).click();
		await expect(page).toHaveURL(new RegExp(`${entry.path}$`));
	}
});

test('test 2.4 : l\'avatar du header est le bon', async ({ page }) =>
{
	console.log('\x1b[36m test 2.4 : avatar du header = avatar envoyé par le back = avatar du profil et des paramètres');
	await handleLogin(page, userMail, userPassword);

	// 1) The header displays the avatar sent by the backend (or the default avatar if the backend has none).
	console.log('\x1b[36m test 2.4 | route : /dashboard');
	const backendAvatar = await gotoAndGetBackendAvatar(page, '/dashboard');
	if (backendAvatar)
		await expect(avatar(page)).toHaveAttribute('src', backendAvatar);
	else
		await expect(avatar(page)).toHaveAttribute('src', /AvatarJeton/);

	// 2) The header and page display the same avatar.
	for (const route of ['/profil', '/settings'])
	{
		console.log(`\x1b[36m test 2.4 | route : ${route}`);
		await page.goto(route);
		const headerSrc = await avatar(page).getAttribute('src');
		expect(headerSrc, `avatar du header absent sur ${route}`).toBeTruthy();

		// Wait for the first one (auto-wait), then compare all the page avatars.
		const pageAvatars = page.getByTestId('current-avatar');
		await expect(pageAvatars.first(), `avatar absent sur ${route}`).toBeVisible();
		for (const img of await pageAvatars.all())
			expect(await img.getAttribute('src'), `avatar différent sur ${route}`).toBe(headerSrc);
	}
});

// ---------- Logout (DropDownMenu.vue) ----------

test('test 3 : déconnexion réussie → /login, header repasse en logo, session terminée', async ({ page }) =>
{
	console.log('\x1b[36m test 3 : clic Déconnexion → /login, logo, plus de menu, route protégée refusée');
	await handleLogin(page, userMail, userPassword);

	console.log(`\x1b[36m test 3 | déconnexion depuis : ${page.url()}`);
	await menuToggle(page).click();
	await logout(page).click();
	await expect(page).toHaveURL(/login/);

	await expectImageLoaded(logo(page));
	await expect(avatar(page)).toHaveCount(0);
	await expect(menuToggle(page)).toHaveCount(0);

	// The backend session has actually ended.
	console.log('\x1b[36m test 3 | vérification route protégée : /dashboard');
	await page.goto('/dashboard');
	await expect(page).not.toHaveURL(/dashboard/);
});

// Private routes where the menu is available.
const privateRoutes = ['/dashboard', '/tictactoe', '/chat', '/profil', `/users/${otherUserID}`, '/settings'];

test('test 4 : déconnexion refusée par le back (599) → message + reste connecté sur la route', async ({ page }) =>
{
	await handleLogin(page, userMail, userPassword);

	// The backend responds with 599 to logout (/api/csrf/ succeeds as usual).
	let logoutCalls = 0;
	await page.route('**/api/logout/', async route =>
	{
		logoutCalls++;
		await route.fulfill({
			status: 599,
			contentType: 'application/json',
			body: JSON.stringify({ detail: 'erreur simulée' }),
		});
	});

	for (const route of privateRoutes)
	{
		console.log(`\x1b[36m test 4 : déconnexion refusée par le back depuis ${route} → message + reste sur ${route} | route : ${route}`);
		console.log('simulation d\'une erreur 599');
		const callsBefore = logoutCalls;

		await page.goto(route);
		console.log('DEBUG page actuelle : ', page.url());
		await menuToggle(page).click();
		await logout(page).click();

		// The logout request was sent, and the user sees the error.
		await expect.poll(() => logoutCalls, `logout non appelé depuis ${route}`).toBe(callsBefore + 1);
		const alert = page.getByRole('alert');
		await expect(alert, `alerte absente sur ${route}`).toBeVisible();
		await expect(alert).toHaveText(/Déconnexion impossible\. Réessaie plus tard\./);

		// The user stays on the same page and remains logged in.
		await expect(page).toHaveURL(new RegExp(`${route}$`));
		await expect(avatar(page)).toBeVisible();
		await expect(menuToggle(page)).toBeVisible();

		// Close the alert.
		await alert.getByRole('button', { name: 'Fermer' }).click();
		await expect(alert).toBeHidden();
	}
});

test('test 5 : back injoignable pendant la déconnexion → message réseau + reste connecté', async ({ page }) =>
{
	await handleLogin(page, userMail, userPassword);
	console.log(`\x1b[36m test 5 : déconnexion avec back injoignable depuis ${page.url()} → message + reste sur ${page.url()}`);
	console.log('simulation d\'une coupure réseau');

	await page.route('**/api/logout/', route => route.abort('failed'));

	await menuToggle(page).click();
	await logout(page).click();

	await expect(page.getByRole('alert')).toHaveText(/Impossible de joindre le serveur\. Réessaie plus tard\./);
	await expect(page).toHaveURL(/dashboard/);
	await expect(avatar(page)).toBeVisible();
});




//-------------------------------------------------------

// import { test, expect } from './fixtures_Log_Back';
// import { type Page } from '@playwright/test';
// import { handleLogin, handleLogout, checkCSRFcookie, checkJWTcookies, 
// 	openDropDownMenu, findmenuItem, goToLocalhost, goToLogin, goToRegister, 
// 	goToDashboard, goToChat, goToTictactoe, goToProfil, goToPublicProfil, 
// 	goToSetting , goToTerms, goToPrivacy, goToAbout} from './helpers'

// const userMail = 'Hello66@yahoo.fr';
// const userPassword = 'aaaaaaA0&';
// const otherUserID = 1; 

// const publicRoutes = ['/', '/login', '/register', '/privacy', '/terms', '/about'];
// const loggedRoutes = [
// 	'/dashboard', '/tictactoe', '/chat', '/profil', `/users/${otherUserID}`, '/settings',
// 	'/about', '/terms', '/privacy', // Public pages viewed by a logged-in user.
// ];

// // DropDownMenu entries (component IDs).
// const menuEntries = [
// 	{ id: '#dash', path: '/dashboard' },
// 	{ id: '#tch',  path: '/chat' },
// 	{ id: '#tic',  path: '/tictactoe' },
// 	{ id: '#prof', path: '/profil' },
// 	{ id: '#sett', path: '/settings' },
// ];

// const menuToggle = (page: Page) => page.locator('#menu');
// const logout     = (page: Page) => page.locator('#out');
// const logo       = (page: Page) => page.locator('header img[alt="headerLogo"]');
// const avatar     = (page: Page) => page.locator('header img[alt="userAvatar"]');

// // Verify that the image is actually loaded (src is present AND decoded by the browser).
// async function expectImageLoaded(img: ReturnType<typeof avatar>)
// {
// 	await expect(img).toBeVisible();
// 	await expect(img).toHaveAttribute('src', /.+/);
// 	await expect
// 		.poll(() => img.evaluate(el => (el as { naturalWidth?: number }).naturalWidth ?? 0))
// 		.toBeGreaterThan(0);
// 	}

// // Load the route and return the avatar sent by the backend (null if the user has none).
// async function gotoAndGetBackendAvatar(page: Page, route: string)
// {
// 	const sessionResponse = page.waitForResponse(r => r.url().includes('/api/auth/session/'));
// 	await page.goto(route);
// 	const data = await (await sessionResponse).json();
// 	return data.user?.avatar ?? null;
// }

// // ---------- Header test (SiteHeader.vue) — LOGGED OUT ----------

// test('test 1.1 : header non connecté = logo, sans avatar ni menu', async ({ page }) =>
// {
// 	console.log('\x1b[36m test 1.1 : logo visible, pas d\'avatar, pas de menu sur les routes publiques');
// 	for (const route of publicRoutes)
// 	{
// 		await page.goto(route);
// 		await expectImageLoaded(logo(page));
// 		await expect.soft(avatar(page), `avatar présent sur ${route}`).toHaveCount(0);
// 		await expect.soft(menuToggle(page), `menu présent sur ${route}`).toHaveCount(0);
// 	}
// });

// test('test 1.2 : header absent sur une page 404', async ({ page }) =>
// {
// 	console.log('\x1b[36m test 1.2 : header absent sur une route inconnue (not-found)');
// 	await page.goto('/cette-route-n-existe-pas');
// 	await expect(page.locator('header')).toHaveCount(0);
// });

// // ---------- Header test (SiteHeader.vue) — LOGGED IN ----------

// test('test 2.1 : header connecté = avatar + menu, sans logo', async ({ page }) =>
// {
// 	console.log('\x1b[36m test 2.1 : avatar chargé, menu visible, logo absent sur toutes les pages (connecté)');
// 	await handleLogin(page, userMail, userPassword);
// 	for (const route of loggedRoutes)
// 	{
// 		await page.goto(route);
// console.log('DEBUG : ', page.url());
// 		await expectImageLoaded(avatar(page));
// 		await expect.soft(menuToggle(page), `menu absent sur ${route}`).toBeVisible();
// 		await expect.soft(logo(page), `logo présent sur ${route}`).toHaveCount(0);
// 	}
// });

// test('test 2.2 : le menu affiche toutes les entrées sauf celle de la page courante', async ({ page }) =>
// {
// 	console.log('\x1b[36m test 2.2 : entrées visibles sauf la page courante, + Déconnexion');
// 	await handleLogin(page, userMail, userPassword);

// 	const menuRoutes = [...menuEntries.map(e => e.path), `/users/${otherUserID}`];
// 	for (const route of menuRoutes)
// 	{
// 		await page.goto(route);
// 		await menuToggle(page).click();
// 		const hiddenId = menuEntries.find(e => e.path === route)?.id;
// 		for (const entry of menuEntries)
// 		{
// 			if (entry.id === hiddenId)
// 				await expect.soft(page.locator(entry.id), `${entry.id} présent sur ${route}`).toHaveCount(0);
// 			else
// 				await expect.soft(page.locator(entry.id), `${entry.id} invisible sur ${route}`).toBeVisible();
// 		}
// 		await expect.soft(logout(page), `déconnexion invisible sur ${route}`).toBeVisible();
// 	}

// 	// Close the menu.
// 	await menuToggle(page).click();
// 	await expect(logout(page)).toBeHidden();
// });

// test('test 2.3 : chaque entrée du menu redirige vers la bonne page', async ({ page }) =>
// {
// 	console.log('\x1b[36m test 2.3 : clic sur chaque entrée du menu');
// 	await handleLogin(page, userMail, userPassword);

// 	for (const entry of menuEntries)
// 	{
// 		// Start on a different page from the target (its menu entry would be hidden).
// 		await page.goto(entry.path === '/dashboard' ? '/chat' : '/dashboard');
// 		await menuToggle(page).click();
// 		await page.locator(entry.id).click();
// 		await expect(page).toHaveURL(new RegExp(`${entry.path}$`));
// 	}
// });

// test('test 2.4 : l\'avatar du header est le bon', async ({ page }) =>
// {
// 	console.log('\x1b[36m test 2.4 : avatar du header = avatar envoyé par le back = avatar du profil et des paramètres');
// 	await handleLogin(page, userMail, userPassword);

// 	// 1) The header displays the avatar sent by the backend (or the default avatar if the backend has none).
// 	const backendAvatar = await gotoAndGetBackendAvatar(page, '/dashboard');
// 	if (backendAvatar)
// 		await expect(avatar(page)).toHaveAttribute('src', backendAvatar);
// 	else
// 		await expect(avatar(page)).toHaveAttribute('src', /AvatarJeton/);

// 	// 2) The header and page display the same avatar.
// 	for (const route of ['/profil', '/settings'])
// {
// 	await page.goto(route);
// 	const headerSrc = await avatar(page).getAttribute('src');
// 	expect(headerSrc, `avatar du header absent sur ${route}`).toBeTruthy();

// 	// Wait for the first one (auto-wait), then compare all the page avatars.
// 	const pageAvatars = page.getByTestId('current-avatar');
// 	await expect(pageAvatars.first(), `avatar absent sur ${route}`).toBeVisible();
// 	for (const img of await pageAvatars.all())
// 		expect(await img.getAttribute('src'), `avatar différent sur ${route}`).toBe(headerSrc);
// }
// });

// // ---------- Logout (DropDownMenu.vue) ----------

// test('test 3 : déconnexion réussie → /login, header repasse en logo, session terminée', async ({ page }) =>
// {
// 	console.log('\x1b[36m test 3 : clic Déconnexion → /login, logo, plus de menu, route protégée refusée');
// 	await handleLogin(page, userMail, userPassword);

// 	await menuToggle(page).click();
// 	await logout(page).click();
// 	await expect(page).toHaveURL(/login/);

// 	await expectImageLoaded(logo(page));
// 	await expect(avatar(page)).toHaveCount(0);
// 	await expect(menuToggle(page)).toHaveCount(0);

// 	// The backend session has actually ended.
// 	await page.goto('/dashboard');
// 	await expect(page).not.toHaveURL(/dashboard/);
// });

// // Private routes where the menu is available.
// const privateRoutes = ['/dashboard', '/tictactoe', '/chat', '/profil', `/users/${otherUserID}`, '/settings'];

// test('test 4 : déconnexion refusée par le back (599) → message + reste connecté sur la route', async ({ page }) =>
// {
// 	await handleLogin(page, userMail, userPassword);

// 	// The backend responds with 599 to logout (/api/csrf/ succeeds as usual).
// 	let logoutCalls = 0;
// 	await page.route('**/api/logout/', async route =>
// 	{
// 		logoutCalls++
// 		await route.fulfill({
// 			status: 599,
// 			contentType: 'application/json',
// 			body: JSON.stringify({ detail: 'erreur simulée' }),
// 		});
// 	});

// 	for (const route of privateRoutes)
// 	{
// 		console.log(`\x1b[36m test 4 : déconnexion refusée par le back depuis ${route} → message + reste sur ${route}`);
// 		console.log('simulation d\'une erreur 599');
// 		const callsBefore = logoutCalls;

// 		await page.goto(route);
// 		console.log('DEBUG page actuelle : ', page.url());
// 		await menuToggle(page).click();
// 		await logout(page).click();

// 		// The logout request was sent, and the user sees the error.
// 		await expect.poll(() => logoutCalls, `logout non appelé depuis ${route}`).toBe(callsBefore + 1);
// 		const alert = page.getByRole('alert');
// 		await expect(alert, `alerte absente sur ${route}`).toBeVisible();
// 		await expect(alert).toHaveText(/Déconnexion impossible\. Réessaie plus tard\./);

// 		// The user stays on the same page and remains logged in.
// 		await expect(page).toHaveURL(new RegExp(`${route}$`));
// 		await expect(avatar(page)).toBeVisible();
// 		await expect(menuToggle(page)).toBeVisible();

// 		// Close the alert.
// 		await alert.getByRole('button', { name: 'Fermer' }).click();
// 		await expect(alert).toBeHidden();
// 	}
// });

// test('test 5 : back injoignable pendant la déconnexion → message réseau + reste connecté', async ({ page }) =>
// {
// 	console.log('\x1b[36m test 5 : déconnexion avec back injoignable depuis /dashboard → message + reste sur /dashboard');
// 	console.log('simulation d\'une coupure réseau');
// 	await handleLogin(page, userMail, userPassword);

// 	await page.route('**/api/logout/', route => route.abort('failed'));

// 	await menuToggle(page).click();
// 	await logout(page).click();

// 	await expect(page.getByRole('alert')).toHaveText(/Impossible de joindre le serveur\. Réessaie plus tard\./);
// 	await expect(page).toHaveURL(/dashboard/);
// 	await expect(avatar(page)).toBeVisible();
// });
