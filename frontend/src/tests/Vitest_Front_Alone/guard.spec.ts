/**
 * Tests unitaires du guard de navigation Vue Router(index.ts)
 *
 * Ces tests vérifient que le guard
 * - redirige un utilisateur non connecté vers l'accueil lorsqu'il demande une page protégée
 * - laisse un utilisateur non connecté accéder aux pages publiques
 * - laisse un utilisateur non connecté accéder aux pages réservées aux visiteurs
 * - redirige un utilisateur connecté vers le dashboard lorsqu'il demande une page réservée aux visiteurs
 * - laisse un utilisateur connecté accéder aux pages protégées
 * - laisse un utilisateur connecté accéder aux pages publiques
 * - redirige vers l'accueil un utilisateur qui perd sa connexion puis tente d'accéder à une page protégée
 * - vérifie séparément toutes les pages protégées
 * - vérifie séparément toutes les pages réservées aux visiteurs
 * - vérifie séparément toutes les pages publiques
 *
 * Un nouveau store Pinia est créé avant chaque test
 * Le router est repositionné sur la page about avant chaque test
 * Cette page de départ permet de forcer l'exécution du guard à chaque navigation
 *
 * Les tests utilisent it.each afin d'exécuter le même scénario pour plusieurs pages
 */

// @vitest-environment jsdom
// @cible: src/router/index.ts

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router';
import router from '@/router'
import { useAuthentificationStore } from '@/stores/site/authentificationState'
import { getCookieInfoFromBack } from '@/services/site/getCookieInfoFromBack'

// Mock sur le vrai chemin importé par le router
vi.mock('@/services/site/getCookieInfoFromBack', () => ({
	getCookieInfoFromBack: vi.fn(),
}))

// requiresAuth : page protégée (meta.requiresAuth du router)
// guestOnly : page réservée aux visiteurs non connectés (meta.guestOnly du router)
// Une page sans aucun des deux est publique : accessible à tout le monde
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
	// { path: '/settings', requiresAuth: true, verifySession: true, guestOnly: false },
	// { path: '/profil', requiresAuth: true, verifySession: true, guestOnly: false },
];

// Trois sous-listes pour ne pas répéter les filtres dans chaque test
const protectedPages = pages.filter(page => page.requiresAuth)
const guestOnlyPages = pages.filter(page => page.guestOnly)
const publicPages = pages.filter(page => !page.requiresAuth && !page.guestOnly)


/// Avant CHAQUE test : store neuf (user déconnecté) et retour sur une page neutre.
// Piège : Vue Router ignore un push vers l'adresse où l'on est déjà (et '/home' = '/' car alias),
// le guard ne s'exécute pas. On part donc de '/about', une page publique qui n'est pas '/'.
beforeEach(async () => {
	setActivePinia(createPinia())
	vi.clearAllMocks()
	// Par défaut pour les tests existants sur /settings : session valide si user connecté
	// Simulation infos renvoyées par getCookieInfoFromBack()
	vi.mocked(getCookieInfoFromBack).mockResolvedValue({
		id: 1,
		name: 'machintruc',
		email: 'machin@mail.com',
		avatar: '',
		date_joined: '2024-01-01T00:00:00Z',
	})
	await router.push('/about')
})


// ---------- user NON connecté ----------
describe('route guard : user non connecté', () => {
	// Vérifie qu'un utilisateur non connecté est redirigé vers l'accueil
	// Vérifie que les autres pages restent accessibles
	it.each(pages)('\x1b[36m Redirige vers accueil si page protégée, sinon laisse passer : $path', async ({ path, requiresAuth }) => {
		// /settings et /profil font appel à getCookiesFromBack donc simule une perte de session côté back
		if (path === '/settings' || path === '/profil') 
			vi.mocked(getCookieInfoFromBack).mockResolvedValueOnce(null)
		await router.push(path)

		const actualPath = router.currentRoute.value.path
		const expectedPath = requiresAuth ? '/' : path

		expect(actualPath).toBe(expectedPath)
	})

	// Vérifie que l'alias home redirige bien vers le chemin principal
	it('\x1b[36m reconnaît home comme un alias de l accueil', async () => {
		await router.push('/home')
	
		expect(router.currentRoute.value.name).toBe('home')
    	expect(router.currentRoute.value.path).toBe('/home')
	})
})

