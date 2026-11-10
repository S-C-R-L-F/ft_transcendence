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
 *    - username déjà utilisé ;
 *    - adresse email déjà utilisée ;
 *    - erreur serveur pendant l'inscription ;
 *    - serveur inaccessible pendant l'inscription.
 */

//print les retour du backend dans le terminal
import { test, expect } from './fixtures_Log_Back';
// donne accès aux opérations sur les fichiers avec async/await
import { appendFile } from 'node:fs/promises';
import { goToRegister, goToLocalhost } from './helpers'

// Force l'exécution séquentielle des tests de ce fichier un par un
test.describe.configure({ mode: 'serial' });

//renvoie nombre de millisecondes écoulées depuis le 01/01/1970(13 caractere)
// const id = Date.now();


const userMail = 'Hello66@yahoo.fr';
const userPassword = 'aaaaaaA0&';
const password = 'aaaaaaA0&';

const badUsername = `hello`;
const badEmail = `Hello66@hello.f`;
const badPassword = 'aaaaaa0&';

// Test 1: Test d'acces à la page register avec verif de tous les elements
test('Test 1 check homeview + accés à la page register', async ({ page }) => {
  console.log('Test 1 check homeview + accés à la page register');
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
test('Test 2 : Verifie le boutton retour au dashboard 1', async ({ page }) =>
{
  await goToRegister(page);
//   console.log('URL directe :', page.url());
  console.log('Test 2: Le boutton "retour à l\'acceuil" redirige vers /');

  await expect(page.getByTestId('toplink')).toBeVisible();
  const topLink =  await page.getByTestId('toplink');
  await expect(topLink).toBeVisible();
  await expect(topLink).toContainText("Retour à l'accueil");
  // console.log(await topLink.evaluate(el => el.outerHTML));
  // console.log('\n');
  await topLink.click();
  await expect(page).toHaveURL('/');
})

// Test 3: Test des elements du formulaire de login (infobulles/eyeButton/message d'erreur des input invalides)
test('Test 3 infobulles/eyeButton/message d\'erreur des input invalides', async ({ page }) => {
  console.log('test 3 chek element de la page register');
  await goToRegister(page);
  // Test de l'infobulle "Nom d'utilisateur"
  console.log(' - test 3.1 chek infobulle nom d\'utilisateur');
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
  console.log(' - test 3.2 chek infobulle password');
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
  console.log(' - test 3.4 chek icône oeil password');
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
  console.log(' - test 3.5 chek icône oeil password confirmation');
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

  console.log('Test 4 userNames invalide avec check des erreurs et du bouton envoyer(submit) désactivé + log reussi');
  //   await page.goto('https://localhost:8443/register');
  const username = `${id}A`;
  const email = `${id}A@hello.fr`;
  // console.log(`userName : ${username}, userEmail : ${email}`);

  await goToRegister(page);
  const usernameInput = page.locator('#userName');
  const emailInput = page.locator('#userMail');
  const passwordInput = page.locator('#userPassword');
  const confPasswordInput = page.locator('#userPassword2');
  const submitButton = page.locator('#submitBtn');

  await emailInput.fill(email);
  await passwordInput.fill(password);
  await confPasswordInput.fill(password);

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
  console.log('Test 5 email invalide avec check des erreurs et du bouton envoyer(submit) désactivé + log reussi');
  const username = `${id}B`;
  const email = `${id}B@hello.fr`;

  // console.log(`userName : ${username}, userEmail : ${email}`);

  await goToRegister(page);

  const usernameInput = page.locator('#userName');
  const emailInput = page.locator('#userMail');
  const passwordInput = page.locator('#userPassword');
  const confPasswordInput = page.locator('#userPassword2');
  const submitButton = page.locator('#submitBtn');

  await usernameInput.fill(username);
  await passwordInput.fill(password);
  await confPasswordInput.fill(password);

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
  
  console.log('Test 6 : password invalide avec check des erreurs et du bouton envoyer(submit) désactivé + log reussi');
  const username = `${id}C`;
  const email = `${id}C@hello.fr`;

  // console.log(`userName : ${username}, userEmail : ${email}`);

  await goToRegister(page);

  const usernameInput = page.locator('#userName');
  const emailInput = page.locator('#userMail');
  const passwordInput = page.locator('#userPassword');
  const confPasswordInput = page.locator('#userPassword2');
  const submitButton = page.locator('#submitBtn');

  await usernameInput.fill(username);
  await emailInput.fill(email);
  await confPasswordInput.fill(password);
  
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
  console.log('Test 7 : password confirmation invalide avec check des erreurs et du bouton envoyer(submit) désactivé + log reussi');
  const username = `${id}D`;
  const email = `${id}D@hello.fr`;

  // console.log(`userName : ${username}, userEmail : ${email}`);

  await goToRegister(page);

  const usernameInput = page.locator('#userName');
  const emailInput = page.locator('#userMail');
  const passwordInput = page.locator('#userPassword');
  const confPasswordInput = page.locator('#userPassword2');
  const submitButton = page.locator('#submitBtn');

  await usernameInput.fill(username);
  await emailInput.fill(email);
  await passwordInput.fill(password);
  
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

// Test 8 : inscription avec connexion depuis la page d'acceuil
test('Test 8 inscription avec connexion', async ({ page }) => {
  const id = Date.now();
  console.log('Test 8 inscription avec connexion');
  const username = `${id}E`;
  const email = `${id}E@hello.fr`;

  // console.log(`userName : ${username}, userEmail : ${email}`);

  await goToLocalhost(page);
  // await page.waitForLoadState('domcontentloaded');
  // console.log('URL directe :', page.url());

  // console.log('URL directe 2 :', page.url());
  const submitButton1 = page.locator('#submitBtnRegister');
  await submitButton1.click();
  await expect(page).toHaveURL(/register/);

  const usernameInput = page.locator('#userName');
  const emailInput = page.locator('#userMail');
  const passwordInput = page.locator('#userPassword');
  const confPasswordInput = page.locator('#userPassword2');
  const submitButton2 = page.locator('#submitBtn');

  // message pour input username KO
  await usernameInput.fill(username);
  await emailInput.fill(email);
  await passwordInput.fill(password);
  await confPasswordInput.fill(password);
  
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
