#!/usr/bin/env bash
#
# Starts the dev stack, installs the frontend, creates the test accounts,
# then runs the Playwright tests.
#
# Everything that uses Node or Playwright runs inside the official Playwright
# image (Ubuntu + Node + Chromium + its libraries). Nothing is installed on the
# computer, no sudo is needed: this works on Fedora and on the school computers.
#
# Usage (from anywhere in the repo):
#   ./scripts/test_frontend.sh                     # all Playwright tests
#   ./scripts/test_frontend.sh chat.spec.ts        # extra arguments go to "npx playwright test"
#   ./scripts/test_frontend.sh --repeat-each=10
#
# Settings you can change with environment variables:
#   SITE_URL      (default: https://localhost:8443)
#   COMPOSE       (default: "podman compose", e.g. COMPOSE="docker compose")
#   CONTAINER_CLI (default: podman, e.g. CONTAINER_CLI=docker)
#   WAIT_SECONDS  (default: 300) time to wait for the site to answer
#   WEB_SERVICE   (default: web) name of the Django service in the compose file
#   SUPERUSER_EMAIL / SUPERUSER_USERNAME / SUPERUSER_PASSWORD (admin account)
#   PW_IMAGE      (default: the Playwright image matching @playwright/test in package-lock.json)

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SITE_URL="${SITE_URL:-https://localhost:8443}"
COMPOSE="${COMPOSE:-podman compose}"
CONTAINER_CLI="${CONTAINER_CLI:-podman}"
WAIT_SECONDS="${WAIT_SECONDS:-300}"
WEB_SERVICE="${WEB_SERVICE:-web}"
SUPERUSER_EMAIL="${SUPERUSER_EMAIL:-testeur@local.trance}"
SUPERUSER_USERNAME="${SUPERUSER_USERNAME:-testeur}"
SUPERUSER_PASSWORD="${SUPERUSER_PASSWORD:-Monique001!}"
# Compose file used for "exec" (set to "-f compose.dev.yaml" when we start that file)
COMPOSE_FILES=""

cd "$ROOT"

step() { printf '\n\033[1;36m==> %s\033[0m\n' "$1"; }
fail() { printf '\n\033[1;31mERROR: %s\033[0m\n' "$1" >&2; exit 1; }

