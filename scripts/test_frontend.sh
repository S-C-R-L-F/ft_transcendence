#!/usr/bin/env bash
#
# Starts the dev stack, installs the frontend, creates the 2 test accounts,
# then runs the Playwright tests.
#
# Usage (from anywhere in the repo):
#   ./scripts/setup-and-test.sh                     # all Playwright tests
#   ./scripts/setup-and-test.sh chat.spec.ts        # extra arguments go to "npx playwright test"
#   ./scripts/setup-and-test.sh --repeat-each=10
#
# Settings you can change with environment variables:
#   SITE_URL   (default: https://localhost:8443)
#   COMPOSE    (default: "podman compose", e.g. COMPOSE="docker compose")
#   WAIT_SECONDS (default: 300) time to wait for the site to answer

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SITE_URL="${SITE_URL:-https://localhost:8443}"
COMPOSE="${COMPOSE:-podman compose}"
WAIT_SECONDS="${WAIT_SECONDS:-300}"

cd "$ROOT"

step() { printf '\n\033[1;36m==> %s\033[0m\n' "$1"; }
fail() { printf '\n\033[1;31mERROR: %s\033[0m\n' "$1" >&2; exit 1; }

# ---------------------------------------------------------------------------
# 1. Start the stack
#    - no container running           -> make dev
#    - containers running but no vite -> compose.dev.yaml
#    - vite already running           -> nothing to do
# ---------------------------------------------------------------------------
step "1/5 Start the containers"

ps_output="$(make ps 2>/dev/null || true)"
echo "$ps_output"

if echo "$ps_output" | grep -qi 'vite'; then
	echo "Vite is already running: nothing to start."
elif echo "$ps_output" | grep -qiE '\bup\b|running'; then
	echo "Containers are running but not Vite: starting compose.dev.yaml."
	[ -f compose.dev.yaml ] || fail "compose.dev.yaml not found in $ROOT"
	$COMPOSE -f compose.dev.yaml up -d
else
	echo "No container running: make dev."
	make dev
fi

# Wait until the site answers (nginx + Vite + Django)
step "Waiting for $SITE_URL (max ${WAIT_SECONDS}s)"
elapsed=0
until curl -ksf -o /dev/null "$SITE_URL/" && curl -ksf -o /dev/null "$SITE_URL/api/csrf/"; do
	if [ "$elapsed" -ge "$WAIT_SECONDS" ]; then
		fail "the site does not answer after ${WAIT_SECONDS}s"
	fi
	sleep 5
	elapsed=$((elapsed + 5))
	printf '.'
done
echo " site is up."

# ---------------------------------------------------------------------------
# 2. Install the frontend dependencies
# ---------------------------------------------------------------------------
step "2/5 npm ci (frontend)"
cd "$ROOT/frontend"
npm ci

# ---------------------------------------------------------------------------
# 3. Install the Chromium browser for Playwright
# ---------------------------------------------------------------------------
step "3/5 Install Chromium for Playwright"
npx playwright install chromium

# ---------------------------------------------------------------------------
# 4. Create the 2 test accounts
#    - hello   : with the API /api/register/  (first: the tests expect id 1)
#    - hello66 : with the register form of the site (tests expect id 2)
#    An account that already exists is not an error.
#    The script runs from frontend/ so that "playwright" comes from frontend/node_modules.
# ---------------------------------------------------------------------------
step "4/5 Create the test accounts"
SITE_URL="$SITE_URL" node --input-type=module - <<'NODE'
import { chromium, request } from 'playwright';

const SITE = process.env.SITE_URL;
const PASSWORD = 'aaaaaaA0&';

// 201 = created. 202 with only "already used" errors = the account already exists.
function isCreatedOrExists(status, text) {
	if (status === 201) return 'created';
	if (status !== 202) return null;
	try {
		const errors = JSON.parse(text).errors ?? {};
		const keys = Object.keys(errors);
		const onlyAlreadyUsed = keys.length > 0
			&& keys.every((key) => ['username', 'email'].includes(key))
			&& JSON.stringify(errors).includes('utilis');
		return onlyAlreadyUsed ? 'exists' : null;
	} catch {
		return null;
	}
}

async function registerWithApi(user) {
	const api = await request.newContext({ baseURL: SITE, ignoreHTTPSErrors: true });
	const response = await api.post('/api/register/', {
		data: { ...user, password: PASSWORD, password_confirm: PASSWORD },
	});
	const text = await response.text();
	await api.dispose();
	const result = isCreatedOrExists(response.status(), text);
	if (!result)
		throw new Error(`register ${user.username} failed: ${response.status()} ${text}`);
	console.log(`${user.username}: ${result === 'created' ? 'created (API)' : 'already exists'}`);
}

async function registerWithForm(user) {
	const browser = await chromium.launch();
	try {
		const page = await browser.newPage({ baseURL: SITE, ignoreHTTPSErrors: true });
		await page.goto('/register');
		const form = page.locator('form').first();
		await form.waitFor();

		// Text fields (username, and email if the email field is not type="email")
		const textInputs = form.locator(
			'input:not([type=email]):not([type=password]):not([type=hidden]):not([type=checkbox]):not([type=submit])',
		);
		await textInputs.first().fill(user.username);
		const emailInput = (await form.locator('input[type=email]').count()) > 0
			? form.locator('input[type=email]').first()
			: textInputs.nth(1);
		await emailInput.fill(user.email);

		// Password + confirmation
		const passwords = form.locator('input[type=password]');
		await passwords.nth(0).fill(PASSWORD);
		await passwords.nth(1).fill(PASSWORD);

		// Boxes to tick (terms of use...)
		const checkboxes = form.locator('input[type=checkbox]');
		for (let index = 0; index < (await checkboxes.count()); index += 1)
			await checkboxes.nth(index).check();

		const responsePromise = page.waitForResponse(
			(response) => response.url().includes('/api/register/') && response.request().method() === 'POST',
			{ timeout: 15_000 },
		);
		await form.locator('button[type=submit], input[type=submit]').first().click();
		const response = await responsePromise;
		const text = await response.text();
		const result = isCreatedOrExists(response.status(), text);
		if (!result)
			throw new Error(`register ${user.username} failed: ${response.status()} ${text}`);
		console.log(`${user.username}: ${result === 'created' ? 'created (register form)' : 'already exists'}`);
	} finally {
		await browser.close();
	}
}

await registerWithApi({ username: 'hello', email: 'hello@yahoo.fr' });

const hello66 = { username: 'hello66', email: 'Hello66@yahoo.fr' };
try {
	await registerWithForm(hello66);
} catch (error) {
	// If the form changed and the script cannot fill it, use the API instead
	console.warn(`register form failed (${error.message}), using the API for hello66`);
	await registerWithApi(hello66);
}
NODE

# ---------------------------------------------------------------------------
# 5. Run the Playwright tests (extra arguments of this script are passed on)
# ---------------------------------------------------------------------------
step "5/5 npx playwright test"
npx playwright test -c playwright.config.ci.ts "$@"
