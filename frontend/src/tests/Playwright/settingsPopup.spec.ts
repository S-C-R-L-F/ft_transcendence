import { test, expect } from './fixtures_Log_Back';
import {Page } from '@playwright/test';
import { handleLogin, goToSetting } from './helpers';
import path from 'path';

// Identifiants du compte de test (à adapter aux tiens)
const userName = 'hello66';
const userMail = 'Hello66@yahoo.fr';
const userPassword = 'aaaaaaA0&';

// Nouvelles valeurs de test (respectent les regex du front)
const newUserName = 'nouveauNom1';
const newUserMail = 'nouveau.mail@test.com';
const newPassword = 'Nouveau1234!';

const AVATAR_TEST_DIR = 'Playwright/images_TEST';

const ERROR_FORMAT = 'Formats acceptés : PNG, JPEG ou WebP.';
const ERROR_SIZE = 'Image trop lourde (2 Mo maximum).';
const ERROR_DIMENSIONS = 'Dimensions maximales : 2048 x 2048 pixels.';
const ERROR_InvalidFile = 'Transférez une image valide. Le fichier que vous avez transféré n\'est pas une image, ou il est corrompu.';

const AVATAR_TEST_FILES = [
  { name: 'OK_JPEG.jpeg',        expectedError: null },
  { name: 'OK_PNG.png',         expectedError: null },
  { name: 'OK_WEBP.webp',       expectedError: null },
  { name: 'OK_JPG.jpg',          expectedError: null },

  { name: 'KO_PNG_DIM.png',      expectedError: ERROR_DIMENSIONS },
  { name: 'KO_JPG_DIM.jpg',      expectedError: ERROR_DIMENSIONS },   // dimensions + image de plus de 2 Mo

  { name: 'KO_PNG_3Mo.png',      expectedError: ERROR_SIZE },   // image de plus de 2 Mo
 
  { name: 'KO_fichier_ts.jpg',   expectedError: ERROR_InvalidFile },

  { name: 'KO_SVG.svg',          expectedError: ERROR_FORMAT },
  { name: 'KO_XCF.xcf',          expectedError: ERROR_FORMAT },
  { name: 'KO_GIF.gif',          expectedError: ERROR_FORMAT },
  { name: 'KO_bmp.bmp',          expectedError: ERROR_FORMAT }, // image non supportée + image de plus de 2 Mo
//   { name: '???jackie-chan.jpg',  expectedError: null },	// Ne marchait pas sur pc ecole
//   { name: '???pika.jpg',         expectedError: null },	// Ne marchait pas sur pc ecole
//   { name: '???pika2.jpg',        expectedError: null },	// Ne marchait pas sur pc ecole
].map(file => ({ ...file, path: path.resolve(AVATAR_TEST_DIR, file.name) }));

test.beforeEach(async ({ page }) => {
  await handleLogin(page, userMail, userPassword);
  await goToSetting(page);
});

/*****************************************
* Fonctions utilitaires pour les popups  *
******************************************/
// Ouvre le popup et vérifie qu'il est affiché (le bouton Valider du popup est visible)
async function openPopup(page: Page, testId: string) {
  await page.getByTestId(testId).click();
  await expect(page.getByTestId('popup-confirm')).toBeVisible();
}

// Clic sur Valider, puis sur Oui dans le 2e popup de confirmation
async function validatePopup(page: Page) {
  await page.getByTestId('popup-confirm').click();
  await expect(page.getByText('Êtes-vous sûr de vouloir modifier vos informations ?')).toBeVisible();
  await page.getByTestId('popup-confirm-yes').click();
}

async function changeUserName(page: Page, newName: string, currentPassword: string) {
  await openPopup(page, 'edit-username');
  await page.locator('#currentPassword').fill(currentPassword);
  await page.locator('#newUserName').fill(newName);
  const response = page.waitForResponse(
    (r) => r.url().includes('/api/me/') && r.request().method() === 'PATCH'
  );
  await validatePopup(page);
  expect((await response).ok()).toBeTruthy();
  await expect(page.getByTestId('popup-confirm')).toBeHidden();
  await expect(page.getByTestId('profile-username')).toHaveText(newName);
}

async function changeUserMail(page: Page, newMail: string, currentPassword: string) {
  await openPopup(page, 'edit-mail');
  await page.locator('#currentPassword').fill(currentPassword);
  await page.locator('#newUserMail').fill(newMail);
  const response = page.waitForResponse(
    (r) => r.url().includes('/api/me/') && r.request().method() === 'PATCH'
  );
  await validatePopup(page);
  expect((await response).ok()).toBeTruthy();
  await expect(page.getByTestId('popup-confirm')).toBeHidden();
  await expect(page.getByTestId('profile-mail')).toHaveText(newMail);
}

