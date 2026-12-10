import { test, expect } from './fixtures_Log_Back';
import { handleLogin, goToSetting } from './helpers';

// Test account credentials (adapt these to your own).
const userMail = 'Hello66@yahoo.fr';
const userPassword = 'aaaaaaA0&';
const userName = 'hello66';

// Before each test, log in and then navigate to /settings.
test.beforeEach(async ({ page }) => {
  await handleLogin(page, userMail, userPassword);
  await goToSetting(page);
});

test('Test 1 accés à la page settings', async ({ page }) => {
  console.log('\x1b[36m Test 1 accés à la page settings');
  await expect(page).toHaveURL('/settings');
  await expect(page.getByText('Modifie tes paramètres')).toBeVisible();
  await expect(page.getByText('Mes informations')).toBeVisible();
})

test('Test 2 le titre affiche le nom de l\'utilisateur', async ({ page }) => {
  console.log('\x1b[36m Test 2 le titre affiche le nom de l\'utilisateur');
  await expect(page.getByRole('heading', { level: 1 }).filter({ hasText: userName })).toBeVisible();
})

test('Test 3 les deux avatars sont affichés', async ({ page }) => {
  console.log('\x1b[36m Test 3 les deux avatars sont affichés');
  // data-testid="current-avatar" appears twice (heading + information block).
  const avatars = page.getByTestId('current-avatar');
  await expect(avatars).toHaveCount(2);
  await expect(avatars.first()).toBeVisible();
  await expect(avatars.nth(1)).toBeVisible();
})

test('Test 4 les labels du bloc informations', async ({ page }) => {
  console.log('\x1b[36m Test 4 les labels du bloc informations');
  await expect(page.getByText('Avatar', { exact: true })).toBeVisible();
  await expect(page.getByText("Nom d'utilisateur", { exact: true })).toBeVisible();
  await expect(page.getByText('E-mail', { exact: true })).toBeVisible();
  await expect(page.getByText('Mot de passe', { exact: true })).toBeVisible();
})

test('Test 5 les valeurs affichées (nom, mail, mot de passe masqué)', async ({ page }) => {
  console.log('\x1b[36m Test 5 les valeurs affichées');
  await expect(page.getByTestId('profile-username')).toHaveText(userName);
  await expect(page.getByTestId('profile-mail')).toHaveText(userMail, { ignoreCase: true });
  await expect(page.getByText('••••••••')).toBeVisible();
})

test('Test 6 les 4 boutons Modifier sont visibles', async ({ page }) => {
  console.log('\x1b[36m Test 6 les 4 boutons Modifier sont visibles');
  await expect(page.getByRole('button', { name: 'Modifier' })).toHaveCount(4);
  await expect(page.getByTestId('edit-avatar')).toBeVisible();
  await expect(page.getByTestId('edit-username')).toBeVisible();
  await expect(page.getByTestId('edit-mail')).toBeVisible();
  await expect(page.getByTestId('edit-password')).toBeVisible();
})

test('Test 7 le bouton Modifier l\'avatar ouvre le popup', async ({ page }) => {
  console.log('\x1b[36m Test 7 le bouton Modifier l\'avatar ouvre le popup');
  await page.getByTestId('edit-avatar').click();
  await expect(page.getByRole('dialog')).toBeVisible();
})

test('Test 8 le bouton Modifier le nom ouvre le popup', async ({ page }) => {
  console.log('\x1b[36m Test 8 le bouton Modifier le nom ouvre le popup');
  await page.getByTestId('edit-username').click();
  await expect(page.getByRole('dialog')).toBeVisible();
})

test('Test 9 le bouton Modifier l\'e-mail ouvre le popup', async ({ page }) => {
  console.log('\x1b[36m Test 9 le bouton Modifier l\'e-mail ouvre le popup');
  await page.getByTestId('edit-mail').click();
  await expect(page.getByRole('dialog')).toBeVisible();
})

test('Test 10 le bouton Modifier le mot de passe ouvre le popup', async ({ page }) => {
  console.log('\x1b[36m Test 10 le bouton Modifier le mot de passe ouvre le popup');
  await page.getByTestId('edit-password').click();
  await expect(page.getByRole('dialog')).toBeVisible();
})

test('Test 11 le lien Retour au profil ramène sur /profil', async ({ page }) => {
  console.log('\x1b[36m Test 11 le lien Retour au profil');
  await expect(page.getByTestId('toplink')).toBeVisible();
  await expect(page.getByTestId('toplink')).toHaveText('← Retour au profil');
  await page.getByTestId('toplink').click();
  await expect(page).toHaveURL('/profil');
})