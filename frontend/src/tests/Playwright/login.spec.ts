/*
 * Login page tests.
 *
 * Checks performed:
 *
 * 1. Open the home page and navigate to /login.
 *
 * 2. Check the back button:
 *    - the button is visible;
 *    - its text indicates that it returns to the home page;
 *    - clicking it redirects to /.
 *
 * 3. Check the form elements:
 *    - tooltip explaining the password rules;
 *    - show and hide the password;
 *    - preserve the entered value.
 *
 * 4. Check several invalid email address formats:
 *    - display the error message;
 *    - add the is-invalid class;
 *    - disable the submit button.
 *
 * 5. Check several invalid password formats:
 *    - display the error message;
 *    - add the is-invalid class;
 *    - disable the submit button.
 *
 * 6. Check a successful login:
 *    - enter valid credentials;
 *    - redirect to /dashboard.
 *
 *  7. - nonexistent email;
 *  8. - incorrect password;
 * 
 *   TODO
 *    - unreachable server;
 *    - error message returned by the backend.
 */

// Print backend responses in the terminal.
import { test, expect } from './fixtures_Log_Back';
import { goToLogin, goToLocalhost, goToDashboard, goToTerms, goToProfil, goToPrivacy, goToAbout, goToTictactoe, goToChat, gotoAndSettle, waitPageSettled } from './helpers'
import type { Page } from '@playwright/test';
import { type Route } from '@playwright/test';

// const userName = 'hello66';
const email = 'Hello66@yahoo.fr';
const password = 'aaaaaaA0&';

// const badUsername = `hello`;
const badEmail = `dwdsfbnkj@hello.fr`;
const passwordBad = 'dbvfnbA0&';

const badMails= [
    '@yahoo.fr',
    'Hello66@',
    'Hello66@yahoo.f',
    'Hello66@.fr',
    'Hello 66@yahoo.fr',
    'Hello66@ya hoo.fr',
    'Hel@lo66@yahoo.fr',
    'Hello!66@yahoo.fr',
    'Hello66@yah!oo.fr',
    'Hello66@yahoo.f!',
    '',
  ];

const badPasswords = [
    'abc',            // too short
    'ABCDEFGHIJKLMNOPQRSTUVWXYZABCDEFGHIJKLm0@', // too long
    'abcdefgh1!',     // No Uppercase
    'ABCDEFGH1!',     // No Lowercase
    'Abcdefgh!',      // No digit
    'Abcdefgh1',      // No special character
    'aaaaaaaa',       // Lowercase letters only.
    'AAAAAAAA',       // Uppercase letters only.
    '0123456789',     // Digits only.
    'ˇ~#{[|`^]}',     // Special characters only.
    '',
  ];

// Verify that a rejected login does not log in the user.
async function expectLoginRefused(page: Page)
{
	// Backend message, displayed in the form's red alert.
	const errorElement = page.locator('.alert.alert-danger');
	await expect(errorElement).toBeVisible();
	await expect(errorElement).toHaveText('Email ou mot de passe incorrect.');
	console.log('\x1b[33m Message du back récupéré :\x1b[0m', (await errorElement.textContent())?.trim());

	// Stay on /login and re-enable the button (submitState reset to false).
	await expect(page).toHaveURL(/login/);
	await expect(page.locator('#submitBtn')).toBeEnabled();

	// Still logged out: logo in the header, no menu.
	await expect(page.locator('header img[alt="headerLogo"]')).toBeVisible();
	await expect(page.locator('#menu')).toHaveCount(0);

	// No session created: a protected page redirects to the home page.
	await page.goto('/dashboard');
	await expect(page).not.toHaveURL(/dashboard/);
}

// Test 1: open the login page and verify all text elements.
test('Test 1 accés à la page login', async ({ page }) => {
  console.log('\x1b[36m Test 1 accés à la page login');
  await page.goto('https://localhost:8443/');
  await waitPageSettled(page);
  await expect(page.getByText('Bienvenue')).toBeVisible();
  await expect(page.getByText("Connecte-toi ou crée un compte pour continuer")).toBeVisible();
  await expect(page.getByText('Connexion')).toBeVisible();
  await expect(page.getByText("Tu as déjà un compte ?")).toBeVisible();
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await waitPageSettled(page);
  await expect(page).toHaveURL(/login/);
  await expect(page.getByText('Heureux de te revoir')).toBeVisible();
  await expect(page.getByText("Connecte-toi à ton compte")).toBeVisible();
})

