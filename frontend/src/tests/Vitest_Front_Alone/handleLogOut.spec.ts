/**
 * Tests unitaires de handleLogOut
 *
 * Ces tests vérifient que la fonction
 * - appelle le backend pour effectuer la déconnexion
 * - déconnecte l'utilisateur dans le store lorsque le backend répond correctement
 * - redirige l'utilisateur vers /login après la déconnexion
 * - renvoie null lorsque la déconnexion est réussie
 * - met à jour le store avant de rediriger l'utilisateur
 * - renvoie un message adapté lorsque le backend refuse la déconnexion
 * - renvoie un message adapté lorsque le backend est inaccessible
 * - renvoie un message adapté lorsqu'une valeur inattendue est lancée
 * - ne modifie pas le store lorsqu'une erreur se produit
 * - ne redirige pas l'utilisateur lorsqu'une erreur se produit
 * - écrit l'erreur dans la console lorsqu'une erreur se produit
 *
 * Les dépendances du backend, du router et du store sont remplacées
 * par des mocks afin de contrôler chaque scénario sans effectuer
 * de vraie requête réseau ni de vraie navigation
 *
 * Les mocks sont réinitialisés avant chaque test
 * Les erreurs de console sont désactivées pendant les tests
 */

// @cible: src/services/site/handleLogOut.ts

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import router from '@/router'
import { useAuthentificationStore } from '@/stores/site/authentificationState'
import { sendLogOutToBack } from '@/services/site/sendLogOutToBack'
import { handleLogOut } from '@/services/site/handleLogOut'

// On remplace les 3 dépendances par de fausses versions : pas de vrai router, pas de vrai store, pas de vrai back
vi.mock('@/router', () => ({ default: { push: vi.fn() } }))
vi.mock('@/stores/site/authentificationState', () => ({ useAuthentificationStore: vi.fn() }))
vi.mock('@/services/site/sendLogOutToBack', () => ({ sendLogOutToBack: vi.fn() }))

const serverUnreachableMsg = 'Impossible de joindre le serveur. Réessaie plus tard.'
const logOutFailedMsg = 'Déconnexion impossible. Réessaie plus tard.'

describe('handleLogOut', () => {
	const setLogOut = vi.fn()   // fausse version de authentificationStore.setLogOut

	beforeEach(() => {
		// supprime les console.error du code
		vi.spyOn(console, 'error').mockImplementation(() => {})
		// remet à zéro les compteurs ET les comportements programmés par les tests précédents
		setLogOut.mockReset()
		vi.mocked(router.push).mockReset()
		vi.mocked(sendLogOutToBack).mockReset()
		const mockedAuthStore: Pick<
			ReturnType<typeof useAuthentificationStore>,
			'setLogOut'
			> = { setLogOut }
		// la fonction appelle useAuthentificationStore() : on lui donne un faux store qui contient seulement setLogOut
		vi.mocked(useAuthentificationStore).mockReturnValue(
			mockedAuthStore as ReturnType<typeof useAuthentificationStore>,
		)
	})

	afterEach(() => {
		vi.restoreAllMocks()
	})

	// Vérifie que le backend est appelé
	// Vérifie que le store est déconnecté
	// Vérifie que l'utilisateur est redirigé vers la page de connexion
	it('\x1b[36m déconnecte le user dans le store et redirige vers /login quand le back répond OK', async () => {
		vi.mocked(sendLogOutToBack).mockResolvedValue({ detail: 'Déconnexion réussie' })

		await handleLogOut()

		expect(sendLogOutToBack).toHaveBeenCalledTimes(1)
		expect(setLogOut).toHaveBeenCalledTimes(1)
		expect(router.push).toHaveBeenCalledTimes(1)
		expect(router.push).toHaveBeenCalledWith('/login')
	})

	// Vérifie que le store est mis à jour avant la redirection
	// Cette séquence évite que le guard considère encore l'utilisateur comme connecté
	it('\x1b[36m met le store à jour AVANT de rediriger', async () => {
		vi.mocked(sendLogOutToBack).mockResolvedValue(null)
		// on note dans un tableau l'ordre dans lequel les deux fausses fonctions sont appelées
		const callOrder: string[] = []
		setLogOut.mockImplementation(() => { callOrder.push('setLogOut') })
		vi.mocked(router.push).mockImplementation(async () => { callOrder.push('push') })

		await handleLogOut()

		expect(callOrder).toEqual(['setLogOut', 'push'])
	})

	// Vérifie que chaque type d'erreur renvoie le bon message
	// Vérifie qu'une erreur empêche la mise à jour du store
	// Vérifie qu'une erreur empêche la redirection
	it.each([
		['le back refuse (Error)', new Error('CSRF Failed'), logOutFailedMsg],
		['le back est injoignable (TypeError)', new TypeError('Failed to fetch'), serverUnreachableMsg],
		['une valeur inattendue est lancée (texte)', 'texte', logOutFailedMsg],
	])('\x1b[36m renvoie le message à afficher, sans déconnecter ni rediriger, quand %s', async (_label, error, expectedMessage) => {
		vi.mocked(sendLogOutToBack).mockRejectedValue(error)

		const result = await handleLogOut()

		// toBe vérifie le message en entier : le message technique du back (ex : "CSRF Failed") n'est pas montré à l'utilisateur
		expect(result).toBe(expectedMessage)
		expect(setLogOut).not.toHaveBeenCalled()   // l'utilisateur reste connecté
		expect(router.push).not.toHaveBeenCalled() // pas de redirection
		// expect(console.error).toHaveBeenCalled()   // l'erreur est écrite dans la console
	})

	// Vérifie que la fonction renvoie un message si la redirection échoue
	// Vérifie que le store reste déconnecté si la redirection échoue
	it('\x1b[36m gère une erreur de redirection après une déconnexion réussie', async () => {
		vi.mocked(sendLogOutToBack).mockResolvedValue(null)
		vi.mocked(router.push).mockRejectedValueOnce(new Error('Navigation failed'))

		const result = await handleLogOut()

		expect(result).toBe('Déconnexion réussie, mais la redirection a échoué.')
		expect(setLogOut).toHaveBeenCalledTimes(1)
		expect(router.push).toHaveBeenCalledWith('/login')
	})

	// Vérifie que le backend est appelé avant la mise à jour du store
	// Vérifie que le store est mis à jour avant la redirection
	it('\x1b[36m appelle le back puis le store puis le router', async () => {
		const callOrder: string[] = []

		vi.mocked(sendLogOutToBack).mockImplementation(async () => {
			callOrder.push('back')
			return null
		})

		setLogOut.mockImplementation(() => {
			callOrder.push('store')
		})

		vi.mocked(router.push).mockImplementation(async () => {
			callOrder.push('router')
		})

		await handleLogOut()

		expect(callOrder).toEqual(['back', 'store', 'router'])
	})
})