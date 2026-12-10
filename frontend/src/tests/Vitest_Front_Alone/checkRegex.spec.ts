/**
 * Unit tests for userName validation
 * Unit tests for email address validation
 * Unit tests for password validation
 */

import { describe, it, expect } from 'vitest'

import { USERNAME_REGEX } from '@/services/site/regex'
import { MAIL_REGEX } from '@/services/site/regex'
import { PASSWORD_REGEX } from '@/services/site/regex'

// ----- USERNAME -----
describe('validation du userName', () => {
	// ----- Valid syntax -----
	// Verify that a username with 6 to 15 alphanumeric characters is accepted.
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

	// ----- Invalid syntax -----
	// Verify that an empty username is considered invalid.
	it('\x1b[36m refuse un pseudo vide', () => {
		expect(USERNAME_REGEX.test('')).toBe(false)
	})

	// Verify that a username that is too short is considered invalid.
	it('\x1b[36m refuse un pseudo de moins de 6 caractères', () => {
		expect(USERNAME_REGEX.test('abcde')).toBe(false)
	})

	// Verify that a username that is too long is considered invalid.
	it('\x1b[36m refuse un pseudo de plus de 15 caractères', () => {
		expect(USERNAME_REGEX.test('abcdefghijklmnop')).toBe(false)
	})

	// Verify that a username containing special characters is invalid.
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

	// ----- EMAIL -----
	
describe('validation du mail', () => {
// ----- Valid syntax -----
    // Verify that a standard email address is accepted.
    it('\x1b[36m accepte une adresse mail valide', () => {
        expect(MAIL_REGEX.test('celine@example.com')).toBe(true)
    })

    // Verify that an address with a subdomain is accepted.
    it('\x1b[36m accepte une adresse avec un sous-domaine', () => {
        expect(MAIL_REGEX.test('celine@mail.example.com')).toBe(true)
    })

    // Verify that allowed characters in the local part are accepted.
    it('\x1b[36m accepte les caractères spéciaux autorisés dans une adresse', () => {
        expect(MAIL_REGEX.test('celine.test+42@example.com')).toBe(true)
    })

    // Verify that uppercase letters are accepted.
    it('\x1b[36m accepte une adresse contenant des majuscules', () => {
        expect(MAIL_REGEX.test('Celine@Example.COM')).toBe(true)
    })

	// Verify that hyphens, underscores, percent signs, and digits are accepted.
	it.each(['a_b@example.com', 'a-b@example.com', 'a%b@example.com', 'celine@my-site.com', 'celine0@example2.com'])('\x1b[36m accepte : %s', (mail) => {
		expect(MAIL_REGEX.test(mail)).toBe(true)
	})

// ----- Invalid syntax -----
    // Verify that an empty address is rejected.
    it('\x1b[36m refuse une adresse vide', () => {
        expect(MAIL_REGEX.test('')).toBe(false)
    })

    // Verify that an address without an at sign is rejected.
    it('\x1b[36m refuse une adresse sans arobase', () => {
        expect(MAIL_REGEX.test('celine.example.com')).toBe(false)
    })

	// Verify that an address without a part before the at sign is rejected.
	it('\x1b[36m refuse une adresse sans partie locale', () => {
		expect(MAIL_REGEX.test('@example.com')).toBe(false)
	})

    // Verify that an address without a domain name is rejected.
    it('\x1b[36m refuse une adresse sans domaine', () => {
        expect(MAIL_REGEX.test('celine@')).toBe(false)
    })

    // Verify that an address without an extension is rejected.
    it('\x1b[36m refuse une adresse sans extension', () => {
        expect(MAIL_REGEX.test('celine@example')).toBe(false)
    })

    // Verify that a one-character extension is rejected.
    it('\x1b[36m refuse une extension trop courte', () => {
        expect(MAIL_REGEX.test('celine@example.c')).toBe(false)
    })

	// Verify that an extension containing digits is rejected.
	it('\x1b[36m refuse une extension contenant des chiffres', () => {
		expect(MAIL_REGEX.test('alice@example.123')).toBe(false)
	})

    // Verify that an address containing a space is rejected.
    it('\x1b[36m refuse une adresse contenant un espace', () => {
        expect(MAIL_REGEX.test('celine smith@example.com')).toBe(false)
    })

    // Verify that an address containing two at signs is rejected.
    it('\x1b[36m refuse une adresse contenant plusieurs arobas', () => {
        expect(MAIL_REGEX.test('celine@@example.com')).toBe(false)
    })

	// Verify that an address containing two consecutive periods is rejected.
    it('\x1b[36m refuse une adresse contenant 2 points de suite', () => {
        expect(MAIL_REGEX.test('celine@example..com')).toBe(false)
    })

	// Verify that an accented letter is rejected.
	it('\x1b[36m refuse une adresse avec un accent', () => {
		expect(MAIL_REGEX.test('élodie@example.com')).toBe(false)
	})
})

	// ----- PASSWORD -----
	
describe('validation du password', () => {
// ----- Valid syntax -----
	// Verify that a complete password is accepted.
	it('\x1b[36m accepte un mot de passe valide', () => {
		expect(PASSWORD_REGEX.test('Password1!')).toBe(true)
	})

	// Verify that a password that is too short is rejected.
	it('\x1b[36m accepte un mot de passe de 8 caractères', () => {
		expect(PASSWORD_REGEX.test('Passwo1!')).toBe(true)
	})

	// Verify that a password that is too long is rejected.
	it('\x1b[36m accepte un mot de passe de 40 caractères', () => {
		expect(PASSWORD_REGEX.test('Password1!' + 'a'.repeat(30))).toBe(true)
	})

// ----- Invalid syntax -----
	// Verify that an empty password is rejected.
	it('\x1b[36m refuse un mot de passe vide', () => {
		expect(PASSWORD_REGEX.test('')).toBe(false)
	})

	// Verify that a password that is too short is rejected.
	it('\x1b[36m refuse un mot de passe de moins de 8 caractères', () => {
		expect(PASSWORD_REGEX.test('Passw1!')).toBe(false)
	})

	// Verify that a password that is too long is rejected.
	it('\x1b[36m refuse un mot de passe de plus de 40 caractères', () => {
		expect(PASSWORD_REGEX.test('Password1!' + 'a'.repeat(31))).toBe(false)
	})

	// Verify that a lowercase letter is required.
	it('\x1b[36m refuse un mot de passe sans minuscule', () => {
		expect(PASSWORD_REGEX.test('PASSWORD1!')).toBe(false)
	})

	// Verify that an uppercase letter is required.
	it('\x1b[36m refuse un mot de passe sans majuscule', () => {
		expect(PASSWORD_REGEX.test('password1!')).toBe(false)
	})

	// Verify that a digit is required.
	it('\x1b[36m refuse un mot de passe sans chiffre', () => {
		expect(PASSWORD_REGEX.test('Password!')).toBe(false)
	})

	// Verify that a special character is required.
	it('\x1b[36m refuse un mot de passe sans caractère spécial', () => {
		expect(PASSWORD_REGEX.test('Password1')).toBe(false)
	})

	// Verify that a space is rejected, whether in the middle or at the beginning or end.
	it.each(['Pass word1!', ' Password1!', 'Password1! '])('\x1b[36m refuse un mot de passe contenant un espace : "%s"', (password) => {
		expect(PASSWORD_REGEX.test(password)).toBe(false)
	})
})