// Test the "← back to dashboard" links (Dashboard.vue).
test('Test 2 : Verifie le boutton retour au dashboard 1', async ({ page }) =>
{
  await goToLogin(page);
  console.log('\x1b[36m Test 2: Le boutton "retour à l\'acceuil" redirige vers /');

  const topLink =  await page.getByTestId('toplink');
  await expect(topLink).toBeVisible();
  await expect(topLink).toContainText("Retour à l'accueil");
  // console.log(await topLink.evaluate(el => el.outerHTML));
  // console.log('\x1b[36m \n');
  await topLink.click();
  await expect(page).toHaveURL(/\/$/);
})
// Test 3: login form elements (tooltips/eyeButton/error message for invalid inputs).
test('Test 3 infobulles/eyeButton/message d\'erreur des input invalides', async ({ page }) => {
  console.log('\x1b[36m test 3 chek element de la page login');
  await goToLogin(page);

  // Test the password tooltip.
  console.log('\x1b[36m  - test 3.1 chek infobulle password');  
  const passwordInfoIcon = page.locator(
	'label[for="userPassword"]')
    .getByRole('button', {
    name: "Plus d'informations sur les règles du mot de passe"
  });
  await passwordInfoIcon.hover();
  const passwordTooltip = page.locator('[role="tooltip"]').filter({ hasText: 'Minimum 8 caractères, Maximum 40 caractères.' });
  await expect(passwordTooltip).toBeVisible();
  await expect(passwordTooltip).toContainText('Au moins une majuscule, une minuscule, un chiffre et un caractère spécial.');

  // Test the "eye" icon to show/hide the password.
  console.log('\x1b[36m  - test 3.2 chek icône oeil password');
  const eyeButton = page.locator('button[aria-controls="userPassword"]');
  const passwordInput = page.locator('#userPassword');
  // const eyeButton = page.getByRole('button', { name: 'Afficher le mot de passe' });
  await passwordInput.fill(password);
  await expect(passwordInput).toHaveAttribute('type', 'password');
  await expect(eyeButton).toHaveAccessibleName('Afficher le mot de passe');
  await eyeButton.click();
  await expect(eyeButton).toHaveAccessibleName('Masquer le mot de passe');
  await expect(passwordInput).toHaveAttribute('type', 'text');
  await expect(passwordInput).toHaveValue(password);
  await eyeButton.click();
  await expect(passwordInput).toHaveAttribute('type', 'password');
  await expect(eyeButton).toHaveAccessibleName('Afficher le mot de passe');
})

// Test 4: attempt to log in with different invalid emails, then log in successfully.
test('Test 4 : email invalide', async ({ page }) => {
  console.log('\x1b[36m Test 4 email invalide avec check des erreurs et du bouton envoyer(submit) désactivé');
  // console.log(`userName : userEmail : ${email}, password : ${password}`);
  await goToLogin(page);

  const emailInput = page.locator('#userMail');
  const passwordInput = page.locator('#userPassword');
  const submitButton = page.locator('#submitBtn');

  await passwordInput.fill(password);
  // console.log(await passwordInput.inputValue());
  
  for (const badMail of badMails) 
  {
    await emailInput.fill(badMail);
    // console.log(await emailInput.inputValue());
    await emailInput.blur();
    await expect(emailInput).toHaveClass(/is-invalid/);
    await expect(page.getByText("Veuillez saisir une adresse mail valide.")).toBeVisible();
    await expect(submitButton).toBeDisabled();
    console.log(`email invalide : ${badMail}`)
  }
  // click input mail + fill mail OK
  await emailInput.fill(email); 
  await expect(submitButton).toBeEnabled();
  await submitButton.click();
  await expect(page).toHaveURL(/dashboard/);
})

