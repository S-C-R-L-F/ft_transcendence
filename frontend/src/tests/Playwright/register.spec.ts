/*
 * Registration tests:
 *
 * 1. Navigate to the registration page
 * 2. Check the username tooltip
 * 3. Check the password tooltip
 * 4. Check at each step that the submit button is disabled if a field is invalid
 * 5. Enter an invalid username and check the error message
 * 6. Enter a valid username
 * 7. Enter an invalid email address and check the error message
 * 8. Enter a valid email address
 * 9. Enter an invalid password and check the error message
 * 10. Enter a valid password
 * 11. Check the eyeButton for showing/hiding the password
 * 12. Enter a mismatched confirmation password and check the error message
 * 13. Enter a valid confirmation password
 * 14. Check the eyeButton for showing/hiding the password
 * 15. Submit the registration form
 * 16. Check the redirect to the login page
 * 17. Log in with the created username
 * 18. Check the redirect to the dashboard
 * 19. Save the test credentials in src/tests/test-users.jsonl
 * 
 * Scenarios not covered by these tests:
 *    - server error during registration;
 *    - server unreachable during registration.
 * 

 *  must have an existing user
 *  const alreadyUsedname = `helloOOO`;${id}
 *  const alreadyUsedEmail = `hello@yahoo.fr;
 */

// Print backend responses in the terminal.
import { test, expect } from './fixtures_Log_Back';
import { type Page } from '@playwright/test';
// Provides access to file operations with async/await.
import { appendFile } from 'node:fs/promises';
import { goToRegister, goToLocalhost, waitPageSettled  } from './helpers'

// Returns the number of milliseconds elapsed since 01/01/1970 (13 characters).
// const id = Date.now();

const existingUsername = 'hello66';     // Exists in the database (confirmed by the API output).
const existingEmail = 'Hello66@yahoo.fr';  // existe en base

const password = 'aaaaaaA0&';

// Fill in the form: valid and unique values by default.
async function fillRegisterForm(page: Page, fields: { username?: string; email?: string; pwd?: string; confirm?: string; terms?: boolean } = {})
{
	const id = Date.now();
	await page.locator('#userName').fill(fields.username ?? `${id}H`);
	await page.locator('#userMail').fill(fields.email ?? `${id}H@hello.fr`);
	await page.locator('#userPassword').fill(fields.pwd ?? password);
	await page.locator('#userPassword2').fill(fields.confirm ?? fields.pwd ?? password);
	if (fields.terms ?? true)
		await page.locator('#acceptTerms').check();
}

// Registration rejected: exact message, remain on /register, button re-enabled, no session.
async function expectRegisterRefused(page: Page, expectedMessage: string)
{
	const alert = page.locator('.alert.alert-danger');
	await expect(alert).toHaveText(expectedMessage);
	console.log('\x1b[33m Message du back récupéré :\x1b[0m', (await alert.textContent())?.trim());
	await expect(page).toHaveURL(/register/);
	await expect(page.locator('#submitBtn')).toBeEnabled();
	await expect(page.locator('header img[alt="headerLogo"]')).toBeVisible();
}

// NOTE: placed first because otherwise it does not pass in Opera.
// Test 15: initial state, terms message, terms link.
// test('Test 15 : état initial, message et lien des CGU', async ({ page }) => {
// 	console.log('\x1b[36m Test 15 aucune erreur au chargement, message CGU, lien CGU dans un nouvel onglet');
// 	await goToRegister(page);

// 	for (const id of ['invalid-feedback1', 'invalid-feedback2', 'invalid-feedback3', 'invalid-feedback4', 'invalid-feedback5'])
// 		await expect.soft(page.getByTestId(id), `${id} visible au chargement`).toBeHidden();
// 	await expect(page.locator('#submitBtn')).toBeDisabled();

// 	// The terms message does not appear while the rest of the form is invalid.
// 	await page.locator('#userName').fill('abc');
// 	await expect(page.getByTestId('invalid-feedback5')).toBeHidden();

// 	// Valid form without the checkbox: message is visible.
// 	await fillRegisterForm(page, { terms: false });
// 	await expect(page.getByTestId('invalid-feedback5')).toBeVisible();

