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
 */

//print les retour du backend dans le terminal
import { test, expect } from './fixtures_Log_Back';
// donne accès aux opérations sur les fichiers avec async/await
import { appendFile } from 'node:fs/promises';

//renvoie nombre de millisecondes écoulées depuis le 01/01/1970(13 caractere)
const id = Date.now();


const password = 'aaaaaaA0&';
const password2 = 'aaaaaaA0&';

const badUsername = `hello`;
const badEmail = `Hello66@hello.f`;
const badPassword = 'aaaaaa0&';

test('test 1 accés à la page register', async ({ page }) => {
  console.log('Test 1 accés à la page register');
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

test('test 2 chek element de la page register', async ({ page }) => {
  console.log('test 2 chek element de la page register');
  await page.goto('https://localhost:8443/register');
// Test de l'infobulle "Nom d'utilisateur"
  console.log(' - test 3.1 chek infobulle nom d\'utilisateur');
  const usernameInfoIcon = page
    .locator('label[for="userName"]')
    .getByRole('button', {
    name: "Plus d'informations sur les règles du mot de passe"
  });
  await usernameInfoIcon.hover();
  await expect(page.getByRole('tooltip')).toContainText(
    "Sont autorisées: Chiffres et Lettres(majuscules/minuscules). Minimum 6 caractères, Maximum 15 caractères.");

// Test de l'infobulle password
  console.log(' - test 3.2 chek infobulle password');  
  const passwordInfoIcon = page
    .locator('label[for="userPassword"]')
    .getByRole('button', {
    name: "Plus d'informations sur les règles du mot de passe"
  });
  await passwordInfoIcon.hover();
  const passwordTooltip = page.locator('[role="tooltip"]').filter({ hasText: 'Minimum 8 caractères, Maximum 40 caractères.' });
  await expect(passwordTooltip).toBeVisible();
  await expect(passwordTooltip).toContainText('Au moins une majuscule, une minuscule, un chiffre et un caractère spécial.');
// Test de l'icône "oeil" pour afficher/masquer le mot de passe
  console.log(' - test 3.4 chek icône oeil password');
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
// Test de l'icône "oeil" pour afficher/masquer la confirmation du mot de passe
  console.log(' - test 3.5 chek icône oeil password confirmation');
  const eyeButton2 = page.locator('button[aria-controls="userPassword2"]');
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

test('test 3 nom d\'utilisateur invalide', async ({ page }) => {
  console.log('Test 3 nom d\'utilisateur invalide avec check des erreurs et du bouton envoyer(submit) désactivé');
//   await page.goto('https://localhost:8443/register');
  const username = `${id}`;
  const email = `${id}@hello.fr`;

  // console.log(`userName : ${username}, userEmail : ${email}`);

  await page.goto('https://localhost:8443/register', { waitUntil: 'domcontentloaded' });

  const usernameInput = page.locator('#userName');
  const emailInput = page.locator('#userMail');
  const passwordInput = page.locator('#userPassword');
  const confPasswordInput = page.locator('#userPassword2');
  const submitButton = page.locator('#submitBtn');

  await emailInput.fill(email);
  await passwordInput.fill(password);
  await confPasswordInput.fill(password);

  await usernameInput.fill(badUsername);
  await usernameInput.blur();
  await expect(usernameInput).toHaveClass(/is-invalid/);
  await page.waitForTimeout(1000); // laisse le temps au front de réagir
  // console.log(await page.locator('body').innerText());
  const errorMessage = page.locator('.invalid-feedback1');
  await expect(errorMessage).toBeVisible();
  await expect(errorMessage).toHaveText('Veuillez respecter le format demandé.');
  await expect(submitButton).toBeDisabled();
// click input username + fill username OK
  await usernameInput.click();
  await usernameInput.fill(username);

  await submitButton.click();
  await expect(page).toHaveURL(/login/);
})

test('test 4 email invalide', async ({ page }) => {
  console.log('Test 4 email invalide avec check des erreurs et du bouton envoyer(submit) désactivé');
  const username = `${id + 1}`;
  const email = `${id + 1}@hello.fr`;

  // console.log(`userName : ${username}, userEmail : ${email}`);

  await page.goto('https://localhost:8443/register');

  const usernameInput = page.locator('#userName');
  const emailInput = page.locator('#userMail');
  const passwordInput = page.locator('#userPassword');
  const confPasswordInput = page.locator('#userPassword2');
  const submitButton = page.locator('#submitBtn');

  await usernameInput.fill(username);
  await passwordInput.fill(password);
  await confPasswordInput.fill(password2);

  await emailInput.fill(badEmail);
  await emailInput.blur();
  await expect(emailInput).toHaveClass(/is-invalid/);
  await expect(page.getByText("Veuillez saisir une adresse mail valide.")).toBeVisible();
  await expect(submitButton).toBeDisabled();
  // click input mail + fill mail OK
  await emailInput.click();
  await emailInput.fill(email);

  await page.getByRole('button', { name: 'Envoyer' }).click();
  await expect(page).toHaveURL(/login/);
})

test('test 5 password invalide', async ({ page }) => {
  console.log('Test 5 password invalide avec check des erreurs et du bouton envoyer(submit) désactivé');
  const username = `${id + 10}`;
  const email = `${id + 10}@hello.fr`;  

  // console.log(`userName : ${username}, userEmail : ${email}`);

  await page.goto('https://localhost:8443/register');

  const usernameInput = page.locator('#userName');
  const emailInput = page.locator('#userMail');
  const passwordInput = page.locator('#userPassword');
  const confPasswordInput = page.locator('#userPassword2');
  const submitButton = page.locator('#submitBtn');

  await usernameInput.fill(username);
  await emailInput.fill(email);
  await confPasswordInput.fill(password);
  
  await passwordInput.fill(badPassword);
  await passwordInput.blur();
  await expect(passwordInput).toHaveClass(/is-invalid/);
  // console.log(await page.locator('body').innerText());
  const errorMessage = page.locator('.invalid-feedback2');
  await expect(errorMessage).toBeVisible();
  await expect(errorMessage).toHaveText('Veuillez respecter le format demandé.');
  await expect(submitButton).toBeDisabled();
  // click input password + fill password OK
  await passwordInput.click();
  await passwordInput.fill(password);
  
  await page.getByRole('button', { name: 'Envoyer' }).click();
  await expect(page).toHaveURL(/login/);
})

test('test 6 password confirmation invalide', async ({ page }) => {
  console.log('Test 6 password confirmation invalide avec check des erreurs et du bouton envoyer(submit) désactivé');
  const username = `${id + 50}`;
  const email = `${id + 50}@hello.fr`;  

  // console.log(`userName : ${username}, userEmail : ${email}`);

  await page.goto('https://localhost:8443/register');

  const usernameInput = page.locator('#userName');
  const emailInput = page.locator('#userMail');
  const passwordInput = page.locator('#userPassword');
  const confPasswordInput = page.locator('#userPassword2');
  const submitButton = page.locator('#submitBtn');

  await usernameInput.fill(username);
  await emailInput.fill(email);
  await passwordInput.fill(password);
  
  await confPasswordInput.fill(badPassword);
  await confPasswordInput.blur();
  await expect(confPasswordInput).toHaveClass(/is-invalid/);
  await expect(page.getByText("Les mots de passe ne correspondent pas.")).toBeVisible();
  await expect(submitButton).toBeDisabled();
  // click input password + fill password OK
  await confPasswordInput.click();
  await confPasswordInput.fill(password);

  await page.getByRole('button', { name: 'Envoyer' }).click();
  await expect(page).toHaveURL(/login/);
})

test('test 7 inscription avec connexion', async ({ page }) => {
  console.log('Test 7 inscription avec connexion');
  const username = `${id + 100}`;
  const email = `${id + 100}@hello.fr`;

  // console.log(`userName : ${username}, userEmail : ${email}`);

  await page.goto('https://localhost:8443/');
  // await page.waitForLoadState('domcontentloaded');
  // console.log('URL directe :', page.url());

  // console.log('URL directe 2 :', page.url());
  await page.getByRole('button', { name: 'Créer un compte' }).click();
  await expect(page).toHaveURL(/register/);

  const usernameInput = page.locator('#userName');
  const emailInput = page.locator('#userMail');
  const passwordInput = page.locator('#userPassword');
  const confPasswordInput = page.locator('#userPassword2');
  const submitButton = page.locator('#submitBtn');

// message pour input username KO
    
  await usernameInput.fill(username);
  await emailInput.fill(email);
  await passwordInput.fill(password);
  await confPasswordInput.fill(password);

  await page.getByRole('button', { name: 'Envoyer' }).click();
  await expect(page).toHaveURL(/login/);

// Test de la connexion avec le nouvel utilisateur créé
  await emailInput.click();
  await emailInput.fill(email);
  await page.getByRole('textbox', { name: 'Mot de passe' }).click();
  await page.getByRole('textbox', { name: 'Mot de passe' }).fill(password);
  await page.getByRole('button', { name: 'Envoyer' }).click();
  await expect(page).toHaveURL(/dashboard/);

  // Enregistre le nouvel utilisateur dans le fichier test-users.jsonl
  await appendFile(
    'src/tests/test-users.jsonl',
    JSON.stringify({ username, email, password }) + '\n'
  );
});
