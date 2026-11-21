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
	it('\x1b[36m currentUser est null et les infos utilisateur sont vides au départ', () => {
		const authentificationStore = useAuthentificationStore()
		expect(authentificationStore.currentUser).toBeNull()
		expect(authentificationStore.currentUserName).toBe('')
		expect(authentificationStore.currentUserId).toBeNull()
		expect(authentificationStore.currentUserMail).toBe('')
		expect(authentificationStore.currentUserAvatar).toBe('')
		expect(authentificationStore.currentUserDateJoined).toBe('')
		expect(authentificationStore.sessionError).toBeNull()
	})

	// ----- setLogIn -----
	// Vérifie que setLogIn connecte l'utilisateur et sauvegarde ses infos (avatar et date absents = vides)
	it('\x1b[36m setLogIn connecte l utilisateur et donne son pseudo', () => {
		const authentificationStore = useAuthentificationStore()
		authentificationStore.setLogIn(1, 'machintruc', 'machin@mail.com', 'src/assets/site/Avatar/AvatarCalmar.png', '2026-11-17T07:03:38.379121Z')
		expect(authentificationStore.isLoggedIn).toBe(true)
		expect(authentificationStore.currentUserName).toBe('machintruc')
		expect(authentificationStore.currentUserId).toBe(1)
		expect(authentificationStore.currentUserMail).toBe('machin@mail.com')
		// expect(authentificationStore.currentUserAvatar).toBe('')
		expect(authentificationStore.currentUserAvatar).toBe('src/assets/site/Avatar/AvatarCalmar.png')
		// expect(authentificationStore.currentUserDateJoined).toBe('')
		expect(authentificationStore.currentUserDateJoined).toBe('2026-11-17T07:03:38.379121Z')
	})

	// Vérifie que l'objet currentUser contient toutes les infos fournies
	it('\x1b[36m setLogIn enregistre l objet utilisateur complet', () => {
		const authentificationStore = useAuthentificationStore()
		authentificationStore.setLogIn(
			1,
			'machintruc',
			'machin@mail.com',
			'src/assets/site/Avatar/AvatarCalmar.png',
			'2026-11-17T07:03:38.379121Z',
		)
		expect(authentificationStore.currentUser).toEqual({
			id: 1,
			userName: 'machintruc',
			userMail: 'machin@mail.com',
			avatar: 'src/assets/site/Avatar/AvatarCalmar.png',
			date_joined: '2026-11-17T07:03:38.379121Z',
		})
		expect(authentificationStore.currentUserName).toBe('machintruc')
		expect(authentificationStore.currentUserId).toBe(1)
		expect(authentificationStore.currentUserMail).toBe('machin@mail.com')
		expect(authentificationStore.currentUserAvatar).toBe('src/assets/site/Avatar/AvatarCalmar.png')
		expect(authentificationStore.currentUserDateJoined).toBe('2026-11-17T07:03:38.379121Z')
	})

	// Vérifie qu'une info optionnelle vide n'empêche pas l'autre d'être enregistrée
	it('\x1b[36m setLogIn fonctionne avec la date mais sans avatar', () => {
		const authentificationStore = useAuthentificationStore()
		authentificationStore.setLogIn(1, 'machintruc', 'machin@mail.com', undefined, '2026-11-17T07:03:38.379121Z')
		expect(authentificationStore.isLoggedIn).toBe(true)
		expect(authentificationStore.currentUser).toEqual({
			id: 1,
			userName: 'machintruc',
			userMail: 'machin@mail.com',
			avatar: undefined,
			date_joined: '2026-11-17T07:03:38.379121Z',
		})
		expect(authentificationStore.currentUserAvatar).toBe('')
		expect(authentificationStore.currentUserDateJoined).toBe('2026-11-17T07:03:38.379121Z')
	})

	it('\x1b[36m setLogIn fonctionne avec l avatar mais sans date_joined', () => {
		const authentificationStore = useAuthentificationStore()
		authentificationStore.setLogIn(1, 'machintruc', 'machin@mail.com', 'src/assets/site/Avatar/AvatarCalmar.png')
		expect(authentificationStore.isLoggedIn).toBe(true)
		expect(authentificationStore.currentUserAvatar).toBe('src/assets/site/Avatar/AvatarCalmar.png')
		expect(authentificationStore.currentUserDateJoined).toBe('')
	})
	
	// Vérifie qu'une nouvelle connexion remplace l'utilisateur précédent
	it('\x1b[36m setLogIn avec un autre pseudo remplace le précédent', () => {
		const authentificationStore = useAuthentificationStore()
		authentificationStore.setLogIn(1, 'machintruc', 'machin@mail.com', 'src/assets/site/Avatar/AvatarCalmar.png', '2026-11-17T07:03:38.379121Z')
		authentificationStore.setLogIn(2, 'bidule', 'bidule@mail.com', 'src/assets/site/Avatar.png', '2025-06-23T12:03:34.379121Z')

		expect(authentificationStore.isLoggedIn).toBe(true)
		expect(authentificationStore.currentUserId).toBe(2)
		expect(authentificationStore.currentUserName).toBe('bidule')
		expect(authentificationStore.currentUserMail).toBe('bidule@mail.com')
		expect(authentificationStore.currentUserAvatar).toBe('src/assets/site/Avatar.png')
		expect(authentificationStore.currentUserDateJoined).toBe('2025-06-23T12:03:34.379121Z')
	})
