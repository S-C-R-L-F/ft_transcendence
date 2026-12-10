/*
 * PLAYWRIGHT TESTS: FRIEND LIST (/profil page)
 *
 * Goal: a safety net before the fixes on the fix/friends-chat branch.
 *
 * Two kinds of tests:
 *  - test(...)      : current behavior that works -> must pass now AND after the fixes
 *  - test.fail(...) : known bug -> it "fails as expected" today.
 *                     When the bug is fixed, Playwright will report that the test passes:
 *                     then replace test.fail with test.
 *
 * Accounts: each test creates its own accounts with /api/register/ (random names).
 *  -> a refusal is final (backend choice), so fixed accounts would be blocked after one run.
 *  -> the tests can run again and again, with no database cleanup.
 *
 * Two users logged in at the same time:
 *  - A: the page given by the fixture (backend logs + console error checks)
 *  - B: a second browser context (separate cookies), created with openSecondUser()
 */
import { test, expect } from './fixtures_Log_Back';
import type { Browser, BrowserContext, Page } from '@playwright/test';
import { handleLogin, goToProfil } from './helpers';

/* ---------- Constants ---------- */

// Follows the Django validators (8 characters min, 1 special character, not too common)
const PASSWORD = 'aaaaaaA0&';
// The friend list refreshes every 7 s -> we add some margin
const POLL_TIMEOUT = 10_000;
// The success message is shown for 3 s -> we add some margin
const SUCCESS_MESSAGE_TIMEOUT = 5_000;

type TestUser = { username: string; email: string; password: string };

/* ---------- Account creation ---------- */

let userCounter = 0;

// Unique username: letters and digits only, 6 to 15 characters (backend regex)
function uniqueUsername(): string {
	userCounter += 1;
	const random = Math.floor(Math.random() * 36).toString(36);
	return `pw${Date.now().toString(36)}${random}${userCounter}`.slice(0, 15);
}

// Valid username (letters and digits, under 15 characters) that does not exist in the database
function unknownUsername(): string {
	return `inc${Date.now().toString(36)}`;
}

// /api/register/ needs no login and no CSRF token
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

/* ---------- Second user (another browser) ---------- */

const openedContexts: BrowserContext[] = [];

// A context created by hand may not use the config: we pass baseURL and HTTPS options ourselves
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

/* ---------- Page locators ---------- */

const friendsSection = (page: Page) => page.getByRole('region', { name: /Mes amis/ });
const invitationsSection = (page: Page) => page.getByRole('region', { name: 'Mes invitations' });

const sentColumn = (page: Page) =>
	invitationsSection(page).locator('.friend-card').filter({
		has: page.getByRole('heading', { name: /Demandes envoyées/ }),
	});

const receivedColumn = (page: Page) =>
	invitationsSection(page).locator('.friend-card').filter({
		has: page.getByRole('heading', { name: /Demandes reçues/ }),
	});

// The "add friend" error message is the div right after the form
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

