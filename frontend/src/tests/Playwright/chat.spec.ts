/*
 * PLAYWRIGHT TESTS: CHAT (/chat page)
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
 *  Registration also adds the user to the general chat.
 *
 * The general chat is shared by all tests and keeps the last 100 messages:
 *  each test uses a unique message text, so it only looks at its own messages.
 *
 * Simulated server errors use status 599: the fixture knows this status
 * and does not count it as a real backend error.
 */
import { test, expect } from './fixtures_Log_Back';
import type { Browser, BrowserContext, Page } from '@playwright/test';
import { handleLogin, goToChat } from './helpers';

/* ---------- Constants ---------- */

// Follows the Django validators (8 characters min, 1 special character, not too common)
const PASSWORD = 'aaaaaaA0&';
// The chat refreshes every 3 s, and each call goes through the wrapper (3 requests):
// we leave a large margin for slow machines
const POLL_TIMEOUT = 10_000;
// Max message length (frontend and backend)
const MAX_LENGTH = 499;
// Status used to simulate a server error (known by the fixture)
const SIMULATED_STATUS = 599;

type TestUser = { username: string; email: string; password: string };

/* ---------- Account creation ---------- */
// Same helpers as friendList.spec.ts: they could later move to helpers.ts

let userCounter = 0;

