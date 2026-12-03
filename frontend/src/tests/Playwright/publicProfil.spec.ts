import { test, expect } from './fixtures_Log_Back';
import { handleLogin, handleLogout, goToPublicProfil } from './helpers';

const userName = 'hello66';
const userMail = 'Hello66@yahoo.fr';
const userPassword = 'aaaaaaA0&';
const ownId = 2

const otherUserName = 'hello';
const otherMail = 'hello@yahoo.fr';
const otherPassword = 'aaaaaaA0&';
const otherId = 1

const badUserId = 990
const badUserId2 = 'abc'

/*****************************
* UTILISATEUR NON CONNECTÉ   *
******************************/
// Pas de beforeEach ici : on ne se connecte pas
test.describe('non connecté', () => {

  test('Test 9 non connecté : /users/:id redirige vers l\'accueil', async ({ page }) => {
    console.log('\x1b[36m Test 9 non connecté : /users/:id redirige vers l\'accueil');
    // le guard passe avant tout : même avec un id inexistant ou invalide, on arrive sur /
    for (const id of [otherId, badUserId, badUserId2]) {
      console.log('\x1b[36m   id testé :', id);
      await page.goto(`/users/${id}`);
      await expect(page, `id ${id}`).toHaveURL('/');
    }
  })

  test('Test 10 après déconnexion : /users/:id redirige vers l\'accueil', async ({ page }) => {
    console.log('\x1b[36m Test 10 après déconnexion : /users/:id redirige vers l\'accueil');
    await handleLogin(page, userMail, userPassword);
    await handleLogout(page);
    await page.goto(`/users/otherId`);
    await expect(page).toHaveURL('/');
  })
})

