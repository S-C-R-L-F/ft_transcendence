/**
 * Tests unitaires de extractBackendMessage()
 * récupérer le message d'erreur du backend et l'afficher à l'utilisateur
 *
 * Ces tests vérifient que la fonction :
 * - renvoie null lorsque la donnée reçue n'est pas un objet 
 * - lit les messages d'erreur associés aux champs 
 * - regroupe les messages de plusieurs champs
 * - regroupe plusieurs messages d'un même champ
 * - convertit les valeurs non textuelles en chaînes
 * - lit les erreurs générales présentes dans la propriété detail
 * - ignore les valeurs qui ne sont ni des tableaux ni des chaînes
 * - renvoie null lorsqu'aucun message n'est disponible
 * - prend en charge les erreurs regroupées sous la propriété errors
 * - donne la priorité à errors lorsque cette propriété est présente
 * - utilise l'objet principal lorsque errors vaut null ou n'est pas exploitable
 * * - renvoie null lorsque errors est vide
 * - ignore les tableaux vide
 * - regroupe plusieurs champ présents sous errors
 * - convertit tous les éléments d'un tableau en txte
 * - utilise detail lorsque errors n'est pas exploitale
 * - gère un message vide
 *
 * Les données utilisées sont fabriquées directement dans les tests
 * Aucun appel réseau ni mock n'est nécessaire
 */

// @cible: src/services/site/extractBackendMessage.ts

import { describe, it, expect } from 'vitest'
import { extractBackendMessage } from '@/services/site/extractBackendMessage'

// Fonction simple (ni fetch, ni store) : aucun mock, on l'appelle directement avec des données fabriquées
describe('extractBackendMessage', () => {
	// ----- données qui ne sont pas un objet -----
	// it.each lance le même test pour chaque valeur du tableau ; %j affiche la valeur dans le nom du test

	// Vérifie que les valeurs qui ne sont pas des objets sont rejetées
	it.each([null, undefined, 'texte', 42, true])('\x1b[36m renvoie null si la donnée n\'est pas un objet : %j', (data) => {
		expect(extractBackendMessage(data)).toBeNull()
	})

	// ----- format DRF direct : { champ: [messages] } -----
	// Vérifie la lecture d'un message associé à un seul champ
	it('\x1b[36m renvoie le message d\'un champ', () => {
		expect(extractBackendMessage({ username: ['Pseudo déjà utilisé.'] })).toBe('Pseudo déjà utilisé.')
	})

	// Vérifie que les messages de plusieurs champs sont regroupés avec un espace
	it('\x1b[36m regroupe les messages de plusieurs champs avec un espace', () => {
		const data = { email: ['Email déjà utilisé.'], username: ['Pseudo déjà utilisé.'] }

		expect(extractBackendMessage(data)).toBe('Email déjà utilisé. Pseudo déjà utilisé.')
	})

	// Vérifie que plusieurs messages associés au même champ sont regroupés
	it('\x1b[36m regroupe plusieurs messages d\'un même champ', () => {
		expect(extractBackendMessage({ password: ['Trop court.', 'Trop commun.'] })).toBe('Trop court. Trop commun.')
	})

	// Vérifie que les valeurs numériques d'un tableau sont converties en texte
	it('\x1b[36m convertit en texte les éléments non texte d\'un tableau', () => {
		expect(extractBackendMessage({ code: [1, 2] })).toBe('1 2')
	})

	// Vérifie que les tableaux vides ne produisent aucun message.
	it('\x1b[36m ignore les tableaux vides', () => {
		expect(extractBackendMessage({ username: [], password: [], })).toBeNull()
	})


	// ----- erreurs générales : { detail: 'texte' } (401, 403, 404, 405, 429...) -----
	// Vérifie la lecture d'un message général présent dans detail
	it('\x1b[36m renvoie le message texte seul (detail)', () => {
		expect(extractBackendMessage({ detail: 'Not found.' })).toBe('Not found.')
	})

	// ----- valeurs ignorées -----
	// Vérifie que seules les chaînes et les valeurs contenues dans des tableaux sont conservées
	it('\x1b[36m ignore les valeurs qui ne sont ni un tableau ni un texte', () => {
		const data = { detail: 'Not found.', code: 404, extra: { x: 1 }, vide: null }

		expect(extractBackendMessage(data)).toBe('Not found.')
	})

	// Vérifie que null est renvoyé lorsqu'aucun message n'est trouvé
	it('\x1b[36m renvoie null si l\'objet est vide ou ne contient aucun message', () => {
		expect(extractBackendMessage({})).toBeNull()
		expect(extractBackendMessage({ code: 404, extra: { x: 1 } })).toBeNull()
	})

	// Vérifie qu'un tableau mélangeant plusieurs types est correctement converti.
	it('\x1b[36m convertit tous les éléments d’un tableau en texte', () => {
		expect(extractBackendMessage({ code: [400, false, null], })).toBe('400 false null')
	})

	// Vérifie qu'un message vide est conservé comme une chaîne valide.
	it('\x1b[36m renvoie une chaîne vide lorsqu’un message vide est fourni', () => {
		expect(extractBackendMessage({ detail: '', })).toBe('')
	})

	// ----- format avec la clé errors -----
	// Vérifie la lecture des erreurs placées dans la propriété errors
	it('\x1b[36m lit les messages placés sous la clé errors', () => {
		expect(extractBackendMessage({ errors: { username: ['Pseudo déjà utilisé.'] } })).toBe('Pseudo déjà utilisé.')
	})

	// Vérifie que errors est prioritaire sur les autres propriétés
	it('\x1b[36m la clé errors est prioritaire sur le reste de l\'objet', () => {
		const data = { detail: 'Ignoré.', errors: { username: ['Pseudo déjà utilisé.'] } }
		expect(extractBackendMessage(data)).toBe('Pseudo déjà utilisé.')
	})
	
	// Vérifie que plusieurs champs présents sous errors sont regroupés.
	it('\x1b[36m regroupe les messages de plusieurs champs sous errors', () => {
		const data = { errors: { username: ['Pseudo invalide.'], password: ['Mot de passe trop court.'], }, }
			expect(extractBackendMessage(data)).toBe('Pseudo invalide. Mot de passe trop court.')
	})

	// Vérifie que l'objet principal est utilisé lorsque errors vaut null
	it('\x1b[36m utilise l\'objet entier si errors est null', () => {
		expect(extractBackendMessage({ errors: null, detail: 'Not found.' })).toBe('Not found.')
	})

	// Vérifie que null est renvoyé lorsque errors est vide
	it('\x1b[36m renvoie null si errors est vide', () => {
		expect(extractBackendMessage({ errors: {} })).toBeNull()
	})

	// Vérifie que si errors est un texte (et non un objet), on utilise l'objet entier : les deux textes sont gardés
	it('\x1b[36m garde le texte de errors et celui de detail quand errors n’est pas un objet', () => {
		expect(extractBackendMessage({ errors: 'format invalide', detail: 'Erreur générale.', })).toBe('format invalide Erreur générale.')
	})
})