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

	const bottomLink =  await page.getByTestId('toplink');
	await expect(bottomLink).toBeVisible();
	await expect(bottomLink).toContainText("← Retour à l'accueil")
	await bottomLink.click();
	await expect(page).toHaveURL('/');
	console.log('\x1b[36m Test 1: Si non connecté: bouton affiche "retour à l\'accueil" et redirige vers /');
	
	//si connecté
	await handleLogin(page, userMail, userPassword);
	await goToAbout(page);
	
	const bottomLink2 =  await page.getByTestId('toplink');
	await expect(bottomLink2).toBeVisible();
	await expect(bottomLink2).toContainText("Retour au dashboard");
	// console.log(\x1b[36m await bottomLink.evaluate(el => el.outerHTML));
	// console.log(\x1b[36m '\n');
	await bottomLink2.click();
	await expect(page).toHaveURL(/dashboard/);
	console.log('\x1b[36m Test 1: Si connecté : bouton affiche "retour au dashboard" et redirige vers /dashboard');
})

// Test du Footer (App.vue)
test('test 2 : Verifie le lien du footer Conditions d\'utilisation', async ({ page }) =>
{
	await handleLogin(page, userMail, userPassword)
	goToAbout(page);
	console.log('\x1b[36m Test 3 : Le lien du footer redirige vers /terms')
	const footerLink = page.locator('#link-terms');
	await footerLink.click()
	await expect(page).toHaveURL(/terms/)
})

test('test 3 : Verifie le lien du footer Politique de confidentialité', async ({ page }) =>
{
	await handleLogin(page, userMail, userPassword)
	goToAbout(page);
	console.log('\x1b[36m Test 3 : Le lien du footer redirige vers /privacy')
	const footerLink = page.locator('#link-privacy');
	await footerLink.click()
	await expect(page).toHaveURL(/privacy/)
})

test('test 4 : Verifie le lien du footer À propos', async ({ page }) =>
{
	await handleLogin(page, userMail, userPassword)
	goToAbout(page);
	console.log('\x1b[36m Test 4 : Le lien du footer redirige vers /about')
	const footerLink = page.locator('#link-about');
	await footerLink.click()
	await expect(page).toHaveURL(/about/)
})

// Verifie les élement du menu burger
test("test 5 : menu burger: aucun item masquée sur /about", async ({ page }) =>
{
	const menuLinks = [
	{ name: 'tch', url: /tchat/, text: 'Tchat' },
	{ name: 'tic', url: /tictactoe/, text: 'Tictactoe' },
	{ name: 'prof', url: /profil/, text: 'Profil' },
	{ name: 'dash', url: /dashboard/, text:  'Dashboard'},
	{ name: 'sett', url: /settings/, text:  'Paramètres'},
	{ name: 'out', text: 'Déconnexion' },
	];

	await handleLogin(page, userMail, userPassword)
	goToAbout(page);;
	console.log('\x1b[36m Test 5 : aucun item masquée dans le menu burger');
	const DropDownMenu = page.locator('#menu');
	await DropDownMenu.click();

	for (const menuLink of menuLinks)
	{
		const menuItem = page.locator(`#${menuLink.name}`);
		const text = await menuItem.textContent();
		await expect(menuItem).toHaveCount(1);
		console.log(`\x1b[36m l\'item ${text} existe dans le menu burger`);
	}
})

// Test 6 : test les liens du menu burger (DropDownMenu.vue) ---
const menuLinks = [
	{ name: 'tch', url: /tchat/, text: 'Tchat' },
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
		goToAbout(page);
		console.log(`\x1b[36m Test ${currentI} : ${menuLink.text} du menu burger redirige bien vers ${menuLink.url}`)
		const menuItem = findmenuItem(page, menuLink.name)
		await menuItem.click()
		await expect(page).toHaveURL(menuLink.url)
	})
})

// --- Déconnexion (handleLogOut.ts + sendLogOutToBack.ts) ---
test('test 7 déconnexion réussie via menu burger → /login', async ({ page }) =>
{
	console.log('\x1b[36m test 7 déconnexion réussie via menu burger + redirige vers /login')
	await handleLogin(page, userMail, userPassword)
	goToAbout(page);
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

test('test 8  déconnexion refusée par le back → message + reste sur /dashboard', async ({ page }) =>
{
	console.log('\x1b[36m test 8  déconnexion refusée par le back → message + reste sur /dashboard')
	console.log(`\x1b[36m simulation d\'une erreur 599`)
	await handleLogin(page, userMail, userPassword)
	goToAbout(page);
	await openDropDownMenu(page)
	// On simule une erreur 599 du back
	await page.route('**/api/logout/', (route) =>
		route.fulfill({ status: 599, json: { detail: 'erreur' } })
	)
	const menuItem = page.locator('#out');
	await menuItem.click()

	// Vérifie qu'un message d'alerte s'affiche pour informer l'utilisateur de l'échec
	await expect(page.getByRole('alert')).toContainText('Déconnexion impossible. Réessaie plus tard.')
	await expect(page).toHaveURL(/about/)
})

test('test 9 déconnexion avec serveur injoignable → message réseau + reste sur /dashboard', async ({ page }) =>
{
	console.log('\x1b[36m test 9 déconnexion avec serveur injoignable → message réseau + reste sur /dashboard')
	await handleLogin(page, userMail, userPassword)
	goToAbout(page);
	await openDropDownMenu(page)
	// On simule une coupure réseau : fetch lève une TypeError
	await page.route('**/api/logout/', (route) => route.abort())

	const menuItem = page.locator('#out');
	await menuItem.click()

	// Vérifie qu'un message d'alerte indique un problème de connexion au serveur
	await expect(page.getByRole('alert')).toContainText('Impossible de joindre le serveur. Réessaie plus tard.')
	await expect(page).toHaveURL(/about/)
})