async function changePassword(page: Page, newPass: string, currentPassword: string) {
  await openPopup(page, 'edit-password');
  await page.locator('#currentPassword').fill(currentPassword);
  await page.locator('#userPassword').fill(newPass);
  await page.locator('#userPassword2').fill(newPass);
  const response = page.waitForResponse(
    (r) => r.url().includes('/api/me/password/') && r.request().method() === 'POST'
  );
  await validatePopup(page);
  expect((await response).ok()).toBeTruthy();
  await expect(page.getByTestId('popup-confirm')).toBeHidden();
}

/*********************
* POPUP NOM          *
**********************/
test('Test 1 popup nom : contenu et bouton Valider grisé', async ({ page }) => {
  console.log('\x1b[36m Test 1 popup nom : contenu et bouton Valider grisé');
  await openPopup(page, 'edit-username');
  await expect(page.getByText("Modifier le nom d'utilisateur")).toBeVisible();
  await expect(page.locator('#currentPassword')).toBeVisible();
  await expect(page.locator('#newUserName')).toBeVisible();
  await expect(page.getByTestId('popup-cancel')).toBeVisible();
  await expect(page.getByTestId('popup-confirm')).toBeDisabled();
})

test('Test 2 popup nom : format invalide', async ({ page }) => {
  console.log('\x1b[36m Test 2 popup nom : format invalide');
  await openPopup(page, 'edit-username');
  await page.locator('#currentPassword').fill(userPassword);
  await page.locator('#newUserName').fill('ab');
  await page.locator('#newUserName').blur();
  await expect(page.getByTestId('invalid-feedback1')).toBeVisible();
  await expect(page.getByTestId('invalid-feedback1')).toHaveText('Veuillez respecter le format demandé.');
  await expect(page.getByTestId('popup-confirm')).toBeDisabled();
})

test('Test 3 popup nom : le bouton oeil affiche/masque le mot de passe', async ({ page }) => {
  console.log('\x1b[36m Test 3 popup nom : le bouton oeil affiche/masque le mot de passe');
  await openPopup(page, 'edit-username');
  await expect(page.locator('#currentPassword')).toHaveAttribute('type', 'password');
  await page.getByRole('button', { name: 'Afficher le mot de passe' }).click();
  await expect(page.locator('#currentPassword')).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Masquer le mot de passe' }).click();
  await expect(page.locator('#currentPassword')).toHaveAttribute('type', 'password');
})

test('Test 4 popup nom : modification réussie puis remise de l\'ancien nom', async ({ page }) => {
  console.log('\x1b[36m Test 4 popup nom : modification réussie puis remise de l\'ancien nom');
  await changeUserName(page, newUserName, userPassword);
  // on remet l'ancien nom pour ne pas casser les autres tests
  await changeUserName(page, userName, userPassword);
})

test('Test 5 popup nom : refus du back (nom déjà utilisé)', async ({ page }) => {
  console.log('\x1b[36m Test 5 popup nom : refus du back (nom déjà utilisé)');
  // on simule la réponse du back : 202 + success:false
  await page.route('**/api/me/', async (route) => {
    if (route.request().method() !== 'PATCH')
      return route.continue();
    await route.fulfill({
      status: 202,
      contentType: 'application/json',
      body: JSON.stringify({ success: false, errors: { username: ["Ce nom d'utilisateur est déjà utilisé."] } }),
    });
  });
  await openPopup(page, 'edit-username');
  await page.locator('#currentPassword').fill(userPassword);
  await page.locator('#newUserName').fill(newUserName);
  await validatePopup(page);
  await expect(page.getByTestId('popup-error')).toHaveText("Ce nom d'utilisateur est déjà utilisé.");
  // le popup reste ouvert, on l'annule, et le nom affiché n'a pas changé
  await expect(page.getByTestId('popup-confirm')).toBeVisible();
  await page.getByTestId('popup-cancel').click();
  await expect(page.getByTestId('popup-confirm')).toBeHidden();
  await expect(page.getByTestId('profile-username')).toHaveText(userName);
})

/*********************
* POPUP E-MAIL       *
**********************/
test('Test 1 popup e-mail : contenu et bouton Valider grisé', async ({ page }) => {
  console.log('\x1b[36m Test 1 popup e-mail : contenu et bouton Valider grisé');
  await openPopup(page, 'edit-mail');
  await expect(page.getByText("Modifier l'e-mail")).toBeVisible();
  await expect(page.locator('#currentPassword')).toBeVisible();
  await expect(page.locator('#newUserMail')).toBeVisible();
  await expect(page.getByTestId('popup-cancel')).toBeVisible();
  await expect(page.getByTestId('popup-confirm')).toBeDisabled();
})

test('Test 6 popup e-mail : contenu et format invalide', async ({ page }) => {
  console.log('\x1b[36m Test 6 popup e-mail : contenu et format invalide');
  await openPopup(page, 'edit-mail');
  await page.locator('#currentPassword').fill(userPassword);
  await page.locator('#newUserMail').fill('pasunmail');
  await page.locator('#newUserMail').blur();
  await expect(page.getByTestId('invalid-feedback2')).toBeVisible();
  await expect(page.getByTestId('invalid-feedback2')).toHaveText('Veuillez saisir une adresse mail valide.');
  await expect(page.getByTestId('popup-confirm')).toBeDisabled();
})

