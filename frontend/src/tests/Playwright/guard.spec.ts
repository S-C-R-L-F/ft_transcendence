
import { test, expect } from './fixtures_Log_Back';
import { handleLogin, handleLogout, gotoAndSettle, waitPageSettled } from './helpers'

const userMail = 'Hello66@yahoo.fr';
const userPassword = 'aaaaaaA0&';

const ownId = 2;
const otherId = 1; // ID of another account (for the /users/:id route).

// Pages with requiresAuth metadata.
const PROTECTED_ROUTES = ['/dashboard', '/tictactoe', '/chat', '/profil', '/settings', `/users/${ownId}`, `/users/${otherId}`];
// Pages with verifySession metadata: the guard asks the backend whether the session is valid.
const VERIFY_SESSION_ROUTES = ['/profil', '/settings'];
// Pages with guestOnly metadata (/home is an alias for /).
const GUEST_ONLY_ROUTES = ['/', '/home', '/login', '/register'];
// Pages without metadata: accessible to everyone.
const PUBLIC_ROUTES = ['/privacy', '/terms', '/about'];

/*****************************
* LOGGED-OUT USER            *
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
  // No redirect: the catch-all route displays NotFound404View, and the URL stays as entered.
  await page.goto('/cette-page-nexiste-pas');
  await expect(page).toHaveURL('/cette-page-nexiste-pas');
  await waitPageSettled(page);
})

/*****************************
* LOGGED-IN USER             *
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
* AFTER LOGOUT / COOKIES     *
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

// One test per verifySession page: after the first redirect, the store is logged out,
// so log in again to test the next page.
for (const route of VERIFY_SESSION_ROUTES) {
  test(`Test 8 cookies supprimés : ${route} redirige vers l'accueil`, async ({ page }) => {
    console.log('\x1b[36m Test 8 cookies supprimés :', route);
    await handleLogin(page, userMail, userPassword);
    await waitPageSettled(page);
    // Remove the cookies: the backend no longer recognizes the session.
    await page.context().clearCookies();
    await gotoAndSettle(page, route);
    await expect(page).toHaveURL('/');
    await waitPageSettled(page);
  })
}