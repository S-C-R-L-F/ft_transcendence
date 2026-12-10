/**
 * Unit tests for the Vue Router navigation guard (index.ts).
 *
 * These tests verify that the guard:
 * - redirects a logged-out user to the home page when they request a protected page
 * - lets a logged-out user access public pages
 * - lets a logged-out user access visitor-only pages
 * - redirects a logged-in user to the dashboard when they request a visitor-only page
 * - lets a logged-in user access protected pages
 * - lets a logged-in user access public pages
 * - redirects a user who loses their session to the home page when they then request a protected page
 * - tests every protected page separately
 * - tests every visitor-only page separately
 * - tests every public page separately
 *
 * A new Pinia store is created before each test.
 * The router is moved to the about page before each test.
 * This starting page ensures the guard runs on every navigation.
 *
 * The tests use it.each to run the same scenario for multiple pages.
 */

// @vitest-environment jsdom
// @target: src/router/index.ts

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import router from '@/router'
import { useAuthentificationStore } from '@/stores/site/authentificationState'
import { getCookieInfoFromBack } from '@/services/site/getCookieInfoFromBack'

// Mock the actual path imported by the router.
vi.mock('@/services/site/getCookieInfoFromBack', () => ({
	getCookieInfoFromBack: vi.fn(),
}))

// requiresAuth: protected page (router meta.requiresAuth).
// guestOnly: page reserved for logged-out visitors (router meta.guestOnly).
// A page with neither is public and accessible to everyone.
const pages = [
	{ path: '/', requiresAuth: false, guestOnly: true },
	{ path: '/home', requiresAuth: false, guestOnly: true }, // alias de '/'
	{ path: '/register', requiresAuth: false, guestOnly: true },
	{ path: '/login', requiresAuth: false, guestOnly: true },
	{ path: '/privacy', requiresAuth: false, guestOnly: false },
	{ path: '/terms', requiresAuth: false, guestOnly: false },
	{ path: '/about', requiresAuth: false, guestOnly: false },
	{ path: '/dashboard', requiresAuth: true, guestOnly: false },
	{ path: '/tictactoe', requiresAuth: true, guestOnly: false },
	{ path: '/chat', requiresAuth: true, guestOnly: false },
	{ path: '/settings', requiresAuth: true, verifySession: true, guestOnly: false },
	{ path: '/profil', requiresAuth: true, verifySession: true, guestOnly: false },
	///users/60 = existing user.
	{ path: '/users/60', requiresAuth: true, guestOnly: false },
];

// Three sublists avoid repeating the filters in every test.
const protectedPages = pages.filter(page => page.requiresAuth)
const guestOnlyPages = pages.filter(page => page.guestOnly)
const publicPages = pages.filter(page => !page.requiresAuth && !page.guestOnly)


/// Before EACH test: use a fresh store (logged-out user) and return to a neutral page.
// Caveat: Vue Router ignores a push to the current address (and '/home' = '/' because it is an alias),
// so the guard does not run. Start at '/about', a public page that is not '/'.
beforeEach(async () => {
	setActivePinia(createPinia())
	vi.clearAllMocks()
	// Default for existing /settings tests: session is valid if the user is logged in.
	// Simulate information returned by getCookieInfoFromBack().
	vi.mocked(getCookieInfoFromBack).mockResolvedValue({
		id: 1,
		name: 'machintruc',
		email: 'machin@mail.com',
		avatar: '',
		date_joined: '2024-01-01T00:00:00Z',
	})
	await router.push('/about')
})


// ---------- Logged-out user ----------
describe('route guard : user non connecté', () => {
	// Verify that a logged-out user is redirected to the home page.
	// Verify that other pages remain accessible.
	it.each(pages)('\x1b[36m Redirige vers accueil si page protégée, sinon laisse passer : $path', async ({ path, requiresAuth }) => {
		// /settings and /profil call getCookiesFromBack, so simulate a lost backend session.
		if (path === '/settings' || path === '/profil') 
			vi.mocked(getCookieInfoFromBack).mockResolvedValueOnce(null)
		await router.push(path)

		const actualPath = router.currentRoute.value.path
		const expectedPath = requiresAuth ? '/' : path

		expect(actualPath).toBe(expectedPath)
	})

	// Verify that the home alias redirects to the root path.
	it('\x1b[36m reconnaît home comme un alias de l accueil', async () => {
		await router.push('/home')
	
		expect(router.currentRoute.value.name).toBe('home')
    	expect(router.currentRoute.value.path).toBe('/home')
	})
})

