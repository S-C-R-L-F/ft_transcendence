import {test, expect} from './fixtures_Log_Back'; 
import type {Browser, BrowserContext, Page } from '@playwright/test';  
import { handleLogin, goToProfil } from './helpers';

/* Variables */
//Respect of Django's validation (8 chars min, 1 special, not to common)
const PASSWORD = 'aaaaaaA0&';
//Polling friend list : 7s 
const POLL_TIMEOUT = 10_000;
// Display timing of success message: 3s
const SUCCESS_MESSAGE_TIMEOUT = 5_000;

type TestUser = { username: string; email: string; password: string };

/* Create account -> Add it into Playwright job later */

let userCounter = 0;

function uniqueUsername(): string {
		userCounter += 1;
		const random = Math.floor(Math.random() * 36).toString(36);
		return `pw${Date.now().toString(36)}${random}${userCounter}`.slice(0,15);
}

// api/register no auth no CSRF
async function registerUser(page: Page): Promise<TestUser> {
		const username = uniqueUsername();
		const user = { username, email: `${username}@test.fr`, password: PASSWORD };
		const response = await page.request.post('/api/register/', {
				data: {
						username: user.username,
						email: user.email,
						password: PASSWORD,
						password_confirm: PASSWORD,
				},
		});
		expect(response.status(), await response.text()).toBe(201);
		return user;
}

/* 2nd user (new nav) */

const openedContexts: BrowserContext[] = [];

async function openSecondUser(browser: Browser, user: TestUser): Promise<Page> {
		const { baseURL, ignoreHTTPSErrors } = test.info().project.use;
		const context = await browser.newContext({ baseURL, ignoreHTTPSErrors });
		openedContexts.push(context);
		const page = await context.newPage();
		await handleLogin(page, user.email, user.password);
		await goToProfil(page);
		return page;
}

test.afterEach(async () => {
		while (openedContexts.length > 0)
			await openedContexts.pop()?.close();
});

const friendsSection = (page: Page) => page.getByRole('region', { name: /My friends/});
const invitationsSection = (page: Page) => page.getByRole('region', {name: 'My invitations' });
const sentColumnn = (page: Page) =>
	invitationsSection(page).locator('.friend-card').filter({
			has: page.getByRole('heading', { name: /Request sent/ }),
});

const receivedColumn = (page: Page) =>
	invitationsSection(page).locator('.firned-card').filter({
			has: page.getByRole('heading', { name: /Request received/}),
});

//Error message
const friendError = (page: Page) => page.locator('form:has(#newFriendName) + div');
const friendItem = (page: Page, name: string) =>
friendsSection(page).getByTestId('friend-item').filter({ hasText: name });

const sentItem = (page: Page, name: string) =>
	sentColumn(page).locator('.friend-item').filter({ hasText: name });

const receivedItem = (page: Page, name: string) =>
	receivedColumn(page).locator('.friend-item').filter({ hasText: name });

/* ---------- Actions ---------- */

async function sendRequest(page: Page, username: string) {
	await page.locator('#newFriendName').fill(username);
	await page.getByTestId('add-friend').click();
}

// A envoie une demande à B, B l'accepte
async function makeFriends(pageA: Page, pageB: Page, userA: TestUser, userB: TestUser) {
	await sendRequest(pageA, userB.username);
	await expect(sentItem(pageA, userB.username)).toBeVisible();
	await pageB.reload();
	await receivedItem(pageB, userA.username).getByRole('button', { name: 'Accepter' }).click();
	await expect(friendItem(pageB, userA.username)).toBeVisible();
}

/* =================================================================
   TESTS
   ================================================================= */

