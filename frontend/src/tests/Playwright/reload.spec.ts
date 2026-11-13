//print les retour du backend dans le terminal
import { test, expect } from './fixtures_Log_Back';
import { handleLogin, goToLogin, goToLocalhost, goToDashboard, goToRegister, goToTerms, goToProfil, goToPrivacy, goToAbout, goToTictactoe, goToTchat} from './helpers'


// Force l'exécution séquentielle des tests de ce fichier un par un
test.describe.configure({ mode: 'serial' });


// Test 1 : test le reload de chaque page si non connecté
test('Test 1.1 reload reussi', async ({ page }) => {
  console.log('Test 1.1 : test le reload de chaque page')
  //avant connexion
  await page.goto('/')
	await expect(page).toHaveURL('/')
  await page.reload();
  await expect(page).toHaveURL('/');
});
test('Test 1.2 reload reussi', async ({ page }) => {
  console.log('Test 1.2 : test le reload de chaque page')
  await page.goto('/login')
	await expect(page).toHaveURL('/login')
  await page.reload();
  await expect(page).toHaveURL('/login');
});
test('Test 1.3 reload reussi', async ({ page }) => {
  console.log('Test 1.3 : test le reload de chaque page')
	await page.goto('/register')
	await expect(page).toHaveURL('/register')
  await page.reload();
  await expect(page).toHaveURL('/register');
});
test('Test 1.4 reload reussi', async ({ page }) => {
  console.log('Test 1.4 : test le reload de chaque page')
	await page.goto('/privacy')
	await expect(page).toHaveURL('/privacy')
  await page.reload();
  await expect(page).toHaveURL('/privacy');
});
test('Test 1.5 reload reussi', async ({ page }) => {
  console.log('Test 1.5 : test le reload de chaque page')
	await page.goto('/terms')
	await expect(page).toHaveURL('/terms')
  await page.reload();
  await expect(page).toHaveURL('/terms');
});
test('Test 1.6 reload reussi', async ({ page }) => {
  console.log('Test 1.6 : test le reload de chaque page')
	await page.goto('/about')
	await expect(page).toHaveURL('/about')
  await page.reload();
  await expect(page).toHaveURL('/about');
});

// Test 2 : test le reload de chaque page si connecté
test('Test 2.1 reload reussi', async ({ page }) => {
  //apres connexion
  await page.goto('/login')
  const userMail = 'Hello66@yahoo.fr';
  const userPassword = 'aaaaaaA0&';
  const emailInput = page.locator('#userMail');
  const passwordInput = page.locator('#userPassword');
  const submitButton = page.locator('#submitBtn');

  await emailInput.fill(userMail);
  await passwordInput.fill(userPassword);
  await submitButton.click();
  await expect(page).toHaveURL(/dashboard/);
// });
// test('Test 2.1 log reussi', async ({ page }) => {
	await page.goto('/tchat')
	await expect(page).toHaveURL('/tchat')
  await page.reload();
  await expect(page).toHaveURL('/tchat');

	await page.goto('/tictactoe')
	await expect(page).toHaveURL('/tictactoe')
  await page.reload();
  await expect(page).toHaveURL('/tictactoe');

	await page.goto('/dashboard')
	await expect(page).toHaveURL('/dashboard')
  await page.reload();
  await expect(page).toHaveURL('/dashboard');

	await page.goto('/profil')
	await expect(page).toHaveURL('/profil')
  await page.reload();
  await expect(page).toHaveURL('/profil');

	await page.goto('/privacy')
	await expect(page).toHaveURL('/privacy')
  await page.reload();
  await expect(page).toHaveURL('/privacy');

	await page.goto('/terms')
	await expect(page).toHaveURL('/terms')
  await page.reload();
  await expect(page).toHaveURL('/terms');

	await page.goto('/about')
	await expect(page).toHaveURL('/about')
  await page.reload();
  await expect(page).toHaveURL('/about');

	await page.goto('/dashboard')
	await expect(page).toHaveURL('/dashboard')
  await page.reload();
  await expect(page).toHaveURL('/dashboard');
});