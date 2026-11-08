/*
Tests de la page Privacy (connexion via connect_Helpers)

Verification des redirection vers
  - bouton Jouer (carte TicTacToe)               → /tictactoe
  - bouton Discuter (carte Tchat)                → /tchat

Verification des redirection vers les liens du footer d'App.vue
  - lien Conditions d'utilisation                → /terms
  - lien Politique de confidentialité            → /privacy
  - lien À propos                                → /about

Verification des item du menu burger
	- Dashboard
	- Tchat
	- Tic Tac Toe 
	- Profil
	- Déconnexion

Verification de la connexion aux item du menu burger (DropDownMenu.vue)
  - Dashboard                             → /dashboard
  - Tchat                                 → /tchat
  - Tic Tac Toe                           → /tictactoe
  - Profil                                → /profil


Déconnexion (handleLogOut.ts + sendLogOutToBack.ts)
  - déconnexion réussie                          → /login, menu burger disparu
  - back qui refuse (erreur 500 simulée)         → message d'erreur, reste sur /dashboard
  - serveur injoignable (réseau coupé simulé)    → message d'erreur, reste sur /dashboard
*/
import { test, expect } from './fixtures_Log_Back';
import { type Page } from '@playwright/test'
import { handleLogin } from './helper_connect'
import { openDropDownMenu, findmenuItem, goToPrivacy } from './helpers'

// Force l'exécution séquentielle des tests de ce fichier un par un
test.describe.configure({ mode: 'serial' });

const userMail = 'Hello66@yahoo.fr';
const userPassword = 'aaaaaaA0&';

// Test des liens "← retour au dashboard" (Dashboard.vue)
test('test 1 : Verifie le boutton retour au dashboard 1', async ({ page }) =>
{
	//si non connecté
	await goToPrivacy(page);

	const bottomLink =  await page.getByTestId('toplink');
	await expect(bottomLink).toBeVisible();
	await expect(bottomLink).toContainText("Retour à l'accueil")
	await bottomLink.click();
	await expect(page).toHaveURL('/');
	console.log('Test 1: Si non connecté: bouton du haut affiche "retour à l\'accueil" et redirige vers /');
	
	//si connecté
	await handleLogin(page, userMail, userPassword);
	await goToPrivacy(page);
	
	const bottomLink2 =  await page.getByTestId('toplink');
	await expect(bottomLink2).toBeVisible();
	await expect(bottomLink2).toContainText("Retour au dashboard");
	// console.log(await bottomLink.evaluate(el => el.outerHTML));
	// console.log('\n');
	await bottomLink2.click();
	await expect(page).toHaveURL(/dashboard/);
	console.log('Test 1: Si connecté : bouton du bas affiche "retour au dashboard" et redirige vers /dashboard');
})

test('test 2 : Verifie le boutton retour au dashboard 2', async ({ page }) =>
{	
	//si non connecté
	await goToPrivacy(page);

	const bottomLink =  await page.getByTestId('bottomlink');
	await expect(bottomLink).toBeVisible();
	await expect(bottomLink).toContainText("Retour à l'accueil")
	await bottomLink.click();
	await expect(page).toHaveURL('/');
	console.log('Test 2: Si non connecté: bouton du bas affiche "retour à l\'accueil" et redirige vers /')
	
	//si connecté
	await handleLogin(page, userMail, userPassword);
	await goToPrivacy(page);

	const bottomLink2 =  await page.getByTestId('bottomlink');
	await expect(bottomLink2).toBeVisible();
	await expect(bottomLink2).toContainText("Retour au dashboard");
	// console.log(await bottomLink.evaluate(el => el.outerHTML));
	// console.log('\n');
	await bottomLink.click();
	await expect(page).toHaveURL(/dashboard/);
	console.log('Test 2: Si connecté: bouton du bas affiche "retour au dashboard" et redirige vers /dashboard')
})

// Test du Footer (App.vue)
test('test 3 : Verifie le lien du footer Conditions d\'utilisation', async ({ page }) =>
{
	await handleLogin(page, userMail, userPassword)
	goToPrivacy(page);
	console.log('Test 3 : Le lien du footer redirige vers /terms')
	const footerLink = page.locator('#link-terms');
	await footerLink.click()
	await expect(page).toHaveURL(/terms/)
})