// Test 5: attempt to log in with different invalid passwords, then log in successfully.
test('Test 5 : password invalide', async ({ page }) => {
  console.log('\x1b[36m Test 5 password invalide avec check des erreurs et du bouton envoyer(submit) désactivé');
  // console.log(`userName : userEmail : ${email}, password : ${password}`);

  await goToLogin(page);

  const emailInput = page.locator('#userMail');
  const passwordInput = page.locator('#userPassword');
  const submitButton = page.locator('#submitBtn');

  await emailInput.fill(email);
  
  for (const badPassword of badPasswords)
  {
    await passwordInput.fill(badPassword);
    await passwordInput.blur();
    await expect(passwordInput).toHaveClass(/is-invalid/);
    await expect(page.getByText("Veuillez respecter le format demandé.")).toBeVisible();
    await expect(submitButton).toBeDisabled();
    console.log(`password invalide : ${badPassword}`)
 }
  // click input password + fill password OK
  await passwordInput.fill(password);
  
  await submitButton.click();
  await expect(page).toHaveURL(/dashboard/);
})

// Test 6: log in successfully from the home page and access every page on the site.
test('Test 6 log reussi', async ({ page }) => {
  console.log('\x1b[36m Test 6 log réussi')
  test.setTimeout(90000);
  await goToLocalhost(page);
  await waitPageSettled(page);
  const submitButton = page.locator('#submitBtnLogin');
  await submitButton.click();
  await expect(page).toHaveURL(/login/);
  await waitPageSettled(page);

  const emailInput = page.locator('#userMail');
  const passwordInput = page.locator('#userPassword');
  const submitButton2 = page.locator('#submitBtn');

  // Error message for an invalid username input.
  await emailInput.fill(email);
  await passwordInput.fill(password);
  await submitButton2.click();
  await expect(page).toHaveURL(/dashboard/);
  await waitPageSettled(page);
// Verify access to every page on the site.
  await gotoAndSettle(page, '/')
  await expect(page).toHaveURL(/dashboard/);
  await gotoAndSettle(page, '/login')
  await expect(page).toHaveURL(/dashboard/);
  await gotoAndSettle(page, '/register')
  await expect(page).toHaveURL(/dashboard/);

  await goToDashboard(page);
  await waitPageSettled(page);
  await goToChat(page);
  await waitPageSettled(page);
  await goToTictactoe(page);
  await waitPageSettled(page);
  await goToProfil(page);
  await waitPageSettled(page);
  await goToPrivacy(page);
  await waitPageSettled(page);
  await goToTerms(page);
  await waitPageSettled(page);
  await goToAbout(page);
  await waitPageSettled(page);
  await goToDashboard(page);
  await waitPageSettled(page);
});

// Test 7: log in with an unknown email.
test('Test 7 log avec email inconnu', async ({ page }) => {
	console.log('\x1b[36m Test 7 log avec email inconnu');
	await goToLogin(page);

	await page.locator('#userMail').fill(badEmail);
	await page.locator('#userPassword').fill(password);
	await page.locator('#submitBtn').click();

	await expectLoginRefused(page);
});

// Test 8: log in with an incorrect password.
test('Test 8 log avec mauvais mot de passe', async ({ page }) => {
	console.log('\x1b[36m Test 8 log avec mauvais mot de passe');
	await goToLogin(page);

	await page.locator('#userMail').fill(email);
	await page.locator('#userPassword').fill(passwordBad);
	await page.locator('#submitBtn').click();

	await expectLoginRefused(page);
});

// Test 9: backend unreachable → TypeError from fetch → network message.
test('Test 9 : back injoignable à la connexion', async ({ page }) => {
	console.log('\x1b[36m Test 9 login avec back injoignable');
	console.log('simulation d\'une coupure réseau');
	await goToLogin(page);
	await page.route('**/api/login/', route => route.abort('failed'));

	await page.locator('#userMail').fill(email);
	await page.locator('#userPassword').fill(password);
	await page.locator('#submitBtn').click();

	await expect(page.locator('.alert.alert-danger')).toHaveText('Impossible de joindre le serveur. Réessaie plus tard.');
	await expect(page).toHaveURL(/login/);
	await expect(page.locator('#submitBtn')).toBeEnabled();
	await expect(page.locator('header img[alt="headerLogo"]')).toBeVisible();
});

// Test 10: while submitting, the button is disabled and a second submission (Enter key) is ignored.
test('Test 10 : pas de double envoi pendant la connexion', async ({ page }) => {
	console.log('\x1b[36m Test 10 un seul envoi du login malgré un 2e essai');
	await goToLogin(page);

	let loginCalls = 0;
	await page.route('**/api/login/', async route => {
		loginCalls++;
		await new Promise(resolve => setTimeout(resolve, 1500)); // back lent
		await route.continue();
	});

	await page.locator('#userMail').fill(email);
	const passwordInput = page.locator('#userPassword');
	await passwordInput.fill(password);
	await page.locator('#submitBtn').click();

	await expect(page.locator('#submitBtn')).toBeDisabled(); // submitState = true
	await passwordInput.press('Enter');                      // 2e tentative

	await expect(page).toHaveURL(/dashboard/);
	expect(loginCalls, 'le login a été envoyé plusieurs fois').toBe(1);
});

