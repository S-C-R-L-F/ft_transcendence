/*
 * Tests prévus pour la page 404.
 *
 * Vérifications à réaliser :
 *
 * 1. Une URL inconnue affiche la page d'erreur 404.
 * 2. Le message "Cette page n'existe pas." est visible.
 * 3. L'image de la page 404 est affichée.
 * 4. Un utilisateur déconnecté est renvoyé vers /.
 * 5. Un utilisateur connecté est renvoyé vers /dashboard.
 */

import { test, expect } from '../fixtures_Log_Back';
import { type Page } from '@playwright/test'

import { handleLogin, openDropDownMenu, goToTerms } from '../helpers'

// Force l'exécution séquentielle des tests de ce fichier un par un
test.describe.configure({ mode: 'serial' });

const userMail = 'Hello66@yahoo.fr';
const userPassword = 'aaaaaaA0&';

//Test 0 : Vérifie que la page /404 n'est pas accessible avant connexion
test('test 1 : Vérifie que la page /404 est accessible avant connexion', async ({ page }) =>
{
	await page.goto('/cette-page-n-existe-pas');
	await expect(page).toHaveURL('/cette-page-n-existe-pas');
	await expect(page.locator('.not-found-content')).toBeVisible(); 
})

//Test 0 : Vérifie que la page /404 n'est pas accessible avant connexion
test('test 2 : Vérifie que la page /404 est accessible apres connexion', async ({ page }) =>
{
	await handleLogin(page, userMail, userPassword);
	await page.goto('/cette-page-n-existe-pas');
	await expect(page).toHaveURL('/cette-page-n-existe-pas');
	await expect(page.locator('.not-found-content')).toBeVisible(); 
})