test('test 4 : Verifie le lien du footer Politique de confidentialité', async ({ page }) =>
{
	await handleLogin(page, userMail, userPassword)
	goToPrivacy(page);
	console.log('Test 4 : Le lien du footer redirige vers /privacy')
	const footerLink = page.locator('#link-privacy');
	await footerLink.click()
	await expect(page).toHaveURL(/privacy/)
})

test('test 5 : Verifie le lien du footer À propos', async ({ page }) =>
{
	await handleLogin(page, userMail, userPassword)
	goToPrivacy(page);
	console.log('Test 5 : Le lien du footer redirige vers /about')
	const footerLink = page.locator('#link-about');
	await footerLink.click()
	await expect(page).toHaveURL(/about/)
})

// Verifie les élement du menu burger
test("test 6 : menu burger: aucun item masquée sur /terms", async ({ page }) =>
{
	const menuLinks = [
	{ name: 'tch', url: /tchat/, text: 'Tchat' },
	{ name: 'tic', url: /tictactoe/, text: 'Tictactoe' },
	{ name: 'prof', url: /profil/, text: 'Profil' },
	{ name: 'dash', url: /dashboard/, text:  'Dashboard'},
	{ name: 'out', text: 'Déconnexion' },
	];

	await handleLogin(page, userMail, userPassword)
	goToPrivacy(page);;
	console.log('Test 6 : aucun item masquée dans le menu burger');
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

// Test les liens du menu burger (DropDownMenu.vue) ---
const menuLinks = [
	{ name: 'tch', url: /tchat/, text: 'Tchat' },
	{ name: 'tic', url: /tictactoe/, text: 'Tictactoe' },
	{ name: 'prof', url: /profil/, text: 'Profil' },
	{ name: 'dash', url: /dashboard/, text:  'Dashboard'},
	// { name: 'out', text: 'Déconnexion' },
]
menuLinks.forEach((menuLink, index) => 
{
	const currentI = 7 + index;
	test(`menu : ${menuLink.name}`, async ({ page }) =>
	{
		await handleLogin(page, userMail, userPassword)
		goToPrivacy(page);
		console.log(`Test ${currentI} : ${menuLink.text} du menu burger redirige bien vers ${menuLink.url}`)
		const menuItem = findmenuItem(page, menuLink.name)
		await menuItem.click()
		await expect(page).toHaveURL(menuLink.url)
	})
})

// --- Déconnexion (handleLogOut.ts + sendLogOutToBack.ts) ---
test('test 11 déconnexion réussie via menu burger → /login', async ({ page }) =>
{
	console.log('test 11 déconnexion réussie via menu burger + redirige vers /login')
	await handleLogin(page, userMail, userPassword)
	goToPrivacy(page);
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

test('test 12  déconnexion refusée par le back → message + reste sur /dashboard', async ({ page }) =>
{
	console.log('test 12  déconnexion refusée par le back → message + reste sur /dashboard')
	console.log(`simulation d\'une erreur 500`)
	await handleLogin(page, userMail, userPassword)
	goToPrivacy(page);
	await openDropDownMenu(page)
	// On simule une erreur 500 du back
	await page.route('**/api/logout/', (route) =>
		route.fulfill({ status: 500, json: { detail: 'erreur' } })
	)
	const menuItem = page.locator('#out');
	await menuItem.click()

	// Vérifie qu'un message d'alerte s'affiche pour informer l'utilisateur de l'échec
	await expect(page.getByRole('alert')).toContainText('Déconnexion impossible. Réessaie plus tard.')
	await expect(page).toHaveURL(/privacy/)
})

test('test 13 déconnexion avec serveur injoignable → message réseau + reste sur /dashboard', async ({ page }) =>
{
	console.log('test 13 déconnexion avec serveur injoignable → message réseau + reste sur /dashboard')
	await handleLogin(page, userMail, userPassword)
	goToPrivacy(page);
	await openDropDownMenu(page)
	// On simule une coupure réseau : fetch lève une TypeError
	await page.route('**/api/logout/', (route) => route.abort())

	const menuItem = page.locator('#out');
	await menuItem.click()

	// Vérifie qu'un message d'alerte indique un problème de connexion au serveur
	await expect(page.getByRole('alert')).toContainText('Impossible de joindre le serveur. Réessaie plus tard.')
	await expect(page).toHaveURL(/privacy/)
})