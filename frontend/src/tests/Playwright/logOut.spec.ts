/*
*  Test 1 : verifie apres connexion présence acces/refresh/SRF depuis toutes les pages
*  			verifie aprés deconnexion suppression acces/refresh & présence CSRF depuis toutes les pages
*  Test 2 
*/

import { test, expect } from './fixtures_Log_Back';
import { type Page } from '@playwright/test'
import { handleLogin } from './helper_connect'
import { openDropDownMenu, handleLogout, goToDashboard, goToTchat, goToTictactoe } from './helpers'

// Force l'exécution séquentielle des tests de ce fichier un par un
test.describe.configure({ mode: 'serial' });

const userMail = 'Hello66@yahoo.fr';
const userPassword = 'aaaaaaA0&';


// // Test 1 : verifie aprés deconnexion suppression acces/refresh & présence CSRF depuis toutes les pages
// const pages = ['/dashboard', '/tictactoe', '/tchat', '/profil', '/terms', '/privacy', '/about'];
// for (const route of pages)
// {
// 	let i = 1;
// 	test(`test ${i}: déco depuis ${route}  verifie suppression acces/refresh & présence CSRF`, async ({ page }) =>{
// 		console.log(`test ${i} : aprés deco depuis ${route} verifie suppression acces/refresh & présence CSRF `)

// 		await handleLogin(page, userMail, userPassword)
// 		const cookies = await page.context().cookies();

// 		const accessCookie = cookies.find(cookie => cookie.name === 'access_token');
// 		const refreshCookie = cookies.find(cookie => cookie.name === 'refresh_token');
// 		const csrfCookie = cookies.find(cookie => cookie.name === 'csrftoken');

// 		expect(accessCookie).toBeDefined();
// 		expect(refreshCookie).toBeDefined();
// 		expect(csrfCookie).toBeDefined();
		
// 		const cookieBefore = cookies.map(cookie => cookie.name);
// 		console.log('APRES LOGIN - NOMS DES COOKIES REÇUS :', cookieBefore);

// 		await page.goto(route)
// 		await handleLogout(page);
// 		const cookies2 = await page.context().cookies();

// 		// Vérifie que le cookie "token" a été supprimé
// 		const accessCookie2 = cookies2.find(cookie => cookie.name === 'access_token');
// 		const refreshCookie2 = cookies2.find(cookie => cookie.name === 'refresh_token');
// 		const csrfCookie2 = cookies2.find(cookie => cookie.name === 'csrftoken');

// 		expect(accessCookie2).toBeUndefined();
// 		expect(refreshCookie2).toBeUndefined();
// 		expect(csrfCookie2).toBeDefined();
// 		// verifie que crsf n'est pas vide
// 		expect(csrfCookie2?.value).toBeTruthy();

// 		const cookieAfter = cookies2.map(cookie => cookie.name);
// 	console.log('APRES LOGOUT - NOMS DES COOKIES REÇUS :', cookieAfter);
// 		// console.log(`present: csrftoken, absent: access_token, refresh_token`);
// 		i++;
// 	})
// }

// // Test 8 : Verification que le refresh token est blacklisté après la déconnexion
// // Simule une tentative de connexion avec un refresh token volé
// test('Test 8 : Verification que le refresh token est blacklisté après la déconnexion', async ({ page }) =>
// {
//   	console.log('test 8 : Verification que le refresh token est blacklisté après la déconnexion')
// 	await handleLogin(page, userMail, userPassword);

// 	// on fait une copie du refresh token (Playwright peut lire les cookies httpOnly)
// 	const cookiesBeforeLogOut = await page.context().cookies();
// 	const oldRefreshCookie = cookiesBeforeLogOut.find(cookie => cookie.name === 'refresh_token');
// 	expect(oldRefreshCookie).toBeDefined();

// 	// on écoute en attente d'une réponse du back
// 	const logOutResponsePromise = page.waitForResponse('**/api/logout/**');
// 	// on se decionnecte
// 	handleLogout(page);
// 	// on attend la reponse
// 	const logOutResponse = await logOutResponsePromise;
// 	// on verifie que la reponse est ok
// 	expect(logOutResponse.ok()).toBe(true);

// 	// on récupère un token CSRF valide en appelant l'API /api/csrf/
// 	await page.request.get('/api/csrf/');
// 	const cookiesNow = await page.context().cookies();
// 	const csrfToken = cookiesNow.find(cookie => cookie.name === 'csrftoken')?.value ?? '';
	
// 	// on remet le vieux refresh token dans le navigateur
// 	await page.context().addCookies([oldRefreshCookie!]);

// 	// on rejoue le refresh avec le vieux token
// 	const refreshResponse = await page.request.post('/api/token/refresh/', {
// 		headers: {
// 			'X-CSRFToken': csrfToken,
// 			Referer: 'https://localhost:8443/',
// 		},
// 	});
// 	console.log('status :', refreshResponse.status());
// 	console.log('body :', await refreshResponse.text())
// 	expect(refreshResponse.status()).toBe(401);
// })

