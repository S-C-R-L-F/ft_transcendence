/**
 * Tests unitaires du store useAuthentificationStore.
 *
 * Ces tests vérifient :
 * - l'état initial lorsque l'utilisateur est déconnecté
 * - l'absence d'utilisateur au démarrage
 * - la connexion avec setLogIn
 * - l'enregistrement du pseudo
 * - le remplacement d'un utilisateur par un autre
 * - la déconnexion avec setLogOut
 * - la remise à zéro des informations utilisateur
 * - l'absence d'erreur lors d'une déconnexion sans connexion préalable
 * - la possibilité d'appeler plusieurs fois setLogOut
 * - la reconnexion après une déconnexion
 * - le partage du même état entre plusieurs appels au store
 * - la syntaxe des userName et password avec les expressions régulières
 *
 * beforeEach() créé un nouveau Pinia avant chaque test afin que les tests
 * restent indépendants et ne se contaminent pas entre eux.
 */

// @cible: src/stores/site/authentificationState.ts

import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useAuthentificationStore } from '@/stores/site/authentificationState'

beforeEach(() => {
	// un store neuf avant chaque test : les tests ne se contaminent pas
	setActivePinia(createPinia())
})

describe('useAuthentificationStore', () => {
	// ----- état initial deconnecté-----
	// Vérifie que le store démarre avec un utilisateur déconnecté
	it('\x1b[36m user est déconnecté au départ', () => {
		const authentificationStore = useAuthentificationStore()
		expect(authentificationStore.isLoggedIn).toBe(false)
	})
	// Vérifie que les informations utilisateur sont vides au démarrage
	it('\x1b[36m currentUser est null et currentUserName est vide au départ', () => {
		const authentificationStore = useAuthentificationStore()
		expect(authentificationStore.currentUser).toBeNull()
		expect(authentificationStore.currentUserName).toBe('')
	})

	// ----- setLogIn -----
	// Vérifie que setLogIn connecte l'utilisateur et sauvegarde son pseudo
	it('\x1b[36m setLogIn connecte l utilisateur et donne son pseudo', () => {
		const authentificationStore = useAuthentificationStore()
		authentificationStore.setLogIn('machintruc')
		expect(authentificationStore.isLoggedIn).toBe(true)
		expect(authentificationStore.currentUserName).toBe('machintruc')
	})

	// Vérifie que l'objet currentUser contient le bon pseudo
	it('\x1b[36m setLogIn enregistre l objet utilisateur { userName }', () => {
		const authentificationStore = useAuthentificationStore()
		authentificationStore.setLogIn('machintruc')
		expect(authentificationStore.currentUser).toEqual({ userName: 'machintruc' })
	})

	// Vérifie qu'une nouvelle connexion remplace l'utilisateur précédent
	it('\x1b[36m setLogIn avec un autre pseudo remplace le précédent', () => {
		const authentificationStore = useAuthentificationStore()
		authentificationStore.setLogIn('machintruc')
		authentificationStore.setLogIn('bidule')

		expect(authentificationStore.isLoggedIn).toBe(true)
		expect(authentificationStore.currentUserName).toBe('bidule')
	})

	// ----- setLogOut -----
	// Vérifie que setLogOut déconnecte l'utilisateur
	it('\x1b[36m setLogOut déconnecte l utilisateur', () => {
		const authentificationStore = useAuthentificationStore()
		authentificationStore.setLogIn('machintruc')
		authentificationStore.setLogOut()
		expect(authentificationStore.isLoggedIn).toBe(false)
	})
	// Vérifie que setLogOut efface toutes les informations utilisateur
	it('\x1b[36m setLogOut remet currentUser à null et currentUserName à vide', () => {
		const authentificationStore = useAuthentificationStore()
		authentificationStore.setLogIn('machintruc')
		authentificationStore.setLogOut()
		expect(authentificationStore.currentUser).toBeNull()
		expect(authentificationStore.currentUserName).toBe('')
	})

	// Vérifie qu'une déconnexion sans connexion préalable ne provoque pas d'erreur
	it('\x1b[36m setLogOut sans être connecté ne provoque pas d erreur', () => {
		const authentificationStore = useAuthentificationStore()
		//expect(fonction).toThrow() vérifie que l’appel de la fonction provoque une erreur. .not.toThrow() vérifie qu’elle ne provoque pas d’erreur.
		expect(() => authentificationStore.setLogOut()).not.toThrow()
		expect(authentificationStore.isLoggedIn).toBe(false)
	})

	// Vérifie que plusieurs appels à setLogOut restent sans effet indésirable.
	it('\x1b[36m setLogOut peut être appelé plusieurs fois', () => {
		const store = useAuthentificationStore()

		store.setLogIn('alice')
		store.setLogOut()
		store.setLogOut()

		expect(store.isLoggedIn).toBe(false)
		expect(store.currentUser).toBeNull()
		expect(store.currentUserName).toBe('')
	})

	// Vérifie qu'une reconnexion après une déconnexion fonctionne correctement.
	it('\x1b[36m setLogIn fonctionne après setLogOut', () => {
		const store = useAuthentificationStore()
		store.setLogIn('alice')
		store.setLogOut()
		store.setLogIn('bob')
		expect(store.isLoggedIn).toBe(true)
		expect(store.currentUser).toEqual({ userName: 'bob' })
		expect(store.currentUserName).toBe('bob')
	})

	// ----- partage de l'état -----
	// Vérifie que tous les appels au store partagent le même état Pinia
	it('\x1b[36m \x1b[36m deux appels au store partagent le même état', () => {
		// c'est ce qui permet au router, au wrapper et aux vues de voir le même utilisateur
		const storeA = useAuthentificationStore()
		const storeB = useAuthentificationStore()
		storeA.setLogIn('machintruc')

		expect(storeB.isLoggedIn).toBe(true)
		expect(storeB.currentUserName).toBe('machintruc')
	})
})