// Unique username: letters and digits only, 6 to 15 characters (backend regex)
function uniqueUsername(): string {
	userCounter += 1;
	const random = Math.floor(Math.random() * 36).toString(36);
	return `pc${Date.now().toString(36)}${random}${userCounter}`.slice(0, 15);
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

// Unique message text, so each test only looks at its own messages
let messageCounter = 0;
function uniqueMessage(label: string): string {
	messageCounter += 1;
	return `${label} ${Date.now()}-${messageCounter}`;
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
	await goToChat(page);
	await waitChatReady(page);
	return page;
}

test.afterEach(async () => {
	while (openedContexts.length > 0)
		await openedContexts.pop()?.close();
});

/* ---------- Page locators ---------- */

const messageInput = (page: Page) => page.getByPlaceholder('Écrire un message');
const sendButton = (page: Page) => page.getByRole('button', { name: 'Envoyer' });
const chatError = (page: Page) => page.locator('.chat-error');
const chatContainer = (page: Page) => page.locator('.chat-messages');

// The chat is ready when the conversation is loaded: the send button is then enabled
async function waitChatReady(page: Page) {
	// await expect(sendButton(page)).toBeEnabled({ timeout: POLL_TIMEOUT });
	await expect(messageInput(page)).toBeVisible({ timeout: POLL_TIMEOUT });
	await messageInput(page).fill('x');
	await expect(sendButton(page)).toBeEnabled({ timeout: POLL_TIMEOUT });
	await messageInput(page).fill('');
	// await expect(sendButton(page)).toBeEnabled({ timeout: POLL_TIMEOUT });
}

const message = (page: Page, text: string) =>
	page.locator('.message-list article').filter({ hasText: text });

/* ---------- Actions ---------- */

async function sendMessage(page: Page, text: string) {
	await messageInput(page).fill(text);
	await expect(sendButton(page)).toBeEnabled({ timeout: POLL_TIMEOUT });
	await sendButton(page).click();
}

// Counts the POST requests that create a message
function countMessagePosts(page: Page): () => number {
	let count = 0;
	page.on('request', (request) => {
		if (request.method() === 'POST' && /\/api\/chat\/conversations\/\d+\/messages\/$/.test(request.url()))
			count += 1;
	});
	return () => count;
}

// Makes every "send message" POST fail with the simulated status
async function failMessagePosts(page: Page) {
	await page.route('**/api/chat/conversations/*/messages/', async (route) => {
		if (route.request().method() === 'POST')
			await route.fulfill({ status: SIMULATED_STATUS, body: '' });
		else
			await route.continue();
	});
}

// Sends several messages one after the other (waits for each send to finish)
async function fillChat(page: Page, label: string, count: number) {
	for (let index = 1; index <= count; index += 1) {
		await sendMessage(page, uniqueMessage(`${label} ${index}`));
		await expect(messageInput(page)).toHaveValue('');
	}
}

// Scrolls the chat to the top at once, like a user reading old messages
async function scrollChatToTop(page: Page) {
	await chatContainer(page).evaluate((element) => {
		element.style.scrollBehavior = 'auto';
		element.scrollTop = 0;
		element.dispatchEvent(new Event('scroll'));
	});
}

// Distance in px between the visible part and the bottom of the chat
async function distanceToBottom(page: Page): Promise<number> {
	return chatContainer(page).evaluate(
		(element) => element.scrollHeight - element.scrollTop - element.clientHeight,
	);
}

/* =================================================================
   TESTS
   ================================================================= */

test.describe('Chat', () => {
	let userA: TestUser;
	let userB: TestUser;

	// Before each test: two new accounts, A logged in on /chat
	test.beforeEach(async ({ page }) => {
		userA = await registerUser(page);
		userB = await registerUser(page);
		await handleLogin(page, userA.email, userA.password);
		await goToChat(page);
		await expect(messageInput(page)).toBeVisible();
		await waitChatReady(page);
	});

	/* ---------- Sending ---------- */

	test('Test 1 envoyer un message : il s\'affiche avec son auteur, le champ se vide', async ({ page }) => {
		const text = uniqueMessage('Bonjour');

		await sendMessage(page, text);

		const item = message(page, text);
		await expect(item).toBeVisible({ timeout: POLL_TIMEOUT });
		await expect(item.locator('strong')).toHaveText(userA.username);
		await expect(messageInput(page)).toHaveValue('');
		await expect(chatError(page)).toHaveCount(0);
	});

	test('Test 2 un autre utilisateur voit le message sans recharger', async ({ page, browser }) => {
		const pageB = await openSecondUser(browser, userB);
		const text = uniqueMessage('Salut B');

		await sendMessage(page, text);

		// B gets it through polling
		const itemB = message(pageB, text);
		await expect(itemB).toBeVisible({ timeout: POLL_TIMEOUT });
		await expect(itemB.locator('strong')).toHaveText(userA.username);
	});

	test('Test 3 un message vide ou fait d\'espaces n\'est pas envoyé', async ({ page }) => {
		const postCount = countMessagePosts(page);

		await messageInput(page).fill('');
		await expect(sendButton(page)).toBeDisabled();

		await messageInput(page).fill('     ');
		await expect(sendButton(page)).toBeDisabled();

		await page.waitForTimeout(1_000);

		expect(postCount()).toBe(0);
	});

	test('Test 4 le champ est limité à 499 caractères', async ({ page }) => {
		await messageInput(page).fill('a'.repeat(MAX_LENGTH + 100));
		await expect(messageInput(page)).toHaveValue('a'.repeat(MAX_LENGTH));
	});

	test('Test 5 un message de 499 caractères est accepté', async ({ page }) => {
		// Unique start, then filled with "a" up to 499 characters
		const start = uniqueMessage('Long');
		const text = start + 'a'.repeat(MAX_LENGTH - start.length);

		await sendMessage(page, text);

		await expect(message(page, start)).toBeVisible({ timeout: POLL_TIMEOUT });
		await expect(chatError(page)).toHaveCount(0);
	});

	test('Test 6 un double-clic sur "Envoyer" n\'envoie qu\'un seul message', async ({ page }) => {
		// The input now keeps the text until the server answers (bug C1):
		// the send is blocked while a message is being sent.
		const postCount = countMessagePosts(page);
		const text = uniqueMessage('Double');

		await messageInput(page).fill(text);
		await sendButton(page).dblclick();
		await expect(message(page, text)).toHaveCount(1, { timeout: POLL_TIMEOUT });
		await page.waitForTimeout(1_500);

		expect(postCount()).toBe(1);
		await expect(message(page, text)).toHaveCount(1);
	});
// vérifie qu'aucune balise n'a été créée dans le message affiché.
	test('Test 15 le HTML dans un message est affiché comme texte', async ({ page }) => {
		const text = uniqueMessage('<b>gras</b>');

		await sendMessage(page, text);

		const item = message(page, text);
		await expect(item).toBeVisible({ timeout: POLL_TIMEOUT });
		await expect(item.locator('b')).toHaveCount(0);
	});

	/* ---------- Deleting ---------- */

	test('Test 7 supprimer son propre message (après confirmation)', async ({ page, browser }) => {
		const pageB = await openSecondUser(browser, userB);
		const text = uniqueMessage('A supprimer');
		await sendMessage(page, text);
		await expect(message(pageB, text)).toBeVisible({ timeout: POLL_TIMEOUT });

		// Playwright closes dialogs by default: we accept the confirm ourselves
		page.once('dialog', async (dialog) => {
			expect(dialog.message()).toBe('Supprimer ce message ?');
			await dialog.accept();
		});
		await message(page, text).getByRole('button', { name: 'Supprimer' }).click();

		await expect(message(page, text)).toHaveCount(0, { timeout: POLL_TIMEOUT });
		// B sees it disappear through polling
		await expect(message(pageB, text)).toHaveCount(0, { timeout: POLL_TIMEOUT });
	});

	test('Test 8 annuler la confirmation garde le message', async ({ page }) => {
		const text = uniqueMessage('A garder');
		await sendMessage(page, text);
		await expect(message(page, text)).toBeVisible({ timeout: POLL_TIMEOUT });

		page.once('dialog', async (dialog) => {
			await dialog.dismiss();
		});
		await message(page, text).getByRole('button', { name: 'Supprimer' }).click();

		await page.waitForTimeout(1_000);
		await expect(message(page, text)).toBeVisible({ timeout: POLL_TIMEOUT });
	});

	test('Test 9 pas de bouton "Supprimer" sur le message d\'un autre', async ({ page, browser }) => {
		const pageB = await openSecondUser(browser, userB);
		const text = uniqueMessage('Message de B');

		await sendMessage(pageB, text);

		const item = message(page, text);
		await expect(item).toBeVisible({ timeout: POLL_TIMEOUT });
		await expect(item.getByRole('button', { name: 'Supprimer' })).toHaveCount(0);
		// B, the author, does see the button
		await expect(message(pageB, text).getByRole('button', { name: 'Supprimer' })).toBeVisible();
	});

	/* ---------- Server errors ---------- */

	test('Test 10 si le serveur échoue, un message d\'erreur s\'affiche', async ({ page }) => {
		await failMessagePosts(page);
		const text = uniqueMessage('Echec');

		await sendMessage(page, text);

		await expect(chatError(page)).toContainText(`(${SIMULATED_STATUS})`);
		await expect(message(page, text)).toHaveCount(0);
	});

	/* ---------- Scrolling ---------- */

	test('Test 11 en lisant l\'historique, un nouveau message ne fait pas descendre le chat', async ({ page, browser }) => {
		const pageB = await openSecondUser(browser, userB);
		// Enough messages so the chat can scroll
		await fillChat(pageB, 'Historique', 12);
		const lastText = uniqueMessage('Dernier');
		await sendMessage(pageB, lastText);
		await expect(message(page, lastText)).toBeVisible({ timeout: POLL_TIMEOUT });

		const isScrollable = await chatContainer(page).evaluate((element) => element.scrollHeight > element.clientHeight);
		expect(isScrollable).toBe(true);
		await scrollChatToTop(page);

		// B writes again while A reads the old messages
		const newText = uniqueMessage('Nouveau');
		await sendMessage(pageB, newText);
		await expect(message(page, newText)).toHaveCount(1, { timeout: POLL_TIMEOUT });
		await page.waitForTimeout(1_000);

		// A is still at the top
		const scrollTop = await chatContainer(page).evaluate((element) => element.scrollTop);
		expect(scrollTop).toBeLessThan(50);
	});

	test('Test 12 son propre message fait toujours descendre le chat', async ({ page, browser }) => {
		const pageB = await openSecondUser(browser, userB);
		await fillChat(pageB, 'Remplissage', 12);
		const lastText = uniqueMessage('Dernier');
		await sendMessage(pageB, lastText);
		await expect(message(page, lastText)).toBeVisible({ timeout: POLL_TIMEOUT });
		await scrollChatToTop(page);

		await sendMessage(page, uniqueMessage('Mon message'));

		// The chat goes down to show A's own message
		await expect.poll(() => distanceToBottom(page), { timeout: 5_000 }).toBeLessThan(80);
	});

	/* ---------- Loading ---------- */

	test('Test 13 le bouton "Envoyer" est grisé tant que le chat charge', async ({ page }) => {
		// Slow down the loading of the conversation by 2 s
		await page.route('**/api/chat/conversations/', async (route) => {
			await new Promise((resolve) => setTimeout(resolve, 2_000));
			await route.continue();
		});
		await page.reload();

		await expect(sendButton(page)).toBeDisabled();
		// Once loaded: the button is enabled and there is no error
		await waitChatReady(page);
		await expect(chatError(page)).toHaveCount(0);
	});

	test('Test 14 cliquer sur le nom de l\'auteur ouvre son profil public dans un nouvel onglet', async ({ page, browser }) => {
	const pageB = await openSecondUser(browser, userB);
	const text = uniqueMessage('Profil');

	await sendMessage(pageB, text);

	const item = message(page, text);
	await expect(item).toBeVisible({ timeout: POLL_TIMEOUT });

	const [newTab] = await Promise.all([
		page.context().waitForEvent('page'),
		item.getByTestId('user-profil-link').click(),
	]);

	await expect(newTab).toHaveURL(/\/users\/\d+$/);
	});
	/* =================================================================
	   FIXED BUGS: these tests keep the bugs from coming back
	   ================================================================= */

	test('Bug C1 si l\'envoi échoue, le texte reste dans le champ', async ({ page }) => {
		await failMessagePosts(page);
		const text = uniqueMessage('Perdu');

		await sendMessage(page, text);
		await expect(chatError(page)).toBeVisible();

		// The input must not be cleared before the server answers
		await expect(messageInput(page)).toHaveValue(text, { timeout: 2_000 });
	});

	test('Bug C3 l\'erreur d\'envoi reste affichée au moins 4 s', async ({ page }) => {
		await failMessagePosts(page);

		await sendMessage(page, uniqueMessage('Erreur'));
		await expect(chatError(page)).toBeVisible();

		// The polling (3 s) must not clear chatError any more
		await page.waitForTimeout(4_000);
		await expect(chatError(page)).toBeVisible({ timeout: 1_000 });
	});
});