test('Test 7 popup e-mail : modification réussie puis remise de l\'ancien mail', async ({ page }) => {
  console.log('\x1b[36m Test 7 popup e-mail : modification réussie puis remise de l\'ancien mail');
  await changeUserMail(page, newUserMail, userPassword);
  await changeUserMail(page, userMail, userPassword);
})

/*********************
* POPUP MOT DE PASSE *
**********************/
test('Test 8 popup mot de passe : format invalide et confirmation différente', async ({ page }) => {
  console.log('\x1b[36m Test 8 popup mot de passe : format invalide et confirmation différente');
  await openPopup(page, 'edit-password');
  await expect(page.getByText('Modifier le mot de passe')).toBeVisible();
  await page.locator('#currentPassword').fill(userPassword);
  // format invalide
  await page.locator('#userPassword').fill('abc');
  await page.locator('#userPassword').blur();
  await expect(page.getByTestId('invalid-feedback3')).toBeVisible();
  // confirmation différente
  await page.locator('#userPassword').fill(newPassword);
  await page.locator('#userPassword2').fill('Autre1234!');
  await page.locator('#userPassword2').blur();
  await expect(page.getByTestId('invalid-feedback4')).toBeVisible();
  await expect(page.getByTestId('invalid-feedback4')).toHaveText('Les mots de passe ne correspondent pas.');
  await expect(page.getByTestId('popup-confirm')).toBeDisabled();
})

test('Test 9 popup mot de passe : modification réussie puis remise de l\'ancien', async ({ page }) => {
  console.log('\x1b[36m Test 9 popup mot de passe : modification réussie puis remise de l\'ancien');
  await changePassword(page, newPassword, userPassword);
  await changePassword(page, userPassword, newPassword);
})

test('Test 10 popup e-mail : refus du back (e-mail déjà utilisé)', async ({ page }) => {
  console.log('\x1b[36m Test 10 popup e-mail : refus du back (e-mail déjà utilisé)');
  // on simule la réponse du back : 202 + success:false
  await page.route('**/api/me/', async (route) => {
    if (route.request().method() !== 'PATCH')
      return route.continue();
    await route.fulfill({
      status: 202,
      contentType: 'application/json',
      body: JSON.stringify({ success: false, errors: { email: ["Cet e-mail est déjà utilisé."] } }),
    });
  });
  await openPopup(page, 'edit-mail');
  await page.locator('#currentPassword').fill(userPassword);
  await page.locator('#newUserMail').fill(newUserMail);
  await validatePopup(page);
  await expect(page.getByTestId('popup-error')).toHaveText('Cet e-mail est déjà utilisé.');
  // le popup reste ouvert, on l'annule, et le mail affiché n'a pas changé
  await expect(page.getByTestId('popup-confirm')).toBeVisible();
  await page.getByTestId('popup-cancel').click();
  await expect(page.getByTestId('popup-confirm')).toBeHidden();
  await expect(page.getByTestId('profile-mail')).toHaveText(userMail);
})

/*********************
* POPUP AVATAR       *
**********************/
test('Test 11 popup avatar : contenu et bouton Valider grisé', async ({ page }) => {
  console.log('\x1b[36m Test 11 popup avatar : contenu et bouton Valider grisé');
  await openPopup(page, 'edit-avatar');
  await expect(page.getByText("Modifier l'avatar")).toBeVisible();
  await expect(page.getByText('Choisir dans la liste :')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Choisir / }).first()).toBeVisible();
  await expect(page.locator('#avatarFile')).toBeVisible();
  await expect(page.getByTestId('popup-confirm')).toBeDisabled();
})

test('Test 12 popup avatar : choisir un avatar de la liste affiche l\'aperçu', async ({ page }) => {
  console.log('\x1b[36m Test 12 popup avatar : choisir un avatar de la liste affiche l\'aperçu');
  await openPopup(page, 'edit-avatar');
  const firstAvatar = page.getByRole('button', { name: /^Choisir / }).first();
  await firstAvatar.click();
  await expect(firstAvatar).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByAltText("Aperçu de l'avatar")).toBeVisible();
  await expect(page.getByTestId('popup-confirm')).toBeEnabled();
})

test('Test 13 popup avatar : fichier avec un mauvais format refusé', async ({ page }) => {
  console.log('\x1b[36m Test 13 popup avatar : fichier avec un mauvais format refusé');
  await openPopup(page, 'edit-avatar');
  await page.locator('#avatarFile').setInputFiles({
    name: 'test.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('ceci n\'est pas une image'),
  });
  await expect(page.getByTestId('popup-error')).toHaveText('Formats acceptés : PNG, JPEG ou WebP.');
  await expect(page.getByTestId('popup-confirm')).toBeDisabled();
})