// Test 11: the error alert disappears as soon as the next submission starts.
test('Test 11 : l\'alerte disparaît au nouvel essai', async ({ page }) => {
	console.log('\x1b[36m Test 11 alerte effacée quand on réessaie');
	await goToLogin(page);

	let loginCalls = 0;
	await page.route('**/api/login/', async route => {
		loginCalls++;
		if (loginCalls === 2)
			await new Promise(resolve => setTimeout(resolve, 1500)); // Second slow response.
		await route.continue();
	});

	const alert = page.locator('.alert.alert-danger');
	await page.locator('#userMail').fill(email);
	await page.locator('#userPassword').fill(passwordBad);
	await page.locator('#submitBtn').click();
	await expect(alert).toBeVisible();

	await page.locator('#userPassword').fill(password);
	await page.locator('#submitBtn').click();
	await expect(alert).toBeHidden();             // Cleared as soon as the request is sent, before the backend response.
	await expect(page).toHaveURL(/dashboard/);
});

// Test 12: submit using the Enter key.
test('Test 12 : touche Entrée envoie le formulaire seulement s\'il est valide', async ({ page }) => {
	console.log('\x1b[36m Test 12 Entrée : formulaire invalide ignoré, valide envoyé');
	await goToLogin(page);

	let loginCalls = 0;
	page.on('request', request => { if (request.url().includes('/api/login/')) loginCalls++; });

	const passwordInput = page.locator('#userPassword');
	await page.locator('#userMail').fill(email);
	await passwordInput.fill('abc');
	await passwordInput.press('Enter');
	await page.waitForTimeout(500); // Give any unintended request time to be sent.
	expect(loginCalls, 'login envoyé avec un mot de passe invalide').toBe(0);
	await expect(page).toHaveURL(/login/);

	await passwordInput.fill(password);
	await passwordInput.press('Enter');
	await expect(page).toHaveURL(/dashboard/);
	expect(loginCalls).toBe(1);
});

// Test 13: no error is displayed until the user leaves the field.
test('Test 13 : l\'erreur n\'apparaît qu\'après avoir quitté le champ', async ({ page }) => {
	console.log('\x1b[36m Test 13 validation déclenchée au blur uniquement');
	await goToLogin(page);

	const emailInput = page.locator('#userMail');
	await expect(page.locator('#submitBtn')).toBeDisabled();
	await expect(emailInput).not.toHaveClass(/is-invalid/);

	await emailInput.pressSequentially('abc'); // The field keeps focus.
	await expect(emailInput).not.toHaveClass(/is-invalid/);

	await emailInput.blur();
	await expect(emailInput).toHaveClass(/is-invalid/);
});

// Test 14: exact password limits (PASSWORD_REGEX: 8 to 40 characters, no spaces).
const passwordsRefused = [
	{ label: '7 caractères',      value: 'Aa1!' + 'a'.repeat(3) },
	{ label: '41 caractères',     value: 'Aa1!' + 'a'.repeat(37) },
	{ label: 'espace au milieu',  value: 'Aa1! aaaa' },
	{ label: 'espace au début',   value: ' Aa1!aaaa' },
	{ label: 'espace à la fin',   value: 'Aa1!aaaa ' },
];
const passwordsAccepted = [
	{ label: '8 caractères (minimum)',  value: 'Aa1!' + 'a'.repeat(4) },
	{ label: '40 caractères (maximum)', value: 'Aa1!' + 'a'.repeat(36) },
];

