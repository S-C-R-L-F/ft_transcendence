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
import { goToLogin, goToLocalhost } from './helpers'
import { handleLogin } from './helper_connect'


// Force l'exécution séquentielle des tests de ce fichier un par un
test.describe.configure({ mode: 'serial' });


// const userName = 'hello66';
const email = 'Hello66@yahoo.fr';
const password = 'aaaaaaA0&';

// const badUsername = `hello`;
const badEmail = `Hello66@hello.f`;
const badPassword = 'aaaaaa0&';

// const usernameInexistant = `000hello`;
const emailInexistant = `000Hello@yahoo.fr`;
const passwordInexistant = `&0Aaaaaaa`;

const userMail = 'Hello66@yahoo.fr';
const userPassword = 'aaaaaaA0&';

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

// Test 1: Test d'acces à la page login avec verif de tous les elements texte
test('Test 1 accés à la page login', async ({ page }) => {
  console.log('Test 1 accés à la page login');
  await page.goto('https://localhost:8443/');
  await expect(page.getByText('Bienvenue')).toBeVisible();
  await expect(page.getByText("Connecte-toi ou crée un compte pour continuer")).toBeVisible();
  await expect(page.getByText('Connexion')).toBeVisible();
  await expect(page.getByText("Tu as déjà un compte ?")).toBeVisible();
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL(/login/);
  await expect(page.getByText('Heureux de te revoir')).toBeVisible();
  await expect(page.getByText("Connecte-toi à ton compte")).toBeVisible();
})

// Test du liens "← retour au dashboard" (Dashboard.vue)
test('Test 2 : Verifie le boutton retour au dashboard 1', async ({ page }) =>
{
  await goToLogin(page);
  console.log('Test 2: Le boutton "retour à l\'acceuil" redirige vers /');

  const topLink =  await page.getByTestId('toplink');
  await expect(topLink).toBeVisible();
  await expect(topLink).toContainText("Retour à l'accueil");
  // console.log(await topLink.evaluate(el => el.outerHTML));
  // console.log('\n');
  await topLink.click();
  await expect(page).toHaveURL(/\/$/);
})
// Test 3: Test des elements du formulaire de login (infobulles/eyeButton/message d'erreur des input invalides)
test('Test 3 infobulles/eyeButton/message d\'erreur des input invalides', async ({ page }) => {
  console.log('test 3 chek element de la page login');
  await goToLogin(page);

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

// Test 4 : tentative de log avec differents email invalides + log reussi
test('Test 4 : email invalide', async ({ page }) => {
  console.log('Test 4 email invalide avec check des erreurs et du bouton envoyer(submit) désactivé');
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

// Test 5 : tentative de log avec differents password invalides + log reussi
test('Test 5 : password invalide', async ({ page }) => {
  console.log('Test 5 password invalide avec check des erreurs et du bouton envoyer(submit) désactivé');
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
    console.log(`email invalide : ${badPassword}`)
 }
  // click input password + fill password OK
  await passwordInput.fill(password);
  
  await submitButton.click();
  await expect(page).toHaveURL(/dashboard/);
})

// Test 6 : connexion reussi depuis la page d'acceuil
test('Test 6 log reussi', async ({ page }) => {
  console.log('Test 6 log réussi')
  goToLocalhost(page);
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
