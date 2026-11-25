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

import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import router from '@/router'
import { useAuthentificationStore } from '@/stores/site/authentificationState'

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
	{ path: '/profil', requiresAuth: true, guestOnly: false },
	{ path: '/tictactoe', requiresAuth: true, guestOnly: false },
	{ path: '/tchat', requiresAuth: true, guestOnly: false },
	// { path: '/changeProfil', requiresAuth: true, guestOnly: false },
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
	await router.push('/about')
})


// ---------- user NON connecté ----------
describe('route guard : user non connecté', () => {
	// Vérifie qu'un utilisateur non connecté est redirigé vers l'accueil
	// Vérifie que les autres pages restent accessibles
	it.each(pages)('\x1b[36m Redirige vers accueil si page protégée, sinon laisse passer : $path', async ({ path, requiresAuth }) => {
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
		authentificationStore.setLogIn('machintruc')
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
		authentificationStore.setLogIn('machintruc')
		await router.push(path)
		expect(router.currentRoute.value.path).toBe(path)

		// perte de la connexion (ex : refresh token expiré)
		authentificationStore.setLogOut()

		// On quitte la page protégée avant de la redemander : sinon le push serait ignoré (même adresse)
		await router.push('/about')

		// nouvelle tentative d'accès : le guard renvoie sur '/'
		// (la redirection vers '/login' est faite par sendAuthRequestToBack, pas par le guard)
		await router.push(path)
		expect(router.currentRoute.value.path).toBe('/')

	})
})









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
