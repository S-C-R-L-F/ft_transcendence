import { test, expect } from './fixtures_Log_Back';
import { handleLogin } from './helpers'

  const userMail = 'Hello66@yahoo.fr';
	const userPassword = 'aaaaaaA0&';
	const userName = 'hello66';

// Test 1: visitor → the REAL backend responds with 200 {authenticated: false} (no 401 in the console).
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

// Test 2: logged in → after F5, the REAL backend returns the user.
test('Test 2 : session connectée, réponse du vrai back', async ({ page }) => {
	console.log('\x1b[36m Test 2 : /api/auth/session/ répond 200 avec l\'utilisateur connecté');
	await handleLogin(page, userMail, userPassword);

	// Wait for in-flight calls after login to finish.
	await page.waitForLoadState('networkidle');

	// Start listening AND reloading together to ensure we catch the request from the reloaded page.
	const [response] = await Promise.all([
		page.waitForResponse(r => r.url().includes('/api/auth/session/')),
		page.reload(),
	]);
	// Read the body immediately, before any other navigation.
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
// Test 3: home page content for a visitor.
test('Test 3.1 : contenu de l\'accueil (visiteur)', async ({ page }) => {
	console.log('\x1b[36m Test 3.1 : accueil visiteur = titre, deux boutons, logo, footer');
	await page.goto('/');
	await expect(page.getByRole('heading', { level: 1 }).filter({ hasText: 'Bienvenue' })).toBeVisible();

	for (const button of homeButtons)
		await expect.soft(page.locator(button.id), `bouton "${button.label}" invisible`).toBeVisible();
	await expect(page.locator('header img[alt="headerLogo"]')).toBeVisible();
	await expect(page.locator('#link-terms')).toBeVisible();
});

// Test 3.2: each button opens its page, and browser back returns to the home page.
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

// Test 4: the /home alias for the home route.
test('Test 4 : alias /home', async ({ page }) => {
	console.log('\x1b[36m Test 4 : /home affiche l\'accueil (visiteur) et mène au dashboard (connecté)');
	await page.goto('/home');
	await expect(page).toHaveURL(/\/home$/);
	await expect(page.locator('#submitBtnLogin')).toBeVisible();

	await handleLogin(page, userMail, userPassword);
	await page.goto('/home');
	await expect(page).toHaveURL(/dashboard/);
});