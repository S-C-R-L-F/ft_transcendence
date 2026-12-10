/**
 * Unit tests for extractBackendMessage()
 * Retrieve the backend error message and display it to the user.
 *
 * These tests verify that the function:
 * - returns null when the received data is not an object
 * - reads error messages associated with fields
 * - groups messages from multiple fields
 * - groups multiple messages from the same field
 * - converts non-text values to strings
 * - reads general errors in the detail property
 * - ignores values that are neither arrays nor strings
 * - returns null when no message is available
 * - supports errors grouped under the errors property
 * - gives priority to errors when that property is present
 * - uses the main object when errors is null or unusable
 * * - returns null when errors is empty
 * - ignores empty arrays
 * - groups multiple fields present under errors
 * - converts every array element to text
 * - uses detail when errors is unusable
 * - handles an empty message
 *
 * The data is created directly in the tests.
 * No network calls or mocks are needed.
 */

// @target: src/services/site/extractBackendMessage.ts

import { describe, it, expect } from 'vitest'
import { extractBackendMessage } from '@/services/site/extractBackendMessage'

// Simple function (no fetch or store): no mocks; call it directly with fabricated data.
describe('extractBackendMessage', () => {
	// ----- Non-object data -----
	// it.each runs the same test for every value in the array; %j displays the value in the test name.
	// Verify that values that are not objects are rejected.
	it.each([null, undefined, 'texte', 42, true])('\x1b[36m renvoie null si la donnée n\'est pas un objet : %j', (data) => {
		expect(extractBackendMessage(data)).toBeNull()
	})

	// ----- Direct DRF format: { field: [messages] } -----
	// Verify that a message associated with a single field is read.
	it('\x1b[36m renvoie le message d\'un champ', () => {
		expect(extractBackendMessage({ username: ['Pseudo déjà utilisé.'] })).toBe('Pseudo déjà utilisé.')
	})

	// Verify that messages from multiple fields are grouped with a space.
	it('\x1b[36m regroupe les messages de plusieurs champs avec un espace', () => {
		const data = { email: ['Email déjà utilisé.'], username: ['Pseudo déjà utilisé.'] }

		expect(extractBackendMessage(data)).toBe('Email déjà utilisé. Pseudo déjà utilisé.')
	})

	// Verify that multiple messages associated with the same field are grouped.
	it('\x1b[36m regroupe plusieurs messages d\'un même champ', () => {
		expect(extractBackendMessage({ password: ['Trop court.', 'Trop commun.'] })).toBe('Trop court. Trop commun.')
	})

	// Verify that numeric values in an array are converted to text.
	it('\x1b[36m convertit en texte les éléments non texte d\'un tableau', () => {
		expect(extractBackendMessage({ code: [1, 2] })).toBe('1 2')
	})

	// Verify that empty arrays produce no message.
	it('\x1b[36m ignore les tableaux vides', () => {
		expect(extractBackendMessage({ username: [], password: [], })).toBeNull()
	})


	// ----- General errors: { detail: 'text' } (401, 403, 404, 405, 429...) -----
	// Verify that a general message in detail is read.
	it('\x1b[36m renvoie le message texte seul (detail)', () => {
		expect(extractBackendMessage({ detail: 'Not found.' })).toBe('Not found.')
	})

	// ----- Ignored values -----
	// Verify that only strings and values contained in arrays are kept.
	it('\x1b[36m ignore les valeurs qui ne sont ni un tableau ni un texte', () => {
		const data = { detail: 'Not found.', code: 404, extra: { x: 1 }, vide: null }

		expect(extractBackendMessage(data)).toBe('Not found.')
	})

	// Verify that null is returned when no message is found.
	it('\x1b[36m renvoie null si l\'objet est vide ou ne contient aucun message', () => {
		expect(extractBackendMessage({})).toBeNull()
		expect(extractBackendMessage({ code: 404, extra: { x: 1 } })).toBeNull()
	})

	// Verify that an array containing mixed types is converted correctly.
	it('\x1b[36m convertit tous les éléments d’un tableau en texte', () => {
		expect(extractBackendMessage({ code: [400, false, null], })).toBe('400 false null')
	})

	// Verify that an empty message is kept as a valid string.
	it('\x1b[36m renvoie une chaîne vide lorsqu’un message vide est fourni', () => {
		expect(extractBackendMessage({ detail: '', })).toBe('')
	})

	// ----- Format with the errors key -----
	// Verify that errors in the errors property are read.
	it('\x1b[36m lit les messages placés sous la clé errors', () => {
		expect(extractBackendMessage({ errors: { username: ['Pseudo déjà utilisé.'] } })).toBe('Pseudo déjà utilisé.')
	})

	// Verify that errors takes priority over other properties.
	it('\x1b[36m la clé errors est prioritaire sur le reste de l\'objet', () => {
		const data = { detail: 'Ignoré.', errors: { username: ['Pseudo déjà utilisé.'] } }
		expect(extractBackendMessage(data)).toBe('Pseudo déjà utilisé.')
	})
	
	// Verify that multiple fields under errors are grouped.
	it('\x1b[36m regroupe les messages de plusieurs champs sous errors', () => {
		const data = { errors: { username: ['Pseudo invalide.'], password: ['Mot de passe trop court.'], }, }
			expect(extractBackendMessage(data)).toBe('Pseudo invalide. Mot de passe trop court.')
	})

	// Verify that the main object is used when errors is null.
	it('\x1b[36m utilise l\'objet entier si errors est null', () => {
		expect(extractBackendMessage({ errors: null, detail: 'Not found.' })).toBe('Not found.')
	})

	// Verify that null is returned when errors is empty.
	it('\x1b[36m renvoie null si errors est vide', () => {
		expect(extractBackendMessage({ errors: {} })).toBeNull()
	})

	// Verify that when errors is text (not an object), the entire object is used and both texts are kept.
	it('\x1b[36m garde le texte de errors et celui de detail quand errors n’est pas un objet', () => {
		expect(extractBackendMessage({ errors: 'format invalide', detail: 'Erreur générale.', })).toBe('format invalide Erreur générale.')
	})
})