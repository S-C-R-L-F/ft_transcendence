/*
 * Tests directs de l'API backend avec l'API request de Playwright.
 *
 * Ces tests n'utilisent pas l'interface graphique.
 *
 * 1. Connexion :
 *    - teste 13 combinaisons d'emails et de mots de passe invalides ;
 *    - vérifie que le backend renvoie un statut HTTP 4xx.
 *
 * 2. Inscription :
 *    - teste les champs invalides ;
 *    - teste les champs vides ;
 *    - teste les doublons username/email ;
 *    - teste plusieurs erreurs simultanées ;
 *    - vérifie que le backend renvoie un statut HTTP 4xx.
 * 
 *  pseudo valide a avoir : hello
 *  Mail valide a avoir :   hello@yahoo.fr
 *  mot de passe valide :   aaaaaaA0&
 */

// fixture { request } == objet natif de Playwright pour faire des requêtes HTTP pures (sans lancer de navigateur).

import { test, expect } from './fixtures_Log_Back';
import { type APIRequestContext } from '@playwright/test';

const id = Date.now();
const freshName = `${id}`;           // pseudo neuf (13 chiffres)
const freshMail = `${id}@hello.fr`;  // email neuf

/* username et userMail existant */ 
const userName = 'hello66';
const userMail = 'Hello66@yahoo.fr';
const otherUserName = 'hello';
const otherMail = 'hello@yahoo.fr';
const userPassword = 'aaaaaaA0&';

const newUserName = 'hello00';
const newUserMail = 'hello00@hello.fr';

// Récupére le jeton de sécurité CSRF indispensable pour que le backend Django accepte la requête POST.
async function getCsrfToken(request: APIRequestContext) {
  await request.get('/api/csrf/');
  const { cookies } = await request.storageState();
  return cookies.find(cookie => cookie.name === 'csrftoken')?.value ?? '';
}

// Tableau de cas d'erreur pour tester les différentes réponses du backend lors d'une tentative de connexion.
//   const { cookies } = await request.storageState();
//   return cookies.find(cookie => cookie.name === 'csrftoken')?.value ?? '';
// }

// Tableau de cas d'erreur pour tester les différentes réponses du backend lors d'une tentative de connexion.
const badLogins = [
  { label: '1 -> mail syntaxe invalide', mail: 'hello000@hello.f', password: userPassword },
  { label: '2 -> mail syntaxe invalide', mail: 'hello000hello.fr', password: userPassword },
  { label: '3 -> mail syntaxe invalide', mail: '@hello.f', password: userPassword },
  { label: '4 -> mail syntaxe invalide', mail: 'hello 000@hello.fr', password: userPassword },
  { label: '5 -> mail syntaxe invalide', mail: 'hello000@he llo.fr', password: userPassword },

  { label: '6 -> mot de passe syntaxe invalide', mail: userMail, password: 'Motdepasse1' },
  { label: '7 -> mot de passe syntaxe invalide', mail: userMail, password: 'Motdepasse&' },
  { label: '8 -> mot de passe syntaxe invalide', mail: userMail, password: 'motdepasse1&' },
  { label: '9 -> mot de passe syntaxe invalide', mail: userMail, password: 'MOTDEPASSE1&' },
  { label: '10 -> mot de passe trop court(7)', mail: userMail, password: 'hdujZ7#' },
  { label: '11 -> mot de passe trop long(41)', mail: userMail, password: 'ABCDEFGHIJKLMNOPQRSTUVWXYZABCDEFGHIJKLm0@' },
  
  { label: '12 -> mail vide', mail: '', password: 'Motdepasse1&' },
  { label: '13 -> mdp vides', mail: userMail, password: '' },
  { label: '14 -> mail & mdp vides', mail: '', password: '' },

  { label: '15 -> userMail inexistant', mail: 'zztop@yahoo.fr', password: userPassword },
  { label: '16 -> mauvais mot de passe', mail: userName, password: 'ZZtop00&' },

];

