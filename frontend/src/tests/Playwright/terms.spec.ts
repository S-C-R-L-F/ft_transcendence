/*
<<<<<<< HEAD
Tests de la page Terms (TermsView.vue)
  - contenu : titre et date d'entrée en vigueur
  - boutons retour du haut et du bas : visiteur → accueil, connecté → dashboard
Les liens du footer sont testés dans footer.spec.ts,
le menu et la déconnexion dans header.spec.ts.
=======
Tests de la page Terms (connexion via connect_Helpers)

Verification des redirection vers les liens du footer d'App.vue
  - lien Conditions d'utilisation                → /terms
  - lien Politique de confidentialité            → /privacy
  - lien À propos                                → /about

Verification des item du menu burger
	- Dashboard
	- Chat
	- Tic Tac Toe 
	- Profil
	- Déconnexion

Verification de la connexion aux item du menu burger (DropDownMenu.vue)
  - Dashboard                             → /dashboard
  - Chat                                 → /chat
  - Tic Tac Toe                           → /tictactoe
  - Profil                                → /profil

Verification du/des boutons retour

Déconnexion (handleLogOut.ts + sendLogOutToBack.ts)
  - déconnexion réussie                          → /login, menu burger disparu
  - back qui refuse (erreur 599 simulée)         → message d'erreur, reste sur /terms
  - serveur injoignable (réseau coupé simulé)    → message d'erreur, reste sur /terms
>>>>>>> 5977358 (1- modif de tous les tchat en chat pour l\'integration du code de Ferdinand)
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
<<<<<<< HEAD
=======

// Test du Footer (App.vue)
test('test 3 : Verifie le lien du footer Conditions d\'utilisation', async ({ page }) =>
{
	await handleLogin(page, userMail, userPassword)
	await goToTerms(page);
	console.log('\x1b[36m Test 3 : Le lien du footer redirige vers /terms')
	const footerLink = page.locator('#link-terms');
	await footerLink.click()
	await expect(page).toHaveURL(/terms/)
})

test('test 4 : Verifie le lien du footer Politique de confidentialité', async ({ page }) =>
{
	await handleLogin(page, userMail, userPassword)
	await goToTerms(page);
	console.log('\x1b[36m Test 4 : Le lien du footer redirige vers /privacy')
	const footerLink = page.locator('#link-privacy');
	await footerLink.click()
	await expect(page).toHaveURL(/privacy/)
})

test('test 5 : Verifie le lien du footer À propos', async ({ page }) =>
{
	await handleLogin(page, userMail, userPassword)
	await goToTerms(page);
	console.log('\x1b[36m Test 5 : Le lien du footer redirige vers /about')
	const footerLink = page.locator('#link-about');
	await footerLink.click()
	await expect(page).toHaveURL(/about/)
})

// Verifie les élement du menu burger
test("test 6 : menu burger: aucun item masquée sur /terms", async ({ page }) =>
{
	const menuLinks = [
	{ name: 'tch', url: /chat/, text: 'Chat' },
	{ name: 'tic', url: /tictactoe/, text: 'Tictactoe' },
	{ name: 'prof', url: /profil/, text: 'Profil' },
	{ name: 'dash', url: /dashboard/, text:  'Dashboard'},
	{ name: 'sett', url: /settings/, text:  'Paramètres'},
	{ name: 'out', text: 'Déconnexion' },
	];

	await handleLogin(page, userMail, userPassword)
	await goToTerms(page);
	console.log('\x1b[36m Test 9 : aucun item masquée dans le menu burger');
	const DropDownMenu = page.locator('#menu');
	await DropDownMenu.click();

	for (const menuLink of menuLinks)
	{
		const menuItem = page.locator(`#${menuLink.name}`);
		const text = await menuItem.textContent();
		await expect(menuItem).toHaveCount(1);
		console.log(`l\'item ${text} existe dans le menu burger`);
	}
})

// Test 7 les liens du menu burger (DropDownMenu.vue) ---
const menuLinks = [
	{ name: 'tch', url: /chat/, text: 'Chat' },
	{ name: 'tic', url: /tictactoe/, text: 'Tictactoe' },
	{ name: 'prof', url: /profil/, text: 'Profil' },
	{ name: 'dash', url: /dashboard/, text:  'Dashboard'},
	{ name: 'sett', url: /settings/, text:  'Paramètres'},
	// { name: 'out', text: 'Déconnexion' },
]
menuLinks.forEach((menuLink, index) => 
{
	const currentI = 1 + index;
	test(`menu : ${menuLink.name}`, async ({ page }) =>
	{
		await handleLogin(page, userMail, userPassword)
		await goToTerms(page);
		console.log(`Test 7.${currentI} : ${menuLink.text} du menu burger redirige bien vers ${menuLink.url}`)
		const menuItem = findmenuItem(page, menuLink.name)
		await menuItem.click()
		await expect(page).toHaveURL(menuLink.url)
	})
})

// --- Déconnexion (handleLogOut.ts + sendLogOutToBack.ts) ---
test('test 8 déconnexion réussie via menu burger → /login', async ({ page }) =>
{
	console.log('\x1b[36m test 8 déconnexion réussie via menu burger + redirige vers /login')
	await handleLogin(page, userMail, userPassword)
	await goToTerms(page);
	// const DropDownMenu = page.locator('#menu');
	// await DropDownMenu.waitFor({ state: 'visible' });
	// await DropDownMenu.click()
	await openDropDownMenu(page)
	// On prépare l'écoute de la réponse du back AVANT le clic
	const logOutResponse = page.waitForResponse(
		(response) => response.url().includes('/api/logout/') && response.request().method() === 'POST'
	)
	const menuItem = page.locator('#out');
	await menuItem.click()

	expect((await logOutResponse).ok()).toBeTruthy()
	await expect(page).toHaveURL(/login/)
	// Le store est à l'état déconnecté : le menu burger n'est plus affiché
	await expect(page.getByRole('button', { name: 'Menu burger' })).toHaveCount(0)

})

test('test 9  déconnexion refusée par le back → message + reste sur /terms', async ({ page }) =>
{
	console.log('\x1b[36m test 9  déconnexion refusée par le back → message + reste sur /terms')
	console.log(`simulation d\'une erreur 599`)
	await handleLogin(page, userMail, userPassword)
	await goToTerms(page);
	await openDropDownMenu(page)
	// On simule une erreur 599 du back
	await page.route('**/api/logout/', (route) =>
		route.fulfill({ status: 599, json: { detail: 'erreur' } })
	)
	const menuItem = page.locator('#out');
	await menuItem.click()

	// Vérifie qu'un message d'alerte s'affiche pour informer l'utilisateur de l'échec
	await expect(page.getByRole('alert')).toContainText('Déconnexion impossible. Réessaie plus tard.')
	await expect(page).toHaveURL(/terms/)
})

test('test 10 déconnexion avec serveur injoignable → message réseau + reste sur /terms', async ({ page }) =>
{
	console.log('\x1b[36m test 10 déconnexion avec serveur injoignable → message réseau + reste sur /terms')
	await handleLogin(page, userMail, userPassword)
	await goToTerms(page);
	await openDropDownMenu(page)
	// On simule une coupure réseau : fetch lève une TypeError
	await page.route('**/api/logout/', (route) => route.abort())

	const menuItem = page.locator('#out');
	await menuItem.click()

	// Vérifie qu'un message d'alerte indique un problème de connexion au serveur
	await expect(page.getByRole('alert')).toContainText('Impossible de joindre le serveur. Réessaie plus tard.')
	await expect(page).toHaveURL(/terms/)
})
>>>>>>> 5977358 (1- modif de tous les tchat en chat pour l\'integration du code de Ferdinand)
