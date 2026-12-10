/*
About page tests (AboutView.vue)
  - content: title, subtitle, team image, header background image
  - top back button: visitor → home page, logged in → dashboard
Footer links are tested in footer.spec.ts,
and the menu and logout are tested in header.spec.ts.
*/

import { test, expect } from './fixtures_Log_Back';
import { handleLogin, goToAbout } from './helpers'

const userMail = 'Hello66@yahoo.fr';
const userPassword = 'aaaaaaA0&';

test('Test 1 : contenu de la page /about', async ({ page }) => {
	console.log('\x1b[36m Test 1 : /about affiche son titre, son sous-titre, le bouton retour et les deux images chargées');
	await goToAbout(page);
	await expect(page.getByRole('heading', { level: 1 }).filter({ hasText: "L'Équipe" })).toBeVisible();
	await expect(page.getByText('Découvrez les créateurs du projet.')).toBeVisible();
	await expect(page.getByTestId('toplink')).toBeVisible();

	// Verify that the team image and the header background image (header-About.jpg) are actually loaded.
	const images = [
		page.getByRole('img', { name: 'Créateurs du projet' }),
		page.getByRole('img', { name: 'image du header' }),
	];
	for (const img of images)
	{
		await expect(img).toBeVisible();
		await expect
			.poll(() => img.evaluate(el => (el as { naturalWidth?: number }).naturalWidth ?? 0))
			.toBeGreaterThan(0);
	}
});

// Test 2: the top back button, first for a visitor and then for a logged-in user.
const states = [
	{ label: 'visiteur', loggedIn: false, text: "Retour à l'accueil",   url: '/' },
	{ label: 'connecté', loggedIn: true,  text: 'Retour au dashboard', url: /dashboard/ },
];

for (const state of states)
{
	test(`Test 2 : bouton du haut sur /about (${state.label})`, async ({ page }) => {
		console.log(`\x1b[36m Test 2 : ${state.label} : le bouton affiche "${state.text}" et redirige vers ${state.url}`);
		if (state.loggedIn)
			await handleLogin(page, userMail, userPassword);
		await goToAbout(page); // Full reload: the label depends on the session restored at startup.

		const backLink = page.getByTestId('toplink');
		await expect(backLink).toBeVisible();
		await expect(backLink).toContainText(state.text);
		await backLink.click();
		await expect(page).toHaveURL(state.url);
	});
}