// 	// The link opens in a new tab and the form remains intact.
// 	const [newTab] = await Promise.all([
// 		page.context().waitForEvent('page'),
// 		page.getByRole('link', { name: /conditions générales d'utilisation/i }).click(),
// 	]);
// 	await expect(newTab).toHaveURL(/terms/);
// 	await expect(page.locator('#userName')).not.toHaveValue('');
// 	await expect(page).toHaveURL(/register/);
// });

// Test 1: open the register page and verify all elements.
test('Test 1 check homeview + accés à la page register', async ({ page }) => {
  console.log('\x1b[36m Test 1 check homeview + accés à la page register');
  await page.goto('https://localhost:8443/');

  await expect(page.getByText('Bienvenue')).toBeVisible();
  await expect(page.getByText("Connecte-toi ou crée un compte pour continuer")).toBeVisible();
  await expect(page.getByText('Inscription')).toBeVisible();
  await expect(page.getByText("Nouveau ici ?")).toBeVisible();
  await page.getByRole('button', { name: 'Créer un compte' }).click();
  await expect(page).toHaveURL(/register/);
  await expect(page.getByText('Bienvenue sur notre site')).toBeVisible();
  await expect(page.getByText("Créez votre compte")).toBeVisible();
})

// Test the "← back to dashboard" links (Dashboard.vue).
test('Test 2 : Verifie le boutton retour au dashboard', async ({ page }) =>
{
  await goToRegister(page);
//   console.log('\x1b[36m URL directe :', page.url());
  console.log('\x1b[36m Test 2: Le boutton "retour à l\'acceuil" redirige vers /');

  await expect(page.getByTestId('toplink')).toBeVisible();
  const topLink =  await page.getByTestId('toplink');
  await expect(topLink).toBeVisible();
  await expect(topLink).toContainText("Retour à l'accueil");
  // console.log(await topLink.evaluate(el => el.outerHTML));
  // console.log('\x1b[36m \n');
  await topLink.click();
  await expect(page).toHaveURL('/');
})

// Test 3: register form elements (tooltips/eyeButton/error message for invalid inputs).
test('Test 3 infobulles/eyeButton/message d\'erreur des input invalides', async ({ page }) => {
  console.log('\x1b[36m test 3 chek element de la page register');
  await goToRegister(page);
  // Test the "Nom d'utilisateur" tooltip.
  console.log('\x1b[36m  - test 3.1 chek infobulle nom d\'utilisateur');
  const usernameInfoIcon = page
    .locator('label[for="userName"]')
    .getByRole('button', {
    name: "règles du nom d'utilisateur"
  });
  await expect(usernameInfoIcon).toBeVisible();
  await usernameInfoIcon.hover();
  await expect(page.getByRole('tooltip')).toContainText(
    "Sont autorisées: Chiffres et Lettres(majuscules/minuscules). Minimum 6 caractères, Maximum 15 caractères.");
  // Test the password tooltip.
  console.log('\x1b[36m  - test 3.2 chek infobulle password');
  const passwordInfoIcon = page
    .locator('label[for="userPassword"]')
    .getByRole('button', {
    name: "règles du mot de passe"
  }); 
  // const passwordInfoIcon =  page.getByRole('button', { name: "règles du mot de passe" }); 
  await expect(passwordInfoIcon).toBeVisible();
  await passwordInfoIcon.hover();
  const passwordTooltip = page.locator('[role="tooltip"]').filter({ hasText: 'Minimum 8 caractères, Maximum 40 caractères.' });
  await expect(passwordTooltip).toBeVisible();
  await expect(passwordTooltip).toContainText('Au moins une majuscule, une minuscule, un chiffre et un caractère spécial.');
  // Test the "eye" icon to show/hide the password.
  console.log('\x1b[36m  - test 3.4 chek icône oeil password');
  const eyeButton = page.locator('button[aria-controls="userPassword"]');
  await expect(eyeButton).toBeVisible();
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
  // Test the "eye" icon to show/hide the password confirmation.
  console.log('\x1b[36m  - test 3.5 chek icône oeil password confirmation');
  const eyeButton2 = page.locator('button[aria-controls="userPassword2"]');
   await expect(eyeButton2).toBeVisible();
  const confPasswordInput = page.locator('#userPassword2');
  // const eyeButton2 = page.getByRole('button', { name: 'Afficher le mot de passe' });
  await confPasswordInput.fill(password);
  await expect(confPasswordInput).toHaveAttribute('type', 'password');
  await expect(eyeButton2).toHaveAccessibleName('Afficher le mot de passe');
  await eyeButton2.click();
  await expect(eyeButton2).toHaveAccessibleName('Masquer le mot de passe');
  await expect(confPasswordInput).toHaveAttribute('type', 'text');
  await expect(confPasswordInput).toHaveValue(password);
  await eyeButton2.click();
  await expect(confPasswordInput).toHaveAttribute('type', 'password');
  await expect(eyeButton2).toHaveAccessibleName('Afficher le mot de passe');
})

