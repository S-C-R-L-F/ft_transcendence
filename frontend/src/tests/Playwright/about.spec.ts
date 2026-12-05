/*
Tests de la page About (AboutView.vue)
  - contenu : titre, sous-titre, image de l'équipe, image de fond du header
  - bouton retour du haut : visiteur → accueil, connecté → dashboard
Les liens du footer sont testés dans footer.spec.ts,
le menu et la déconnexion dans header.spec.ts.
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

	// L'image de l'équipe et l'image de fond du header (header-About.jpg) sont réellement chargées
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

// Test 2 : le bouton retour du haut, pour un visiteur puis pour un utilisateur connecté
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
		await goToAbout(page); // rechargement complet : le libellé dépend de la session restaurée au démarrage

		const backLink = page.getByTestId('toplink');
		await expect(backLink).toBeVisible();
		await expect(backLink).toContainText(state.text);
		await backLink.click();
		await expect(page).toHaveURL(state.url);
	});
}