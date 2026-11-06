/*
 * Tests de loggin :
 *
 * Test 1: Test de connexion réussie + verification des infobulles et des message d'erreur pour les champs invalides
 *   - Vérification des infobulles du formulaire
 *   - Saisie d'un mail invalide et vérification du message d'erreur
 *       - Vérification que le bouton "Envoyer" est désactivé si le mail est invalide
 *   - Saisie d'un password invalide et vérification du message d'erreur
 *       - Vérification que le bouton "Envoyer" est désactivé si le password est invalide
 *   - Saisie d'un nom d'un mail valide
 *   - Saisie d'un password valide
 *   - Vérification de la redirection vers le dashboard après une connexion réussie
 * 
 * Test 2: Test de connexion échouée avec un mail inexistant
 *   - Saisie d'un password invalide 
 *   - Saisie d'un password valide
 *   - Vérification du maintien sur la page de connexion - loginView après une connexion ratée
 *   -Vérification du message d'erreur renvoyé par le back ("Identifiant ou mot de passe incorrect.")
 * 
 * Test 3: Test de connexion échouée avec un password incorrect
 *   - Saisie d'un mail valide
 *   - Saisie d'un password invalide
 *   - Vérification du maintien sur la page de connexion - loginView après une connexion ratée
 *   - Vérification du message d'erreur renvoyé par le back ("Identifiant ou mot de passe incorrect.")
 */

//print les retour du backend dans le terminal
import { test, expect } from './fixtures_Log_Back';


// const userName = 'hello66';
const email = 'Hello66@yahoo.fr';
const password = 'aaaaaaA0&';

// const badUsername = `hello`;
const badEmail = `Hello66@hello.f`;
const badPassword = 'aaaaaa0&';

// const usernameInexistant = `000hello`;
const emailInexistant = `000Hello@yahoo.fr`;
const passwordInexistant = `&0Aaaaaaa`;


test('test 1 accés à la page login', async ({ page }) => {
  console.log('Test 1 accés à la page login');
  await page.goto('https://localhost:8443/');
  await expect(page.getByText('Connexion')).toBeVisible();
  await expect(page.getByText("Tu as déjà un compte ?")).toBeVisible();
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL(/login/);
  await expect(page.getByText('Heureux de te revoir')).toBeVisible();
  await expect(page.getByText("Connecte-toi à ton compte")).toBeVisible();
})

test('test 2 chek element de la page login', async ({ page }) => {
  console.log('test 2 chek element de la page login');
  await page.goto('https://localhost:8443/login');

// Test de l'infobulle password
  console.log(' - test 2.1 chek infobulle password');  
  const passwordInfoIcon = page.locator(
	'label[for="userPassword"]')
    .getByRole('button', {
    name: "Plus d'informations sur les règles du mot de passe"
  });
  await passwordInfoIcon.hover();
  const passwordTooltip = page.locator('[role="tooltip"]').filter({ hasText: 'Minimum 8 caractères, Maximum 40 caractères.' });
  await expect(passwordTooltip).toBeVisible();
  await expect(passwordTooltip).toContainText('Au moins une majuscule, une minuscule, un chiffre et un caractère spécial.');

  // Test de l'icône "oeil" pour afficher/masquer le mot de passe
  console.log(' - test 2.2 chek icône oeil password');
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

test('test 3 email invalide', async ({ page }) => {
  console.log('Test 3 email invalide avec check des erreurs et du bouton envoyer(submit) désactivé');

  // console.log(`userName : userEmail : ${email}, password : ${password}`);

  await page.goto('https://localhost:8443/login');

  const emailInput = page.locator('#userMail');
  const passwordInput = page.locator('#userPassword');
  const submitButton = page.locator('#submitBtn');
  
  
  await passwordInput.fill(password);
  // console.log(await passwordInput.inputValue());
  
  await emailInput.fill(badEmail);
  // console.log(await emailInput.inputValue());
  await emailInput.blur();
  await expect(emailInput).toHaveClass(/is-invalid/);
  await expect(page.getByText("Veuillez saisir une adresse mail valide.")).toBeVisible();
  await expect(submitButton).toBeDisabled();
  // click input mail + fill mail OK
  await emailInput.fill(email); 
  await expect(submitButton).toBeEnabled();
  await submitButton.click();
  await expect(page).toHaveURL(/dashboard/);
})

test('test 4 password invalide', async ({ page }) => {
  console.log('Test 4 password invalide avec check des erreurs et du bouton envoyer(submit) désactivé');

  // console.log(`userName : userEmail : ${email}, password : ${password}`);

  await page.goto('https://localhost:8443/login');

  const emailInput = page.locator('#userMail');
  const passwordInput = page.locator('#userPassword');
  const submitButton = page.locator('#submitBtn');


  await emailInput.fill(email);
  
  await passwordInput.fill(badPassword);
  await passwordInput.blur();
  await expect(passwordInput).toHaveClass(/is-invalid/);
  await expect(page.getByText("Veuillez respecter le format demandé.")).toBeVisible();
  await expect(submitButton).toBeDisabled();
  // click input password + fill password OK
  await passwordInput.fill(password);
  
  await submitButton.click();
  await expect(page).toHaveURL(/dashboard/);
})

// TEST d'un log réussi
test('test 5 log reussi', async ({ page }) => {
  console.log('Test 5 log réussi')
  await page.goto('/');
  const submitButton = page.locator('#submitBtnLogin');
  await submitButton.click();
  await expect(page).toHaveURL(/login/);

  const emailInput = page.locator('#userMail');
  const passwordInput = page.locator('#userPassword');
  const submitButton2 = page.locator('#submitBtn');

// message pour input username KO
  await emailInput.fill(email);
  await passwordInput.fill(password);
  await submitButton2.click();
  await expect(page).toHaveURL(/dashboard/);
});