test('Test 14 popup avatar : fichier trop lourd refusé', async ({ page }) => {
  console.log('\x1b[36m Test 14 popup avatar : fichier trop lourd refusé');
  await openPopup(page, 'edit-avatar');
  await page.locator('#avatarFile').setInputFiles({
    name: 'gros.png',
    mimeType: 'image/png',
    buffer: Buffer.alloc(3 * 1024 * 1024),   // 3 Mo > limite de 2 Mo
  });
  await expect(page.getByTestId('popup-error')).toHaveText('Image trop lourde (2 Mo maximum).');
})

test('Test 15 popup avatar : modification réussie avec un avatar de la liste', async ({ page }) => {
  console.log('\x1b[36m Test 15 popup avatar : modification réussie avec un avatar de la liste');
  await openPopup(page, 'edit-avatar');
  await page.getByRole('button', { name: /^Choisir / }).first().click();
  const response = page.waitForResponse(
    (r) => r.url().includes('/api/me/avatar/') && r.request().method() === 'PUT'
  );
  await validatePopup(page);
  expect((await response).ok()).toBeTruthy();
  await expect(page.getByTestId('popup-confirm')).toBeHidden();
  // SettingsView ajoute ?v=... à l'URL de l'avatar
  await expect(page.getByTestId('current-avatar').first()).toHaveAttribute('src', /\?v=/);
  // le nom ne doit pas avoir disparu après le changement d'avatar
  await expect(page.getByTestId('profile-username')).toHaveText(userName);
})

test('Test 16 popup avatar : boucle sur les 10 images de test', async ({ page }) => {
  console.log('\x1b[36m Test 16 popup avatar : boucle sur les 10 images de test');
  test.setTimeout(90000);   // 10 images, certaines envoyées au back : on laisse plus de temps

  for (const avatar of AVATAR_TEST_FILES) {
    console.log('\x1b[36m   image testée :', avatar.name);
    // on rouvre le popup à chaque image : le formulaire repart vide
    await openPopup(page, 'edit-avatar');
    await page.locator('#avatarFile').setInputFiles(avatar.path);

    if (avatar.expectedError) {
      // image refusée par le front : message d'erreur, Valider grisé, rien d'envoyé
      await expect(page.getByTestId('popup-error'), avatar.name).toHaveText(avatar.expectedError);
      await expect(page.getByTestId('popup-confirm'), avatar.name).toBeDisabled();
      await page.getByTestId('popup-cancel').click();
      await expect(page.getByTestId('popup-confirm')).toBeHidden();
    }
    else {
      // image acceptée : aperçu affiché, pas d'erreur, puis envoi au back
      await expect(page.getByAltText("Aperçu de l'avatar"), avatar.name).toBeVisible();
      await expect(page.getByTestId('popup-error'), avatar.name).toHaveCount(0);
      await expect(page.getByTestId('popup-confirm'), avatar.name).toBeEnabled();
      const response = page.waitForResponse(
        (r) => r.url().includes('/api/me/avatar/') && r.request().method() === 'PUT'
      );
      await validatePopup(page);
      expect((await response).ok(), avatar.name).toBeTruthy();
      await expect(page.getByTestId('popup-confirm')).toBeHidden();
    }
  }
})

/*********************************
* BOUTONS ANNULER / CONFIRMATION *
**********************************/
test('Test 17 Annuler ferme le popup et les champs sont vides à la réouverture', async ({ page }) => {
  console.log('\x1b[36m Test 17 Annuler ferme le popup et les champs sont vides à la réouverture');
  await openPopup(page, 'edit-username');
  await page.locator('#newUserName').fill(newUserName);
  await page.getByTestId('popup-cancel').click();
  await expect(page.getByTestId('popup-confirm')).toBeHidden();
  // on rouvre : le formulaire repart vide
  await openPopup(page, 'edit-username');
  await expect(page.locator('#newUserName')).toHaveValue('');
  await expect(page.locator('#currentPassword')).toHaveValue('');
  // et rien n'a changé sur la page
  await page.getByTestId('popup-cancel').click();
  await expect(page.getByTestId('profile-username')).toHaveText(userName);
})

test('Test 18 popup de confirmation : Non annule l\'envoi', async ({ page }) => {
  console.log('\x1b[36m Test 18 popup de confirmation : Non annule l\'envoi');
  // on compte les requêtes PATCH envoyées au back : il ne doit y en avoir aucune
  let patchCount = 0;
  page.on('request', (request) => {
    if (request.url().includes('/api/me/') && request.method() === 'PATCH')
      patchCount++;
  });
  await openPopup(page, 'edit-username');
  await page.locator('#currentPassword').fill(userPassword);
  await page.locator('#newUserName').fill(newUserName);
  await page.getByTestId('popup-confirm').click();
  // 2e popup de confirmation
  await expect(page.getByText('Confirmation', { exact: true })).toBeVisible();
  await expect(page.getByText('Êtes-vous sûr de vouloir modifier vos informations ?')).toBeVisible();
  await page.getByTestId('popup-confirm-no').click();
  await expect(page.getByTestId('popup-confirm-no')).toBeHidden();
  // on est revenu sur le formulaire, avec les valeurs saisies
  await expect(page.locator('#newUserName')).toHaveValue(newUserName);
  expect(patchCount).toBe(0);
})
import { test, expect } from './fixtures_Log_Back';
import {Page } from '@playwright/test';
import { handleLogin, goToSetting } from './helpers';
import path from 'path';