for (const badLogin of badLogins) {
  test(`back direct : refuse Log ${badLogin.label}`, async ({ request }) => {
	console.log(`\x1b[36m \nTest Connexion : ${badLogin.label}`);
  console.log(`userMail : ${badLogin.mail}, userPassword : ${badLogin.password}`);
    const csrfToken = await getCsrfToken(request);
	// Appel POST direct à l'API
    const response = await request.post('/api/login/', {
      headers: {
        'X-CSRFToken': csrfToken,
        Referer: 'https://localhost:8443/',
      },
      data: { 
		email: badLogin.mail,
		password: badLogin.password },
    });

	const status = response.status();
	const body = await response.json();

	console.log('\x1b[36m Statut HTTP :', status);
	console.log('\x1b[36m Message Django :', body);
    console.log('\x1b[36m \n');

    // Le back refuse avec un 202 et success: false (pas de statut d'erreur dans la console)
	expect(status, `statut inattendu : ${badLogin.label}`).toBe(202);
	expect(body.success, `connexion acceptée à tort : ${badLogin.label}`).toBe(false);

	// // Verifie que le serveur renvoie bien un code d'erreur HTTP 4xx pour les tentatives de connexion incorrectes.
  //   // expect(response.status()).toBeGreaterThanOrEqual(400);
  //   // expect(response.status()).toBeLessThan(500);
  //   expect(response.status()).toBeLessThan(400);
  });
}

// Tableau de cas d'erreur pour tester les différentes réponses du backend lors d'une tentative de connexion.
const badRegistrations = [
  // erreur d'input pour le formulaire d'inscription
  { label: '1 -> userName invalide', userName: '000He llo', mail: newUserMail, password: 'Motdepasse1!', passwordConfirmation: 'Motdepasse1!' },
  { label: '2 -> userName trop court', userName: 'H', mail: newUserMail, password: 'Motdepasse1!', passwordConfirmation: 'Motdepasse1!' },
  { label: '3 -> userName trop long', userName: 'Hello01234567890', mail: newUserMail, password: 'Motdepasse1!', passwordConfirmation: 'Motdepasse1!' },

  { label: '4 -> email invalide @', userName: newUserName, mail: 'hAllo000.hello.fr', password: 'Motdepasse1!', passwordConfirmation: 'Motdepasse1!' },
  { label: '5 -> email invalide', userName: newUserName, mail: 'hAllo000@hello.f', password: 'Motdepasse1!', passwordConfirmation: 'Motdepasse1!' },
  { label: '5 -> email invalide2', userName: newUserName, mail: '@hello.f', password: 'Motdepasse1!', passwordConfirmation: 'Motdepasse1!' },

  { label: '6 -> mot de passe invalide', userName: newUserName, mail: newUserMail, password: 'jehudkjf', passwordConfirmation: 'jehudkjf' },
  { label: '7 -> mot de passe trop court', userName: newUserName, mail: newUserMail, password: 'Motdp1!', passwordConfirmation: 'Motdp1!' },
  { label: '8 -> mot de passe trop long', userName: newUserName, mail: newUserMail, password: 'MotdepasseMotdepasseMotdepasseMotdepass1!aa', passwordConfirmation: 'MotdepasseMotdepasseMotdepasseMotdepass1!aa' },
  { label: '9 -> mot de passe different', userName: newUserName, mail: newUserMail, password: 'Motdepasse1!', passwordConfirmation: 'Motdepasse2!' },

  { label: '10 -> userName vides', userName: '', mail: newUserMail, password: 'Motdepasse1&', passwordConfirmation: 'Motdepasse1&' },
  { label: '11 -> email vides', userName: newUserName, mail: '', password: 'Motdepasse1&', passwordConfirmation: 'Motdepasse1&' },
  { label: '12 -> mot de passe 1 vides', userName: newUserName, mail: newUserMail, password: '', passwordConfirmation: 'Motdepasse1&' },
  { label: '13 -> mot de passe 2 vides', userName: newUserName, mail: newUserMail , password: 'Motdepasse1&', passwordConfirmation: '' },

  // input déjà utilisé par un autre utilisateur pour le formulaire d'inscription
  { label: '14 -> userName déjà utilisé', userName: userName , mail: newUserMail, password: 'Motdepasse1!', passwordConfirmation: 'Motdepasse1!' },
  { label: '15 -> email déjà utilisé', userName: newUserName, mail: userMail, password: 'Motdepasse1!', passwordConfirmation: 'Motdepasse1!' },

  { label: '16 -> plusieurs erreurs userName/email', userName: 'hello000&', mail: 'hAllo 000@hello.fr', password: 'Motdepasse1!', passwordConfirmation: 'Motdepasse1!' },
  { label: '17 -> plusieurs erreurs userName/password', userName: 'hello000&', mail: newUserMail, password: 'Motdepasse1', passwordConfirmation: 'Motdepasse1!' },
  { label: '18 -> plusieurs erreurs userName/password_conf', userName: 'hello000&', mail: newUserMail, password: 'Motdepasse1!', passwordConfirmation: 'Motdepasse!' },
  { label: '19 -> plusieurs erreurs email/password', userName: newUserName, mail: 'hAllo 000@hello.fr', password: 'Motdepasse!', passwordConfirmation: 'Motdepasse1!' },
  { label: '20 -> plusieurs erreurs email/password_conf', userName: newUserName, mail: 'hAllo 000@hello.fr', password: 'Motdepasse1!', passwordConfirmation: 'otdepasse1!' },
  { label: '21 -> plusieurs erreurs password/password_conf', userName: newUserName, mail: newUserMail, password: 'Motdepasse', passwordConfirmation: 'Motdepasse' },
  
  { label: '22 -> plusieurs erreurs userName/email/password', userName: 'hello000&', mail: 'hAllo 000@hello.fr', password: 'Mot0&', passwordConfirmation: 'Motdepasse1!' },
  { label: '23 -> plusieurs erreurs userName/email/password_conf', userName: 'hello000&', mail: 'hAllo 000@hello.fr', password: 'Motdepasse1!', passwordConfirmation: 'Mot0' },
  { label: '24 -> plusieurs erreurs userName/Password/password_conf', userName: 'hello000&', mail: newUserMail, password: 'Mot1!', passwordConfirmation: 'Mot1!' },
  { label: '25 -> plusieurs erreurs email/Password/password_conf', userName: newUserName, mail: 'hAllo000hello.fr', password: 'Mot1!', passwordConfirmation: 'Mot1!' },
  { label: '26 -> plusieurs erreurs email/Password/password_conf', userName: newUserName, mail: 'hAllo000hello.fr', password: 'Mot1!', passwordConfirmation: 'Motdepass1' },

  { label: '27 -> plusieurs erreurs userName/email déjà utilisé', userName: userName, mail: newUserMail, password: 'Motdepasse1!', passwordConfirmation: 'Motdepasse1!' },
];


