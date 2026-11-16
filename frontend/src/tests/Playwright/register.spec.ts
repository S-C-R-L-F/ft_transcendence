/*
 * Tests d'inscription :
 *
 * 1. Navigation vers la page d'inscription
 * 2. Vérification de l'infobulle du nom d'utilisateur
 * 3. Vérification de l'infobulle du mot de passe
 * 4. Verification à chaque étapes de la désactivation du bouton envoyer(submit) si un champ est invalide
 * 5. Saisie d'un nom d'utilisateur invalide et vérification du message d'erreur
 * 6. Saisie d'un nom d'utilisateur valide
 * 7. Saisie d'une adresse e-mail invalide et vérification du message d'erreur
 * 8. Saisie d'une adresse e-mail valide
 * 9. Saisie d'un mot de passe invalide et vérification du message d'erreur
 * 10. Saisie d'un mot de passe valide
 * 11. Verification du boutton eyeButton pour afficher/masquer le mot de passe
 * 12. Saisie d'un mot de passe de confirmation différent et vérification du message d'erreur
 * 13. Saisie d'un mot de passe de confirmation valide
 * 14. Verification du boutton eyeButton pour afficher/masquer le mot de passe
 * 15. Envoi du formulaire d'inscription
 * 16. Vérification de la redirection vers la page de connexion
 * 17. Connexion avec le nom d'utilisateur créé
 * 18. Vérification de la redirection vers le dashboard
 * 19. Enregistrement des identifiants de test dans src/tests/test-users.jsonl
 * 
 * Scénarios non couverts par ces tests :
 *    - erreur serveur pendant l'inscription ;
 *    - serveur inaccessible pendant l'inscription.
 * 

 *  doit avoir un utilisateur existant
 *  const alreadyUsedname = `helloOOO`;${id}
 *  const alreadyUsedEmail = `hello@yahoo.fr;
 */

//print les retour du backend dans le terminal
import { test, expect } from './fixtures_Log_Back';
import { type Page } from '@playwright/test';
// donne accès aux opérations sur les fichiers avec async/await
import { appendFile } from 'node:fs/promises';
import { goToRegister, goToLocalhost } from './helpers'

//renvoie nombre de millisecondes écoulées depuis le 01/01/1970(13 caractere)
// const id = Date.now();

const existingUsername = 'hello66';     // existe en base (confirmé par la sortie API)
const existingEmail = 'Hello66@yahoo.fr';  // existe en base

const userPassword = 'aaaaaaA0&';
const password = 'aaaaaaA0&';

const badUsername = `hella`;
const badPassword = 'aaaaaA0&';

// Remplit le formulaire : valeurs valides et uniques par défaut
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

// Inscription refusée : message exact, reste sur /register, bouton réactivé, pas de session
async function expectRegisterRefused(page: Page, expectedMessage: string)
{
	const alert = page.locator('.alert.alert-danger');
	await expect(alert).toHaveText(expectedMessage);
	console.log('\x1b[33m Message du back récupéré :\x1b[0m', (await alert.textContent())?.trim());
	await expect(page).toHaveURL(/register/);
	await expect(page.locator('#submitBtn')).toBeEnabled();
	await expect(page.locator('header img[alt="headerLogo"]')).toBeVisible();
}

// Test 1: Test d'acces à la page register avec verif de tous les elements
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

// Test du liens "← retour au dashboard" (Dashboard.vue)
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

// Test 3: Test des elements du formulaire de register (infobulles/eyeButton/message d'erreur des input invalides)
test('Test 3 infobulles/eyeButton/message d\'erreur des input invalides', async ({ page }) => {
  console.log('\x1b[36m test 3 chek element de la page register');
  await goToRegister(page);
  // Test de l'infobulle "Nom d'utilisateur"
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
  // Test de l'infobulle password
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
  // Test de l'icône "oeil" pour afficher/masquer le mot de passe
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
  // Test de l'icône "oeil" pour afficher/masquer la confirmation du mot de passe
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

// Test 4 : tentative de register avec differents userNames invalides + log reussi
const badUserNames= [
    'h',                 // trop court
    'Hello',             // trop court
    'Hello01234567890',  // trop long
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
    // await page.waitForTimeout(1000); // laisse le temps au front de réagir
    // console.log(await page.locator('body').innerText());
    const errorMessage = page.getByTestId('invalid-feedback1');
    await expect(errorMessage).toBeVisible();
    await expect(errorMessage).toHaveText('Veuillez respecter le format demandé.');
    await expect(submitButton).toBeDisabled();
  }
  // click input username + fill username OK
  await usernameInput.fill(username);

  await submitButton.click();
  await expect(page).toHaveURL(/login/);
})

