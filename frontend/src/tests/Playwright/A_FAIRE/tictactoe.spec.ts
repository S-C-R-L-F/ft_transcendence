/*
Tests de la page TicTacToe (connexion via connect_Helpers)

Verification des redirection vers les liens du footer d'App.vue
  - lien Conditions d'utilisation                → /terms
  - lien Politique de confidentialité            → /privacy
  - lien À propos                                → /about

Verification des item du menu burger
	- Dashboard
	- Chat
	- Profil
	- Déconnexion
	- Tic Tac Toe  masquée sur /dashboard

Verification de la connexion aux item du menu burger (DropDownMenu.vue)
  - Dashboard                             → /dashboard
  - Chat                 		          → /chat
  - Profil                                → /profil
  - entrée Tic Tac Toe masquée sur /tictactoe

Déconnexion (handleLogOut.ts + sendLogOutToBack.ts)
  - déconnexion réussie                          → /login, menu burger disparu
  - back qui refuse (erreur 599 simulée)         → message d'erreur, reste sur /dashboard
  - serveur injoignable (réseau coupé simulé)    → message d'erreur, reste sur /dashboard
*/

/*
 * Tests fonctionnels restant à ajouter :
 *
 *    - affichage du lobby ;
 *    - entrée dans la file d'attente ;
 *    - lancement de la partie démo ;
 *    - alternance des joueurs X et O ;
 *    - impossibilité de jouer dans une case occupée ;
 *    - victoire horizontale, verticale et diagonale ;
 *    - match nul ;
 *    - blocage du plateau après la fin de la partie ;
 *    - demande de revanche ;
 *    - retour au menu principal ;
 *    - retour au dashboard.
 */


import { test, expect } from '../fixtures_Log_Back';
import { type Page } from '@playwright/test'
import { handleLogin, openDropDownMenu, findmenuItem, goToTictactoe } from '../helpers'

// Force l'exécution séquentielle des tests de ce fichier un par un
test.describe.configure({ mode: 'serial' });

const userMail = 'Hello66@yahoo.fr';
const userPassword = 'aaaaaaA0&';

test('test 0 : Vérifie que la page /tictactoe n\'est pas accessible avant connexion', async ({ page }) =>
{
	await page.goto('/tictactoe');
	await expect(page).toHaveURL('/');
})

// Test prévu : vérifier le bouton de retour vers le dashboard.
// Test des liens "← retour au dashboard" (Dashboard.vue)
// test('test 1 : Verifie le bouton retour au dashboard 1', async ({ page }) =>
// {
// 	await handleLogin(page, userMail, userPassword);
// 	await goToTictactoe(page);
	
// 	const bottomLink =  await page.getByTestId('toplink');
// 	await expect(bottomLink).toBeVisible();
// 	await expect(bottomLink).toContainText("Retour au dashboard");
// 	// console.log(await bottomLink.evaluate(el => el.outerHTML));
// 	// console.log('\n');
// 	await bottomLink.click();
// 	await expect(page).toHaveURL(/dashboard/);
// 	console.log('Test 1: bouton affiche "retour au dashboard" et redirige vers /dashboard');
// })

// test('test 2 : Verifie', async ({ page }) =>
// {

// })




// Test du Footer (App.vue)
test('test 3 : Verifie le lien du footer Conditions d\'utilisation', async ({ page }) =>
{
	await handleLogin(page, userMail, userPassword)
	await goToTictactoe(page);
	console.log('Test 3 : Le lien du footer redirige vers /terms')
	const footerLink = page.locator('#link-terms');
	await footerLink.click()
	await expect(page).toHaveURL(/terms/)
})

test('test 4 : Verifie le lien du footer Politique de confidentialité', async ({ page }) =>
{
	await handleLogin(page, userMail, userPassword)
	await goToTictactoe(page);
	console.log('Test 4 : Le lien du footer redirige vers /privacy')
	const footerLink = page.locator('#link-privacy');
	await footerLink.click()
	await expect(page).toHaveURL(/privacy/)
})

test('test 5 : Verifie le lien du footer À propos', async ({ page }) =>
{
	await handleLogin(page, userMail, userPassword)
	await goToTictactoe(page);
	console.log('Test 5 : Le lien du footer redirige vers /about')
	const footerLink = page.locator('#link-about');
	await footerLink.click()
	await expect(page).toHaveURL(/about/)
})

