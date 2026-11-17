/**
 * Tests unitaires de la validation des userName
 * Tests unitaires de la validation des adresses mail
 * Tests unitaires de la validation des password
 */

import { describe, it, expect } from 'vitest'

import { USERNAME_REGEX } from '@/services/site/regex'
import { MAIL_REGEX } from '@/services/site/regex'
import { PASSWORD_REGEX } from '@/services/site/regex'

// ----- USERNAME-----
describe('validation du userName', () => {
	// ----- Syntaxe valide -----
	// Vérifie qu'un pseudo composé de 6 à 15 caractères alphanumériques est accepté
	it('\x1b[36m accepte un pseudo composé de 6 à 15 lettres ou chiffres', () => {
		expect(USERNAME_REGEX.test('123456')).toBe(true)
		expect(USERNAME_REGEX.test('abcdefg')).toBe(true)
		expect(USERNAME_REGEX.test('ABCDEFGH')).toBe(true)
		expect(USERNAME_REGEX.test('user12345')).toBe(true)
		expect(USERNAME_REGEX.test('user123456')).toBe(true)
		expect(USERNAME_REGEX.test('USER1234567')).toBe(true)
		expect(USERNAME_REGEX.test('user12345678')).toBe(true)
		expect(USERNAME_REGEX.test('uS123456789eR')).toBe(true)
		expect(USERNAME_REGEX.test('us1234er567890')).toBe(true)
		expect(USERNAME_REGEX.test('12345678901user')).toBe(true)
	})

	// ----- Syntaxe invalide -----
	// Vérifie qu'un pseudo vide est considéré comme invalide
	it('\x1b[36m refuse un pseudo vide', () => {
		expect(USERNAME_REGEX.test('')).toBe(false)
	})

	// Vérifie qu'un pseudo trop court est considéré comme invalide
	it('\x1b[36m refuse un pseudo de moins de 6 caractères', () => {
		expect(USERNAME_REGEX.test('abcde')).toBe(false)
	})

	// Vérifie qu'un pseudo trop long est considéré comme invalide
	it('\x1b[36m refuse un pseudo de plus de 15 caractères', () => {
		expect(USERNAME_REGEX.test('abcdefghijklmnop')).toBe(false)
	})

	// Vérifie qu'un pseudo contenant des caractères spéciaux est invalide
	it('\x1b[36m refuse un pseudo contenant des caractères spéciaux', () => {
		expect(USERNAME_REGEX.test('user_12')).toBe(false)
		expect(USERNAME_REGEX.test('usér12')).toBe(false)
		expect(USERNAME_REGEX.test('user-12')).toBe(false)
		expect(USERNAME_REGEX.test('user.12')).toBe(false)
		expect(USERNAME_REGEX.test('user 12')).toBe(false)
		expect(USERNAME_REGEX.test('user&12')).toBe(false)
		expect(USERNAME_REGEX.test('user²12')).toBe(false)
		expect(USERNAME_REGEX.test(' user12')).toBe(false)
		expect(USERNAME_REGEX.test('user12 ')).toBe(false)
		expect(USERNAME_REGEX.test('user12\n')).toBe(false)
	})
})

	// ----- MAIL -----
	
