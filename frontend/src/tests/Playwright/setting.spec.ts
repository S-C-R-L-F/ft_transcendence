import { test, expect } from './fixtures_Log_Back';
import { type Page } from '@playwright/test'
import { handleLogin, openDropDownMenu, findmenuItem, goToSetting } from './helpers'

// Force l'exécution séquentielle des tests de ce fichier un par un
test.describe.configure({ mode: 'serial' });

const userMail = 'Hello66@yahoo.fr';
const userPassword = 'aaaaaaA0&';

//Test 0 : Vérifie que la page /profil n'est pas accessible avant connexion
test('test 0 : Vérifie que la page /profil n\'est pas accessible avant connexion', async ({ page }) =>
{
	await page.goto('/settings');
	await expect(page).toHaveURL('/');
})

//Test 1 : Vérifie que le store se met a jour si l'auth differe
test('test 1 : Vérifie que le store se met a jour si l\'auth differe', async ({  page, }) => 
{
	console.log('\x1b[36m Test 1 : Le store se met à jour avec les nouvelles infos utilisateur')
    await handleLogin(page, userMail, userPassword);
    // 2. Intercepte /api/auth/session/ pour renvoyer de nouvelles infos utilisateur
    await page.route('https://localhost:8443/api/auth/session/', async (route) => {
      if (route.request().method() === 'POST') 
	  {
        await route.fulfill({
        	status: 200,
         	contentType: 'application/json',
         	body: JSON.stringify({
            	authenticated: true,
            	user: {
              		id: 1,
              		username: 'pseudo_mis_a_jour',
              		email: 'misajour@example.com',
              		avatar: null,
            	},
          	}),
        });
      } 
	  else
        await route.continue();
    });

    await page.goto('/settings');
    await expect(page).toHaveURL('/settings');
});
// Vérifie deconnection si back retourn delog avec authenticated false
test('Test 2 : entre dans if (!sessionInfo), déconnecte et retourne "/" quand authenticated est false', async ({ page, }) => {
    console.log('\x1b[36m Test 2 : Le store se met à jour avec les nouvelles infos utilisateur')
    await handleLogin(page, userMail, userPassword);

    // 2. Simuler une session non authentifiée côté back -> getCookieInfoFromBack() retourne null
    await page.route('https://localhost:8443/api/auth/session/', async (route) => {
      if (route.request().method() === 'POST') {
        await route.fulfill({
          	status: 200,
          	contentType: 'application/json',
          	body: JSON.stringify({
            	authenticated: false,
            	user: null,
          	}),
        });
     } 
	  else 
        await route.continue();
    });

    await page.goto('/settings');

    // 4. Vérifier la redirection vers '/'
    await expect(page).toHaveURL('/');
});

// Test du Footer (App.vue)
test('test 3 : Verifie le lien du footer Conditions d\'utilisation', async ({ page }) =>
{
	await handleLogin(page, userMail, userPassword)
	await goToSetting(page);
	console.log('\x1b[36m Test 3 : Le lien du footer redirige vers /terms')
	const footerLink = page.locator('#link-terms');
	await footerLink.click()
	await expect(page).toHaveURL(/terms/)
})

test('test 4 : Verifie le lien du footer Politique de confidentialité', async ({ page }) =>
{
	await handleLogin(page, userMail, userPassword)
	await goToSetting(page);
	console.log('\x1b[36m Test 4 : Le lien du footer redirige vers /privacy')
	const footerLink = page.locator('#link-privacy');
	await footerLink.click()
	await expect(page).toHaveURL(/privacy/)
})

test('test 5 : Verifie le lien du footer À propos', async ({ page }) =>
{
	await handleLogin(page, userMail, userPassword)
	await goToSetting(page);
	console.log('\x1b[36m Test 5 : Le lien du footer redirige vers /about')
	const footerLink = page.locator('#link-about');
	await footerLink.click()
	await expect(page).toHaveURL(/about/)
})

// Verifie les élement du menu burger
test("test 6 : menu burger: item Profil est masquée sur /setting", async ({ page }) =>
{
	const menuLinks = [
		{ name: 'dash', url: /dashboard/, text:  'Dashboard'},
		{ name: 'tch', url: /tchat/, text: 'Tchat' },
		{ name: 'tic', url: /tictactoe/, text: 'Tictactoe' },
		{ name: 'prof', url: /profil/, text: 'Profil' },
		{ name: 'out', text: 'Déconnexion' },
	];
	await handleLogin(page, userMail, userPassword)
	await goToSetting(page);
	console.log('\x1b[36m Test 9 : le lien setting n\'existe pas dans le menu burger');
	const DropDownMenu = page.locator('#menu');
	await DropDownMenu.click();

	for (const menuLink of menuLinks)
	{
		const menuItem = page.locator(`#${menuLink.name}`);
		const text = await menuItem.textContent();
		await expect(menuItem).toHaveCount(1);
		console.log(`l\'item ${text} existe dans le menu burger`);

	}
	const menuItem = page.locator('#sett');
	await expect (menuItem).toHaveCount(0);
	console.log(`l\'item Profil n\'existe dans le menu burger`);
})

// Test 7 les liens du menu burger (DropDownMenu.vue) ---
const menuLinks = [
	{ name: 'dash', url: /dashboard/, text:  'Dashboard'},
	{ name: 'tch', url: /tchat/, text: 'Tchat' },
	{ name: 'tic', url: /tictactoe/, text: 'Tictactoe' },
	{ name: 'prof', url: /profil/, text: 'Profil' },
	//{ name: 'out', text: 'Déconnexion' },
]
menuLinks.forEach((menuLink, index) => 
{
	let currentI = 1 + index;
	test(`menu : ${menuLink.name}`, async ({ page }) =>
		{
	await handleLogin(page, userMail, userPassword)
	await goToSetting(page);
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
	console.log('\x1b[36m test 8 déconnexion réussie via menu burger + redirige vers /login')
	await handleLogin(page, userMail, userPassword)
	await goToSetting(page);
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

//simulation d'un refus de logOut du back (599)
test('test 9  déconnexion refusée par le back → message + reste sur /setting', async ({ page }) =>
{
	console.log('\x1b[36m test 9  déconnexion refusée par le back → message + reste sur /setting')
	console.log(`simulation d\'une erreur 599`)
	await handleLogin(page, userMail, userPassword)
	await goToSetting(page);
	await openDropDownMenu(page)
	// On simule une erreur 599 du back
	await page.route('**/api/logout/', (route) =>
		route.fulfill({ status: 599, json: { detail: 'erreur' } })
	)
	const menuItem = page.locator('#out');
	await menuItem.click()

	// Vérifie qu'un message d'alerte s'affiche pour informer l'utilisateur de l'échec
	await expect(page.getByRole('alert')).toContainText('Déconnexion impossible. Réessaie plus tard.')
	await expect(page).toHaveURL(/setting/)
})

test('test 10 déconnexion avec serveur injoignable → message réseau + reste sur /setting', async ({ page }) =>
{
	console.log('\x1b[36m test 10 déconnexion avec serveur injoignable → message réseau + reste sur /setting')
	await handleLogin(page, userMail, userPassword)
	await goToSetting(page);
	await openDropDownMenu(page)
	// On simule une coupure réseau : fetch lève une TypeError
	await page.route('**/api/logout/', (route) => route.abort())

	const menuItem = page.locator('#out');
	await menuItem.click()

	// Vérifie qu'un message d'alerte indique un problème de connexion au serveur
	await expect(page.getByRole('alert')).toContainText('Impossible de joindre le serveur. Réessaie plus tard.')
	await expect(page).toHaveURL(/setting/)
})