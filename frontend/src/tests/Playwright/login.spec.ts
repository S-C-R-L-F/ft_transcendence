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


const userName = 'hello66';
const email = 'Hello66@yahoo.fr';
const password = 'aaaaaaA0&';

const badUsername = `hello`;
const badEmail = `Hello66@hello.f`;
const badPassword = 'aaaaaa0&';

const usernameInexistant = `000hello`;
const emailInexistant = `000Hello@yahoo.fr`;
const passwordInexistant = `&0Aaaaaaa`;

// TEST d'un log réussi
test('Acceuil -> login correct -> /dashboard', async ({ page }) => {

  await page.goto('/');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL(/login/);
  await expect(page.getByText('Heureux de te revoir')).toBeVisible();
  await expect(page.getByText("Connecte-toi à ton compte")).toBeVisible();

  // Test de l'infobulle "Nom d'utilisateur" ==> A SUPPRIMER
  const usernameInfoIcon = page.locator('label[for="userName"] .info-icone');
  await usernameInfoIcon.hover();
  await expect(page.getByRole('tooltip')).toContainText(
    "Sont autorisées: Chiffres et Lettres(majuscules/minuscules). Minimum 6 caractères, Maximum 15 caractères.");

  // // Test de l'infobulle "Mot de passe" 
  // const passwordInfoIcon = page.locator('label[for="userPassword"] .info-icone');
  // await passwordInfoIcon.hover();
  // await expect(page.getByRole('tooltip')).toContainText(
  //   'Au moins une majuscule, une minuscule, un chiffre et un caractère spécial.');

// Test de l'infobulle "Mot de passe" (2 info bulle, playwright ne sait plus ou il habite, donc on filtre sur le texte)
  const passwordInfoIcon = page.locator('label[for="userPassword"] .info-icone');
  await passwordInfoIcon.hover();
  const passwordTooltip = page.locator('[role="tooltip"]').filter({ hasText: 'Minimum 8 caractères, Maximum 40 caractères.' });
  await expect(passwordTooltip).toBeVisible();
  await expect(passwordTooltip).toContainText('Au moins une majuscule, une minuscule, un chiffre et un caractère spécial.');

// const pour tester le bouton envoyer(submit)
  const submitButton = page.getByRole('button', { name: 'Envoyer' });

// message pour input username KO
  const usernameInput = page.getByRole('textbox', { name: 'nom d\'utilisateur' });
  await usernameInput.fill(badUsername);
  await usernameInput.blur();
  await expect(usernameInput).toHaveClass(/is-invalid/);
  await expect(page.getByText("Le nom d'utilisateur ne respecte pas les critères requis.")).toBeVisible();
  await expect(submitButton).toBeDisabled();
// click input username + fill username
  await usernameInput.click();
  await usernameInput.fill(userName);

// // message pour input mail KO
//   const emailInput = page.getByRole('textbox', { name: 'e-mail' });
//   await emailInput.fill(badEmail);
//   await emailInput.blur();
//   await expect(emailInput).toHaveClass(/is-invalid/);
//   await expect(page.getByText("l'e-mail n'est pas une adresse mail valide.")).toBeVisible();
//   await expect(submitButton).toBeDisabled();
//   // click input mail + fill mail
//   await emailInput.click();
//   await emailInput.fill(email);


// message pour input password KO
  const passwordInput = page.getByRole('textbox', { name: 'Mot de passe', exact: true });
  await passwordInput.fill(badPassword);
  await passwordInput.blur();
  await expect(passwordInput).toHaveClass(/is-invalid/);
  await expect(page.getByText("Le mot de passe ne respecte pas les critères requis.")).toBeVisible();
  await expect(submitButton).toBeDisabled();
  // click input password + fill password
  await passwordInput.click();
  await passwordInput.fill(password);

// click submit button
  await page.getByRole('button', { name: 'Envoyer' }).click();
  await expect(page).toHaveURL(/dashboard/);
  // await page.getByRole('textbox', { name: 'mail' }).click();
  // await page.getByRole('textbox', { name: 'mail' }).fill('email');
  // await page.getByRole('textbox', { name: 'nom d\'utilisateur' }).click();
  // await page.getByRole('textbox', { name: 'nom d\'utilisateur' }).fill(userName);
  // await page.locator('label').filter({ hasText: 'Mot de passe Un petit rappel' }).getByRole('img').click();
  // await page.getByRole('textbox', { name: 'Mot de passe' }).click();
  // await page.getByRole('textbox', { name: 'Mot de passe' }).fill(password);
});

// TEST d'un log raté , mauvais email
test('Acceuil -> login emailKO -> /login', async ({ page }) => {

  await page.goto('https://localhost:8443/');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL(/login/);
  await page.getByRole('textbox', { name: 'nom d\'utilisateur' }).click();
  await page.getByRole('textbox', { name: 'nom d\'utilisateur' }).fill(usernameInexistant);
  // await page.getByRole('textbox', { name: 'mail' }).click();
  // await page.getByRole('textbox', { name: 'mail' }).fill('emailInexistant');
  await page.getByRole('textbox', { name: 'Mot de passe' }).click();
  await page.getByRole('textbox', { name: 'Mot de passe' }).fill(password);
  await page.getByRole('button', { name: 'Envoyer' }).click();
  await expect(page).toHaveURL(/login/);
  await expect(page.getByText('Identifiant ou mot de passe incorrect.')).toBeVisible();
});

// TEST d'un log raté , mauvais password
test('Acceuil -> login password KO -> /login', async ({ page }) => {

  await page.goto('https://localhost:8443/');
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL(/login/);
  await page.getByRole('textbox', { name: 'nom d\'utilisateur' }).click();
  await page.getByRole('textbox', { name: 'nom d\'utilisateur' }).fill(userName);
// await page.getByRole('textbox', { name: 'mail' }).click();
// await page.getByRole('textbox', { name: 'mail' }).fill('email');
  await page.getByRole('textbox', { name: 'Mot de passe' }).click();
  await page.getByRole('textbox', { name: 'Mot de passe' }).fill(passwordInexistant);
  await page.getByRole('button', { name: 'Envoyer' }).click();
  await expect(page).toHaveURL(/login/);
  await expect(page.getByText('Identifiant ou mot de passe incorrect.')).toBeVisible();
});