// Identifiants du compte de test (à adapter aux tiens)
const userName = 'hello66';
const userMail = 'Hello66@yahoo.fr';
const userPassword = 'aaaaaaA0&';

// Nouvelles valeurs de test (respectent les regex du front)
const newUserName = 'nouveauNom1';
const newUserMail = 'nouveau.mail@test.com';
const newPassword = 'Nouveau1234!';

const AVATAR_TEST_DIR = 'public/images_TEST';

const ERROR_FORMAT = 'Formats acceptés : PNG, JPEG ou WebP.';
const ERROR_SIZE = 'Image trop lourde (2 Mo maximum).';
const ERROR_DIMENSIONS = 'Dimensions maximales : 2048 x 2048 pixels.';
const ERROR_InvalidFile = 'Transférez une image valide. Le fichier que vous avez transféré n\'est pas une image, ou il est corrompu.';

const AVATAR_TEST_FILES = [
  { name: 'OK_JPEG.jpeg',        expectedError: null },
  { name: 'OK_PNG.png',         expectedError: null },
  { name: 'OK_WEBP.webp',       expectedError: null },
  { name: 'OK_JPG.jpg',          expectedError: null },

  { name: 'KO_PNG_DIM.png',      expectedError: ERROR_DIMENSIONS },
  { name: 'KO_JPG_DIM.jpg',      expectedError: ERROR_DIMENSIONS },   // dimensions + image de plus de 2 Mo

  { name: 'KO_PNG_3Mo.png',      expectedError: ERROR_SIZE },   // image de plus de 2 Mo
 
  { name: 'KO_fichier_ts.jpg',   expectedError: ERROR_InvalidFile },

  { name: 'KO_SVG.svg',          expectedError: ERROR_FORMAT },
  { name: 'KO_XCF.xcf',          expectedError: ERROR_FORMAT },
  { name: 'KO_GIF.gif',          expectedError: ERROR_FORMAT },
  { name: 'KO_bmp.bmp',          expectedError: ERROR_FORMAT }, // image non supportée + image de plus de 2 Mo
//   { name: '???jackie-chan.jpg',  expectedError: null },	// Ne marchait pas sur pc ecole
//   { name: '???pika.jpg',         expectedError: null },	// Ne marchait pas sur pc ecole
//   { name: '???pika2.jpg',        expectedError: null },	// Ne marchait pas sur pc ecole
].map(file => ({ ...file, path: path.resolve(AVATAR_TEST_DIR, file.name) }));

test.beforeEach(async ({ page }) => {
  await handleLogin(page, userMail, userPassword);
  await goToSetting(page);
});

/*****************************************
* Fonctions utilitaires pour les popups  *
******************************************/
// Ouvre le popup et vérifie qu'il est affiché (le bouton Valider du popup est visible)
async function openPopup(page: Page, testId: string) {
  await page.getByTestId(testId).click();
  await expect(page.getByTestId('popup-confirm')).toBeVisible();
}

// Clic sur Valider, puis sur Oui dans le 2e popup de confirmation
async function validatePopup(page: Page) {
  await page.getByTestId('popup-confirm').click();
  await expect(page.getByText('Êtes-vous sûr de vouloir modifier vos informations ?')).toBeVisible();
  await page.getByTestId('popup-confirm-yes').click();
}

async function changeUserName(page: Page, newName: string, currentPassword: string) {
  await openPopup(page, 'edit-username');
  await page.locator('#currentPassword').fill(currentPassword);
  await page.locator('#newUserName').fill(newName);
  const response = page.waitForResponse(
    (r) => r.url().includes('/api/me/') && r.request().method() === 'PATCH'
  );
  await validatePopup(page);
  expect((await response).ok()).toBeTruthy();
  await expect(page.getByTestId('popup-confirm')).toBeHidden();
  await expect(page.getByTestId('profile-username')).toHaveText(newName);
}

async function changeUserMail(page: Page, newMail: string, currentPassword: string) {
  await openPopup(page, 'edit-mail');
  await page.locator('#currentPassword').fill(currentPassword);
  await page.locator('#newUserMail').fill(newMail);
  const response = page.waitForResponse(
    (r) => r.url().includes('/api/me/') && r.request().method() === 'PATCH'
  );
  await validatePopup(page);
  expect((await response).ok()).toBeTruthy();
  await expect(page.getByTestId('popup-confirm')).toBeHidden();
  await expect(page.getByTestId('profile-mail')).toHaveText(newMail);
}

async function changePassword(page: Page, newPass: string, currentPassword: string) {
  await openPopup(page, 'edit-password');
  await page.locator('#currentPassword').fill(currentPassword);
  await page.locator('#userPassword').fill(newPass);
  await page.locator('#userPassword2').fill(newPass);
  const response = page.waitForResponse(
    (r) => r.url().includes('/api/me/password/') && r.request().method() === 'POST'
  );
  await validatePopup(page);
  expect((await response).ok()).toBeTruthy();
  await expect(page.getByTestId('popup-confirm')).toBeHidden();
}

