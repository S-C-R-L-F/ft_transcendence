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

test('test', async ({ page }) => {
  console.log('Test d\'une inscription vaide avec check de tous les composants');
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
console.log('URL directe :', page.url());
  await page.getByRole('button', { name: 'Créer un compte' }).click();
//ARRIVE SUR LA PAGE REGISTER
  await expect(page).toHaveURL(/register/);
  // console.log('URL directe 2 :', page.url());

  await expect(page.getByText('Bienvenue sur notre site')).toBeVisible();
  await expect(page.getByText("Créez votre compte")).toBeVisible();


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
// click input username + fill username OK
  await usernameInput.click();
  await usernameInput.fill(username);

// message pour input mail KO
  const emailInput = page.getByRole('textbox', { name: 'e-mail' });
  await emailInput.fill(badEmail);
  await emailInput.blur();
  await expect(emailInput).toHaveClass(/is-invalid/);
  await expect(page.getByText("l'e-mail n'est pas une adresse mail valide.")).toBeVisible();
  await expect(submitButton).toBeDisabled();
  // click input mail + fill mail OK
  await emailInput.click();
  await emailInput.fill(email);

// message pour input password KO
  const passwordInput = page.getByRole('textbox', { name: 'Mot de passe', exact: true });
  await passwordInput.fill(badPassword);
  await passwordInput.blur();
  await expect(passwordInput).toHaveClass(/is-invalid/);
  await expect(page.getByText("Le mot de passe ne respecte pas les critères requis.")).toBeVisible();
  await expect(submitButton).toBeDisabled();
  // click input password + fill password OK
  await passwordInput.click();
  await passwordInput.fill(password);
  // test icone oeil

// Test de l'icône "oeil" pour afficher/masquer le mot de passe
  // const passwordInput2 = page.getByRole('textbox', { name: 'Mot de passe' });
  const eyeButton = page.locator('button[aria-controls="userPassword"]');
  // const eyeButton = page.getByRole('button', { name: 'Afficher le mot de passe' });
  await expect(passwordInput).toHaveAttribute('type', 'password');
  await expect(eyeButton).toHaveAccessibleName('Afficher le mot de passe');
  await eyeButton.click();
  await expect(eyeButton).toHaveAccessibleName('Masquer le mot de passe');
  await expect(passwordInput).toHaveAttribute('type', 'text');
  await expect(passwordInput).toHaveValue(password);
  await eyeButton.click();
  await expect(passwordInput).toHaveAttribute('type', 'password');
  await expect(eyeButton).toHaveAccessibleName('Afficher le mot de passe');



// message pour input confirmation password KO
  const confPasswordInput = page.getByRole('textbox', { name: 'Confirmer le mot de passe', exact: true });
  await confPasswordInput.fill(password2);
  await confPasswordInput.blur();
  await expect(confPasswordInput).toHaveClass(/is-invalid/);
  await expect(page.getByText("Les mots de passe ne correspondent pas.")).toBeVisible();
  await expect(submitButton).toBeDisabled();
  // click input password + fill password OK
  await confPasswordInput.click();
  await confPasswordInput.fill(password);

// Test de l'icône "oeil" pour afficher/masquer le mot de passe
  // const passwordInput2 = page.getByRole('textbox', { name: 'Mot de passe' });
  const eyeButton2 = page.locator('button[aria-controls="userPassword2"]');
  // const eyeButton2 = page.getByRole('button', { name: 'Afficher le mot de passe' });
  await expect(confPasswordInput).toHaveAttribute('type', 'password');
  await expect(eyeButton2).toHaveAccessibleName('Afficher le mot de passe');
  await eyeButton2.click();
  await expect(eyeButton2).toHaveAccessibleName('Masquer le mot de passe');
  await expect(confPasswordInput).toHaveAttribute('type', 'text');
  await expect(confPasswordInput).toHaveValue(password);
  await eyeButton2.click();
  await expect(confPasswordInput).toHaveAttribute('type', 'password');
  await expect(eyeButton2).toHaveAccessibleName('Afficher le mot de passe');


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
    'src/tests/test-users.jsonl',
    JSON.stringify({ username, email, password }) + '\n'
  );
});