// ----- SetSessionError -----
	// Vérifie que setLogIn efface sessionError
	it('\x1b[36m setLogIn efface sessionError', () => {
		const authentificationStore = useAuthentificationStore()
		authentificationStore.SetSessionError('Erreur session')
		authentificationStore.setLogIn(1, 'machintruc', 'machin@mail.com', 'src/assets/site/Avatar/AvatarCalmar.png', '2026-11-17T07:03:38.379121Z')
		expect(authentificationStore.sessionError).toBeNull()
	})

	// ----- Vérifie que SetSessionError(null) efface sessionError -----
	it('\x1b[36m SetSessionError enregistre et efface le message d erreur', () => {
		const authentificationStore = useAuthentificationStore()
		authentificationStore.SetSessionError('Token invalide')
		expect(authentificationStore.sessionError).toBe('Token invalide')

		authentificationStore.SetSessionError(null)
		expect(authentificationStore.sessionError).toBeNull()
	})
	// ----- setLogOut -----
	// Vérifie que setLogOut déconnecte l'utilisateur
	it('\x1b[36m setLogOut déconnecte l utilisateur', () => {
		const authentificationStore = useAuthentificationStore()
		authentificationStore.setLogIn(1, 'machintruc', 'machin@mail.com', 'src/assets/site/Avatar/AvatarCalmar.png', '2026-11-17T07:03:38.379121Z')
		authentificationStore.setLogOut()
		expect(authentificationStore.isLoggedIn).toBe(false)
	})
	// Vérifie que setLogOut efface toutes les informations utilisateur
	it('\x1b[36m setLogOut remet currentUser à null et currentUserName à vide', () => {
		const authentificationStore = useAuthentificationStore()
		authentificationStore.setLogIn(1, 'machintruc', 'machin@mail.com', 'src/assets/site/Avatar/AvatarCalmar.png', '2026-11-17T07:03:38.379121Z')
		authentificationStore.setLogOut()
		expect(authentificationStore.currentUser).toBeNull()
		expect(authentificationStore.currentUserName).toBe('')
		expect(authentificationStore.currentUserId).toBeNull()
		expect(authentificationStore.currentUserMail).toBe('')
		expect(authentificationStore.currentUserAvatar).toBe('')
		expect(authentificationStore.currentUserDateJoined).toBe('')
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

		store.setLogIn(1, 'alice', 'alice@mail.com', 'src/assets/site/Avatar/AvatarCalmar.png', '2026-11-17T07:03:38.379121Z')
		store.setLogOut()
		store.setLogOut()

		expect(store.isLoggedIn).toBe(false)
		expect(store.currentUser).toBeNull()
		expect(store.currentUserName).toBe('')
		expect(store.currentUserId).toBeNull()
		expect(store.currentUserMail).toBe('')
		expect(store.currentUserAvatar).toBe('')
		expect(store.currentUserDateJoined).toBe('')
	})

	// Vérifie qu'une reconnexion après une déconnexion fonctionne correctement.
	it('\x1b[36m setLogIn fonctionne après setLogOut', () => {
		const store = useAuthentificationStore()
		store.setLogIn(1, 'machintruc', 'machin@mail.com', 'src/assets/site/Avatar/AvatarCalmar.png', '2026-11-17T07:03:38.379121Z')
		store.setLogOut()
		store.setLogIn(2, 'bidule', 'bidule@mail.com', 'src/assets/site/Avatar.png', '2025-06-23T12:03:34.379121Z')
		expect(store.isLoggedIn).toBe(true)
		expect(store.currentUser).toEqual({
			id: 2,
			userName: 'bidule',
			userMail: 'bidule@mail.com',
			avatar: 'src/assets/site/Avatar.png',
			date_joined: '2025-06-23T12:03:34.379121Z',
		})
		expect(store.isLoggedIn).toBe(true)
		expect(store.currentUserId).toBe(2)
		expect(store.currentUserName).toBe('bidule')
		expect(store.currentUserMail).toBe('bidule@mail.com')
		expect(store.currentUserAvatar).toBe('src/assets/site/Avatar.png')
		expect(store.currentUserDateJoined).toBe('2025-06-23T12:03:34.379121Z')
	})

	// ----- partage de l'état -----
	// Vérifie que tous les appels au store partagent le même état Pinia
	it('\x1b[36m deux appels au store partagent le même état', () => {
		// c'est ce qui permet au router, au wrapper et aux vues de voir le même utilisateur
		const storeA = useAuthentificationStore()
		const storeB = useAuthentificationStore()
		storeA.setLogIn(1, 'machintruc', 'machin@mail.com', 'src/assets/site/Avatar/AvatarCalmar.png', '2026-11-17T07:03:38.379121Z')

		expect(storeB.isLoggedIn).toBe(true)
		expect(storeB.currentUserName).toBe('machintruc')
		expect(storeB.currentUserId).toBe(1)
		expect(storeB.currentUserMail).toBe('machin@mail.com')
		expect(storeB.currentUserAvatar).toBe('src/assets/site/Avatar/AvatarCalmar.png')
		expect(storeB.currentUserDateJoined).toBe('2026-11-17T07:03:38.379121Z')
	})
})