// Test 5 : tentative de register avec differents email invalides + log reussi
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
  // click input mail + fill mail OK
  await emailInput.fill(email);

  await submitButton.click();
  await expect(page).toHaveURL(/login/);
})

// Test 6 : tentative de register avec differents password invalides + log reussi
const badPasswords = [
    'abc',            // trop court
    'ABCDEFGHIJKLMNOPQRSTUVWXYZABCDEFGHIJKLm0@', // trop long
    'abcdefgh1!',     // pas de majuscule
    'ABCDEFGH1!',     // pas de minuscule
    'Abcdefgh!',      // pas de chiffre
    'Abcdefgh1',      // pas de caractère spécial
    'aaaaaaaa',       // juste des lettres minuscules
    'AAAAAAAA',       // juste des lettres majuscules
    '0123456789',     // juste des chiffres
    'ˇ~#{[|`^]}',     // juste des caractères spéciaux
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
  // click input password + fill password OK
  await passwordInput.fill(password);
  
  await submitButton.click();
  await expect(page).toHaveURL(/login/);
})

// Test 7 : tentative de register avec differents password confirmation invalides + log reussi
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
  // click input password + fill password OK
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

  // click input password + fill checkBox OK
  await acceptTermsCheckbox.click();

  await submitButton.click();
  await expect(page).toHaveURL(/login/);
})

// Test 9 : inscription avec connexion depuis la page d'acceuil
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
  const acceptTermsCheckbox = page.locator('#acceptTerms');
  const submitButton2 = page.locator('#submitBtn');

  // message pour input username KO
  await usernameInput.fill(username);
  await emailInput.fill(email);
  await passwordInput.fill(password);
  await confPasswordInput.fill(password);
  await page.locator('#acceptTerms').check();
  
  await submitButton2.click();
  await expect(page).toHaveURL(/login/);
  
  const submitButton3 = page.locator('#submitBtn');
  // Test de la connexion avec le nouvel utilisateur créé
  await emailInput.fill(email);
  await passwordInput.fill(password);
  await submitButton3.click();
  await expect(page).toHaveURL(/dashboard/);

  // Enregistre le nouvel utilisateur dans le fichier test-users.jsonl
  await appendFile(
    'src/tests/test-users.jsonl',
    JSON.stringify({ username, email, password }) + '\n'
  );
});


test('Test 10 register avec email deja utilisé', async ({ page }) => {
  const id = Date.now();
  console.log('\x1b[36m Test 10 log avec email inconnu');
  const username = `${id}F`;

  await goToLocalhost(page);

  const submitButton = page.locator('#submitBtnRegister');
  await submitButton.click();
  await expect(page).toHaveURL(/register/);

  const usernameInput = page.locator('#userName');
  const emailInput = page.locator('#userMail');
  const passwordInput = page.locator('#userPassword');
  const confPasswordInput = page.locator('#userPassword2');
  const acceptTermsCheckbox = page.locator('#acceptTerms');
  const submitButton2 = page.locator('#submitBtn');

  // message pour input username KO
  await usernameInput.fill(username);
  await emailInput.fill(alreadyUsedEmail);
  await passwordInput.fill(password);
  await confPasswordInput.fill(password);
  await acceptTermsCheckbox.check();

  // message pour input username KO
  await submitButton2.click();

//Verifie message du backend pour email deja utilisé
  const errorElement = page.locator('.alert.alert-danger');
  await errorElement.waitFor({ state: 'visible' });
  await expect(errorElement).toBeVisible();
  const errorMessage = await errorElement.textContent();

  console.log('\x1b[33m Message du back récupéré :\x1b[0m', errorMessage?.trim());
});