// Test 4: attempt to register with different invalid userNames, then log in successfully.
const badUserNames= [
    'h',                 // too short
    'Hello',             // too short
    'Hello01234567890',  // too long
    'Hello 0123',
    'Hell@o0123',
    'Hel!lo0123',
    '',
  ];
test('Test 4 nom d\'utilisateur invalide', async ({ page }) => {
  const id = Date.now();

  console.log('\x1b[36m Test 4 userNames invalide avec check des erreurs et du bouton envoyer(submit) désactivé + log reussi');
  //   await page.goto('https://localhost:8443/register');
  const username = `${id}A`;
  const email = `${id}A@hello.fr`;
  // console.log(`userName : ${username}, userEmail : ${email}`);

  await goToRegister(page);
  const usernameInput = page.locator('#userName');
  const emailInput = page.locator('#userMail');
  const passwordInput = page.locator('#userPassword');
  const confPasswordInput = page.locator('#userPassword2');
  const acceptTermsCheckbox = page.locator('#acceptTerms');
  const submitButton = page.locator('#submitBtn');

  await emailInput.fill(email);
  await passwordInput.fill(password);
  await confPasswordInput.fill(password);
  await acceptTermsCheckbox.check();

  for (const badUserName of badUserNames)
  {
    console.log(`userName invalide : ${badUserName}`)
    await usernameInput.fill(badUserName);
    await usernameInput.blur();
    await expect(usernameInput).toHaveClass(/is-invalid/);
    // await page.waitForTimeout(1000); // Give the frontend time to react.
    // console.log(await page.locator('body').innerText());
    const errorMessage = page.getByTestId('invalid-feedback1');
    await expect(errorMessage).toBeVisible();
    await expect(errorMessage).toHaveText('Veuillez respecter le format demandé.');
    await expect(submitButton).toBeDisabled();
  }
  // Click the username input and fill in a valid username.
  await usernameInput.fill(username);

  await submitButton.click();
  await expect(page).toHaveURL(/login/);
})

// Test 5: attempt to register with different invalid emails, then log in successfully.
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
test('Test 5 email invalide', async ({ page }) => {
  const id = Date.now();
  console.log('\x1b[36m Test 5 email invalide avec check des erreurs et du bouton envoyer(submit) désactivé + log reussi');
  const username = `${id}B`;
  const email = `${id}B@hello.fr`;

  // console.log(`userName : ${username}, userEmail : ${email}`);

  await goToRegister(page);

  const usernameInput = page.locator('#userName');
  const emailInput = page.locator('#userMail');
  const passwordInput = page.locator('#userPassword');
  const confPasswordInput = page.locator('#userPassword2');
  const acceptTermsCheckbox = page.locator('#acceptTerms');
  const submitButton = page.locator('#submitBtn');

  await usernameInput.fill(username);
  await passwordInput.fill(password);
  await confPasswordInput.fill(password);
  await acceptTermsCheckbox.check();

  for (const badMail of badMails) 
  {
    console.log(`email invalide : ${badMail}`)
    await emailInput.fill(badMail);
    await emailInput.blur();
    await expect(emailInput).toHaveClass(/is-invalid/);

    const errorMessage = page.getByTestId('invalid-feedback2');
    await expect(errorMessage).toBeVisible();
    await expect(errorMessage).toHaveText('Veuillez saisir une adresse mail valide.');
    await expect(submitButton).toBeDisabled();
  }
  // Click the email input and fill in a valid email.
  await emailInput.fill(email);

  await submitButton.click();
  await expect(page).toHaveURL(/login/);
})