/*********************
* POPUP NOM          *
**********************/
test('Test 1 popup nom : contenu et bouton Valider grisé', async ({ page }) => {
  console.log('\x1b[36m Test 1 popup nom : contenu et bouton Valider grisé');
  await openPopup(page, 'edit-username');
  await expect(page.getByText("Modifier le nom d'utilisateur")).toBeVisible();
  await expect(page.locator('#currentPassword')).toBeVisible();
  await expect(page.locator('#newUserName')).toBeVisible();
  await expect(page.getByTestId('popup-cancel')).toBeVisible();
  await expect(page.getByTestId('popup-confirm')).toBeDisabled();
})

test('Test 2 popup nom : format invalide', async ({ page }) => {
  console.log('\x1b[36m Test 2 popup nom : format invalide');
  await openPopup(page, 'edit-username');
  await page.locator('#currentPassword').fill(userPassword);
  await page.locator('#newUserName').fill('ab');
  await page.locator('#newUserName').blur();
  await expect(page.getByTestId('invalid-feedback1')).toBeVisible();
  await expect(page.getByTestId('invalid-feedback1')).toHaveText('Veuillez respecter le format demandé.');
  await expect(page.getByTestId('popup-confirm')).toBeDisabled();
})

test('Test 3 popup nom : le bouton oeil affiche/masque le mot de passe', async ({ page }) => {
  console.log('\x1b[36m Test 3 popup nom : le bouton oeil affiche/masque le mot de passe');
  await openPopup(page, 'edit-username');
  await expect(page.locator('#currentPassword')).toHaveAttribute('type', 'password');
  await page.getByRole('button', { name: 'Afficher le mot de passe' }).click();
  await expect(page.locator('#currentPassword')).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Masquer le mot de passe' }).click();
  await expect(page.locator('#currentPassword')).toHaveAttribute('type', 'password');
})

test('Test 4 popup nom : modification réussie puis remise de l\'ancien nom', async ({ page }) => {
  console.log('\x1b[36m Test 4 popup nom : modification réussie puis remise de l\'ancien nom');
  await changeUserName(page, newUserName, userPassword);
  // on remet l'ancien nom pour ne pas casser les autres tests
  await changeUserName(page, userName, userPassword);
})

test('Test 5 popup nom : refus du back (nom déjà utilisé)', async ({ page }) => {
  console.log('\x1b[36m Test 5 popup nom : refus du back (nom déjà utilisé)');
  // on simule la réponse du back : 202 + success:false
  await page.route('**/api/me/', async (route) => {
    if (route.request().method() !== 'PATCH')
      return route.continue();
    await route.fulfill({
      status: 202,
      contentType: 'application/json',
      body: JSON.stringify({ success: false, errors: { username: ["Ce nom d'utilisateur est déjà utilisé."] } }),
    });
  });
  await openPopup(page, 'edit-username');
  await page.locator('#currentPassword').fill(userPassword);
  await page.locator('#newUserName').fill(newUserName);
  await validatePopup(page);
  await expect(page.getByTestId('popup-error')).toHaveText("Ce nom d'utilisateur est déjà utilisé.");
  // le popup reste ouvert, on l'annule, et le nom affiché n'a pas changé
  await expect(page.getByTestId('popup-confirm')).toBeVisible();
  await page.getByTestId('popup-cancel').click();
  await expect(page.getByTestId('popup-confirm')).toBeHidden();
  await expect(page.getByTestId('profile-username')).toHaveText(userName);
})

/*********************
* POPUP E-MAIL       *
**********************/
test('Test 1 popup e-mail : contenu et bouton Valider grisé', async ({ page }) => {
  console.log('\x1b[36m Test 1 popup e-mail : contenu et bouton Valider grisé');
  await openPopup(page, 'edit-mail');
  await expect(page.getByText("Modifier l'e-mail")).toBeVisible();
  await expect(page.locator('#currentPassword')).toBeVisible();
  await expect(page.locator('#newUserMail')).toBeVisible();
  await expect(page.getByTestId('popup-cancel')).toBeVisible();
  await expect(page.getByTestId('popup-confirm')).toBeDisabled();
})

test('Test 6 popup e-mail : contenu et format invalide', async ({ page }) => {
  console.log('\x1b[36m Test 6 popup e-mail : contenu et format invalide');
  await openPopup(page, 'edit-mail');
  await page.locator('#currentPassword').fill(userPassword);
  await page.locator('#newUserMail').fill('pasunmail');
  await page.locator('#newUserMail').blur();
  await expect(page.getByTestId('invalid-feedback2')).toBeVisible();
  await expect(page.getByTestId('invalid-feedback2')).toHaveText('Veuillez saisir une adresse mail valide.');
  await expect(page.getByTestId('popup-confirm')).toBeDisabled();
})

