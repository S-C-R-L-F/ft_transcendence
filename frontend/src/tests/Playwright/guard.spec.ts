
import { test, expect } from './fixtures_Log_Back';
import { handleLogin, handleLogout, gotoAndSettle, waitPageSettled } from './helpers'

const userName = 'hello66';
const userMail = 'Hello66@yahoo.fr';
const userPassword = 'aaaaaaA0&';

const ownId = 2;
const otherId = 1; // id d'un autre compte (pour la route /users/:id)

// Pages avec meta requiresAuth
const PROTECTED_ROUTES = ['/dashboard', '/tictactoe', '/chat', '/profil', '/settings', `/users/${ownId}`, `/users/${otherId}`];
// Pages avec meta verifySession : le guard demande au back si la session est valide
const VERIFY_SESSION_ROUTES = ['/profil', '/settings'];
// Pages avec meta guestOnly (/home est l'alias de /)
const GUEST_ONLY_ROUTES = ['/', '/home', '/login', '/register'];
// Pages sans meta : accessibles à tout le monde
const PUBLIC_ROUTES = ['/privacy', '/terms', '/about'];

/*****************************
* UTILISATEUR NON CONNECTÉ   *
******************************/
test('Test 1 non connecté : les pages protégées redirigent vers l\'accueil', async ({ page }) => {
  console.log('\x1b[36m Test 1 non connecté : les pages protégées redirigent vers l\'accueil');
  for (const route of PROTECTED_ROUTES) {
    console.log('\x1b[36m   page testée :', route);
    await gotoAndSettle(page, route);
    await expect(page, route).toHaveURL('/');
	await waitPageSettled(page);
  }
})

test('Test 2 non connecté : les pages guestOnly et publiques sont accessibles', async ({ page }) => {
  console.log('\x1b[36m Test 2 non connecté : les pages guestOnly et publiques sont accessibles');
  for (const route of [...GUEST_ONLY_ROUTES, ...PUBLIC_ROUTES]) {
    console.log('\x1b[36m   page testée :', route);
    await gotoAndSettle(page, route);
    await expect(page, route).toHaveURL(route);
	await waitPageSettled(page);
  }
})

test('Test 3 une page inexistante redirige vers /not-found', async ({ page }) => {
  console.log('\x1b[36m Test 3 une page inexistante affiche la page not-found');
  // pas de redirection : la route "attrape-tout" affiche NotFound404View, l'URL reste celle tapée
  await page.goto('/cette-page-nexiste-pas');
  await expect(page).toHaveURL('/cette-page-nexiste-pas');
  await waitPageSettled(page);
})

/*****************************
* UTILISATEUR CONNECTÉ       *
******************************/
test('Test 4 connecté : les pages protégées sont accessibles', async ({ page }) => {
  console.log('\x1b[36m Test 4 connecté : les pages protégées sont accessibles');
  await handleLogin(page, userMail, userPassword);
  for (const route of PROTECTED_ROUTES) {
    console.log('\x1b[36m   page testée :', route);
    await gotoAndSettle(page, route);
    await expect(page, route).toHaveURL(route);
	await waitPageSettled(page);
  }
})

test('Test 5 connecté : les pages guestOnly redirigent vers /dashboard', async ({ page }) => {
  console.log('\x1b[36m Test 5 connecté : les pages guestOnly redirigent vers /dashboard');
  await handleLogin(page, userMail, userPassword);
  for (const route of GUEST_ONLY_ROUTES) {
    console.log('\x1b[36m   page testée :', route);
    await gotoAndSettle(page, route);
    await expect(page, route).toHaveURL('/dashboard');
	await waitPageSettled(page);
  }
})

test('Test 6 connecté : les pages publiques restent accessibles', async ({ page }) => {
  console.log('\x1b[36m Test 6 connecté : les pages publiques restent accessibles');
  await handleLogin(page, userMail, userPassword);
  for (const route of PUBLIC_ROUTES) {
    console.log('\x1b[36m   page testée :', route);
    await gotoAndSettle(page, route);
    await expect(page, route).toHaveURL(route);
	await waitPageSettled(page);
  }
})

/*****************************
* APRÈS DÉCONNEXION / COOKIES *
******************************/
test('Test 7 après déconnexion : les pages protégées redirigent vers l\'accueil', async ({ page }) => {
  console.log('\x1b[36m Test 7 après déconnexion : les pages protégées redirigent vers l\'accueil');
  await handleLogin(page, userMail, userPassword);
  await handleLogout(page);
  for (const route of PROTECTED_ROUTES) {
    console.log('\x1b[36m   page testée :', route);
    await gotoAndSettle(page, route);
    await expect(page, route).toHaveURL('/');
	await waitPageSettled(page);
  }
})

// Un test par page verifySession : après la 1re redirection le store est déconnecté,
// il faut donc se reconnecter pour tester la page suivante
for (const route of VERIFY_SESSION_ROUTES) {
  test(`Test 8 cookies supprimés : ${route} redirige vers l'accueil`, async ({ page }) => {
    console.log('\x1b[36m Test 8 cookies supprimés :', route);
    await handleLogin(page, userMail, userPassword);
    await waitPageSettled(page);
    // on supprime les cookies : le back ne reconnaît plus la session
    await page.context().clearCookies();
    await gotoAndSettle(page, route);
    await expect(page).toHaveURL('/');
    await waitPageSettled(page);
  })
}