// Test 9 : Verification si le refresh token est expiré alors que l'utilisateur est connecté
test('Test 9 : Verification que le refresh token expiré est refusé alors que l\'utilisateur est connecté', async ({ page }) =>
{
	console.log('test 9 : Verification que le refresh token expiré est refusé')
	await handleLogin(page, userMail, userPassword);

	// on récupère le refresh token actuel (on garde son domaine, son path, etc.)
	const cookiesBeforeExpire = await page.context().cookies();
	const refreshCookie = cookiesBeforeExpire.find(cookie => cookie.name === 'refresh_token');
	expect(refreshCookie).toBeDefined();

	// on écrase sa valeur par un faux token : même nom, même domaine, même path
	// donc le navigateur remplace l'ancien cookie
	await page.context().addCookies([{ ...refreshCookie!, value: 'faux.token.expire' }]);

	// on récupère un token CSRF valide
	await page.request.get('/api/csrf/');
	const cookiesNow = await page.context().cookies();
	const csrfToken = cookiesNow.find(cookie => cookie.name === 'csrftoken')?.value ?? '';

	// on tente un refresh avec le token invalide
	const refreshResponse = await page.request.post('/api/token/refresh/', {
		headers: {
			'X-CSRFToken': csrfToken,
			Referer: 'https://localhost:8443/',
		},
	});

	console.log('status :', refreshResponse.status());
	console.log('body :', await refreshResponse.text());

	expect(refreshResponse.status()).toBe(401);
})








// test('test 10 déconnexion via dashboard menu burger → /login', async ({ page }) =>
// {
// 	console.log('test 10 déconnexion réussie via menu burger + redirige vers /login')
// 	await handleLogin(page, userMail, userPassword)

// 	await openDropDownMenu(page)

// 	// On prépare l'écoute de la réponse du back AVANT le clic
// 	const logOutResponse = page.waitForResponse(
// 		(response) => response.url().includes('/api/logout/') && response.request().method() === 'POST'
// 	)
// 	// on cible le bouton de déconnexion dans le menu burger
// 	const menuItem = page.locator('#out');
// 	await menuItem.click()

// 	expect((await logOutResponse).ok()).toBeTruthy()
// 	await expect(page).toHaveURL(/login/)
// 	// Le store est à l'état déconnecté : le menu burger n'est plus affiché
// 	await expect(page.getByRole('button', { name: 'Menu burger' })).toHaveCount(0)
// })

// test('test 10 déconnexion via tchat menu burger → /login', async ({ page }) =>
// {
// 	console.log('test 10 déconnexion réussie via menu burger + redirige vers /login')
// 	await handleLogin(page, userMail, userPassword)

// 	goToTchat(page);

// 	await openDropDownMenu(page)

// 	// On prépare l'écoute de la réponse du back AVANT le clic
// 	const logOutResponse = page.waitForResponse(
// 		(response) => response.url().includes('/api/logout/') && response.request().method() === 'POST'
// 	)
// 	// on cible le bouton de déconnexion dans le menu burger
// 	const menuItem = page.locator('#out');
// 	await menuItem.click()

// 	expect((await logOutResponse).ok()).toBeTruthy()
// 	await expect(page).toHaveURL(/login/)
// 	// Le store est à l'état déconnecté : le menu burger n'est plus affiché
// 	await expect(page.getByRole('button', { name: 'Menu burger' })).toHaveCount(0)
// })

// test('test 10 déconnexion via tchat menu burger → /login', async ({ page }) =>
// {
// 	console.log('test 10 déconnexion réussie via menu burger + redirige vers /login')
// 	await handleLogin(page, userMail, userPassword)

// 	goToTictactoe(page);
	
// 	await openDropDownMenu(page)

// 	// On prépare l'écoute de la réponse du back AVANT le clic
// 	const logOutResponse = page.waitForResponse(
// 		(response) => response.url().includes('/api/logout/') && response.request().method() === 'POST'
// 	)
// 	// on cible le bouton de déconnexion dans le menu burger
// 	const menuItem = page.locator('#out');
// 	await menuItem.click()

// 	expect((await logOutResponse).ok()).toBeTruthy()
// 	await expect(page).toHaveURL(/login/)
// 	// Le store est à l'état déconnecté : le menu burger n'est plus affiché
// 	await expect(page.getByRole('button', { name: 'Menu burger' })).toHaveCount(0)
// })

// test('test 11  déconnexion refusée par le back → message + reste sur /dashboard', async ({ page }) =>
// {
// 	console.log('test 11  déconnexion refusée par le back → message + reste sur /dashboard')
// 	console.log(`simulation d\'une erreur 500`)
// 	await handleLogin(page, userMail, userPassword)
// 	await openDropDownMenu(page)
// 	// On simule une erreur 500 du back
// 	await page.route('**/api/logout/', (route) =>
// 		route.fulfill({ status: 500, json: { detail: 'erreur' } })
// 	)
// 	const menuItem = page.locator('#out');
// 	await menuItem.click()

// 	// Vérifie qu'un message d'alerte s'affiche pour informer l'utilisateur de l'échec
// 	await expect(page.getByRole('alert')).toContainText('Déconnexion impossible. Réessaie plus tard.')
// 	await expect(page).toHaveURL(/dashboard/)
// })

// test('test 12 déconnexion avec serveur injoignable → message réseau + reste sur /dashboard', async ({ page }) =>
// {
// 	console.log('test 12 déconnexion avec serveur injoignable → message réseau + reste sur /dashboard')
// 	await handleLogin(page, userMail, userPassword)
// 	await openDropDownMenu(page)
// 	// On simule une coupure réseau : fetch lève une TypeError
// 	await page.route('**/api/logout/', (route) => route.abort())

// 	const menuItem = page.locator('#out');
// 	await menuItem.click()

// 	// Vérifie qu'un message d'alerte indique un problème de connexion au serveur
// 	await expect(page.getByRole('alert')).toContainText('Impossible de joindre le serveur. Réessaie plus tard.')
// 	await expect(page).toHaveURL(/dashboard/)
// })

// test('test 14', async ({ page }) =>