// Test 6: attempt to register with different invalid passwords, then log in successfully.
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
test('Test 6 : password invalide', async ({ page }) => {
  const id = Date.now();
  
  console.log('\x1b[36m Test 6 : password invalide avec check des erreurs et du bouton envoyer(submit) désactivé + log reussi');
  const username = `${id}C`;
  const email = `${id}C@hello.fr`;

  // console.log(`userName : ${username}, userEmail : ${email}`);

  await goToRegister(page);

  const usernameInput = page.locator('#userName');
  const emailInput = page.locator('#userMail');
  const passwordInput = page.locator('#userPassword');
  const confPasswordInput = page.locator('#userPassword2');
  const acceptTermsCheckbox = page.locator('#acceptTerms');
  const submitButton = page.locator('#submitBtn');

  await usernameInput.fill(username);
  await emailInput.fill(email);
  await confPasswordInput.fill(password);
  await acceptTermsCheckbox.check();

  for (const badPassword of badPasswords)
  {
    console.log(`password invalide : ${badPassword}`)
    await passwordInput.fill(badPassword);
    await passwordInput.blur();
    await expect(passwordInput).toHaveClass(/is-invalid/);
    // console.log(await page.locator('body').innerText());
    const errorMessage = page.getByTestId('invalid-feedback3');
    await expect(errorMessage).toBeVisible();
    await expect(errorMessage).toHaveText('Veuillez respecter le format demandé.');
    await expect(submitButton).toBeDisabled();
  }
  // Click the password input and fill in a valid password.
  await passwordInput.fill(password);
  
  await submitButton.click();
  await expect(page).toHaveURL(/login/);
})

// Test 7: attempt to register with different invalid confirmation passwords, then log in successfully.
const ConfbadPasswords = [
    'aaaaaaA0',
    'aaaaaaA&',
    'aaaaaa0&',
    'aaaaaA0&',
    'aaaaaaaA0&',
    '',
  ];
test('Test 7 : password confirmation invalide', async ({ page }) => {
  const id = Date.now();
  console.log('\x1b[36m Test 7 : password confirmation invalide avec check des erreurs et du bouton envoyer(submit) désactivé + log reussi');
  const username = `${id}D`;
  const email = `${id}D@hello.fr`;

  // console.log(`userName : ${username}, userEmail : ${email}`);

  await goToRegister(page);

  const usernameInput = page.locator('#userName');
  const emailInput = page.locator('#userMail');
  const passwordInput = page.locator('#userPassword');
  const confPasswordInput = page.locator('#userPassword2');
  const acceptTermsCheckbox = page.locator('#acceptTerms');
  const submitButton = page.locator('#submitBtn');
  
  await usernameInput.fill(username);
  await emailInput.fill(email);
  await passwordInput.fill(password);
  await acceptTermsCheckbox.check();
  
  for (const ConfbadPassword of ConfbadPasswords)
  {
    console.log(`password invalide : ${ConfbadPassword}`)
    await confPasswordInput.fill(ConfbadPassword);
    await confPasswordInput.blur();
    await expect(confPasswordInput).toHaveClass(/is-invalid/);

    const errorMessage = page.getByTestId('invalid-feedback4');
    await expect(errorMessage).toBeVisible();
    await expect(errorMessage).toHaveText('Les mots de passe ne correspondent pas.');
    await expect(submitButton).toBeDisabled();
  }
  // Click the password input and fill in a valid password.
  await confPasswordInput.fill(password);

  await submitButton.click();
  await expect(page).toHaveURL(/login/);
})

