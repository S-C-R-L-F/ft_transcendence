/**
 * Tests unitaires de getCookie().
 *
 * Ces tests vérifient que la fonction 
 * - renvoie null lorsqu'aucun cookie n'existe 
 * - renvoie null lorsque le cookie recherché est absent 
 * - récupère le bon cookie parmi plusieurs cookies 
 * - ne confond pas un cookie avec un autre nom similaire 
 * - décode les valeurs encodées dans l'URL 
 * - conserve les caractères '=' présents dans la valeur du cookie
 * - renvoie une chaîne vide pour un cookie sans valeur 
 * - décode plusieurs caractères spéciaux 
 * - décode correctement une URL stockée dans un cookie
 *
 * Les cookies sont supprimés après chaque test afin d'éviter
 * qu'un test influence le résultat d'un autre test
 *
 * L'environnement jsdom simule le document.cookie du navigateur
 */

// @cible: src/services/site/getCookie.ts
// @vitest-environment jsdom

import { describe, it, expect, afterEach } from 'vitest'
import { getCookie } from '@/services/site/getCookie' // adaptez le chemin

// Efface tous les cookies du faux navigateur (jsdom) : un cookie dont la date d'expiration est passée est supprimé
function clearAllCookies()
{
	for (const cookie of document.cookie.split('; '))
	{
		const name = cookie.split('=')[0]
		if (name)
			document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT`
	}
}

// Après CHAQUE test : on efface les cookies pour que les tests ne se contaminent pas
afterEach(() =>
{
	clearAllCookies()
})

describe('getCookie', () =>
{
	// Vérifie que null est renvoyé lorsqu'aucun cookie n'est présent
	it('\x1b[36m renvoie null s\'il n\'y a aucun cookie', () =>
	{
		expect(getCookie('csrftoken')).toBeNull()
	})

	// Vérifie que null est renvoyé si le cookie recherché est absent,
	// même lorsque d'autres cookies existent
	it('\x1b[36m renvoie null si le cookie demandé n\'existe pas parmi les autres', () =>
	{
		document.cookie = 'a=1'
		document.cookie = 'b=2'

		expect(getCookie('csrftoken')).toBeNull()
	})

	// Vérifie que la fonction récupère correctement plusieurs cookies différents
	it('\x1b[36m renvoie la valeur du cookie demandé parmi plusieurs', () =>
	{
		// document.cookie = 'nom=valeur' AJOUTE un cookie, il n'écrase pas les autres
		document.cookie = 'a=1'
		document.cookie = 'csrftoken=xyz'
		document.cookie = 'b=2'

		expect(getCookie('csrftoken')).toBe('xyz')
		expect(getCookie('a')).toBe('1')
		expect(getCookie('b')).toBe('2')
	})

	// Vérifie que le début du nom d'un cookie ne suffit pas à créer une correspondance
	it('\x1b[36m ne confond pas deux cookies dont le nom commence pareil', () =>
	{
		document.cookie = 'csrftokenOld=old'
		// 'csrftokenOld' commence par 'csrftoken' mais ce n'est pas le même cookie
		expect(getCookie('csrftoken')).toBeNull()

		document.cookie = 'csrftoken=new'
		expect(getCookie('csrftoken')).toBe('new')
	})

	// Vérifie que les valeurs encodées avec encodeURIComponent sont décodées
	it('\x1b[36m décode les caractères encodés (%20 devient un espace)', () =>
	{
		document.cookie = 'username=machin%20truc'

		expect(getCookie('username')).toBe('machin truc')
	})

	// Vérifie que les signes égal présents dans la valeur sont conservés
	it('\x1b[36m garde les "=" présents dans la valeur', () =>
	{
		document.cookie = 'token=abc=def'

		expect(getCookie('token')).toBe('abc=def')
	})

	// Vérifie qu'un cookie existant avec une valeur vide est distingué
	// d'un cookie inexistant.
	it('renvoie une chaîne vide pour un cookie sans valeur', () => {
		document.cookie = 'empty='

		expect(getCookie('empty')).toBe('')
	})

	// Vérifie le décodage de plusieurs caractères spéciaux encodés
	it('décode plusieurs caractères spéciaux', () => {
		document.cookie = 'data=hello%20world%21'

		expect(getCookie('data')).toBe('hello world!')
	})

	// Vérifie qu'une URL encodée est correctement récupérée
	it('décode une URL présente dans la valeur du cookie', () => {
		document.cookie = 'redirect=https%3A%2F%2Fexample.com%2Fhome'

		expect(getCookie('redirect')).toBe('https://example.com/home')
	})
})