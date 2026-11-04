/*
 * Tests du retour du back quand erreur d'input sur login ou registration
 * Envoie directement des requetes via playwright sans passer par les verification du front
 *
 * -Test 1: Vérifie que le back refuse les tentatives de connexion avec des inputs invalides et renvoie un code d'erreur HTTP 4xx.
 * -Test 2: Vérifie que le back refuse les tentatives d'inscription avec des inputs invalides et renvoie un code d'erreur HTTP 4xx.
 * 
 */

// fixture { request } == objet natif de Playwright pour faire des requêtes HTTP pures (sans lancer de navigateur).

import { test, expect } from './fixtures_Log_Back';
import { type APIRequestContext } from '@playwright/test';

// Récupére le jeton de sécurité CSRF indispensable pour que le backend Django accepte la requête POST.
async function getCsrfToken(request: APIRequestContext) {
  await request.get('/api/csrf/');
  const { cookies } = await request.storageState();
  return cookies.find(cookie => cookie.name === 'csrftoken')?.value ?? '';
}

// Tableau de cas d'erreur pour tester les différentes réponses du backend lors d'une tentative de connexion.
const badLogins = [
  { label: '1 -> pseudo trop court', userName: 'Hello', password: 'Motdepasse1&' },
  { label: '2 -> pseudo syntaxe invalide', userName: 'Hello000&', password: 'Motdepasse1&' },

  // { label: '3 -> mail syntaxe invalide', mail: 'hello000@hello.f', password: 'Motdepasse1&' },

  { label: '4 -> mot de passe trop court', userName: 'hello', password: 'Mdp1!' },
  { label: '5 -> mot de passe syntaxe invalide', userName: 'hello000', password: 'Motdepasse1' },

  { label: '6 -> pseudo vides', userName: '', password: 'Motdepasse1&' },
  { label: '7 -> mdp vides', userName: 'Hello000&', password: '' },
];

for (const badLogin of badLogins) {
  test(`back direct : refuse ${badLogin.label}`, async ({ request }) => {
	console.log(`\nTest Connexion : ${badLogin.label}`);
  console.log(`userName : ${badLogin.userName}, userPassword : ${badLogin.password}`);
    const csrfToken = await getCsrfToken(request);
	// Appel POST direct à l'API
    const response = await request.post('/api/login/', {
      headers: {
        'X-CSRFToken': csrfToken,
        Referer: 'https://localhost:8443/',
      },
      data: { 
		username: badLogin.userName, 
		// email: badLogin.mail,
		password: badLogin.password },
    });

	const status = response.status();
	const body = await response.json();

	console.log('Statut HTTP :', status);
	console.log('Message Django :', body);
  console.log('\n');

	// Verifie que le serveur renvoie bien un code d'erreur HTTP 4xx pour les tentatives de connexion incorrectes.
    expect(response.status()).toBeGreaterThanOrEqual(400);
    expect(response.status()).toBeLessThan(500);
  });
}


// Tableau de cas d'erreur pour tester les différentes réponses du backend lors d'une tentative de connexion.
const badRegistrations = [
  // erreur d'input pour le formulaire d'inscription
  { label: '1 -> userName invalide', userName: '000He llo', mail: '0001hAllo@hello.fr', password: 'Motdepasse1!', passwordConfirmation: 'Motdepasse1!' },
  { label: '2 -> userName trop court', userName: 'H', mail: '0002hAllo@hello.fr', password: 'Motdepasse1!', passwordConfirmation: 'Motdepasse1!' },
  { label: '3 -> userName trop long', userName: 'Hello01234567890', mail: '0003hAllo@hello.fr', password: 'Motdepasse1!', passwordConfirmation: 'Motdepasse1!' },

  { label: '4 -> email invalide @', userName: 'hAllo000', mail: 'hAllo000.hello.fr', password: 'Motdepasse1!', passwordConfirmation: 'Motdepasse1!' },
  { label: '5 -> email invalide', userName: 'hAllo0000', mail: 'hAllo000@hello.f', password: 'Motdepasse1!', passwordConfirmation: 'Motdepasse1!' },

  { label: '6 -> mot de passe invalide', userName: 'hAllo000', mail: '000hAllo@hello.fr', password: 'jehudkjf', passwordConfirmation: 'jehudkjf' },
  { label: '7 -> mot de passe trop court', userName: 'hAllo100', mail: '100hAllo@hello.fr', password: 'Motdp1!', passwordConfirmation: 'Motdp1!' },
  { label: '8 -> mot de passe trop long', userName: 'hAllo200', mail: '200hAllo@hello.fr', password: 'MotdepasseMotdepasseMotdepasseMotdepass1!aa', passwordConfirmation: 'MotdepasseMotdepasseMotdepasseMotdepass1!aa' },
  { label: '9 -> mot de passe different', userName: 'hAllo300', mail: '300hAllo@hello.fr', password: 'Motdepasse1!', passwordConfirmation: 'Motdepasse2!' },

  { label: '10 -> userName vides', userName: '', mail: '0000hAllo@hello.fr', password: 'Motdepasse1', passwordConfirmation: 'Motdepasse1' },
  { label: '11 -> email vides', userName: 'hAllo010', mail: '', password: 'Motdepasse1', passwordConfirmation: 'Motdepasse1' },
  { label: '12 -> mot de passe 1 vides', userName: 'hAllo020', mail: '010hAllo@hello.fr', password: '', passwordConfirmation: 'Motdepasse1' },
  { label: '13 -> mot de passe 2 vides', userName: 'hAllo030', mail: '020hAllo@hello.fr', password: 'Motdepasse1', passwordConfirmation: '' },

  // input déjà utilisé par un autre utilisateur pour le formulaire d'inscription
  { label: '14 -> userName déjà utilisé', userName: 'hello000', mail: 'hAllo000@hello.fr', password: 'Motdepasse1!', passwordConfirmation: 'Motdepasse1!' },
  { label: '15 -> email déjà utilisé', userName: '000Hello&', mail: 'hello000@hello.fr', password: 'Motdepasse1!', passwordConfirmation: 'Motdepasse1!' },
];

for (const badRegistration of badRegistrations) {
  test(`back direct : refuse registration - ${badRegistration.label}`, async ({ request }) => {
	console.log(`\nTest Registration : [${badRegistration.label}]`);
  console.log(`userName : ${badRegistration.userName}, userMail : ${badRegistration.mail}, userPassword : ${badRegistration.password}, userPasswordConfirmation : ${badRegistration.passwordConfirmation}`);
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

	console.log('Statut HTTP :', status);
	console.log('Message Django :', body);
  console.log('\n');
	// Verifie que le serveur renvoie bien un code d'erreur HTTP 4xx pour les tentatives de connexion incorrectes.
    expect(response.status()).toBeGreaterThanOrEqual(400);
    expect(response.status()).toBeLessThan(500);
  });
}