test('Test 11 register avec username deja utilisé', async ({ page }) => {
  const id = Date.now();
  console.log('\x1b[36m Test 11 log avec mauvais mot de passe')
  const email = `${id}G@hello.fr`;

  await goToLocalhost(page);
  const submitButton = page.locator('#submitBtnRegister');
  await submitButton.click();
  await expect(page).toHaveURL(/register/);

  const usernameInput = page.locator('#userName');
  const emailInput = page.locator('#userMail');
  const passwordInput = page.locator('#userPassword');
  const confPasswordInput = page.locator('#userPassword2');
  const acceptTermsCheckbox = page.locator('#acceptTerms');
  const submitButton2 = page.locator('#submitBtn');

  // message pour input username KO
  await usernameInput.fill(alreadyUsedname);
  await emailInput.fill(email);
  await passwordInput.fill(password);
  await confPasswordInput.fill(password);
  await acceptTermsCheckbox.check();

  await submitButton2.click();

//Verifie message du backend pour email inconnu
  const errorElement = page.locator('.alert.alert-danger');
  await errorElement.waitFor({ state: 'visible' });
  await expect(errorElement).toBeVisible();
  const errorMessage = await errorElement.textContent();

  // await expect(page.getByText("Email ou mot de passe incorrect.")).toBeVisible();
  console.log('\x1b[33m Message du back récupéré :\x1b[0m', errorMessage?.trim());
  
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
	// extractBackendMessage colle les messages avec un espace (ordre du back : pseudo puis email)
	await expectRegisterRefused(page, "Ce nom d'utilisateur est déjà utilisé. Cette adresse email est déjà utilisée.");
});

// Test 13 : limites des champs (USERNAME_REGEX 6-15, MAIL_REGEX sans "..", PASSWORD_REGEX 8-40 sans espace)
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

// Test 14 : la confirmation est revérifiée quand on modifie le 1er mot de passe
test('Test 14 : confirmation revérifiée après modification du mot de passe', async ({ page }) => {
	console.log('\x1b[36m Test 14 confirmation invalidée quand le mot de passe change');
	await goToRegister(page);
	await fillRegisterForm(page);
	const confirm = page.locator('#userPassword2');
	await confirm.focus();
	await confirm.blur();
	await expect(confirm).not.toHaveClass(/is-invalid/);
	await expect(page.locator('#submitBtn')).toBeEnabled();

	await page.locator('#userPassword').fill('bbbbbbB1&'); // ne correspond plus à la confirmation
	await expect(confirm).toHaveClass(/is-invalid/);
	await expect(page.getByTestId('invalid-feedback4')).toBeVisible();
	await expect(page.locator('#submitBtn')).toBeDisabled();
});

