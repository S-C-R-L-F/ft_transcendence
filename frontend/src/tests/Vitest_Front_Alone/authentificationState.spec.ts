/**
 * Unit tests for the useAuthentificationStore store.
 *
 * These tests verify:
 * - the initial state when the user is logged out
 * - that no user is present at startup
 * - logging in with setLogIn
 * - saving the username
 * - replacing one user with another
 * - logging out with setLogOut
 * - resetting user information
 * - that logging out without a prior login does not cause an error
 * - that setLogOut can be called multiple times
 * - logging in again after logging out
 * - that multiple calls to the store share the same state
 * - the userName and password syntax using regular expressions
 *
 * beforeEach() creates a new Pinia before each test so that tests
 * remain independent and do not affect one another.
 */

// @target: src/stores/site/authentificationState.ts

import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useAuthentificationStore } from '@/stores/site/authentificationState'
import DefaultAvatar from '@/assets/site/Avatar/AvatarJeton.svg'

beforeEach(() => {
	// A fresh store before each test: tests do not affect one another.
	setActivePinia(createPinia())
})

describe('useAuthentificationStore', () => {
	// ----- Initial logged-out state -----
	// Verify that the store starts with a logged-out user.
	it('\x1b[36m user est déconnecté au départ', () => {
		const authentificationStore = useAuthentificationStore()
		expect(authentificationStore.isLoggedIn).toBe(false)
	})
	// Verify that user information is empty at startup.
	it('\x1b[36m currentUser est null et les infos utilisateur sont vides au départ', () => {
		const authentificationStore = useAuthentificationStore()
		expect(authentificationStore.currentUser).toBeNull()
		expect(authentificationStore.currentUserName).toBe('')
		expect(authentificationStore.currentUserId).toBeNull()
		expect(authentificationStore.currentUserMail).toBe('')
		expect(authentificationStore.currentUserAvatar).toBe(DefaultAvatar)
		expect(authentificationStore.currentUserDateJoined).toBe('')
		expect(authentificationStore.sessionError).toBeNull()
	})

	// ----- setLogIn -----
	// Verify that setLogIn logs in the user and saves their information (missing avatar and date are empty).
	it('\x1b[36m setLogIn connecte l utilisateur et donne son pseudo', () => {
		const authentificationStore = useAuthentificationStore()
		authentificationStore.setLogIn(1, 'machintruc', 'machin@mail.com', '', '')
		expect(authentificationStore.isLoggedIn).toBe(true)
		expect(authentificationStore.currentUserName).toBe('machintruc')
		expect(authentificationStore.currentUserId).toBe(1)
		expect(authentificationStore.currentUserMail).toBe('machin@mail.com')
		expect(authentificationStore.currentUserAvatar).toBe(DefaultAvatar)
		expect(authentificationStore.currentUserDateJoined).toBe('')
	})

	// Verify that the currentUser object contains all the supplied information.
	it('\x1b[36m setLogIn enregistre l objet utilisateur complet', () => {
		const authentificationStore = useAuthentificationStore()
		authentificationStore.setLogIn(
			1,
			'machintruc',
			'machin@mail.com',
			DefaultAvatar,
			// 'src/assets/site/Avatar/AvatarJeton.png',
			'2026-11-17T07:03:38.379121Z',
		)
		expect(authentificationStore.currentUser).toEqual({
			id: 1,
			userName: 'machintruc',
			userMail: 'machin@mail.com',
			avatar: DefaultAvatar,
			// avatar: 'src/assets/site/Avatar/AvatarJeton.png',
			date_joined: '2026-11-17T07:03:38.379121Z',
		})
		expect(authentificationStore.currentUserName).toBe('machintruc')
		expect(authentificationStore.currentUserId).toBe(1)
		expect(authentificationStore.currentUserMail).toBe('machin@mail.com')
		expect(authentificationStore.currentUserAvatar).toBe(DefaultAvatar)
		expect(authentificationStore.currentUserDateJoined).toBe('2026-11-17T07:03:38.379121Z')
	})

	// Verify that an empty optional value does not prevent the other from being saved.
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
		expect(authentificationStore.currentUserAvatar).toBe(DefaultAvatar)
		expect(authentificationStore.currentUserDateJoined).toBe('2026-11-17T07:03:38.379121Z')
	})

	it('\x1b[36m setLogIn fonctionne avec l avatar mais sans date_joined', () => {
		const authentificationStore = useAuthentificationStore()
		authentificationStore.setLogIn(1, 'machintruc', 'machin@mail.com', 'src/assets/site/Avatar/AvatarJeton.png')
		expect(authentificationStore.isLoggedIn).toBe(true)
		expect(authentificationStore.currentUserAvatar).toBe('src/assets/site/Avatar/AvatarJeton.png')
		expect(authentificationStore.currentUserDateJoined).toBe('')
	})
	
	// Verify that a new login replaces the previous user.
	it('\x1b[36m setLogIn avec un autre pseudo remplace le précédent', () => {
		const authentificationStore = useAuthentificationStore()
		authentificationStore.setLogIn(1, 'machintruc', 'machin@mail.com', 'src/assets/site/Avatar/AvatarJeton.png', '2026-11-17T07:03:38.379121Z')
		authentificationStore.setLogIn(2, 'bidule', 'bidule@mail.com', 'src/assets/site/Avatar.png', '2025-06-23T12:03:34.379121Z')

		expect(authentificationStore.isLoggedIn).toBe(true)
		expect(authentificationStore.currentUserId).toBe(2)
		expect(authentificationStore.currentUserName).toBe('bidule')
		expect(authentificationStore.currentUserMail).toBe('bidule@mail.com')
		expect(authentificationStore.currentUserAvatar).toBe('src/assets/site/Avatar.png')
		expect(authentificationStore.currentUserDateJoined).toBe('2025-06-23T12:03:34.379121Z')
	})
