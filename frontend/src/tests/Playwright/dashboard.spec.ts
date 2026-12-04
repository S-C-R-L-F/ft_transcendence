/*
Tests de la page Dashboard (DashboardView.vue)
  - visiteur : redirigé vers l'accueil
  - contenu : titre, nom de l'utilisateur, deux cartes (images chargées, texte des boutons)
  - F5 : le nom de l'utilisateur est restauré
  - cartes : Chat → /chat, TicTacToe → /tictactoe, retour arrière vers /dashboard
Le menu et la déconnexion sont testés dans header.spec.ts.
*/
import { test, expect } from './fixtures_Log_Back';
import { handleLogin } from './helpers'

const userMail = 'Hello66@yahoo.fr';
const userPassword = 'aaaaaaA0&';
const userName = 'hello66'; // pseudo renvoyé par le back pour ce compte

const cards = [
	{ id: '#chat',   label: 'Entrer sur le Tchat',   image: 'Chat-Img', url: /\/chat$/ },
	{ id: '#tictac', label: 'Commencer une partie', image: 'Game-Img', url: /\/tictactoe$/ },
];

test('Test 1 : /dashboard sans connexion renvoie vers l\'accueil', async ({ page }) => {
	console.log('\x1b[36m Test 1 : /dashboard sans connexion → /');
	await page.goto('/dashboard');
	await expect(page).toHaveURL('/');
});

test('Test 2 : contenu du dashboard (connecté)', async ({ page }) => {
	console.log('\x1b[36m Test 2 : titre, nom de l\'utilisateur, deux cartes avec image chargée et bouton');
	await handleLogin(page, userMail, userPassword);

	await expect(page.getByRole('heading', { level: 1 }).filter({ hasText: 'Bienvenue sur ta session' })).toBeVisible();
	await expect(page.getByRole('heading', { level: 1 }).filter({ hasText: userName })).toBeVisible();
	for (const card of cards)
	{
		const image = page.getByRole('img', { name: card.image });
		await expect.soft(image, `image ${card.image} invisible`).toBeVisible();
		await expect
			.poll(() => image.evaluate(el => (el as { naturalWidth?: number }).naturalWidth ?? 0), { message: `image ${card.image} non chargée` })
			.toBeGreaterThan(0);
		await expect.soft(page.locator(card.id), `bouton "${card.label}" absent`).toHaveText(card.label);
	}
});

test('Test 3 : F5 sur /dashboard restaure le nom de l\'utilisateur', async ({ page }) => {
	console.log('\x1b[36m Test 3 : après F5, le dashboard affiche toujours le nom de l\'utilisateur');
	await handleLogin(page, userMail, userPassword);
	await page.reload();

	await expect(page).toHaveURL(/dashboard/);
	await expect(page.getByRole('heading', { level: 1 }).filter({ hasText: userName })).toBeVisible();
});

// Test 4 : chaque carte mène à sa page, et le retour arrière ramène au dashboard
cards.forEach((card, index) => {
	test(`Test 4.${index + 1} : le bouton "${card.label}" mène à ${card.url}`, async ({ page }) => {
		console.log(`\x1b[36m Test 4.${index + 1} : clic sur "${card.label}" → ${card.url}, puis retour arrière → /dashboard`);
		await handleLogin(page, userMail, userPassword);

		await page.locator(card.id).click();
		await expect(page).toHaveURL(card.url);

		await page.goBack();
		await expect(page).toHaveURL(/dashboard/);
		await expect(page.locator(card.id)).toBeVisible();
	});
});