test('Test 8 : checkBox non cochée', async ({ page }) => {
  const id = Date.now();
  console.log('\x1b[36m Test 8 : checkBox non cochée');
  const username = `${id}D`;
  const email = `${id}D@hello.fr`;

  // console.log(`userName : ${username}, userEmail : ${email}`);

  await goToRegister(page);

  const usernameInput = page.locator('#userName');
  const emailInput = page.locator('#userMail');
  const passwordInput = page.locator('#userPassword');
  const confPasswordInput = page.locator('#userPassword2');
  const acceptTermsCheckbox = page.locator('#acceptTerms');
  const submitButton = page.locator('#submitBtn');
  
  await usernameInput.fill(username);
  await emailInput.fill(email);
  await passwordInput.fill(password);
  await confPasswordInput.fill(password);
  

    const errorMessage = page.getByTestId('invalid-feedback5');
    await expect(errorMessage).toBeVisible();
    await expect(errorMessage).toHaveText('Veuillez accepter les CGU.');
    await expect(submitButton).toBeDisabled();

  // Click the password input and fill in the checkbox correctly.
  await acceptTermsCheckbox.click();

  await submitButton.click();
  await expect(page).toHaveURL(/login/);
})

// Test 9: register and log in from the home page.
test('Test 9 inscription avec connexion', async ({ page }) => {
  const id = Date.now();
  console.log('\x1b[36m Test 9 inscription avec connexion');
  const username = `${id}E`;
  const email = `${id}E@hello.fr`;

  // console.log(`userName : ${username}, userEmail : ${email}`);

  await goToLocalhost(page);
  // await page.waitForLoadState('domcontentloaded');
  // console.log('\x1b[36m URL directe :', page.url());

  // console.log('\x1b[36m URL directe 2 :', page.url());
  const submitButton1 = page.locator('#submitBtnRegister');
  await submitButton1.click();
  await expect(page).toHaveURL(/register/);

  const usernameInput = page.locator('#userName');
  const emailInput = page.locator('#userMail');
  const passwordInput = page.locator('#userPassword');
  const confPasswordInput = page.locator('#userPassword2');
  const submitButton2 = page.locator('#submitBtn');

  // Error message for an invalid username input.
  await usernameInput.fill(username);
  await emailInput.fill(email);
  await passwordInput.fill(password);
  await confPasswordInput.fill(password);
  await page.locator('#acceptTerms').check();
  
  await submitButton2.click();
  await expect(page).toHaveURL(/login/);
  
  const submitButton3 = page.locator('#submitBtn');
  // Test logging in with the newly created user.
  await emailInput.fill(email);
  await passwordInput.fill(password);
  await submitButton3.click();
  await expect(page).toHaveURL(/dashboard/);

  // Save the new user to the test-users.jsonl file.
  await appendFile(
    'src/tests/test-users.jsonl',
    JSON.stringify({ username, email, password }) + '\n'
  );
});

test('Test 10 register avec email déjà utilisé', async ({ page }) => {
	console.log('\x1b[36m Test 10 register avec email déjà utilisé');
	await goToRegister(page);
	await fillRegisterForm(page, { email: existingEmail });
	await page.locator('#submitBtn').click();
	await expectRegisterRefused(page, 'Cette adresse email est déjà utilisée.');
});

test('Test 11 register avec pseudo déjà utilisé', async ({ page }) => {
	console.log('\x1b[36m Test 11 register avec pseudo déjà utilisé');
	await goToRegister(page);
	await fillRegisterForm(page, { username: existingUsername });
	await page.locator('#submitBtn').click();
	await expectRegisterRefused(page, "Ce nom d'utilisateur est déjà utilisé.");
});

test('Test 12 register avec pseudo ET email déjà utilisés', async ({ page }) => {
	console.log('\x1b[36m Test 12 register avec pseudo et email déjà utilisés');
	await goToRegister(page);
	await fillRegisterForm(page, { username: existingUsername, email: existingEmail });
	await page.locator('#submitBtn').click();
	// extractBackendMessage joins messages with a space (backend order: username, then email).
	await expectRegisterRefused(page, "Ce nom d'utilisateur est déjà utilisé. Cette adresse email est déjà utilisée.");
});

// Test 13: field limits (USERNAME_REGEX 6-15, MAIL_REGEX without "..", PASSWORD_REGEX 8-40 with no spaces).
type FieldCase = { label: string; value: string; valid: boolean };