test.describe('Liste d\'amis', () => {
	let userA: TestUser;
	let userB: TestUser;

	// Avant chaque test : deux comptes neufs, A connecté sur /profil
	test.beforeEach(async ({ page }) => {
		userA = await registerUser(page);
		userB = await registerUser(page);
		await handleLogin(page, userA.email, userA.password);
		await goToProfil(page);
	});

	/* ---------- Affichage initial ---------- */

	test('Test 1 un nouveau compte voit les sections vides', async ({ page }) => {
		await expect(friendsSection(page)).toContainText('(0)');
		await expect(friendsSection(page)).toContainText('Aucun ami pour le moment.');
		await expect(sentColumn(page)).toContainText('Aucune demande en attente.');
		await expect(receivedColumn(page)).toContainText('Aucune demande reçue en attente.');
	});

	/* ---------- Envoi d'une demande ---------- */

	test('Test 2 envoyer une demande : elle apparaît chez A et chez B', async ({ page, browser }) => {
		const pageB = await openSecondUser(browser, userB);

		await sendRequest(page, userB.username);

		await expect(page.locator('#newFriendName')).toHaveValue('');
		await expect(sentItem(page, userB.username)).toBeVisible();
		await expect(invitationsSection(page).getByRole('status')).toHaveText('Demande envoyée.');
		// B la reçoit grâce au polling, sans recharger la page
		await expect(receivedItem(pageB, userA.username)).toBeVisible({ timeout: POLL_TIMEOUT });
	});

	test('Test 3 le pseudo est insensible à la casse et aux espaces', async ({ page }) => {
		await sendRequest(page, `  ${userB.username.toUpperCase()}  `);
		await expect(sentItem(page, userB.username)).toBeVisible();
	});

	/* ---------- Erreurs à l'envoi ---------- */

	test('Test 4 champ vide : message d\'erreur, aucune requête', async ({ page }) => {
		let postCount = 0;
		page.on('request', (request) => {
			if (request.method() === 'POST' && request.url().endsWith('/api/friendships/'))
				postCount += 1;
		});

		await sendRequest(page, '   ');

		await expect(friendError(page)).toHaveText('Saisis un nom d`utilisateur');
		expect(postCount).toBe(0);
	});

	test('Test 5 pseudo inconnu : message du back', async ({ page }) => {
		await sendRequest(page, `inconnu${Date.now()}`);
		await expect(friendError(page)).toHaveText('Utilisateur introuvable.');
	});

	test('Test 6 s\'ajouter soi-même : message du back', async ({ page }) => {
		await sendRequest(page, userA.username);
		await expect(friendError(page)).toHaveText('Vous ne pouvez pas vous ajouter vous-même.');
	});

	test('Test 7 demande en double : message du back', async ({ page }) => {
		await sendRequest(page, userB.username);
		await expect(sentItem(page, userB.username)).toBeVisible();

		await sendRequest(page, userB.username);
		await expect(friendError(page)).toHaveText('Demande d\'ajout déjà faite.');
	});

	/* ---------- Annulation ---------- */

	test('Test 8 annuler une demande envoyée', async ({ page, browser }) => {
		const pageB = await openSecondUser(browser, userB);
		await sendRequest(page, userB.username);
		await expect(sentItem(page, userB.username)).toBeVisible();

		await sentItem(page, userB.username).getByRole('button', { name: 'Annuler' }).click();

		await expect(sentColumn(page)).toContainText('Aucune demande en attente.');
		await expect(invitationsSection(page).getByRole('status')).toHaveText('Relation supprimée.');
		await pageB.reload();
		await expect(receivedColumn(pageB)).toContainText('Aucune demande reçue en attente.');
	});

	/* ---------- Acceptation / refus ---------- */

	test('Test 9 accepter une demande : ami des deux côtés, message temporaire', async ({ page, browser }) => {
		const pageB = await openSecondUser(browser, userB);
		await sendRequest(page, userB.username);
		await pageB.reload();

		await receivedItem(pageB, userA.username).getByRole('button', { name: 'Accepter' }).click();

		const status = invitationsSection(pageB).getByRole('status');
		await expect(status).toHaveText('Demande acceptée.');
		await expect(status).toBeHidden({ timeout: SUCCESS_MESSAGE_TIMEOUT });
		await expect(friendItem(pageB, userA.username)).toBeVisible();
		await expect(friendsSection(pageB)).toContainText('(1)');
		// A voit son nouvel ami grâce au polling
		await expect(friendItem(page, userB.username)).toBeVisible({ timeout: POLL_TIMEOUT });
		await expect(sentColumn(page)).toContainText('Aucune demande en attente.');
	});

	test('Test 10 refuser une demande : définitif dans les deux sens (comportement voulu)', async ({ page, browser }) => {
		const pageB = await openSecondUser(browser, userB);
		await sendRequest(page, userB.username);
		await pageB.reload();

		await receivedItem(pageB, userA.username).getByRole('button', { name: 'Refuser' }).click();

		await expect(invitationsSection(pageB).getByRole('status')).toHaveText('Demande refusée.');
		await expect(receivedColumn(pageB)).toContainText('Aucune demande reçue en attente.');
		// A ne peut pas renvoyer de demande
		await page.reload();
		await sendRequest(page, userB.username);
		await expect(friendError(page)).toHaveText('Demande d\'ajout déjà faite.');
		// B ne peut pas non plus ajouter A
		await sendRequest(pageB, userA.username);
		await expect(friendError(pageB)).toHaveText('Demande d\'ajout déjà faite.');
	});

	/* ---------- Suppression d'un ami ---------- */

	test('Test 11 supprimer un ami', async ({ page, browser }) => {
		const pageB = await openSecondUser(browser, userB);
		await makeFriends(page, pageB, userA, userB);
		await page.reload();

		await friendsSection(page)
			.getByRole('button', { name: `Supprimer ${userB.username} de mes amis` })
			.click();

		await expect(friendsSection(page)).toContainText('Aucun ami pour le moment.');
		await expect(invitationsSection(page).getByRole('status')).toHaveText('Relation supprimée.');
		await pageB.reload();
		await expect(friendsSection(pageB)).toContainText('Aucun ami pour le moment.');
	});

	/* ---------- Statut en ligne ---------- */

	test('Test 12 un ami connecté apparaît "En ligne"', async ({ page, browser }) => {
		const pageB = await openSecondUser(browser, userB);
		await makeFriends(page, pageB, userA, userB);

		const item = friendItem(page, userB.username);
		await expect(item).toContainText('En ligne', { timeout: POLL_TIMEOUT });
		await expect(item.locator('.status-dot')).toHaveClass(/is-online/);
	});

	test('Test 13 un ami déconnecté passe "Hors ligne"', async ({ page, browser }) => {
		// heartbeat toutes les 10 s, délai de 30 s côté back, polling de 7 s : ~40 s d'attente
		test.slow();
		const pageB = await openSecondUser(browser, userB);
		await makeFriends(page, pageB, userA, userB);
		await expect(friendItem(page, userB.username)).toContainText('En ligne', { timeout: POLL_TIMEOUT });

		// B ferme son navigateur : plus de heartbeat
		await pageB.context().close();

		const item = friendItem(page, userB.username);
		await expect(item).toContainText('Hors ligne', { timeout: 50_000 });
		await expect(item.locator('.status-dot')).toHaveClass(/is-offline/);
	});

	/* =================================================================
	   BUGS CONNUS (test.fail) : à passer en test(...) une fois corrigés
	   ================================================================= */

	test.fail('Bug B4 l\'erreur d\'ajout reste affichée au moins 8 s', async ({ page }) => {
		await sendRequest(page, `inconnu${Date.now()}`);
		await expect(friendError(page)).toHaveText('Utilisateur introuvable.');

		// Aujourd'hui le polling (7 s) efface friendError
		await page.waitForTimeout(8_000);
		await expect(friendError(page)).toHaveText('Utilisateur introuvable.', { timeout: 1_000 });
	});

	test.fail('Bug B5 un double-clic sur "Ajouter" n\'envoie qu\'une seule demande', async ({ page }) => {
		let postCount = 0;
		page.on('request', (request) => {
			if (request.method() === 'POST' && request.url().endsWith('/api/friendships/'))
				postCount += 1;
		});

		await page.locator('#newFriendName').fill(userB.username);
		await page.getByTestId('add-friend').dblclick();
		await expect(sentItem(page, userB.username)).toBeVisible();

		// Laisse le temps à une éventuelle seconde requête de partir
		await page.waitForTimeout(1_500);
		expect(postCount).toBe(1);
	});
});