for (const badRegistration of badRegistrations) {
  test(`back direct : refuse registration - ${badRegistration.label}`, async ({ request }) => {
	console.log(`\x1b[36m \nTest Registration : [${badRegistration.label}]`)
  console.log(`\x1b[36m userName : ${badRegistration.userName}, userMail : ${badRegistration.mail}, userPassword : ${badRegistration.password}, userPasswordConfirmation : ${badRegistration.passwordConfirmation}`);
    const csrfToken = await getCsrfToken(request);
	// Appel POST direct à l'API
    const response = await request.post('/api/register/', {
      headers: {
        'X-CSRFToken': csrfToken,
        Referer: 'https://localhost:8443/',
      },
      data: { 
        username: badRegistration.userName, 
        email: badRegistration.mail, 
        password: badRegistration.password,
        password_confirm: badRegistration.passwordConfirmation 
      },
    });

	const status = response.status();
	const body = await response.json();

	console.log('\x1b[36m Statut HTTP :', status);
	console.log('\x1b[36m Message Django :', body);
  	console.log('\x1b[36m \n');

  // Le back refuse avec un 202 et success: false (pas de statut d'erreur dans la console)
	expect(status, `statut inattendu : ${badRegistration.label}`).toBe(202);
	expect(body.success, `inscription acceptée à tort : ${badRegistration.label}`).toBe(false);


	// // Verifie que le serveur renvoie bien un code d'erreur HTTP 4xx pour les tentatives de connexion incorrectes.
  //   // expect(response.status()).toBeGreaterThanOrEqual(400);
  //   // expect(response.status()).toBeLessThan(500);
  //   expect(response.status()).toBeLessThan(400);
  });
}