// ---------- user connecté ----------
describe('route guard : user connecté', () => {
	beforeEach(async () => {
		const authentificationStore = useAuthentificationStore()
		authentificationStore.setLogIn(1, 'machintruc', 'machin@mail.com')
	})

	// Vérifie qu'un utilisateur connecté ne peut pas accéder aux pages réservées aux visiteurs
	// Vérifie que cet utilisateur est redirigé vers le dashboard
	it.each(guestOnlyPages)('\x1b[36m Redirige vers dashboard si page réservée aux visiteurs : $path', async ({ path }) => {
		await router.push(path)

		expect(router.currentRoute.value.path).toBe('/dashboard')
	})

	// Vérifie qu'un utilisateur connecté peut accéder à toutes les pages protégées
	it.each(protectedPages)('\x1b[36m Laisse accéder à la page protégée : $path', async ({ path }) => {
		await router.push(path)

		expect(router.currentRoute.value.path).toBe(path)
	})

	// Vérifie qu'un utilisateur connecté peut accéder aux pages publiques
	it.each(publicPages)('\x1b[36m Laisse accéder à la page publique : $path', async ({ path }) => {
		await router.push(path)

		expect(router.currentRoute.value.path).toBe(path)
	})
})

// ---------- user qui perd sa connexion ----------
describe('route guard : user perd sa connexion', () => {
	// Vérifie qu'un utilisateur connecté peut accéder à une page protégée
	// Vérifie ensuite qu'une perte de connexion provoque une redirection vers l'accueil
	it.each(protectedPages)('\x1b[36m Redirige vers accueil si user déconnecté tente d\'accéder à : $path', async ({ path }) => {
		const authentificationStore = useAuthentificationStore()

		// connexion du user, puis accès à une page protégée : accepté
		authentificationStore.setLogIn(1, 'machintruc', 'machin@mail.com')
		await router.push(path)
		expect(router.currentRoute.value.path).toBe(path)

		// perte de la connexion (ex : refresh token expiré)
		authentificationStore.setLogOut()

		if (path === '/settings' || path === '/profil') 
			vi.mocked(getCookieInfoFromBack).mockResolvedValueOnce(null)
		// On quitte la page protégée avant de la redemander : sinon le push serait ignoré (même adresse)
		await router.push('/about')

		// nouvelle tentative d'accès : le guard renvoie sur '/'
		// (la redirection vers '/login' est faite par sendAuthRequestToBack, pas par le guard)
		await router.push(path)
		expect(router.currentRoute.value.path).toBe('/')

	})
})

// ---------- Test specifique à settings ----------

// describe('route guard : /settings (verifySession)', () => {
// 	it('\x1b[36m met à jour le store si les infos de getCookieInfoFromBack diffèrent du store', async () => {
// 		const store = useAuthentificationStore()

// 		// État initial différent dans le store
// 		store.setLogIn(1, 'ancien_user', 'ancien@mail.com', 'old-avatar.png')
// 		expect(store.currentUserName).toBe('ancien_user')
// 		expect(store.currentUserMail).toBe('ancien@mail.com')

// 		// Nouvelles infos renvoyées par getCookieInfoFromBack()
// 		vi.mocked(getCookieInfoFromBack).mockResolvedValueOnce({
// 			id: 1,
// 			name: 'nouveau_user',
// 			email: 'nouveau@mail.com',
// 			avatar: 'new-avatar.png',
// 			date_joined: '2024-01-01T00:00:00Z',
// 		})

// 		await router.push('/settings')

// 		expect(router.currentRoute.value.path).toBe('/settings')
// 		expect(store.isLoggedIn).toBe(true)
// 		expect(store.currentUserId).toBe(1)
// 		expect(store.currentUserName).toBe('nouveau_user')
// 		expect(store.currentUserMail).toBe('nouveau@mail.com')
// 		expect(store.currentUserAvatar).toBe('new-avatar.png')
// 	})

// 	it('\x1b[36m appelle setLogOut() et retourne "/" quand getCookieInfoFromBack retourne null', async () => {
// 		const store = useAuthentificationStore()

// 		// Utilisateur initialement connecté dans le store
// 		store.setLogIn(1, 'user_actif', 'actif@mail.com', 'Avatar/avatar.png')
// 		expect(store.isLoggedIn).toBe(true)

// 		// Déclenche if (!sessionInfo) -> authentificationStore.setLogOut(); return '/'
// 		vi.mocked(getCookieInfoFromBack).mockResolvedValueOnce(null)

// 		await router.push('/settings')

// 		expect(store.isLoggedIn).toBe(false)
// 		expect(store.currentUser).toBeNull()
// 		expect(router.currentRoute.value.path).toBe('/')
// 	})
// })





// // Redirige vers la page d'accueil si page protégée et l'utilisateur n'est pas connecté et tente d'accéder à une page protégée
// describe('route guard', () => {
// 	it.each(pages)('\x1b[36m Redirige vers accueil si user non connecté  : $path', async ({ path, requiresAuth }) => {
// 		await router.push(path)

// 		const actualPath = router.currentRoute.value.path
//     	const expectedPath = requiresAuth ? '/' : path

// 		// console.log({ testedPath: path, requiresAuth, actualPath, expectedPath, })
// 		expect(actualPath).toBe(expectedPath)
//   });
// });