// Verifie les élement du menu burger
test("test 6 : menu burger: item Tictactoe est masquée sur /tictactoe", async ({ page }) =>
{
	const menuLinks = [
		{ name: 'dash', url: /dashboard/, text:  'Dashboard'},
		{ name: 'tch', url: /chat/, text: 'Chat' },
		// { name: 'tic', url: /tictactoe/, text: 'Tictactoe' },
		{ name: 'prof', url: /profil/, text: 'Profil' },
		{ name: 'sett', url: /settings/, text:  'Paramètres'},
		{ name: 'out', text: 'Déconnexion' },
	];
	await handleLogin(page, userMail, userPassword)
	await goToTictactoe(page);
	console.log('Test 9 : le lien Tic Tac Toe n\'existe pas dans le menu burger');
	const DropDownMenu = page.locator('#menu');
	await DropDownMenu.click();

	for (const menuLink of menuLinks)
	{
		const menuItem = page.locator(`#${menuLink.name}`);
		const text = await menuItem.textContent();
		await expect(menuItem).toHaveCount(1);
		console.log(`l\'item ${text} existe dans le menu burger`);

	}
	const menuItem = page.locator('#tic');
	await expect (menuItem).toHaveCount(0);
	console.log(`l\'item Tictactoe n\'existe dans le menu burger`);
})

// Test 7 les liens du menu burger (DropDownMenu.vue) ---
const menuLinks = [
	{ name: 'dash', url: /dashboard/, text:  'Dashboard'},
	{ name: 'tch', url: /chat/, text: 'Chat' },
	// { name: 'tic', url: /tictactoe/, text: 'Tictactoe' },
	{ name: 'prof', url: /profil/, text: 'Profil' },
	{ name: 'sett', url: /settings/, text:  'Paramètres'},
	// { name: 'out', text: 'Déconnexion' },
]
menuLinks.forEach((menuLink, index) => 
{
	let currentI = 1 + index;
	test(`menu : ${menuLink.name}`, async ({ page }) =>
		{
	await handleLogin(page, userMail, userPassword)
	await goToTictactoe(page);
	console.log(`Test 7.${currentI} : ${menuLink.text} du menu burger redirige bien vers ${menuLink.url}`)
	const menuItem = findmenuItem(page, menuLink.name)
	await menuItem.click()
	await expect(page).toHaveURL(menuLink.url)
	currentI++;
	})
})

// --- Déconnexion (handleLogOut.ts + sendLogOutToBack.ts) ---
test('test 8 déconnexion réussie via menu burger → /login', async ({ page }) =>
{
	console.log('test 8 déconnexion réussie via menu burger + redirige vers /login')
	await handleLogin(page, userMail, userPassword)
	await goToTictactoe(page);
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

test('test 9  déconnexion refusée par le back → message + reste sur /tictactoe', async ({ page }) =>
{
	console.log('test 9  déconnexion refusée par le back → message + reste sur /tictactoe')
	console.log(`simulation d\'une erreur 599`)
	await handleLogin(page, userMail, userPassword)
	await goToTictactoe(page);
	await openDropDownMenu(page)
	// On simule une erreur 599 du back
	await page.route('**/api/logout/', (route) =>
		route.fulfill({ status: 599, json: { detail: 'erreur' } })
	)
	const menuItem = page.locator('#out');
	await menuItem.click()

	// Vérifie qu'un message d'alerte s'affiche pour informer l'utilisateur de l'échec
	await expect(page.getByRole('alert')).toContainText('Déconnexion impossible. Réessaie plus tard.')
	await expect(page).toHaveURL(/tictactoe/)
})

test('test 10 déconnexion avec serveur injoignable → message réseau + reste sur /tictactoe', async ({ page }) =>
{
	console.log('test 10 déconnexion avec serveur injoignable → message réseau + reste sur /tictactoe')
	await handleLogin(page, userMail, userPassword)
	await goToTictactoe(page);
	await openDropDownMenu(page)
	// On simule une coupure réseau : fetch lève une TypeError
	await page.route('**/api/logout/', (route) => route.abort())

	const menuItem = page.locator('#out');
	await menuItem.click()

	// Vérifie qu'un message d'alerte indique un problème de connexion au serveur
	await expect(page.getByRole('alert')).toContainText('Impossible de joindre le serveur. Réessaie plus tard.')
	await expect(page).toHaveURL(/tictactoe/)
})