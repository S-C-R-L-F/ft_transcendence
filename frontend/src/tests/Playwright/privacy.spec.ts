/*
Tests de la page Privacy (PrivacyView.vue)
  - contenu : titre et premier article
  - boutons retour du haut et du bas : visiteur → accueil, connecté → dashboard
Les liens du footer sont testés dans footer.spec.ts,
le menu et la déconnexion dans header.spec.ts.
*/
import { test, expect } from './fixtures_Log_Back';
import { handleLogin, goToPrivacy } from './helpers'

const userMail = 'Hello66@yahoo.fr';
const userPassword = 'aaaaaaA0&';

test('Test 1 : contenu de la page /privacy', async ({ page }) => {
	console.log('\x1b[36m Test 1 : /privacy affiche son titre et les deux boutons retour');
	await goToPrivacy(page);
	await expect(page.getByRole('heading', { level: 1 }).filter({ hasText: 'POLITIQUE DE CONFIDENTIALITÉ' })).toBeVisible();
	await expect(page.getByTestId('toplink')).toBeVisible();
	await expect(page.getByTestId('bottomlink')).toBeVisible();
});

// Test 2 : les deux boutons retour, pour un visiteur puis pour un utilisateur connecté
const backLinks = [
	{ testid: 'toplink',    position: 'haut' },
	{ testid: 'bottomlink', position: 'bas' },
];
const states = [
	{ label: 'visiteur', loggedIn: false, text: "Retour à l'accueil",   url: '/' },
	{ label: 'connecté', loggedIn: true,  text: 'Retour au dashboard', url: /dashboard/ },
];

for (const link of backLinks)
{
	for (const state of states)
	{
		test(`Test 2 : bouton du ${link.position} sur /privacy (${state.label})`, async ({ page }) => {
			console.log(`\x1b[36m Test 2 : ${state.label} : bouton du ${link.position} affiche "${state.text}" et redirige vers ${state.url}`);
			if (state.loggedIn)
				await handleLogin(page, userMail, userPassword);
			await goToPrivacy(page); // rechargement complet : le libellé dépend de la session restaurée au démarrage

			const backLink = page.getByTestId(link.testid);
			await expect(backLink).toBeVisible();
			await expect(backLink).toContainText(state.text);
			await backLink.click();
			await expect(page).toHaveURL(state.url);
		});
	}
}
