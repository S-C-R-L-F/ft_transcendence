import { test, expect } from './fixtures_Log_Back';
import { handleLogin, goToProfil } from './helpers'

const userName = 'hello66';
const userMail = 'Hello66@yahoo.fr';
const userPassword = 'aaaaaaA0&';


// Avant chaque test : on se connecte, puis on va sur /profil
test.beforeEach(async ({ page }) => {
  await handleLogin(page, userMail, userPassword);
  await goToProfil(page);
});

test('Test 1 accés à la page profil', async ({ page }) => {
  console.log('\x1b[36m Test 1 accés à la page profil');
  await expect(page).toHaveURL('/profil');
  await expect(page.getByText('Bienvenue sur ton profil')).toBeVisible();
  // getByRole heading : getByText('Mes informations') trouverait aussi le bouton "Modifier mes informations"
  await expect(page.getByRole('heading', { name: 'Mes informations' })).toBeVisible();
})

test('Test 2 le titre affiche le nom de l\'utilisateur', async ({ page }) => {
  console.log('\x1b[36m Test 2 le titre affiche le nom de l\'utilisateur');
  await expect(page.getByRole('heading', { level: 1 }).filter({ hasText: userName })).toBeVisible();
})

test('Test 3 les labels du bloc informations', async ({ page }) => {
  console.log('\x1b[36m Test 3 les labels du bloc informations');
  await expect(page.getByText('inscrit depuis le')).toBeVisible();
  await expect(page.getByText('Avatar', { exact: true })).toBeVisible();
  await expect(page.getByText("Nom d'utilisateur", { exact: true })).toBeVisible();
  await expect(page.getByText('E-mail', { exact: true })).toBeVisible();
  await expect(page.getByText('Mot de passe', { exact: true })).toBeVisible();
})

test('Test 4 les deux avatars sont affichés (titre et bloc informations)', async ({ page }) => {
  console.log('\x1b[36m Test 4 les deux avatars sont affichés');
  // data-testid="current-avatar" est présent 2 fois
  await expect(page.getByTestId('current-avatar')).toHaveCount(2);
  // on cible chaque avatar par sa zone : le titre (h1) puis la section "Mes informations"
  await expect(page.getByRole('heading', { level: 1 }).getByTestId('current-avatar')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Mes informations' }).getByTestId('current-avatar')).toBeVisible();
})

test('Test 5 les valeurs affichées (date, nom, mail, mot de passe masqué)', async ({ page }) => {
  console.log('\x1b[36m Test 5 les valeurs affichées');
  await expect(page.getByTestId('profile-DateJoined')).toBeVisible();
  await expect(page.getByTestId('profile-DateJoined')).not.toBeEmpty();
  await expect(page.getByTestId('profile-username')).toHaveText(userName);
  await expect(page.getByTestId('profile-mail')).toHaveText(userMail, { ignoreCase: true });
  await expect(page.getByText('••••••••')).toBeVisible();
})

test('Test 6 les boutons sont présents', async ({ page }) => {
  console.log('\x1b[36m Test 6 les boutons sont présents');
  await expect(page.getByTestId('go-to-public-profil')).toBeVisible();
  await expect(page.getByTestId('go-to-public-profil')).toHaveText('profil public');
  await expect(page.getByTestId('go-to-settings')).toBeVisible();
  await expect(page.getByTestId('go-to-settings')).toHaveText('Modifier mes informations');
  await expect(page.getByTestId('toplink')).toBeVisible();
  await expect(page.getByTestId('toplink')).toContainText('Retour au dashboard');
})

test('Test 7 le bouton Modifier mes informations mène à /settings', async ({ page }) => {
  console.log('\x1b[36m Test 7 le bouton Modifier mes informations mène à /settings');
  await page.getByTestId('go-to-settings').click();
  await expect(page).toHaveURL('/settings');
})

test('Test 8 le bouton profil public mène au profil public', async ({ page }) => {
  console.log('\x1b[36m Test 8 le bouton profil public mène au profil public');
  await page.getByTestId('go-to-public-profil').click();
  // route /users/:id
  await expect(page).toHaveURL(/\/users\/\d+/);
  await expect(page.getByTestId('own-profile')).toBeVisible();
})

test('Test 9 le lien Retour au dashboard ramène sur /dashboard', async ({ page }) => {
  console.log('\x1b[36m Test 9 le lien Retour au dashboard');
  await page.getByTestId('toplink').click();
  await expect(page).toHaveURL('/dashboard');
})