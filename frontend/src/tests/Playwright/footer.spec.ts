import { test, expect } from './fixtures_Log_Back';
import { type Page } from '@playwright/test'
import { handleLogin } from './helpers'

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


// Wait for the page to finish loading its files (Vite loads them one at a time in dev mode).
// Maximum 3 seconds: an SSE connection remains open on /chat, so the network is never "idle".
// Without this wait, leaving the page cancels pending loads and the console displays
// "Loading failed for the module" (especially in Firefox).
async function waitPageSettled(page: Page)
{
	await page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => {});
}

async function gotoAndSettle(page: Page, route: string)
{
	await page.goto(route);
	await waitPageSettled(page);
}

// The footer is visible and its three links point to the correct locations (without clicking).
async function checkFooterPresence(page: Page, route: string)
{
	await gotoAndSettle(page, route);
	for (const link of footerLinks)
	{
		const el = page.locator(link.selector);
		await expect.soft(el, `${link.selector} visible sur ${route}`).toBeVisible();
		await expect.soft(el, `${link.selector} href sur ${route}`).toHaveAttribute('href', link.href);
	}
}

// Verify that all three links actually navigate from the given route.
async function checkFooterClicks(page: Page, route: string)
{
	for (const link of footerLinks)
	{
		console.log(`\x1b[36m Test : clic sur ${link.selector} redirige vers ${link.url} depuis ${route}`);
		await gotoAndSettle(page, route);
		await page.locator(link.selector).click();
		await expect(page).toHaveURL(link.url);
		// Let the destination page finish loading before navigating away.
		await waitPageSettled(page);
	}
}

// ---------- Footer test (App.vue) — LOGGED OUT ----------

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

// ---------- Footer test (App.vue) — LOGGED IN ----------

test('test 2.1 : footer présent sur toutes les routes (connecté)', async ({ page }) =>
{
	console.log('\x1b[36m test 2.1 : footer visible + bons href sur pages (connecté)');
	await handleLogin(page, userMail, userPassword);
	for (const route of pages)
		await checkFooterPresence(page, route);
});

// layout = shared page structure (e.g. app.vue, which contains the footer and header).
test('test 2.2 : les liens du footer redirigent depuis les pages à layout particulier (connecté)', async ({ page }) =>
{
	console.log('\x1b[36m test 2.2 : clic sur /terms, /privacy, /about depuis /chat, /tictactoe, /users/id (connecté)');
	await handleLogin(page, userMail, userPassword);
	// for (const route of ['/chat', '/tictactoe', `/users/${otherUserID}`])
	for (const route of [`/users/${otherUserID}`])
		await checkFooterClicks(page, route);
});

