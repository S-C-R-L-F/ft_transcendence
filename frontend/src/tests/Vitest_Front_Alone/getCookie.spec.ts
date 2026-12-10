/**
 * Unit tests for getCookie().
 *
 * These tests verify that the function:
 * - returns null when no cookie exists
 * - returns null when the requested cookie is absent
 * - retrieves the correct cookie among several cookies
 * - does not confuse a cookie with another cookie with a similar name
 * - decodes URL-encoded values
 * - preserves '=' characters in the cookie value
 * - returns an empty string for a cookie with no value
 * - decodes several special characters
 * - correctly decodes a URL stored in a cookie
 *
 * Cookies are removed after each test to prevent
 * one test from affecting another test's result.
 *
 * The jsdom environment simulates the browser's document.cookie.
 */

// @target: ../services/site/getCookie.ts
// @vitest-environment jsdom

import { describe, it, expect, afterEach } from 'vitest'
import { getCookie } from '@/services/site/getCookie' // Adjust the path.

// Clear all cookies in the mock browser (jsdom): a cookie whose expiration date has passed is removed.
function clearAllCookies()
{
	for (const cookie of document.cookie.split('; '))
	{
		const name = cookie.split('=')[0]
		if (name)
			document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT`
	}
}

// After EACH test: clear cookies so tests do not affect one another.
afterEach(() =>
{
	clearAllCookies()
})

describe('getCookie', () =>
{
	// Verify that null is returned when no cookie is present.
	it('\x1b[36m renvoie null s\'il n\'y a aucun cookie', () =>
	{
		expect(getCookie('csrftoken')).toBeNull()
	})

	// Verify that null is returned if the requested cookie is absent,
	// even when other cookies exist.
	it('\x1b[36m renvoie null si le cookie demandé n\'existe pas parmi les autres', () =>
	{
		document.cookie = 'a=1'
		document.cookie = 'b=2'

		expect(getCookie('csrftoken')).toBeNull()
	})

	// Verify that the function correctly retrieves several different cookies.
	it('\x1b[36m renvoie la valeur du cookie demandé parmi plusieurs', () =>
	{
		// document.cookie = 'name=value' ADDS a cookie; it does not overwrite the others.
		document.cookie = 'a=1'
		document.cookie = 'csrftoken=xyz'
		document.cookie = 'b=2'

		expect(getCookie('csrftoken')).toBe('xyz')
		expect(getCookie('a')).toBe('1')
		expect(getCookie('b')).toBe('2')
	})

	// Verify that the beginning of a cookie name alone is not enough to match it.
	it('\x1b[36m ne confond pas deux cookies dont le nom commence pareil', () =>
	{
		document.cookie = 'csrftokenOld=old'
		// 'csrftokenOld' starts with 'csrftoken', but it is not the same cookie.
		expect(getCookie('csrftoken')).toBeNull()

		document.cookie = 'csrftoken=new'
		expect(getCookie('csrftoken')).toBe('new')
	})

	// Verify that values encoded with encodeURIComponent are decoded.
	it('\x1b[36m décode les caractères encodés (%20 devient un espace)', () =>
	{
		document.cookie = 'username=machin%20truc'

		expect(getCookie('username')).toBe('machin truc')
	})

	// Verify that equals signs in the value are preserved.
	it('\x1b[36m garde les "=" présents dans la valeur', () =>
	{
		document.cookie = 'token=abc=def'

		expect(getCookie('token')).toBe('abc=def')
	})

	// Verify that an existing cookie with an empty value is distinguished
	// from a nonexistent cookie.
	it('renvoie une chaîne vide pour un cookie sans valeur', () => {
		document.cookie = 'empty='

		expect(getCookie('empty')).toBe('')
	})

	// Verify the decoding of several encoded special characters.
	it('décode plusieurs caractères spéciaux', () => {
		document.cookie = 'data=hello%20world%21'

		expect(getCookie('data')).toBe('hello world!')
	})

	// Verify that an encoded URL is retrieved correctly.
	it('décode une URL présente dans la valeur du cookie', () => {
		document.cookie = 'redirect=https%3A%2F%2Fexample.com%2Fhome'

		expect(getCookie('redirect')).toBe('https://example.com/home')
	})
})