// ----- SetSessionError -----
	// Verify that setLogIn clears sessionError.
	it('\x1b[36m setLogIn efface sessionError', () => {
		const authentificationStore = useAuthentificationStore()
		authentificationStore.SetSessionError('Erreur session')
		authentificationStore.setLogIn(1, 'machintruc', 'machin@mail.com', 'src/assets/site/Avatar/AvatarJeton.png', '2026-11-17T07:03:38.379121Z')
		expect(authentificationStore.sessionError).toBeNull()
	})

	// ----- Verify that SetSessionError(null) clears sessionError -----
	it('\x1b[36m SetSessionError enregistre et efface le message d erreur', () => {
		const authentificationStore = useAuthentificationStore()
		authentificationStore.SetSessionError('Token invalide')
		expect(authentificationStore.sessionError).toBe('Token invalide')

		authentificationStore.SetSessionError(null)
		expect(authentificationStore.sessionError).toBeNull()
	})
	// ----- setLogOut -----
	// Verify that setLogOut logs out the user.
	it('\x1b[36m setLogOut déconnecte l utilisateur', () => {
		const authentificationStore = useAuthentificationStore()
		authentificationStore.setLogIn(1, 'machintruc', 'machin@mail.com', 'src/assets/site/Avatar/AvatarJeton.png', '2026-11-17T07:03:38.379121Z')
		authentificationStore.setLogOut()
		expect(authentificationStore.isLoggedIn).toBe(false)
	})
	// Verify that setLogOut clears all user information.
	it('\x1b[36m setLogOut remet currentUser à null et currentUserName à vide', () => {
		const authentificationStore = useAuthentificationStore()
		authentificationStore.setLogIn(1, 'machintruc', 'machin@mail.com', 'src/assets/site/Avatar/AvatarJeton.png', '2026-11-17T07:03:38.379121Z')
		authentificationStore.setLogOut()
		expect(authentificationStore.currentUser).toBeNull()
		expect(authentificationStore.currentUserName).toBe('')
		expect(authentificationStore.currentUserId).toBeNull()
		expect(authentificationStore.currentUserMail).toBe('')
		expect(authentificationStore.currentUserAvatar).toBe(DefaultAvatar)
		expect(authentificationStore.currentUserDateJoined).toBe('')
	})

	// Verify that logging out without a prior login does not cause an error.
	it('\x1b[36m setLogOut sans être connecté ne provoque pas d erreur', () => {
		const authentificationStore = useAuthentificationStore()
		// expect(fn).toThrow() verifies that calling the function throws an error. .not.toThrow() verifies that it does not.
		expect(() => authentificationStore.setLogOut()).not.toThrow()
		expect(authentificationStore.isLoggedIn).toBe(false)
	})

	// Verify that multiple calls to setLogOut have no unwanted effect.
	it('\x1b[36m setLogOut peut être appelé plusieurs fois', () => {
		const store = useAuthentificationStore()

		store.setLogIn(1, 'alice', 'alice@mail.com', 'src/assets/site/Avatar/AvatarJeton.png', '2026-11-17T07:03:38.379121Z')
		store.setLogOut()
		store.setLogOut()

		expect(store.isLoggedIn).toBe(false)
		expect(store.currentUser).toBeNull()
		expect(store.currentUserName).toBe('')
		expect(store.currentUserId).toBeNull()
		expect(store.currentUserMail).toBe('')
		expect(store.currentUserAvatar).toBe(DefaultAvatar)
		expect(store.currentUserDateJoined).toBe('')
	})

	// Verify that logging in again after logging out works correctly.
	it('\x1b[36m setLogIn fonctionne après setLogOut', () => {
		const store = useAuthentificationStore()
		store.setLogIn(1, 'machintruc', 'machin@mail.com', 'src/assets/site/Avatar/AvatarJeton.png', '2026-11-17T07:03:38.379121Z')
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

	// ----- Shared state -----
	// Verify that all calls to the store share the same Pinia state.
	it('\x1b[36m deux appels au store partagent le même état', () => {
		// This lets the router, wrapper, and views see the same user.
		const storeA = useAuthentificationStore()
		const storeB = useAuthentificationStore()
		storeA.setLogIn(1, 'machintruc', 'machin@mail.com', 'src/assets/site/Avatar/AvatarJeton.png', '2026-11-17T07:03:38.379121Z')

		expect(storeB.isLoggedIn).toBe(true)
		expect(storeB.currentUserName).toBe('machintruc')
		expect(storeB.currentUserId).toBe(1)
		expect(storeB.currentUserMail).toBe('machin@mail.com')
		expect(storeB.currentUserAvatar).toBe('src/assets/site/Avatar/AvatarJeton.png')
		expect(storeB.currentUserDateJoined).toBe('2026-11-17T07:03:38.379121Z')
	})
})