// A sends a request to B, B accepts it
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

	// Before each test: two new accounts, A logged in on /profil
	test.beforeEach(async ({ page }) => {
		userA = await registerUser(page);
		userB = await registerUser(page);
		await handleLogin(page, userA.email, userA.password);
		await goToProfil(page);
	});

	/* ---------- First display ---------- */

	test('Test 1 un nouveau compte voit les sections vides', async ({ page }) => {
		await expect(friendsSection(page)).toContainText('(0)');
		await expect(friendsSection(page)).toContainText('Aucun ami pour le moment.');
		await expect(sentColumn(page)).toContainText('Aucune demande en attente.');
		await expect(receivedColumn(page)).toContainText('Aucune demande reçue en attente.');
	});

	/* ---------- Sending a request ---------- */

	test('Test 2 envoyer une demande : elle apparaît chez A et chez B', async ({ page, browser }) => {
		const pageB = await openSecondUser(browser, userB);

		await sendRequest(page, userB.username);

		await expect(page.locator('#newFriendName')).toHaveValue('');
		await expect(sentItem(page, userB.username)).toBeVisible();
		await expect(invitationsSection(page).getByRole('status')).toHaveText('Demande envoyée.');
		// B gets it through polling, without reloading the page
		await expect(receivedItem(pageB, userA.username)).toBeVisible({ timeout: POLL_TIMEOUT });
	});

	test('Test 3 le pseudo est insensible à la casse, les espaces sont refusés', async ({ page }) => {
	// Uppercase letters: accepted.
	await sendRequest(page, userB.username.toUpperCase());
	await expect(sentItem(page, userB.username)).toBeVisible();

	// Spaces around the username: button disabled.
	await page.locator('#newFriendName').fill(`  ${userB.username}  `);
	await expect(page.getByTestId('add-friend')).toBeDisabled();
	});

	/* ---------- Errors when sending ---------- */

	test('Test 4 champ vide : bouton désactivé, aucune requête', async ({ page }) => {
		let postCount = 0;
		page.on('request', (request) => {
			if (request.method() === 'POST' && request.url().endsWith('/api/friendships/'))
				postCount += 1;
		});

		await page.locator('#newFriendName').fill('   ');
		await expect(page.getByTestId('add-friend')).toBeDisabled();
		await page.waitForTimeout(1_000);

		expect(postCount).toBe(0);
	});

	test('Test 5 pseudo inconnu : message du back', async ({ page }) => {
		await sendRequest(page, unknownUsername());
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

	/* ---------- Canceling ---------- */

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

	/* ---------- Accepting / refusing ---------- */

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
		// A sees the new friend through polling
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
		// A cannot send a new request
		await page.reload();
		await sendRequest(page, userB.username);
		await expect(friendError(page)).toHaveText('Demande d\'ajout déjà faite.');
		// B cannot add A either
		await sendRequest(pageB, userA.username);
		await expect(friendError(pageB)).toHaveText('Demande d\'ajout déjà faite.');
	});

	/* ---------- Removing a friend ---------- */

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

	/* ---------- Online status ---------- */

	test('Test 12 un ami connecté apparaît "En ligne"', async ({ page, browser }) => {
		const pageB = await openSecondUser(browser, userB);
		await makeFriends(page, pageB, userA, userB);

		const item = friendItem(page, userB.username);
		await expect(item.getByRole('img', { name: 'En ligne' })).toBeVisible({ timeout: POLL_TIMEOUT });
		await expect(item.locator('.status-dot')).toHaveClass(/is-online/);
	});

	test('Test 13 un ami déconnecté passe "Hors ligne"', async ({ page, browser }) => {
		// heartbeat every 10 s, 30 s limit on the backend, polling every 7 s: about 40 s of waiting
		test.slow();
		const pageB = await openSecondUser(browser, userB);
		await makeFriends(page, pageB, userA, userB);
		await expect(friendItem(page, userB.username).getByRole('img', { name: 'En ligne' })).toBeVisible({ timeout: POLL_TIMEOUT });

		// B closes the browser: no more heartbeat
		await pageB.context().close();

		const item = friendItem(page, userB.username);
		await expect(item.getByRole('img', { name: 'Hors ligne' })).toBeVisible({ timeout: 50_000 });
		await expect(item.locator('.status-dot')).toHaveClass(/is-offline/);
	});

	test('Test 14 cliquer sur le nom d\'un ami ouvre son profil public dans un nouvel onglet', async ({ page, browser }) => {
		const pageB = await openSecondUser(browser, userB);
		await makeFriends(page, pageB, userA, userB);

		const [newTab] = await Promise.all([
			page.context().waitForEvent('page'),
			friendItem(page, userB.username).getByTestId('user-profil-link').click(),
		]);

		await expect(newTab).toHaveURL(/\/users\/\d+$/);
	});
	/* =================================================================
	   KNOWN BUGS (test.fail): change to test(...) once fixed
	   ================================================================= */

	test('Bug B4 l\'erreur d\'ajout reste affichée au moins 8 s', async ({ page }) => {
		await sendRequest(page, unknownUsername());
		await expect(friendError(page)).toHaveText('Utilisateur introuvable.');

		// Today the polling (7 s) clears friendError
		await page.waitForTimeout(8_000);
		await expect(friendError(page)).toHaveText('Utilisateur introuvable.', { timeout: 1_000 });
	});

	test('Bug B5 un double-clic sur "Ajouter" n\'envoie qu\'une seule demande', async ({ page }) => {
		let postCount = 0;
		page.on('request', (request) => {
			if (request.method() === 'POST' && request.url().endsWith('/api/friendships/'))
				postCount += 1;
		});

		await page.locator('#newFriendName').fill(userB.username);
		await page.getByTestId('add-friend').dblclick();
		await expect(sentItem(page, userB.username)).toBeVisible();

		// Give time for a possible second request to leave
		await page.waitForTimeout(1_500);
		expect(postCount).toBe(1);
	});
});
