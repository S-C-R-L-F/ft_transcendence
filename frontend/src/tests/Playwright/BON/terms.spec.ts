/*
Tests de la page Terms (TermsView.vue)
  - contenu : titre et date d'entrée en vigueur
  - boutons retour du haut et du bas : visiteur → accueil, connecté → dashboard
Les liens du footer sont testés dans footer.spec.ts,
le menu et la déconnexion dans header.spec.ts.
*/

import { test, expect } from './fixtures_Log_Back';
import { handleLogin, goToTerms } from './helpers'

const userMail = 'Hello66@yahoo.fr';
const userPassword = 'aaaaaaA0&';

test('Test 1 : contenu de la page /terms', async ({ page }) => {
	console.log('\x1b[36m Test 1 : /terms affiche son titre, sa date et les deux boutons retour');
	await goToTerms(page);
	await expect(page.getByRole('heading', { level: 1, name: "CONDITIONS GÉNÉRALES D'UTILISATION" })).toBeVisible();
	await expect(page.getByText(/En vigueur au \d{2}\/\d{2}\/\d{2}/)).toBeVisible();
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
		test(`Test 2 : bouton du ${link.position} sur /terms (${state.label})`, async ({ page }) => {
			console.log(`\x1b[36m Test 2 : ${state.label} : bouton du ${link.position} affiche "${state.text}" et redirige vers ${state.url}`);
			if (state.loggedIn)
				await handleLogin(page, userMail, userPassword);
			await goToTerms(page); // rechargement complet : le libellé dépend de la session restaurée au démarrage

			const backLink = page.getByTestId(link.testid);
			await expect(backLink).toBeVisible();
			await expect(backLink).toContainText(state.text);
			await backLink.click();
			await expect(page).toHaveURL(state.url);
		});
	}
}
// Test des liens "← retour au dashboard" (Dashboard.vue)
test('test 1 : Verifie le boutton retour au dashboard 1', async ({ page }) =>
{
	//si non connecté
	await goToTerms(page);

	const bottomLink =  await page.getByTestId('toplink');
	await expect(bottomLink).toBeVisible();
  	await expect(bottomLink).toContainText("Retour à l'accueil")
	await bottomLink.click();
	await expect(page).toHaveURL('/');
	console.log('\x1b[36m Test 1: Si non connecté: bouton du haut affiche "retour à l\'accueil" et redirige vers /');
	
	//si connecté
	await handleLogin(page, userMail, userPassword);
	await goToTerms(page);
	
	const bottomLink2 =  await page.getByTestId('toplink');
	await expect(bottomLink2).toBeVisible();
  	await expect(bottomLink2).toContainText("Retour au dashboard");
	// console.log(await bottomLink.evaluate(el => el.outerHTML));
	// console.log('\x1b[36m \n');
	await bottomLink2.click();
	await expect(page).toHaveURL(/dashboard/);
	console.log('\x1b[36m Test 1: Si connecté : bouton du haut affiche "retour au dashboard" et redirige vers /dashboard');
})

test('test 2 : Verifie le boutton retour au dashboard 2', async ({ page }) =>
{	
	//si non connecté
	await goToTerms(page);

	const bottomLink =  await page.getByTestId('bottomlink');
	await expect(bottomLink).toBeVisible();
  	await expect(bottomLink).toContainText("Retour à l'accueil")
	await bottomLink.click();
	await expect(page).toHaveURL('/');
	console.log('\x1b[36m Test 2: Si non connecté: bouton du bas affiche "retour à l\'accueil" et redirige vers /')
	
	//si connecté
	await handleLogin(page, userMail, userPassword);
	await goToTerms(page);

	const bottomLink2 =  await page.getByTestId('bottomlink');
	await expect(bottomLink2).toBeVisible();
  	await expect(bottomLink2).toContainText("Retour au dashboard");
	// console.log(await bottomLink.evaluate(el => el.outerHTML));
	// console.log('\x1b[36m \n');
	await bottomLink.click();
	await expect(page).toHaveURL(/dashboard/);
	console.log('\x1b[36m Test 2: Si connecté: bouton du bas affiche "retour au dashboard" et redirige vers /dashboard')
})
