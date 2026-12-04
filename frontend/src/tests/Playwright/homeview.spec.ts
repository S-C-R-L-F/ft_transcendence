import { test, expect } from './fixtures_Log_Back';
import type { Page } from '@playwright/test';
import { handleLogin, handleLogout, checkCSRFcookie, checkJWTcookies, 
	openDropDownMenu, findmenuItem, goToLocalhost, goToLogin, goToRegister, 
	goToDashboard, goToChat, goToTictactoe, goToProfil, goToPublicProfil, 
	goToSetting , goToTerms, goToPrivacy, goToAbout} from './helpers'

  const userMail = 'Hello66@yahoo.fr';
	const userPassword = 'aaaaaaA0&';
	const userName = 'hello66';
	const otherUserID = 1;

// Test 1 : visiteur → le VRAI back répond 200 {authenticated: false} (pas de 401 dans la console)
test('Test 1 : session visiteur, réponse du vrai back', async ({ page }) => {
	console.log('\x1b[36m Test 1 : /api/auth/session/ répond 200 avec authenticated: false');
	const sessionResponse = page.waitForResponse(r => r.url().includes('/api/auth/session/'));
	await page.goto('/');
	const response = await sessionResponse;
	const body = await response.json();
	console.log(`Statut réel du back : ${response.status()}`, 'Body réel du back :', body);

	expect(response.status()).toBe(200);
	expect(body).toEqual({ authenticated: false, user: null });
});

// Test 2 : connecté → après F5, le VRAI back renvoie bien l'utilisateur
test('Test 2 : session connectée, réponse du vrai back', async ({ page }) => {
	console.log('\x1b[36m Test 2 : /api/auth/session/ répond 200 avec l\'utilisateur connecté');
	await handleLogin(page, userMail, userPassword);

	// on attend que les appels en cours après la connexion soient terminés
	await page.waitForLoadState('networkidle');

	// on lance l'écoute ET le rechargement ensemble : on est sûr d'attraper l'appel de la page rechargée
	const [response] = await Promise.all([
		page.waitForResponse(r => r.url().includes('/api/auth/session/')),
		page.reload(),
	]);
	// on lit le body tout de suite, avant toute autre navigation
	const body = await response.json();
	console.log(`Statut réel du back : ${response.status()}`, 'Body réel du back :', body);

	// const sessionResponse = page.waitForResponse(r => r.url().includes('/api/auth/session/'));
	// await page.reload();
	// const response = await sessionResponse;
	// const body = await response.json();
	// console.log(`Statut réel du back : ${response.status()}`, 'Body réel du back :', body);

	expect(response.status()).toBe(200);
	expect(body.authenticated).toBe(true);
	// expect(body.user).toMatchObject({ username: userName, email: userMail,});
	expect(body.user.username.toLowerCase()).toBe(userName.toLowerCase());
	expect(body.user.email.toLowerCase()).toBe(userMail.toLowerCase());
});

const homeButtons = [
	{ id: '#submitBtnLogin',    label: 'Se connecter',    url: /login/,    heading: 'Heureux de te revoir' },
	{ id: '#submitBtnRegister', label: 'Créer un compte', url: /register/, heading: 'Bienvenue sur notre site' },
];
// Test 3 : contenu de l'accueil pour un visiteur
test('Test 3.1 : contenu de l\'accueil (visiteur)', async ({ page }) => {
	console.log('\x1b[36m Test 3.1 : accueil visiteur = titre, deux boutons, logo, footer');
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1 }).filter({ hasText: 'Bienvenue' })).toBeVisible();

	for (const button of homeButtons)
		await expect.soft(page.locator(button.id), `bouton "${button.label}" invisible`).toBeVisible();
	await expect(page.locator('header img[alt="headerLogo"]')).toBeVisible();
	await expect(page.locator('#link-terms')).toBeVisible();
});

// Test 3.2 : chaque bouton mène à sa page, et le retour du navigateur ramène à l'accueil
homeButtons.forEach((button, index) => {
	test(`Test 3.2.${index + 1} : le bouton "${button.label}" mène à ${button.url}`, async ({ page }) => {
		console.log(`\x1b[36m Test 3.2.${index + 1} : clic sur "${button.label}" → ${button.url}, puis retour arrière → /`);
		await page.goto('/');
		await page.locator(button.id).click();

		await expect(page).toHaveURL(button.url);
		await expect(page.getByText(button.heading)).toBeVisible();

		await page.goBack();
		await expect(page).toHaveURL('/');
		await expect(page.locator(button.id)).toBeVisible();
	});
});

// Test 4 : l'alias /home de la route d'accueil
test('Test 4 : alias /home', async ({ page }) => {
	console.log('\x1b[36m Test 4 : /home affiche l\'accueil (visiteur) et mène au dashboard (connecté)');
	await page.goto('/home');
	await expect(page).toHaveURL(/\/home$/);
	await expect(page.locator('#submitBtnLogin')).toBeVisible();

	await handleLogin(page, userMail, userPassword);
	await page.goto('/home');
	await expect(page).toHaveURL(/dashboard/);
});