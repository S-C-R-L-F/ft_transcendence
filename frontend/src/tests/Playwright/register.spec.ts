/*
 * Tests d'inscription :
 *
 * 1. Navigation vers la page d'inscription.
 * 2. Vérification de l'infobulle du nom d'utilisateur.
 * 3. Vérification de l'infobulle du mot de passe.
 * 4. Verification à chaque étapes de la désactivation du bouton envoyer(submit) si un champ est invalide.
 * 5. Saisie d'un nom d'utilisateur invalide et vérification du message d'erreur.
 * 6. Saisie d'un nom d'utilisateur valide.
 * 7. Saisie d'une adresse e-mail invalide et vérification du message d'erreur.
 * 8. Saisie d'une adresse e-mail valide.
 * 9. Saisie d'un mot de passe invalide et vérification du message d'erreur.
 * 10. Saisie d'un mot de passe valide.
 * 11. Saisie d'un mot de passe de confirmation différent et vérification du message d'erreur.
 * 12. Saisie d'un mot de passe de confirmation valide.
 * 13. Envoi du formulaire d'inscription.
 * 14. Vérification de la redirection vers la page de connexion.
 * 15. Connexion avec le nom d'utilisateur créé.
 * 16. Vérification de la redirection vers le dashboard.
 * 17. Enregistrement des identifiants de test dans un fichier JSONL.
 */

//print les retour du backend dans le terminal
import { test, expect } from './fixtures_Log_Back';
// donne accès aux opérations sur les fichiers avec async/await
import { appendFile } from 'node:fs/promises';

test('test', async ({ page }) => {
  //renvoie nombre de millisecondes écoulées depuis le 01/01/1970(13 caractere)
  const id = Date.now();

//   const username0 = `hello004`;
//   const email0 = `hello004@hello.fr`;

  const username = `${id}`;
  const email = `${id}@hello.fr`;
  const password = 'aaaaaaA0&';
  const password2 = 'aaaaaaA0&0';

  const badUsername = `hello`;
  const badEmail = `Hello66@hello.f`;
  const badPassword = 'aaaaaa0&';

  await page.goto('https://localhost:8443/');
  await page.getByRole('button', { name: 'Créer un compte' }).click();
  await expect(page).toHaveURL(/register/);

// Test de l'infobulle "Nom d'utilisateur"
  const usernameInfoIcon = page.locator('label[for="userName"] .info-icone');
  await usernameInfoIcon.hover();
  await expect(page.getByRole('tooltip')).toContainText(
    "Sont autorisées: Chiffres et Lettres(majuscules/minuscules). Minimum 6 caractères, Maximum 15 caractères.");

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
  await usernameInput.fill(username);

// message pour input mail KO
  const emailInput = page.getByRole('textbox', { name: 'e-mail' });
  await emailInput.fill(badEmail);
  await emailInput.blur();
  await expect(emailInput).toHaveClass(/is-invalid/);
  await expect(page.getByText("l'e-mail n'est pas une adresse mail valide.")).toBeVisible();
  await expect(submitButton).toBeDisabled();
  // click input mail + fill mail
  await emailInput.click();
  await emailInput.fill(email);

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

// message pour input confirmation password KO
  const confPasswordInput = page.getByRole('textbox', { name: 'Confirmer le mot de passe', exact: true });
  await confPasswordInput.fill(password2);
  await confPasswordInput.blur();
  await expect(confPasswordInput).toHaveClass(/is-invalid/);
  await expect(page.getByText("Les mots de passe ne correspondent pas.")).toBeVisible();
  await expect(submitButton).toBeDisabled();
  // click input password + fill password
  await confPasswordInput.click();
  await confPasswordInput.fill(password);

//     console.log({
//   username: await page
//     .getByRole('textbox', { name: "nom d'utilisateur" })
//     .inputValue(),
//   email: await page
//     .getByRole('textbox', { name: 'e-mail' })
//     .inputValue(),
//   password: await page
//     .getByRole('textbox', { name: 'Mot de passe', exact: true })
//     .inputValue(),
//   confirmation: await page
//     .getByRole('textbox', { name: 'Confirmer le mot de passe' })
//     .inputValue(),
//   });

  await page.getByRole('button', { name: 'Envoyer' }).click();
  await expect(page).toHaveURL(/login/);

// Test de la connexion avec le nouvel utilisateur créé
  await page.getByRole('textbox', { name: 'nom d\'utilisateur' }).click();
  await page.getByRole('textbox', { name: 'nom d\'utilisateur' }).fill(username);
  // await emailInput.click();
  // await emailInput.fill(email);
  await page.getByRole('textbox', { name: 'Mot de passe' }).click();
  await page.getByRole('textbox', { name: 'Mot de passe' }).fill(password);
  await page.getByRole('button', { name: 'Envoyer' }).click();
  await expect(page).toHaveURL(/dashboard/);

  // Enregistre le nouvel utilisateur dans le fichier test-users.jsonl
  await appendFile(
    'test-users.jsonl',
    JSON.stringify({ username, email, password }) + '\n'
  );
});