test('Test 7 popup e-mail : modification réussie puis remise de l\'ancien mail', async ({ page }) => {
  console.log('\x1b[36m Test 7 popup e-mail : modification réussie puis remise de l\'ancien mail');
  await changeUserMail(page, newUserMail, userPassword);
  await changeUserMail(page, userMail, userPassword);
})

/*********************
* POPUP MOT DE PASSE *
**********************/
test('Test 8 popup mot de passe : format invalide et confirmation différente', async ({ page }) => {
  console.log('\x1b[36m Test 8 popup mot de passe : format invalide et confirmation différente');
  await openPopup(page, 'edit-password');
  await expect(page.getByText('Modifier le mot de passe')).toBeVisible();
  await page.locator('#currentPassword').fill(userPassword);
  // format invalide
  await page.locator('#userPassword').fill('abc');
  await page.locator('#userPassword').blur();
  await expect(page.getByTestId('invalid-feedback3')).toBeVisible();
  // confirmation différente
  await page.locator('#userPassword').fill(newPassword);
  await page.locator('#userPassword2').fill('Autre1234!');
  await page.locator('#userPassword2').blur();
  await expect(page.getByTestId('invalid-feedback4')).toBeVisible();
  await expect(page.getByTestId('invalid-feedback4')).toHaveText('Les mots de passe ne correspondent pas.');
  await expect(page.getByTestId('popup-confirm')).toBeDisabled();
})

test('Test 9 popup mot de passe : modification réussie puis remise de l\'ancien', async ({ page }) => {
  console.log('\x1b[36m Test 9 popup mot de passe : modification réussie puis remise de l\'ancien');
  await changePassword(page, newPassword, userPassword);
  await changePassword(page, userPassword, newPassword);
})

test('Test 10 popup e-mail : refus du back (e-mail déjà utilisé)', async ({ page }) => {
  console.log('\x1b[36m Test 10 popup e-mail : refus du back (e-mail déjà utilisé)');
  // on simule la réponse du back : 202 + success:false
  await page.route('**/api/me/', async (route) => {
    if (route.request().method() !== 'PATCH')
      return route.continue();
    await route.fulfill({
      status: 202,
      contentType: 'application/json',
      body: JSON.stringify({ success: false, errors: { email: ["Cet e-mail est déjà utilisé."] } }),
    });
  });
  await openPopup(page, 'edit-mail');
  await page.locator('#currentPassword').fill(userPassword);
  await page.locator('#newUserMail').fill(newUserMail);
  await validatePopup(page);
  await expect(page.getByTestId('popup-error')).toHaveText('Cet e-mail est déjà utilisé.');
  // le popup reste ouvert, on l'annule, et le mail affiché n'a pas changé
  await expect(page.getByTestId('popup-confirm')).toBeVisible();
  await page.getByTestId('popup-cancel').click();
  await expect(page.getByTestId('popup-confirm')).toBeHidden();
  await expect(page.getByTestId('profile-mail')).toHaveText(userMail);
})

/*********************
* POPUP AVATAR       *
**********************/
test('Test 11 popup avatar : contenu et bouton Valider grisé', async ({ page }) => {
  console.log('\x1b[36m Test 11 popup avatar : contenu et bouton Valider grisé');
  await openPopup(page, 'edit-avatar');
  await expect(page.getByText("Modifier l'avatar")).toBeVisible();
  await expect(page.getByText('Choisir dans la liste :')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Choisir / }).first()).toBeVisible();
  await expect(page.locator('#avatarFile')).toBeVisible();
  await expect(page.getByTestId('popup-confirm')).toBeDisabled();
})

test('Test 12 popup avatar : choisir un avatar de la liste affiche l\'aperçu', async ({ page }) => {
  console.log('\x1b[36m Test 12 popup avatar : choisir un avatar de la liste affiche l\'aperçu');
  await openPopup(page, 'edit-avatar');
  const firstAvatar = page.getByRole('button', { name: /^Choisir / }).first();
  await firstAvatar.click();
  await expect(firstAvatar).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByAltText("Aperçu de l'avatar")).toBeVisible();
  await expect(page.getByTestId('popup-confirm')).toBeEnabled();
})

test('Test 13 popup avatar : fichier avec un mauvais format refusé', async ({ page }) => {
  console.log('\x1b[36m Test 13 popup avatar : fichier avec un mauvais format refusé');
  await openPopup(page, 'edit-avatar');
  await page.locator('#avatarFile').setInputFiles({
    name: 'test.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('ceci n\'est pas une image'),
  });
  await expect(page.getByTestId('popup-error')).toHaveText('Formats acceptés : PNG, JPEG ou WebP.');
  await expect(page.getByTestId('popup-confirm')).toBeDisabled();
})

test('Test 14 popup avatar : fichier trop lourd refusé', async ({ page }) => {
  console.log('\x1b[36m Test 14 popup avatar : fichier trop lourd refusé');
  await openPopup(page, 'edit-avatar');
  await page.locator('#avatarFile').setInputFiles({
    name: 'gros.png',
    mimeType: 'image/png',
    buffer: Buffer.alloc(3 * 1024 * 1024),   // 3 Mo > limite de 2 Mo
  });
  await expect(page.getByTestId('popup-error')).toHaveText('Image trop lourde (2 Mo maximum).');
})

