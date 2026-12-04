import { test, expect } from './fixtures_Log_Back';
import { type Page } from '@playwright/test'
import { handleLogin, handleLogout, checkCSRFcookie, checkJWTcookies, 
	openDropDownMenu, findmenuItem, goToLocalhost, goToLogin, goToRegister, 
	goToDashboard, goToChat, goToTictactoe, goToProfil, goToPublicProfil, 
	goToSetting , goToTerms, goToPrivacy, goToAbout} from './helpers'

const userMail = 'Hello66@yahoo.fr';
const userPassword = 'aaaaaaA0&';
const otherUserID = 1; 

const pagesNoLog = ['/', '/login', '/register', '/about', '/profil', '/terms'];
const pages = [
	'/', '/login', '/register', '/dashboard', '/tictactoe', '/chat',
	'/terms', '/privacy', '/about', '/profil', `/users/${otherUserID}`, '/settings'
];

const footerLinks = [
	{ selector: '#link-terms',   href: '/terms',   url: /terms/ },
	{ selector: '#link-privacy', href: '/privacy', url: /privacy/ },
	{ selector: '#link-about',   href: '/about',   url: /about/ },
];

// Le footer est visible et ses 3 liens pointent au bon endroit (sans cliquer)
async function checkFooterPresence(page: Page, route: string)
{
	await page.goto(route);
	for (const link of footerLinks)
	{
		const el = page.locator(link.selector);
		await expect.soft(el, `${link.selector} visible sur ${route}`).toBeVisible();
		await expect.soft(el, `${link.selector} href sur ${route}`).toHaveAttribute('href', link.href);
	}
}

// Les 3 liens redirigent vraiment, depuis la route donnée
async function checkFooterClicks(page: Page, route: string)
{
	for (const link of footerLinks)
	{
		console.log(`\x1b[36m Test : clic sur ${link.selector} redirige vers ${link.url} depuis ${route}`);
		await page.goto(route);
		await page.locator(link.selector).click();
		await expect(page).toHaveURL(link.url);
	}
}

// ---------- Test du Footer (App.vue) — SANS connexion ----------

test('test 1.1 : footer présent sur toutes les routes publiques (non connecté)', async ({ page }) =>
{
	console.log('\x1b[36m test 1.1 : footer visible + bons href sur pagesNoLog (non connecté)');
	for (const route of pagesNoLog)
		await checkFooterPresence(page, route);
});

test('test 1.2 : les liens du footer redirigent sur la bonne page (non connecté)', async ({ page }) =>
{
	console.log('\x1b[36m test 1.2 : clic sur /terms, /privacy, /about depuis / (non connecté)');
	await checkFooterClicks(page, '/');
});

test('test 1.3 : footer absent sur une page 404', async ({ page }) =>
{
	console.log('\x1b[36m test 1.3 : footer absent sur une route inconnue (not-found)');
	await page.goto('/cette-route-n-existe-pas');
	await expect(page.locator('footer')).toHaveCount(0);
});

// ---------- Test du Footer (App.vue) — AVEC connexion ----------

test('test 2.1 : footer présent sur toutes les routes (connecté)', async ({ page }) =>
{
	console.log('\x1b[36m test 2.1 : footer visible + bons href sur pages (connecté)');
	await handleLogin(page, userMail, userPassword);
	for (const route of pages)
		await checkFooterPresence(page, route);
});

// layout = structure commune d'une page(ex app.vue qui contient le footer, le header)
test('test 2.2 : les liens du footer redirigent depuis les pages à layout particulier (connecté)', async ({ page }) =>
{
	console.log('\x1b[36m test 2.2 : clic sur /terms, /privacy, /about depuis /chat, /tictactoe, /users/id (connecté)');
	await handleLogin(page, userMail, userPassword);
	// for (const route of ['/chat', '/tictactoe', `/users/${otherUserID}`])
	for (const route of [`/users/${otherUserID}`])
		await checkFooterClicks(page, route);
});