const usernameCases: FieldCase[] = [
	{ label: 'pseudo 5 caractères',  value: 'abcde',          valid: false },
	{ label: 'pseudo 16 caractères', value: 'a'.repeat(16),   valid: false },
	{ label: 'pseudo 6 caractères',  value: 'abcdef',         valid: true },
	{ label: 'pseudo 15 caractères', value: 'a'.repeat(15),   valid: true },
];
const mailCases: FieldCase[] = [
	{ label: 'deux points après @',  value: 'Hello66@yahoo..fr', valid: false },
	{ label: 'deux points avant @',  value: 'He..llo@yahoo.fr',  valid: false },
	{ label: 'adresse simple',       value: 'a@b.fr',            valid: true },
];
const passwordCases: FieldCase[] = [
	{ label: 'mdp 7 caractères',     value: 'Aa1!' + 'a'.repeat(3),  valid: false },
	{ label: 'mdp 41 caractères',    value: 'Aa1!' + 'a'.repeat(37), valid: false },
	{ label: 'mdp avec espace',      value: 'Aa1! aaaa',             valid: false },
	{ label: 'mdp 8 caractères',     value: 'Aa1!' + 'a'.repeat(4),  valid: true },
	{ label: 'mdp 40 caractères',    value: 'Aa1!' + 'a'.repeat(36), valid: true },
];

async function checkFieldCases(page: Page, inputSelector: string, feedbackId: string, cases: FieldCase[])
{
	const input = page.locator(inputSelector);
	const feedback = page.getByTestId(feedbackId);
	for (const c of cases)
	{
		await input.fill(c.value);
		await input.blur();
		if (c.valid)
		{
			await expect.soft(input, `${c.label} : refusé à tort`).not.toHaveClass(/is-invalid/);
			await expect.soft(feedback, `${c.label} : message affiché`).toBeHidden();
		}
		else
		{
			await expect.soft(input, `${c.label} : accepté à tort`).toHaveClass(/is-invalid/);
			await expect.soft(feedback, `${c.label} : message absent`).toBeVisible();
		}
	}
}

test('Test 13 : limites du pseudo, de l\'email et du mot de passe', async ({ page }) => {
	console.log('\x1b[36m Test 13 limites : pseudo 6/15, email "..", mot de passe 8/40 et espaces');
	await goToRegister(page);
	await checkFieldCases(page, '#userName', 'invalid-feedback1', usernameCases);
	await checkFieldCases(page, '#userMail', 'invalid-feedback2', mailCases);
	await checkFieldCases(page, '#userPassword', 'invalid-feedback3', passwordCases);
});

// Test 14: confirmation is checked again when the first password is changed.
test('Test 14 : confirmation revérifiée après modification du mot de passe', async ({ page }) => {
	console.log('\x1b[36m Test 14 confirmation invalidée quand le mot de passe change');
	await goToRegister(page);
	await fillRegisterForm(page);
	const confirm = page.locator('#userPassword2');
	await confirm.focus();
	await confirm.blur();
	await expect(confirm).not.toHaveClass(/is-invalid/);
	await expect(page.locator('#submitBtn')).toBeEnabled();

	await page.locator('#userPassword').fill('bbbbbbB1&'); // No longer matches the confirmation.
	await expect(confirm).toHaveClass(/is-invalid/);
	await expect(page.getByTestId('invalid-feedback4')).toBeVisible();
	await expect(page.locator('#submitBtn')).toBeDisabled();
});

