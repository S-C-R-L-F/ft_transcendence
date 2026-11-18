import { test, expect } from './fixtures_Log_Back';
import { goToLogin, goToLocalhost, goToDashboard, goToRegister, goToTerms, goToProfil, goToPrivacy, goToAbout, goToTictactoe, goToTchat} from './helpers'


// Force l'exécution séquentielle des tests de ce fichier un par un
test.describe.configure({ mode: 'serial' });


// const userName = 'hello66';
const email = 'Hello66@yahoo.fr';
const password = 'aaaaaaA0&';

// const badUsername = `hello`;
const badEmail = `xdvnxbj@hello.fr`;
const badPassword = 'aaaaaA0&';

// const usernameInexistant = `000hello`;
const emailInexistant = `000Hello@yahoo.fr`;
const passwordInexistant = `&0Aaaaaaa`;

const userMail = 'Hello66@yahoo.fr';
const userPassword = 'aaaaaaA0&';

const badMails= [
	'@yahoo.fr',
	'Hello66@',
	'Hello66@yahoo.f',
	'Hello66@.fr',
	'Hello 66@yahoo.fr',
	'Hello66@ya hoo.fr',
	'Hel@lo66@yahoo.fr',
	'Hello!66@yahoo.fr',
	'Hello66@yah!oo.fr',
	'Hello66@yahoo.f!',
	'',
  ];

const badPasswords = [
	'abc',            // trop court
	'ABCDEFGHIJKLMNOPQRSTUVWXYZABCDEFGHIJKLm0@', // trop long
	'abcdefgh1!',     // pas de majuscule
	'ABCDEFGH1!',     // pas de minuscule
	'Abcdefgh!',      // pas de chiffre
	'Abcdefgh1',      // pas de caractère spécial
	'aaaaaaaa',       // juste des lettres minuscules
	'AAAAAAAA',       // juste des lettres majuscules
	'0123456789',     // juste des chiffres
	'ˇ~#{[|`^]}',     // juste des caractères spéciaux
	'',
  ];

  test('Test 7 log avec email inconnu', async ({ page }) => {
	console.log('\x1b[36m Test 7 log avec email inconnu')
	await goToLogin(page);
	const emailInput = page.locator('#userMail');
	const passwordInput = page.locator('#userPassword');
	const submitButton2 = page.locator('#submitBtn');
  
	// message pour input username KO
	await emailInput.fill(badEmail);
	await passwordInput.fill(password);

	await submitButton2.click();

  //Verifie message du backend pour email inconnu
	const errorElement = page.locator('.alert.alert-danger');
	await errorElement.waitFor({ state: 'visible' });
	await expect(errorElement).toBeVisible();
	const errorMessage = await errorElement.textContent();
  
	await expect(page.getByText("Email ou mot de passe incorrect.")).toBeVisible();
	console.log('\x1b[33m Message du back récupéré :\x1b[0m', errorMessage?.trim());
  });
  test('Test 8 log avec mauvais mot de passe', async ({ page }) => {
	console.log('\x1b[36m Test 8 log avec mauvais mot de passe')
	await goToLogin(page);
  
	const emailInput = page.locator('#userMail');
	const passwordInput = page.locator('#userPassword');
	const submitButton2 = page.locator('#submitBtn');
  
	// message pour input username KO
	await emailInput.fill(email);
	await passwordInput.fill(badPassword);
	await submitButton2.click();
  
  //Verifie message du backend pour email inconnu
	const errorElement = page.locator('.alert.alert-danger');
	await errorElement.waitFor({ state: 'visible' });
	await expect(errorElement).toBeVisible();
	const errorMessage = await errorElement.textContent();
  
	console.log('\x1b[33m Message du back récupéré :\x1b[0m', errorMessage?.trim());
	
  });



