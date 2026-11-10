/*
 * Tests de déconnexion et de gestion des cookies d'authentification.
 *
 * Vérifications effectuées :
 *
 * Test 1 à 7 Déconnexion depuis toutes les pages protégées et publiques :
 *	(/dashboard /tictactoe /tchat /profil /terms /privacy /about)
 *    Après la déconnexion :
 *    - le cookie access_token est supprimé ;
 *    - le cookie refresh_token est supprimé ;
 *    - le cookie csrftoken reste présent et non vide ;
 *    - l'utilisateur est redirigé vers /login.
 *
 * Test 8 Vérification que le refresh token est blacklisté après la déconnexion.
 *
 * Test 9 Simulation d'une erreur serveur pendant la déconnexion :
 *    - affichage d'un message d'erreur ;
 *    - maintien de l'utilisateur sur la page courante ;
 *
 * Test 10  Vérification qu'un refresh token invalide ou expiré est refusé
 *    par le serveur avec une réponse HTTP 401.
 *
 * Test 11 à 17 Vérification de la déconnexion via le menu burger depuis toutes les pages.
 */

import { test, expect } from './fixtures_Log_Back';
import { type Page } from '@playwright/test'
import { handleLogin, handleLogout, openDropDownMenu, goToDashboard, goToTchat, goToTictactoe } from './helpers'

// Force l'exécution séquentielle des tests de ce fichier un par un
test.describe.configure({ mode: 'serial' });

const userMail = 'Hello66@yahoo.fr';
const userPassword = 'aaaaaaA0&';


// Test 1 - 7 : verifie aprés deconnexion suppression acces/refresh & présence CSRF depuis toutes les pages
const pages = ['/dashboard', '/tictactoe', '/tchat', '/profil', '/terms', '/privacy', '/about'];
let i = 1;
for (const route of pages)
{
	test(`test ${i}: déco depuis ${route}  verifie suppression acces/refresh & présence CSRF`, async ({ page }) =>{
		console.log(`test ${i} : aprés deco depuis ${route} verifie suppression acces/refresh & présence CSRF `)

		await handleLogin(page, userMail, userPassword)
		const cookies = await page.context().cookies();

		const accessCookie = cookies.find(cookie => cookie.name === 'access_token');
		const refreshCookie = cookies.find(cookie => cookie.name === 'refresh_token');
		const csrfCookie = cookies.find(cookie => cookie.name === 'csrftoken');

		expect(accessCookie).toBeDefined();
		expect(refreshCookie).toBeDefined();
		expect(csrfCookie).toBeDefined();
		
		const cookieBefore = cookies.map(cookie => cookie.name);
		console.log('APRES LOGIN - NOMS DES COOKIES REÇUS :', cookieBefore);

		await page.goto(route)
		await handleLogout(page);
		const cookies2 = await page.context().cookies();

		// Vérifie que le cookie "token" a été supprimé
		const accessCookie2 = cookies2.find(cookie => cookie.name === 'access_token');
		const refreshCookie2 = cookies2.find(cookie => cookie.name === 'refresh_token');
		const csrfCookie2 = cookies2.find(cookie => cookie.name === 'csrftoken');

		expect(accessCookie2).toBeUndefined();
		expect(refreshCookie2).toBeUndefined();
		expect(csrfCookie2).toBeDefined();
		// verifie que crsf n'est pas vide
		expect(csrfCookie2?.value).toBeTruthy();

		const cookieAfter = cookies2.map(cookie => cookie.name);
	console.log('APRES LOGOUT - NOMS DES COOKIES REÇUS :', cookieAfter);
		// console.log(`present: csrftoken, absent: access_token, refresh_token`);
		i++;
	})
}

// Test 8 : Verification que le refresh token est blacklisté après la déconnexion
// Simule une tentative de connexion avec un refresh token volé
test('Test 8 : Verification que le refresh token est blacklisté après la déconnexion', async ({ page }) =>
{
  	console.log('test 8 : Verification que le refresh token est blacklisté après la déconnexion')
	await handleLogin(page, userMail, userPassword);

	// on fait une copie du refresh token (Playwright peut lire les cookies httpOnly)
	const cookiesBeforeLogOut = await page.context().cookies();
	const oldRefreshCookie = cookiesBeforeLogOut.find(cookie => cookie.name === 'refresh_token');
	expect(oldRefreshCookie).toBeDefined();

	// on écoute en attente d'une réponse du back
	const logOutResponsePromise = page.waitForResponse('**/api/logout/**');
	// on se decionnecte
	handleLogout(page);
	// on attend la reponse
	const logOutResponse = await logOutResponsePromise;
	// on verifie que la reponse est ok
	expect(logOutResponse.ok()).toBe(true);

	// on récupère un token CSRF valide en appelant l'API /api/csrf/
	await page.request.get('/api/csrf/');
	const cookiesNow = await page.context().cookies();
	const csrfToken = cookiesNow.find(cookie => cookie.name === 'csrftoken')?.value ?? '';
	
	// on remet le vieux refresh token dans le navigateur
	await page.context().addCookies([oldRefreshCookie!]);

	// on rejoue le refresh avec le vieux token
	const refreshResponse = await page.request.post('/api/token/refresh/', {
		headers: {
			'X-CSRFToken': csrfToken,
			Referer: 'https://localhost:8443/',
		},
	});
	console.log('status :', refreshResponse.status());
	console.log('body :', await refreshResponse.text())
	expect(refreshResponse.status()).toBe(401);
})