# ---------------------------------------------------------------------------
# Playwright image
#   The image version must be exactly the version of @playwright/test,
#   otherwise Playwright does not find the browsers of the image.
#   We read it in frontend/package-lock.json.
# ---------------------------------------------------------------------------
LOCK_FILE="$ROOT/frontend/package-lock.json"
[ -f "$LOCK_FILE" ] || fail "frontend/package-lock.json not found"
PW_VERSION="$(awk '/"node_modules\/@playwright\/test"/ {found=1}
	found && /"version"/ {gsub(/[",]/, ""); print $2; exit}' "$LOCK_FILE")"
[ -n "$PW_VERSION" ] || fail "@playwright/test not found in frontend/package-lock.json"
PW_IMAGE="${PW_IMAGE:-mcr.microsoft.com/playwright:v${PW_VERSION}-noble}"

# Run a command (npm, node, npx...) inside the Playwright image
#   --network host : "localhost:8443" is the nginx of this computer
#   --ipc host     : enough shared memory for Chromium (recommended by Microsoft)
#   :z             : SELinux label shared with the other containers (Vite may read frontend/ too)
#   node_modules   : in a named volume, the local frontend/node_modules is not touched
pw() {
	"$CONTAINER_CLI" run --rm -i --init \
		--network host \
		--ipc host \
		-v "$ROOT/frontend":/work:z \
		-v trance_playwright_node_modules:/work/node_modules \
		-w /work \
		-e SITE_URL="$SITE_URL" \
		-e SUPERUSER_EMAIL="$SUPERUSER_EMAIL" \
		-e SUPERUSER_PASSWORD="$SUPERUSER_PASSWORD" \
		"$PW_IMAGE" "$@"
}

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
	COMPOSE_FILES="-f compose.dev.yaml"
	$COMPOSE $COMPOSE_FILES up -d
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
# 2. Download the Playwright image (Chromium and its libraries are inside)
#    About 2 GB the first time, then it is already on the computer.
# ---------------------------------------------------------------------------
step "2/5 Download the Playwright image ($PW_IMAGE)"
"$CONTAINER_CLI" pull "$PW_IMAGE"

# ---------------------------------------------------------------------------
# 3. Install the frontend dependencies (inside the image)
# ---------------------------------------------------------------------------
step "3/5 npm ci (frontend, inside the Playwright image)"
pw npm ci

# ---------------------------------------------------------------------------
# 4. Create the test accounts
#    4a. superuser testeur (Django createsuperuser, no questions asked)
#    4b. hello   : created by the superuser in the Django admin (/admin/)
#                  (the API refuses "hello": usernames need at least 6 characters)
#    4c. hello66 : with the register form of the site
#    An account that already exists is not an error.
# ---------------------------------------------------------------------------
step "4/5 Create the test accounts"

# 4a. Superuser: same command as "make superuser", but the answers come from
#     environment variables (DJANGO_SUPERUSER_*) instead of the keyboard
cd "$ROOT"
superuser_output="$(
	$COMPOSE $COMPOSE_FILES exec -T \
		-e DJANGO_SUPERUSER_EMAIL="$SUPERUSER_EMAIL" \
		-e DJANGO_SUPERUSER_USERNAME="$SUPERUSER_USERNAME" \
		-e DJANGO_SUPERUSER_PASSWORD="$SUPERUSER_PASSWORD" \
		"$WEB_SERVICE" python manage.py createsuperuser --noinput 2>&1
)" && superuser_status=0 || superuser_status=$?
echo "$superuser_output"
if [ "$superuser_status" -ne 0 ]; then
	if echo "$superuser_output" | grep -qiE 'already|déjà|existe'; then
		echo "Superuser $SUPERUSER_USERNAME already exists."
	else
		fail "createsuperuser failed (service \"$WEB_SERVICE\")"
	fi
fi

# 4b and 4c: Playwright, inside the image ("playwright" comes from the node_modules volume)
pw node --input-type=module - <<'NODE'
import { chromium, request } from 'playwright';

const SITE = process.env.SITE_URL;
const PASSWORD = 'aaaaaaA0&';

/* ---------- Django admin ---------- */

// Text of the error messages shown by the admin, or '' if none
async function adminErrors(page) {
	const texts = await page.locator('.errornote, .errorlist').allInnerTexts();
	return texts.join(' ').trim();
}

async function adminLogin(page) {
	await page.goto('/admin/login/');
	// The login field is "username" in the HTML, but here it holds the email (USERNAME_FIELD = email)
	await page.fill('#id_username', process.env.SUPERUSER_EMAIL);
	await page.fill('#id_password', process.env.SUPERUSER_PASSWORD);
	await page.click('input[type=submit]');
	await page.waitForLoadState();
	if (page.url().includes('/admin/login/'))
		throw new Error(`admin login failed: ${await adminErrors(page)}`);
	console.log('admin: logged in');
}

async function createUserWithAdmin(page, user) {
	await page.goto('/admin/core/user/add/');
	const has = async (selector) => (await page.locator(selector).count()) > 0;

	// A plain ModelAdmin would save the password as clear text: refuse
	if ((await has('#id_password')) && !(await has('#id_password1')))
		throw new Error('the admin add form has no password1/password2 (User is not registered with UserAdmin)');

	if (await has('#id_username')) await page.fill('#id_username', user.username);
	const emailInAddForm = await has('#id_email');
	if (emailInAddForm) await page.fill('#id_email', user.email);
	// Django 5.1+: "password-based authentication" choice
	if (await has('input[name=usable_password][value=true]'))
		await page.check('input[name=usable_password][value=true]');
	await page.fill('#id_password1', PASSWORD);
	await page.fill('#id_password2', PASSWORD);
	await page.click('input[name=_save]');
	await page.waitForLoadState();

	let errors = await adminErrors(page);
	if (errors) {
		if (/existe|exist/i.test(errors)) return 'already exists';
		throw new Error(`admin: ${user.username} not created: ${errors}`);
	}

	// Email not in the add form: UserAdmin opens the change page, we set it there
	if (!emailInAddForm && (await has('#id_email'))) {
		await page.fill('#id_email', user.email);
		await page.click('input[name=_save]');
		await page.waitForLoadState();
		errors = await adminErrors(page);
		if (errors)
			throw new Error(`admin: email of ${user.username} not saved: ${errors}`);
	}
	return 'created (admin)';
}

/* ---------- Site register form and API ---------- */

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
	return result === 'created' ? 'created (API)' : 'already exists';
}

async function registerWithForm(page, user) {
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
	return result === 'created' ? 'created (register form)' : 'already exists';
}

/* ---------- Run ---------- */

const browser = await chromium.launch();
try {
	// 4b. hello with the admin (own browser context: admin session cookies)
	const adminContext = await browser.newContext({ baseURL: SITE, ignoreHTTPSErrors: true });
	const adminPage = await adminContext.newPage();
	await adminLogin(adminPage);
	console.log(`hello: ${await createUserWithAdmin(adminPage, { username: 'hello', email: 'hello@yahoo.fr' })}`);
	await adminContext.close();

	// 4c. hello66 with the register form (new context: not logged in)
	const hello66 = { username: 'hello66', email: 'Hello66@yahoo.fr' };
	const siteContext = await browser.newContext({ baseURL: SITE, ignoreHTTPSErrors: true });
	const sitePage = await siteContext.newPage();
	try {
		console.log(`hello66: ${await registerWithForm(sitePage, hello66)}`);
	} catch (error) {
		// If the form changed and the script cannot fill it, use the API instead
		console.warn(`register form failed (${error.message}), using the API for hello66`);
		console.log(`hello66: ${await registerWithApi(hello66)}`);
	}
	await siteContext.close();
} finally {
	await browser.close();
}
NODE

# ---------------------------------------------------------------------------
# 5. Run the Playwright tests, inside the image
#    (extra arguments of this script are passed on)
# ---------------------------------------------------------------------------
step "5/5 npx playwright test (inside the Playwright image)"
pw npx playwright test -c playwright.config.ci.ts "$@"