test('Test 15 popup avatar : modification réussie avec un avatar de la liste', async ({ page }) => {
  console.log('\x1b[36m Test 15 popup avatar : modification réussie avec un avatar de la liste');
  await openPopup(page, 'edit-avatar');
  await page.getByRole('button', { name: /^Choisir / }).first().click();
  const response = page.waitForResponse(
    (r) => r.url().includes('/api/me/avatar/') && r.request().method() === 'PUT'
  );
  await validatePopup(page);
  expect((await response).ok()).toBeTruthy();
  await expect(page.getByTestId('popup-confirm')).toBeHidden();
  // SettingsView ajoute ?v=... à l'URL de l'avatar
  await expect(page.getByTestId('current-avatar').first()).toHaveAttribute('src', /\?v=/);
  // le nom ne doit pas avoir disparu après le changement d'avatar
  await expect(page.getByTestId('profile-username')).toHaveText(userName);
})

test('Test 16 popup avatar : boucle sur les 10 images de test', async ({ page }) => {
  console.log('\x1b[36m Test 16 popup avatar : boucle sur les 10 images de test');
  test.setTimeout(90000);   // 10 images, certaines envoyées au back : on laisse plus de temps

  for (const avatar of AVATAR_TEST_FILES) {
    console.log('\x1b[36m   image testée :', avatar.name);
    // on rouvre le popup à chaque image : le formulaire repart vide
    await openPopup(page, 'edit-avatar');
    await page.locator('#avatarFile').setInputFiles(avatar.path);

    if (avatar.expectedError) {
      // image refusée par le front : message d'erreur, Valider grisé, rien d'envoyé
      await expect(page.getByTestId('popup-error'), avatar.name).toHaveText(avatar.expectedError);
      await expect(page.getByTestId('popup-confirm'), avatar.name).toBeDisabled();
      await page.getByTestId('popup-cancel').click();
      await expect(page.getByTestId('popup-confirm')).toBeHidden();
    }
    else {
      // image acceptée : aperçu affiché, pas d'erreur, puis envoi au back
      await expect(page.getByAltText("Aperçu de l'avatar"), avatar.name).toBeVisible();
      await expect(page.getByTestId('popup-error'), avatar.name).toHaveCount(0);
      await expect(page.getByTestId('popup-confirm'), avatar.name).toBeEnabled();
      const response = page.waitForResponse(
        (r) => r.url().includes('/api/me/avatar/') && r.request().method() === 'PUT'
      );
      await validatePopup(page);
      expect((await response).ok(), avatar.name).toBeTruthy();
      await expect(page.getByTestId('popup-confirm')).toBeHidden();
    }
  }
})

/*********************************
* BOUTONS ANNULER / CONFIRMATION *
**********************************/
test('Test 17 Annuler ferme le popup et les champs sont vides à la réouverture', async ({ page }) => {
  console.log('\x1b[36m Test 17 Annuler ferme le popup et les champs sont vides à la réouverture');
  await openPopup(page, 'edit-username');
  await page.locator('#newUserName').fill(newUserName);
  await page.getByTestId('popup-cancel').click();
  await expect(page.getByTestId('popup-confirm')).toBeHidden();
  // on rouvre : le formulaire repart vide
  await openPopup(page, 'edit-username');
  await expect(page.locator('#newUserName')).toHaveValue('');
  await expect(page.locator('#currentPassword')).toHaveValue('');
  // et rien n'a changé sur la page
  await page.getByTestId('popup-cancel').click();
  await expect(page.getByTestId('profile-username')).toHaveText(userName);
})

test('Test 18 popup de confirmation : Non annule l\'envoi', async ({ page }) => {
  console.log('\x1b[36m Test 18 popup de confirmation : Non annule l\'envoi');
  // on compte les requêtes PATCH envoyées au back : il ne doit y en avoir aucune
  let patchCount = 0;
  page.on('request', (request) => {
    if (request.url().includes('/api/me/') && request.method() === 'PATCH')
      patchCount++;
  });
  await openPopup(page, 'edit-username');
  await page.locator('#currentPassword').fill(userPassword);
  await page.locator('#newUserName').fill(newUserName);
  await page.getByTestId('popup-confirm').click();
  // 2e popup de confirmation
  await expect(page.getByText('Confirmation', { exact: true })).toBeVisible();
  await expect(page.getByText('Êtes-vous sûr de vouloir modifier vos informations ?')).toBeVisible();
  await page.getByTestId('popup-confirm-no').click();
  await expect(page.getByTestId('popup-confirm-no')).toBeHidden();
  // on est revenu sur le formulaire, avec les valeurs saisies
  await expect(page.locator('#newUserName')).toHaveValue(newUserName);
  expect(patchCount).toBe(0);
})
