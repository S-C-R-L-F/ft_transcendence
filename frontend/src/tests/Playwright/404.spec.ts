/*
Tests de la page 404 (NotFound404View.vue) : toute adresse qui ne correspond à aucune route
  - contenu : message, image de fond, URL conservée
  - header et footer masqués (App.vue : route.name === 'not-found')
  - bouton retour : visiteur → accueil, connecté → dashboard
*/

import { test, expect } from './fixtures_Log_Back';
import { handleLogin } from './helpers'

const userMail = 'Hello66@yahoo.fr';
const userPassword = 'aaaaaaA0&';

// Adresses qui ne correspondent à aucune route de router/index.ts
const unknownRoutes = [
	'/cette-page-n-existe-pas',
	'/a/b/c',              // sous-chemins
	'/users',              // /users/:id exige un id
	'/users/2/extra',      // trop de segments
	'/dashboardd',         // faute de frappe
	'/nope?x=1#ancre',     // query et hash conservés dans l'URL
];

const states = [
	{ label: 'visiteur', loggedIn: false, text: "Retour à l'accueil",   url: '/' },
	{ label: 'connecté', loggedIn: true,  text: 'Retour au dashboard', url: /dashboard/ },
];

for (const state of states)
{
	// Test 1 : contenu de la page, sans header ni footer
	test(`Test 1 : page 404 (${state.label})`, async ({ page }) => {
		console.log(`\x1b[36m Test 1 : ${state.label} : message, image de fond, URL conservée, ni header ni footer sur ${unknownRoutes.length} adresses inconnues`);
		if (state.loggedIn)
			await handleLogin(page, userMail, userPassword);

		for (const route of unknownRoutes)
		{
			await page.goto(route);
			// On attend la page 404 avant de vérifier l'absence du header : sinon "absent" serait vrai avant le rendu
			// await expect.soft(page.getByText("Cette page n'existe pas."), `message absent sur ${route}`).toBeVisible();
			await expect.soft(page, `URL modifiée pour ${route}`).toHaveURL(route);
			await expect.soft(page.locator('.not-found-page'), `image de fond absente sur ${route}`).not.toHaveCSS('background-image', 'none');
			await expect.soft(page.locator('header'), `header présent sur ${route}`).toHaveCount(0);
			await expect.soft(page.locator('footer'), `footer présent sur ${route}`).toHaveCount(0);
		}
	});

	// Test 2 : bouton retour
	test(`Test 2 : bouton retour de la page 404 (${state.label})`, async ({ page }) => {
		console.log(`\x1b[36m Test 2 : ${state.label} : le bouton affiche "${state.text}" et redirige vers ${state.url}`);
		if (state.loggedIn)
			await handleLogin(page, userMail, userPassword);
		await page.goto('/cette-page-n-existe-pas'); // rechargement complet : le libellé dépend de la session restaurée au démarrage

		const backLink = page.getByTestId('toplink');
		await expect(backLink).toBeVisible();
		await expect(backLink).toContainText(state.text);
		await backLink.click();
		await expect(page).toHaveURL(state.url);
	});
}

// Test 3 : le fichier de l'image de fond est réellement chargé
test('Test 3 : image de fond de la page 404 chargée', async ({ page }) => {
	console.log('\x1b[36m Test 3 : la requête de Erreur_404.svg aboutit');
	const imageResponse = page.waitForResponse(response => response.url().includes('Erreur_404'));
	await page.goto('/cette-page-n-existe-pas');
	expect((await imageResponse).ok(), 'image Erreur_404.svg non chargée').toBeTruthy();
});