// ---------- Logged-in user ----------
describe('route guard : user connecté', () => {
	beforeEach(async () => {
		const authentificationStore = useAuthentificationStore()
		authentificationStore.setLogIn(1, 'machintruc', 'machin@mail.com')
	})

	// Verify that a logged-in user cannot access visitor-only pages.
	// Verify that this user is redirected to the dashboard.
	it.each(guestOnlyPages)('\x1b[36m Redirige vers dashboard si page réservée aux visiteurs : $path', async ({ path }) => {
		await router.push(path)

		expect(router.currentRoute.value.path).toBe('/dashboard')
	})

	// Verify that a logged-in user can access all protected pages.
	it.each(protectedPages)('\x1b[36m Laisse accéder à la page protégée : $path', async ({ path }) => {
		await router.push(path)

		expect(router.currentRoute.value.path).toBe(path)
	})

	// Verify that a logged-in user can access public pages.
	it.each(publicPages)('\x1b[36m Laisse accéder à la page publique : $path', async ({ path }) => {
		await router.push(path)

		expect(router.currentRoute.value.path).toBe(path)
	})
})

// ---------- User who loses their session ----------
describe('route guard : user perd sa connexion', () => {
	// Verify that a logged-in user can access a protected page.
	// Then verify that losing the session causes a redirect to the home page.
	it.each(protectedPages)('\x1b[36m Redirige vers accueil si user déconnecté tente d\'accéder à : $path', async ({ path }) => {
		const authentificationStore = useAuthentificationStore()

		// Log in the user, then access a protected page: allowed.
		authentificationStore.setLogIn(1, 'machintruc', 'machin@mail.com')
		await router.push(path)
		expect(router.currentRoute.value.path).toBe(path)

		// Lose the session (e.g. expired refresh token).
		authentificationStore.setLogOut()

		if (path === '/settings' || path === '/profil') 
			vi.mocked(getCookieInfoFromBack).mockResolvedValueOnce(null)
		// Leave the protected page before requesting it again; otherwise the push is ignored (same address).
		await router.push('/about')

		// Try to access it again: the guard redirects to '/'.
		// The redirect to '/login' is handled by sendAuthRequestToBack, not the guard.
		await router.push(path)
		expect(router.currentRoute.value.path).toBe('/')

	})
})

// ---------- Settings-specific test ----------

describe('route guard : /settings (verifySession)', () => {
	it('\x1b[36m met à jour le store si les infos de getCookieInfoFromBack diffèrent du store', async () => {
		const store = useAuthentificationStore()

		// Different initial state in the store.
		store.setLogIn(1, 'ancien_user', 'ancien@mail.com', 'old-avatar.png')
		expect(store.currentUserName).toBe('ancien_user')
		expect(store.currentUserMail).toBe('ancien@mail.com')

		// New information returned by getCookieInfoFromBack().
		vi.mocked(getCookieInfoFromBack).mockResolvedValueOnce({
			id: 1,
			name: 'nouveau_user',
			email: 'nouveau@mail.com',
			avatar: 'new-avatar.png',
			date_joined: '2024-01-01T00:00:00Z',
		})

		await router.push('/settings')

		expect(router.currentRoute.value.path).toBe('/settings')
		expect(store.isLoggedIn).toBe(true)
		expect(store.currentUserId).toBe(1)
		expect(store.currentUserName).toBe('nouveau_user')
		expect(store.currentUserMail).toBe('nouveau@mail.com')
		expect(store.currentUserAvatar).toBe('new-avatar.png')
	})

	it('\x1b[36m appelle setLogOut() et retourne "/" quand getCookieInfoFromBack retourne null', async () => {
		const store = useAuthentificationStore()

		// User initially logged in in the store.
		store.setLogIn(1, 'user_actif', 'actif@mail.com', 'Avatar/avatar.png')
		expect(store.isLoggedIn).toBe(true)

		// Triggers if (!sessionInfo) -> authentificationStore.setLogOut(); return '/'.
		vi.mocked(getCookieInfoFromBack).mockResolvedValueOnce(null)

		await router.push('/settings')

		expect(store.isLoggedIn).toBe(false)
		expect(store.currentUser).toBeNull()
		expect(router.currentRoute.value.path).toBe('/')
	})
})





// // Redirect to the home page if a logged-out user tries to access a protected page.
// describe('route guard', () => {
// 	it.each(pages)('\x1b[36m Redirect to home if the user is not logged in: $path', async ({ path, requiresAuth }) => {
// 		await router.push(path)

// 		const actualPath = router.currentRoute.value.path
//     	const expectedPath = requiresAuth ? '/' : path

// 		// console.log({ testedPath: path, requiresAuth, actualPath, expectedPath, })
// 		expect(actualPath).toBe(expectedPath)
//   });
// });
