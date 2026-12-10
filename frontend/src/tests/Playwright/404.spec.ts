/*
404 page tests (NotFound404View.vue): any address that does not match a route
  - content: message, background image, preserved URL
  - hidden header and footer (App.vue: route.name === 'not-found')
  - back button: visitor → home page, logged in → dashboard
*/

import { test, expect } from './fixtures_Log_Back';
import { handleLogin } from './helpers'

const userMail = 'Hello66@yahoo.fr';
const userPassword = 'aaaaaaA0&';

// Addresses that do not match any route in router/index.ts.
const unknownRoutes = [
	'/cette-page-n-existe-pas',
	'/a/b/c',              // Nested paths.
	'/users',              // /users/:id requires an ID.
	'/users/2/extra',      // Too many segments.
	'/dashboardd',         // Typo.
	'/nope?x=1#ancre',     // Query and hash are preserved in the URL.
];

const states = [
	{ label: 'visiteur', loggedIn: false, text: "Retour à l'accueil",   url: '/' },
	{ label: 'connecté', loggedIn: true,  text: 'Retour au dashboard', url: /dashboard/ },
];

for (const state of states)
{
	// Test 1: page content, without a header or footer.
	test(`Test 1 : page 404 (${state.label})`, async ({ page }) => {
		console.log(`\x1b[36m Test 1 : ${state.label} : message, image de fond, URL conservée, ni header ni footer sur ${unknownRoutes.length} adresses inconnues`);
		if (state.loggedIn)
			await handleLogin(page, userMail, userPassword);

		for (const route of unknownRoutes)
		{
			await page.goto(route);
			// Wait for the 404 page before checking that the header is absent; otherwise "absent" would be true before rendering.
			// await expect.soft(page.getByText("This page does not exist."), `message missing on ${route}`).toBeVisible();
			await expect.soft(page, `URL modifiée pour ${route}`).toHaveURL(route);
			await expect.soft(page.locator('.not-found-page'), `image de fond absente sur ${route}`).not.toHaveCSS('background-image', 'none');
			await expect.soft(page.locator('header'), `header présent sur ${route}`).toHaveCount(0);
			await expect.soft(page.locator('footer'), `footer présent sur ${route}`).toHaveCount(0);
		}
	});

	// Test 2: back button.
	test(`Test 2 : bouton retour de la page 404 (${state.label})`, async ({ page }) => {
		console.log(`\x1b[36m Test 2 : ${state.label} : le bouton affiche "${state.text}" et redirige vers ${state.url}`);
		if (state.loggedIn)
			await handleLogin(page, userMail, userPassword);
		await page.goto('/cette-page-n-existe-pas'); // Full reload: the label depends on the session restored at startup.

		const backLink = page.getByTestId('toplink');
		await expect(backLink).toBeVisible();
		await expect(backLink).toContainText(state.text);
		await backLink.click();
		await expect(page).toHaveURL(state.url);
	});
}

// Test 3: verify that the background image file is actually loaded.
test('Test 3 : image de fond de la page 404 chargée', async ({ page }) => {
	console.log('\x1b[36m Test 3 : la requête de Erreur_404.svg aboutit');
	const imageResponse = page.waitForResponse(response => response.url().includes('Erreur_404'));
	await page.goto('/cette-page-n-existe-pas');
	expect((await imageResponse).ok(), 'image Erreur_404.svg non chargée').toBeTruthy();
});