test('Test 14 : limites du mot de passe', async ({ page }) => {
	console.log('\x1b[36m Test 14 limites du mot de passe (7/8, 40/41, espaces)');
	await goToLogin(page);

	const passwordInput = page.locator('#userPassword');
	const submitButton = page.locator('#submitBtn');
	const feedback = page.getByText('Veuillez respecter le format demandé.');
	await page.locator('#userMail').fill(email);

	for (const p of passwordsRefused)
	{
		await passwordInput.fill(p.value);
		await passwordInput.blur();
		await expect.soft(passwordInput, `${p.label} : accepté à tort`).toHaveClass(/is-invalid/);
		await expect.soft(feedback, `${p.label} : message absent`).toBeVisible();
		await expect.soft(submitButton, `${p.label} : bouton actif`).toBeDisabled();
	}
	for (const p of passwordsAccepted)
	{
		await passwordInput.fill(p.value);
		await passwordInput.blur();
		await expect.soft(passwordInput, `${p.label} : refusé à tort`).not.toHaveClass(/is-invalid/);
		await expect.soft(feedback, `${p.label} : message affiché`).toBeHidden();
		await expect.soft(submitButton, `${p.label} : bouton désactivé`).toBeEnabled();
	}
});

// Test 15: the backend rejects the login with different response formats (extractBackendMessage).
const backendErrors = [
  { label: '599 avec detail',       status: 599, body: JSON.stringify({ detail: 'erreur simulée' }),
    expected: 'erreur simulée' },
  { label: '599 sans body',         status: 599, body: '',
    expected: 'Une erreur est survenue, réessaie plus tard.' },
  { label: '599 avec errors',       status: 599, body: JSON.stringify({ errors: { email: ['Email invalide.'], password: ['Mot de passe invalide.'] } }),
    expected: 'Email invalide. Mot de passe invalide.' },
  { label: '202 sans success',      status: 202, body: JSON.stringify({ success: false, detail: 'Compte non vérifié.' }),
    expected: 'Compte non vérifié.' },
];

backendErrors.forEach((err, index) => {
  test(`Test 15.${index + 1} : login refusé par le back (${err.label})`, async ({ page }) => {
    console.log(`\x1b[36m Test 15.${index + 1} : login refusé par le back (${err.label}) → message affiché + reste sur /login`);
    console.log(`simulation d'une réponse ${err.status}`);
    await goToLogin(page);
    await page.route('**/api/login/', route =>
      route.fulfill({ status: err.status, contentType: 'application/json', body: err.body }));

    await page.locator('#userMail').fill(email);
    await page.locator('#userPassword').fill(password);
    await page.locator('#submitBtn').click();

    await expect(page.locator('.alert.alert-danger')).toHaveText(err.expected);
    await expect(page).toHaveURL(/login/);
    await expect(page.locator('#submitBtn')).toBeEnabled();
  });
});

// Test 16: login succeeds, then the session check fails (OBSERVATION, no expect).
const sessionFailures = [
  { label: 'session en erreur 599', reload: true,
    handler: (r: Route) => r.fulfill({ status: 599, contentType: 'application/json', body: JSON.stringify({ detail: 'erreur serveur simulée' }) }),
    expected: 'Connexion réussie, mais impossible de charger ton profil. Recharge la page pour réessayer.' },
  { label: 'session injoignable', reload: true,
    handler: (r: Route) => r.abort('failed'),
    expected: 'Connexion réussie, mais le serveur ne répond plus. Recharge la page dans un instant.' },
  { label: 'session non authentifiée (200)', reload: false,
    handler: (r: Route) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ authenticated: false, user: null }) }),
    expected: "Connexion acceptée, mais ta session n'a pas pu être ouverte. Vérifie que les cookies sont autorisés, puis réessaie." },
];

sessionFailures.forEach((failure, index) => {
  test(`Test 16.${index + 1} : login accepté puis ${failure.label}`, async ({ page }) => {
    console.log(`\x1b[36m Test 16.${index + 1} : login accepté par le back, puis ${failure.label} → message + reste sur /login`);
    await goToLogin(page);
    // Installed AFTER /login loads: only the handleLogin call is intercepted.
    await page.route('**/api/auth/session/', failure.handler);

    await page.locator('#userMail').fill(email);
    await page.locator('#userPassword').fill(password);
    await page.locator('#submitBtn').click();

    await expect(page.locator('.alert.alert-danger')).toHaveText(failure.expected);
    await expect(page).toHaveURL(/login/);
    await expect(page.locator('#submitBtn')).toBeEnabled();
    await expect(page.locator('header img[alt="headerLogo"]')).toBeVisible();

    // The message says to reload: the backend opened the session, so F5 leads to the dashboard.
    if (failure.reload)
    {
      await page.unroute('**/api/auth/session/');
      await page.reload();
      await expect(page).toHaveURL(/dashboard/);
    }
  });
});