/*****************************
* UTILISATEUR CONNECTÉ       *
******************************/
test.describe('connecté', () => {

  // Avant chaque test de ce bloc : on se connecte
  test.beforeEach(async ({ page }) => {
    await handleLogin(page, userMail, userPassword);
  });

  /* ---------- Profil d'un autre utilisateur ---------- */
  test('Test 1 accés au profil public d\'un autre utilisateur', async ({ page }) => {
  console.log('\x1b[36m Test 1 accés au profil public d\'un autre utilisateur');
  await goToPublicProfil(page, otherId);
  await expect(page.getByTestId('public-username')).toHaveText(otherUserName);
  await expect(page.getByTestId('public-status')).toBeVisible();
})

  
  test('Test 2 avatar et nom de l\'autre utilisateur', async ({ page }) => {
    console.log('\x1b[36m Test 2 avatar et nom de l\'autre utilisateur');
    await goToPublicProfil(page, otherId);
    await expect(page.getByTestId('public-avatar')).toBeVisible();
    await expect(page.getByTestId('public-username')).toHaveText(otherUserName);
  })

  test('Test 3 le statut et la date d\'inscription sont affichés', async ({ page }) => {
    console.log('\x1b[36m Test 3 le statut et la date d\'inscription sont affichés');
    await goToPublicProfil(page, otherId);
    await expect(page.getByTestId('public-status')).toBeVisible();
    // on accepte les 2 textes : ce test reste valable quand le statut sera implémenté
    // (la valeur exacte est testée par les tests 11 et 12)
    await expect(page.getByTestId('public-status')).toHaveText(/En ligne|Hors ligne/);
    await expect(page.getByText('Membre depuis')).toBeVisible();
  })

  test('Test 4 bouton Ajouter en ami visible sur le profil d\'un autre', async ({ page }) => {
    console.log('\x1b[36m Test 4 bouton Ajouter en ami visible sur le profil d\'un autre');
    await goToPublicProfil(page, otherId);
    await expect(page.getByTestId('add-friend')).toBeVisible();
    await expect(page.getByTestId('add-friend')).toHaveText('Ajouter en ami');
    await expect(page.getByTestId('own-profile')).toHaveCount(0);
  })

  /* ---------- Son propre profil public ---------- */

  test('Test 5 son propre profil : message et pas de bouton d\'ami', async ({ page }) => {
    console.log('\x1b[36m Test 5 son propre profil : message et pas de bouton d\'ami');
    await goToPublicProfil(page, ownId);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Profil de ${userName}`);
    await expect(page.getByTestId('public-username')).toHaveText(userName);
    await expect(page.getByTestId('own-profile')).toBeVisible();
    await expect(page.getByTestId('own-profile')).toHaveText('Voici ce que les autres utilisateurs voient de ton profil');
    await expect(page.getByTestId('add-friend')).toHaveCount(0);
    await expect(page.getByTestId('friend-request-sent')).toHaveCount(0);
    await expect(page.getByTestId('remove-friend')).toHaveCount(0);
  })

  /* ---------- Lien retour ---------- */

  test('Test 6 le lien Retour au profil ramène sur /profil', async ({ page }) => {
    console.log('\x1b[36m Test 6 le lien Retour au profil');
    await goToPublicProfil(page, otherId);
    await expect(page.getByTestId('toplink')).toHaveText('← Retour au profil');
    await page.getByTestId('toplink').click();
    await expect(page).toHaveURL('/profil');
  })

  /* ---------- Erreurs ---------- */

  test('Test 7 id inexistant : redirection vers /not-found', async ({ page }) => {
    console.log('\x1b[36m Test 7 id inexistant : redirection vers /not-found');
    // page.goto direct : goToPublicProfil attend que l'URL reste /users/<id>, or ici le front redirige
    // ce test suppose que le back renvoie bien un 404 pour un id inexistant
    await page.goto(`/users/${badUserId}`);
    await expect(page).toHaveURL(/not-found/);
  })

  test('Test 8 id qui n\'est pas un nombre : message d\'erreur', async ({ page }) => {
    console.log('\x1b[36m Test 8 id qui n\'est pas un nombre : message d\'erreur');
    await page.goto(`/users/${badUserId2}`);
    await expect(page).toHaveURL(/not-found/);
  })

  /* ================================================================
     TESTS PRÉVUS : à activer quand les fonctionnalités seront faites
     (remplacer test.fixme( par test( )
     ================================================================ */

  /* ---------- Statut en ligne / hors ligne (isOnline) ---------- */

  test.fixme('Test 11 statut En ligne quand l\'autre utilisateur est connecté', async ({ page, browser }) => {
    console.log('\x1b[36m Test 11 statut En ligne quand l\'autre utilisateur est connecté');
    // 2e navigateur (session séparée) : l'autre utilisateur se connecte
    const otherContext = await browser.newContext();
    const otherPage = await otherContext.newPage();
    await handleLogin(otherPage, otherMail, otherPassword);

    await goToPublicProfil(page, otherId);
    await expect(page.getByTestId('public-status')).toContainText('En ligne');
    await expect(page.getByTestId('public-status').locator('.status-dot')).toHaveClass(/is-online/);

    await otherContext.close();
  })

  test.fixme('Test 12 statut Hors ligne après la déconnexion de l\'autre utilisateur', async ({ page, browser }) => {
    console.log('\x1b[36m Test 12 statut Hors ligne après la déconnexion de l\'autre utilisateur');
    const otherContext = await browser.newContext();
    const otherPage = await otherContext.newPage();
    await handleLogin(otherPage, otherMail, otherPassword);

    await goToPublicProfil(page, otherId);
    await expect(page.getByTestId('public-status')).toContainText('En ligne');

    // l'autre utilisateur se déconnecte, on recharge le profil
    await handleLogout(otherPage);
    await page.reload();
    await expect(page.getByTestId('public-status')).toContainText('Hors ligne');
    await expect(page.getByTestId('public-status').locator('.status-dot')).toHaveClass(/is-offline/);

    await otherContext.close();
  })

  /* ---------- Demande d'ami (friendshipStatus) ---------- */

  test.fixme('Test 13 clic sur Ajouter en ami : la demande est envoyée', async ({ page }) => {
    console.log('\x1b[36m Test 13 clic sur Ajouter en ami : la demande est envoyée');
    await goToPublicProfil(page, otherId);
    await page.getByTestId('add-friend').click();
    // le bouton change : "Demande envoyée", grisé, et "Ajouter en ami" disparaît
    await expect(page.getByTestId('friend-request-sent')).toBeVisible();
    await expect(page.getByTestId('friend-request-sent')).toHaveText('Demande envoyée');
    await expect(page.getByTestId('friend-request-sent')).toBeDisabled();
    await expect(page.getByTestId('add-friend')).toHaveCount(0);
    // l'état est gardé côté back : toujours "Demande envoyée" après rechargement
    await page.reload();
    await expect(page.getByTestId('friend-request-sent')).toBeVisible();
    // TODO : annuler la demande en fin de test pour pouvoir rejouer le test
  })

  test.fixme('Test 14 demande acceptée : le bouton Supprimer des amis apparaît puis fonctionne', async ({ page, browser }) => {
    console.log('\x1b[36m Test 14 demande acceptée : Supprimer des amis');
    await goToPublicProfil(page, otherId);
    await page.getByTestId('add-friend').click();
    await expect(page.getByTestId('friend-request-sent')).toBeVisible();

    // l'autre utilisateur accepte la demande (composant FriendRequests de la page profil)
    const otherContext = await browser.newContext();
    const otherPage = await otherContext.newPage();
    await handleLogin(otherPage, otherMail, otherPassword);
    // TODO : accepter la demande depuis la page /profil de l'autre utilisateur (selon l'UI de Ferdinand)

    await page.reload();
    await expect(page.getByTestId('remove-friend')).toBeVisible();
    await expect(page.getByTestId('remove-friend')).toHaveText('Supprimer des amis');
    await expect(page.getByTestId('add-friend')).toHaveCount(0);

    // suppression : on revient à l'état "pas ami"
    await page.getByTestId('remove-friend').click();
    await expect(page.getByTestId('add-friend')).toBeVisible();
    await expect(page.getByTestId('remove-friend')).toHaveCount(0);

    await otherContext.close();
  })
})

// test('DEBUG user inexistant', async ({ page }) => {
//   await handleLogin(page, userMail, userPassword);
//   const response = page.waitForResponse(r => r.url().includes('/api/profile/999999/'));
//   await page.goto('/users/999999');
//   console.log('STATUS :', (await response).status());
//   console.log('URL :', page.url());
// })