// Test 15 : état initial, message des CGU, lien des CGU
test('Test 15 : état initial, message et lien des CGU', async ({ page }) => {
	console.log('\x1b[36m Test 15 aucune erreur au chargement, message CGU, lien CGU dans un nouvel onglet');
	await goToRegister(page);

	for (const id of ['invalid-feedback1', 'invalid-feedback2', 'invalid-feedback3', 'invalid-feedback4', 'invalid-feedback5'])
		await expect.soft(page.getByTestId(id), `${id} visible au chargement`).toBeHidden();
	await expect(page.locator('#submitBtn')).toBeDisabled();

	// Le message des CGU n'apparaît pas tant que le reste du formulaire est invalide
	await page.locator('#userName').fill('abc');
	await expect(page.getByTestId('invalid-feedback5')).toBeHidden();

	// Formulaire valide sans la case : message visible
	await fillRegisterForm(page, { terms: false });
	await expect(page.getByTestId('invalid-feedback5')).toBeVisible();

	// Le lien s'ouvre dans un nouvel onglet et le formulaire reste intact
	const [newTab] = await Promise.all([
		page.context().waitForEvent('page'),
		page.getByRole('link', { name: /conditions générales d'utilisation/i }).click(),
	]);
	await expect(newTab).toHaveURL(/terms/);
	await expect(page.locator('#userName')).not.toHaveValue('');
	await expect(page).toHaveURL(/register/);
});

// Test 16 : la touche Entrée n'envoie pas un formulaire invalide
test('Test 16 : Entrée n\'envoie pas un formulaire invalide', async ({ page }) => {
	console.log('\x1b[36m Test 16 Entrée avec un formulaire invalide : aucune requête');
	let registerCalls = 0;
	page.on('request', request => { if (request.url().includes('/api/register/')) registerCalls++; });

	await goToRegister(page);
	await fillRegisterForm(page, { pwd: 'abc' });
	await page.locator('#userPassword2').press('Enter');
	await page.waitForTimeout(500); // laisse le temps à une requête indésirable de partir

	expect(registerCalls, 'inscription envoyée avec un mot de passe invalide').toBe(0);
	await expect(page).toHaveURL(/register/);
});

// Test 17 : back injoignable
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

// Test 18 : pas de double envoi + l'alerte disparaît au nouvel essai (réponses 202 simulées : aucun compte créé)
test('Test 18 : pas de double envoi, alerte effacée au nouvel essai', async ({ page }) => {
	console.log('\x1b[36m Test 18 un seul envoi à la fois, alerte effacée quand on réessaie');
	await goToRegister(page);

	let registerCalls = 0;
	await page.route('**/api/register/', async route => {
		registerCalls++;
		if (registerCalls === 2)
			await new Promise(resolve => setTimeout(resolve, 1500)); // 2e réponse lente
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

	await submitButton.click();                           // 2e envoi, réponse lente
	await expect(alert).toBeHidden();                     // effacée dès l'envoi
	await expect(submitButton).toBeDisabled();            // bloqué pendant l'attente
	await page.locator('#userPassword2').press('Enter');  // tentative ignorée
	await expect(alert).toBeVisible();                    // la réponse du 2e envoi arrive
	expect(registerCalls, 'envois en trop pendant l\'attente').toBe(2);
});


/*
voila mes user existant avant le test
hello	hello@yahoo.fr	True	30 novembre 2026 06:38
hello66	Hello66@yahoo.fr	True	
et apres le test j'ai
1796405925401A	1796405925401a@hello.fr	True	4 décembre 2026 17:38
1796405931313B	1796405931313b@hello.fr	True	4 décembre 2026 17:38
1796405938748C	1796405938748c@hello.fr	True	4 décembre 2026 17:39
1796405954574D	1796405954574d@hello.fr	True	4 décembre 2026 17:39
1796405961350D	1796405961350d@hello.fr	True	4 décembre 2026 17:39
1796405964320E	1796405964320e@hello.fr	True	4 décembre 2026 17:39
1796405968913H	hello66@hello.fr	True	4 décembre 2026 17:39
hello	hello@yahoo.fr	True	30 novembre 2026 06:38
hello66	Hello66@yahoo.fr	True	1 décembre 2026 11:12
avec l'erreur suivante dans le terminal
 BACKEND POST 201 https://localhost:8443/api/register/ {"success":true,"detail":"Inscription réussie.","id":132,"username":"1796405968913H","email":"hello66@hello.fr"}
1) [chromium] › src/tests/Playwright/register.spec.ts:472:1 › Test 10 register avec email déjà utilisé 

    Error: expect(locator).toHaveText(expected) failed

    Locator: locator('.alert.alert-danger')
    Expected: "Cette adresse email est déjà utilisée."
    Timeout: 5000ms
    Error: element(s) not found

    Call log:
      - Expect "toHaveText" locator('.alert.alert-danger') with timeout 5000ms
      - waiting for locator('.alert.alert-danger')


      72 | {
      73 | 	const alert = page.locator('.alert.alert-danger');
    > 74 | 	await expect(alert).toHaveText(expectedMessage);
         | 	                    ^
      75 | 	console.log('\x1b[33m Message du back récupéré :\x1b[0m', (await alert.textContent())?.trim());
      76 | 	await expect(page).toHaveURL(/register/);
      77 | 	await expect(page.locator('#submitBtn')).toBeEnabled();
        at expectRegisterRefused (/home/celine/Bureau/NouveauNewWEB0_T_front/frontend/src/tests/Playwright/register.spec.ts:74:22)
        at /home/celine/Bureau/NouveauNewWEB0_T_front/frontend/src/tests/Playwright/register.spec.ts:477:8

    Error Context: test-results/register-Test-10-register-avec-email-déjà-utilisé-chromium/error-context.md


*/