// Test 15 is placed first because otherwise it does not pass in Opera.
test('Test 15 : état initial, message et lien des CGU', async ({ page }) => {
	console.log('\x1b[36m Test 15 aucune erreur au chargement, message CGU, lien CGU dans un nouvel onglet');
	await goToRegister(page);
	await waitPageSettled(page);   // Wait for /register to finish loading (IconButton, styles...) before the checks.

	for (const id of ['invalid-feedback1', 'invalid-feedback2', 'invalid-feedback3', 'invalid-feedback4', 'invalid-feedback5'])
		await expect.soft(page.getByTestId(id), `${id} visible au chargement`).toBeHidden();
	await expect(page.locator('#submitBtn')).toBeDisabled();

	// The terms message does not appear while the rest of the form is invalid.
	await page.locator('#userName').fill('abc');
	await expect(page.getByTestId('invalid-feedback5')).toBeHidden();

	// Valid form without the checkbox: message is visible.
	await fillRegisterForm(page, { terms: false });
	await expect(page.getByTestId('invalid-feedback5')).toBeVisible();

	// The link opens in a new tab and the form remains intact.
	const termsLink = page.getByRole('link', { name: /conditions générales d'utilisation/i });
	await expect(termsLink).toHaveAttribute('target', '_blank');
	await expect(termsLink).toHaveAttribute('href', /terms/);

	if (test.info().project.name === 'opera')
	{
		// Opera: Playwright does not always detect the new tab, so click without waiting for it.
		await termsLink.click();
	}
	else
	{
		const [newTab] = await Promise.all([
			page.waitForEvent('popup', { timeout: 10000 }),
			termsLink.click(),
		]);
		await newTab.waitForLoadState();
		await expect(newTab).toHaveURL(/terms/);
		await waitPageSettled(newTab);   // Let the new tab finish loading before closing it.
		await newTab.close();
	}

	// In all cases, the original page has not moved and the form has not been cleared.
	await expect(page).toHaveURL(/register/);
	await expect(page.locator('#userName')).not.toHaveValue('');
	await expect(page.locator('#userMail')).not.toHaveValue('');
	await expect(page.locator('#userPassword')).not.toHaveValue('');
	await expect(page.locator('#userPassword2')).not.toHaveValue('');
	await expect(page.locator('#acceptTerms')).not.toBeChecked();   // fillRegisterForm({ terms: false })
});

// Test 16: the Enter key does not submit an invalid form.
test('Test 16 : Entrée n\'envoie pas un formulaire invalide', async ({ page }) => {
	console.log('\x1b[36m Test 16 Entrée avec un formulaire invalide : aucune requête');
	let registerCalls = 0;
	page.on('request', request => { if (request.url().includes('/api/register/')) registerCalls++; });

	await goToRegister(page);
	await fillRegisterForm(page, { pwd: 'abc' });
	await page.locator('#userPassword2').press('Enter');
	await page.waitForTimeout(500); // Give any unintended request time to be sent.

	expect(registerCalls, 'inscription envoyée avec un mot de passe invalide').toBe(0);
	await expect(page).toHaveURL(/register/);
});

// Test 17: backend unreachable.
test('Test 17 : back injoignable à l\'inscription', async ({ page }) => {
	console.log('\x1b[36m Test 17 register avec back injoignable');
	console.log('simulation d\'une coupure réseau');
	await goToRegister(page);
	await page.route('**/api/register/', route => route.abort('failed'));

	await fillRegisterForm(page);
	await page.locator('#submitBtn').click();

	await expect(page.locator('.alert.alert-danger')).toHaveText('Impossible de joindre le serveur. Réessaie plus tard.');
	await expect(page).toHaveURL(/register/);
	await expect(page.locator('#submitBtn')).toBeEnabled();
});

// Test 18: no double submission + alert disappears on retry (simulated 202 responses: no account created).
test('Test 18 : pas de double envoi, alerte effacée au nouvel essai', async ({ page }) => {
	console.log('\x1b[36m Test 18 un seul envoi à la fois, alerte effacée quand on réessaie');
	await goToRegister(page);

	let registerCalls = 0;
	await page.route('**/api/register/', async route => {
		registerCalls++;
		if (registerCalls === 2)
			await new Promise(resolve => setTimeout(resolve, 1500)); // Second slow response.
		await route.fulfill({
			status: 202,
			contentType: 'application/json',
			body: JSON.stringify({
				success: false,
				detail: "Les données d'inscription sont invalides.",
				errors: { email: ['Cette adresse email est déjà utilisée.'] },
			}),
		});
	});

	await fillRegisterForm(page);
	const alert = page.locator('.alert.alert-danger');
	const submitButton = page.locator('#submitBtn');

	await submitButton.click();
	await expect(alert).toHaveText('Cette adresse email est déjà utilisée.');

	await submitButton.click();                           // Second submission, slow response.
	await expect(alert).toBeHidden();                     // Cleared as soon as the request is sent.
	await expect(submitButton).toBeDisabled();            // Disabled while waiting.
	await page.locator('#userPassword2').press('Enter');  // Attempt ignored.
	await expect(alert).toBeVisible();                    // The second submission's response arrives.
	expect(registerCalls, 'envois en trop pendant l\'attente').toBe(2);
});