// TETS 9 : Simule, lors d'un logout, le serveur qui rejette la requête (back renvoie un statut et un message)
// Verifie que le front recoit bien le statut et le message(affiché dans l'UI), reste sur la page de login et ne plante pas
test('test 9 : Simule, lors d\'un logout, le serveur qui rejette la requête', async ({ page }) => {
  console.log('TESTS 9 : SIMULE SERVEUR REJETTANT REQUETE LORS LOGOUT, CHECKE STATUT ET MESSAGE');
  const error = 599;
  const msgerror = 'Message renvoyé par le back.';

  // On sse connecte
  await handleLogin(page, userMail, userPassword);
  // On intercepte la route de logout pour simuler une réponse d'erreur du serveur
  await page.route('**/api/logout/**', async route => {
	await route.fulfill({
	  status: error,
	  contentType: 'application/json',
	  body: JSON.stringify({ detail: msgerror }),
	})
  });
  // On se déconnecte sans le check expect(/login/) de handleLogout pour ne pas planter le test
  await openDropDownMenu(page)
  // On prépare l'écoute de la réponse du back AVANT le clic
  const logOutResponsePromise = page.waitForResponse(
	(response) => response.url().includes('/api/logout/') && response.request().method() === 'POST'
  )
  const menuItem = page.locator('#out');
  await menuItem.click()
  
  const logOutResponse = await logOutResponsePromise;
  
  // Le statut est bien celui simulé (599 n'est pas "ok", donc pas de .ok() ici)
  expect(logOutResponse.status()).toBe(error);
  const data = await logOutResponse.json();
  
//   await expect(page.getByText(msgerror)).toBeVisible();
  await expect(page.getByRole('alert')).toBeVisible();

  // expect((await logOutResponse).ok()).toBeTruthy()
  console.log(`Envoyé par le Back : Statut : ${error}, Message : ${msgerror}`);
  console.log(`Reçu par le Front : Statut : ${logOutResponse.status()}, Message : ${data.detail}`);

  // 4. On s'assure qu'on est bien resté sur la page de login
  await expect(page).toHaveURL(/dashboard/);
});



// Test 10 : Verification que le refresh token expiré est refusé
test('Test 10 : Verification que le refresh token expiré est refusé alors que l\'utilisateur est connecté', async ({ page }) =>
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

	console.log('status :', refreshResponse.status(), '| (attendu 401)');
	console.log('body :', await refreshResponse.text());

	expect(refreshResponse.status()).toBe(401);
})


// const pages = ['/dashboard', '/tictactoe', '/tchat', '/profil', '/terms', '/privacy', '/about'];
// Test 11 - 17: verification de la deconnexion depuis toutes les pages du site via le menu burger
let j = 11;
for (const route of pages)
{
	test(`test ${j}: déconnexion via le menu burger de ${route}`, async ({ page }) =>
	{
		console.log('test ${j}:déconnexion réussie via menu burger de ${route} + redirige vers /login')
		await handleLogin(page, userMail, userPassword)

		await page.goto(route)
		await openDropDownMenu(page)

		// On prépare l'écoute de la réponse du back AVANT le clic
		const logOutResponse = page.waitForResponse(
			(response) => response.url().includes('/api/logout/') && response.request().method() === 'POST'
		)
		// on cible le bouton de déconnexion dans le menu burger
		const menuItem = page.locator('#out');
		await menuItem.click()

		expect((await logOutResponse).ok()).toBeTruthy()
		await expect(page).toHaveURL(/login/)
		// Le store est à l'état déconnecté : le menu burger n'est plus affiché
		await expect(page.getByRole('button', { name: 'Menu burger' })).toHaveCount(0)
		j++;
	})
}




test('test 18 : Simulation déconnexion refusée par le back → message + reste sur /dashboard', async ({ page }) =>
{
	console.log('test 18  déconnexion refusée par le back → message + reste sur /dashboard')
	console.log(`simulation d\'une erreur 500`)
	await handleLogin(page, userMail, userPassword)
	await openDropDownMenu(page)
	// On simule une erreur 500 du back
	await page.route('**/api/logout/', (route) =>
		route.fulfill({ status: 500, json: { detail: 'erreur' } })
	)
	const menuItem = page.locator('#out');
	await menuItem.click()

	// Vérifie qu'un message d'alerte s'affiche pour informer l'utilisateur de l'échec
	await expect(page.getByRole('alert')).toContainText('Déconnexion impossible. Réessaie plus tard.')
	await expect(page).toHaveURL(/dashboard/)
})

test('test 19 : Simulation déconnexion avec serveur injoignable → message réseau + reste sur /dashboard', async ({ page }) =>
{
	console.log('test 19 déconnexion avec serveur injoignable → message réseau + reste sur /dashboard')
	await handleLogin(page, userMail, userPassword)
	await openDropDownMenu(page)
	// On simule une coupure réseau : fetch lève une TypeError
	await page.route('**/api/logout/', (route) => route.abort())

	const menuItem = page.locator('#out');
	await menuItem.click()

	// Vérifie qu'un message d'alerte indique un problème de connexion au serveur
	await expect(page.getByRole('alert')).toContainText('Impossible de joindre le serveur. Réessaie plus tard.')
	await expect(page).toHaveURL(/dashboard/)
})