describe('validation du mail', () => {
// ----- Syntaxe valide -----
    // Vérifie qu'une adresse mail classique est acceptée
    it('\x1b[36m accepte une adresse mail valide', () => {
        expect(MAIL_REGEX.test('celine@example.com')).toBe(true)
    })

    // Vérifie qu'une adresse avec un sous-domaine est acceptée
    it('\x1b[36m accepte une adresse avec un sous-domaine', () => {
        expect(MAIL_REGEX.test('celine@mail.example.com')).toBe(true)
    })

    // Vérifie que les caractères autorisés dans la partie locale sont acceptés
    it('\x1b[36m accepte les caractères spéciaux autorisés dans une adresse', () => {
        expect(MAIL_REGEX.test('celine.test+42@example.com')).toBe(true)
    })

    // Vérifie que les majuscules sont acceptées
    it('\x1b[36m accepte une adresse contenant des majuscules', () => {
        expect(MAIL_REGEX.test('Celine@Example.COM')).toBe(true)
    })

	// Vérifie que le tiret, le tiret bas, le pourcent et les chiffres sont acceptés
	it.each(['a_b@example.com', 'a-b@example.com', 'a%b@example.com', 'celine@my-site.com', 'celine0@example2.com'])('\x1b[36m accepte : %s', (mail) => {
		expect(MAIL_REGEX.test(mail)).toBe(true)
	})

// ----- Syntaxe invalide -----
    // Vérifie qu'une adresse vide est refusée
    it('\x1b[36m refuse une adresse vide', () => {
        expect(MAIL_REGEX.test('')).toBe(false)
    })

    // Vérifie qu'une adresse sans arobase est refusée
    it('\x1b[36m refuse une adresse sans arobase', () => {
        expect(MAIL_REGEX.test('celine.example.com')).toBe(false)
    })

	// Vérifie qu'une adresse sans partie avant l'arobase est refusée
	it('\x1b[36m refuse une adresse sans partie locale', () => {
		expect(MAIL_REGEX.test('@example.com')).toBe(false)
	})

    // Vérifie qu'une adresse sans nom de domaine est refusée
    it('\x1b[36m refuse une adresse sans domaine', () => {
        expect(MAIL_REGEX.test('celine@')).toBe(false)
    })

    // Vérifie qu'une adresse sans extension est refusée
    it('\x1b[36m refuse une adresse sans extension', () => {
        expect(MAIL_REGEX.test('celine@example')).toBe(false)
    })

    // Vérifie qu'une extension d'un seul caractère est refusée
    it('\x1b[36m refuse une extension trop courte', () => {
        expect(MAIL_REGEX.test('celine@example.c')).toBe(false)
    })

	// Vérifie qu'une extension contenant des chiffres est refusée
	it('\x1b[36m refuse une extension contenant des chiffres', () => {
		expect(MAIL_REGEX.test('alice@example.123')).toBe(false)
	})

    // Vérifie qu'une adresse contenant un espace est refusée
    it('\x1b[36m refuse une adresse contenant un espace', () => {
        expect(MAIL_REGEX.test('celine smith@example.com')).toBe(false)
    })

    // Vérifie qu'une adresse contenant deux arobase est refusée
    it('\x1b[36m refuse une adresse contenant plusieurs arobas', () => {
        expect(MAIL_REGEX.test('celine@@example.com')).toBe(false)
    })

	// Vérifie qu'une adresse contenant deux point de suite est refusée
    it('\x1b[36m refuse une adresse contenant 2 points de suite', () => {
        expect(MAIL_REGEX.test('celine@example..com')).toBe(false)
    })

	// Vérifie qu'une lettre accentuée est refusée
	it('\x1b[36m refuse une adresse avec un accent', () => {
		expect(MAIL_REGEX.test('élodie@example.com')).toBe(false)
	})
})

	// ----- PASSWORD -----
	
describe('validation du password', () => {
// ----- Syntaxe valide -----
	// Vérifie qu'un mot de passe complet est accepté.
	it('\x1b[36m accepte un mot de passe valide', () => {
		expect(PASSWORD_REGEX.test('Password1!')).toBe(true)
	})

	// Vérifie qu'un mot de passe trop court est refusé.
	it('\x1b[36m accepte un mot de passe de 8 caractères', () => {
		expect(PASSWORD_REGEX.test('Passwo1!')).toBe(true)
	})

	// Vérifie qu'un mot de passe trop long est refusé.
	it('\x1b[36m accepte un mot de passe de 40 caractères', () => {
		expect(PASSWORD_REGEX.test('Password1!' + 'a'.repeat(30))).toBe(true)
	})

// ----- Syntaxe invalide -----
	// Vérifie qu'un mot de passe vide est refusé.
	it('\x1b[36m refuse un mot de passe vide', () => {
		expect(PASSWORD_REGEX.test('')).toBe(false)
	})

	// Vérifie qu'un mot de passe trop court est refusé.
	it('\x1b[36m refuse un mot de passe de moins de 8 caractères', () => {
		expect(PASSWORD_REGEX.test('Passw1!')).toBe(false)
	})

	// Vérifie qu'un mot de passe trop long est refusé.
	it('\x1b[36m refuse un mot de passe de plus de 40 caractères', () => {
		expect(PASSWORD_REGEX.test('Password1!' + 'a'.repeat(31))).toBe(false)
	})

	// Vérifie l'obligation d'avoir une minuscule.
	it('\x1b[36m refuse un mot de passe sans minuscule', () => {
		expect(PASSWORD_REGEX.test('PASSWORD1!')).toBe(false)
	})

	// Vérifie l'obligation d'avoir une majuscule.
	it('\x1b[36m refuse un mot de passe sans majuscule', () => {
		expect(PASSWORD_REGEX.test('password1!')).toBe(false)
	})

	// Vérifie l'obligation d'avoir un chiffre.
	it('\x1b[36m refuse un mot de passe sans chiffre', () => {
		expect(PASSWORD_REGEX.test('Password!')).toBe(false)
	})

	// Vérifie l'obligation d'avoir un caractère spécial.
	it('\x1b[36m refuse un mot de passe sans caractère spécial', () => {
		expect(PASSWORD_REGEX.test('Password1')).toBe(false)
	})

	// Vérifie qu'un espace est refusé, au milieu comme au début ou à la fin.
	it.each(['Pass word1!', ' Password1!', 'Password1! '])('\x1b[36m refuse un mot de passe contenant un espace : "%s"', (password) => {
		expect(PASSWORD_REGEX.test(password)).toBe(false)
	})
})

