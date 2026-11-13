
// import { test, expect } from './fixtures_Log_Back';
// import { appendFile } from 'node:fs/promises';
// import { goToRegister, goToTerms, goToLocalhost, goToProfil, goToPrivacy, goToAbout } from './helpers'

// // Force l'exécution séquentielle des tests de ce fichier un par un
// // test.describe.configure({ mode: 'serial' });

// const userMail = 'Hello66@yahoo.fr';
// const userPassword = 'aaaaaaA0&';

// //   // Supprime tous les cookies du navigateur avant de charger la page
// //   await page.context().clearCookies();

// // TESt DE COOKIES CSRF DEPOS2 DES L4ARRIVEE SUR LE SITE
// // homeview
// test('test 0 : login : le cookie CSRF est posé en arrivant sur la page Acceuil', async ({ page }) => {
//   console.log('\nTESTS 0 : RECEPION DU COOKIE CSRF POSÉ PAR LE SERVEUR DES L\'ARRIVÉE SUR LE SITE');
  
//   await page.goto('/');
 
//   // poll teste en boucle pendant 5s(par defaut) la fonction async pour vérifier si le cookie CSRF est bien posé par le serveur
//   // laisse le temps au code d'^etre lu et a l'API de renvoyer le cookie CSRF
//   await expect.poll(async () => {
//     const cookies = await page.context().cookies();
//     console.log('LISTE DES COOKIES REÇUS :', cookies);
//     return cookies.some(cookie => cookie.name === 'csrftoken');
//     console.log('csrftoken renvoyé et posé par le serveur à l\'arrivée sur l\'Acceuil :', cookies.find(cookie => cookie.name === 'csrftoken'));
//   }).toBe(true);
// });

// // login
// test('test1 : login : le cookie CSRF est posé en arrivant sur la page Acceuil', async ({ page }) => {
//   console.log('\nTESTS 1 : RECEPION DU COOKIE CSRF POSÉ PAR LE SERVEUR A L\'ARRIVÉE SUR /login');

//   await page.goto('/login');

//   await expect.poll(async () => {
//     const cookies = await page.context().cookies();
//     console.log('LISTE DES COOKIES REÇUS :', cookies);
//     return cookies.some(cookie => cookie.name === 'csrftoken');
//     console.log('csrftoken renvoyé et posé par le serveur :', cookies.find(cookie => cookie.name === 'csrftoken'));
//   }).toBe(true);
// });

// // register
// test('test 3 : login : le cookie CSRF est posé en arrivant sur la page Acceuil', async ({ page }) => {
//   console.log('\nTESTS 3 : RECEPION DU COOKIE CSRF POSÉ PAR LE SERVEUR A L\'ARRIVÉE SUR /register');
//   // Supprime tous les cookies du navigateur avant de charger la page
//   await page.context().clearCookies();

//   await page.goto('/register');

//   await expect.poll(async () => {
//     const cookies = await page.context().cookies();
//     console.log('LISTE DES COOKIES REÇUS :', cookies);
//     return cookies.some(cookie => cookie.name === 'csrftoken');
//     console.log('csrftoken renvoyé et posé par le serveur :', cookies.find(cookie => cookie.name === 'csrftoken'));
//   }).toBe(true);
// });

// // about
// test('test4 : login : le cookie CSRF est posé en arrivant sur la page Acceuil', async ({ page }) => {
//   console.log('\nTESTS 4 : RECEPION DU COOKIE CSRF POSÉ PAR LE SERVEUR A L\'ARRIVÉE SUR /about');
//   // Supprime tous les cookies du navigateur avant de charger la page
//   await page.context().clearCookies();

//   await page.goto('/about');

//   await expect.poll(async () => {
//     const cookies = await page.context().cookies();
//     console.log('LISTE DES COOKIES REÇUS :', cookies);
//     return cookies.some(cookie => cookie.name === 'csrftoken');
//     console.log('csrftoken renvoyé et posé par le serveur :', cookies.find(cookie => cookie.name === 'csrftoken'));
//   }).toBe(true);
// });

// // terms
// test('test 5 : login : le cookie CSRF est posé en arrivant sur la page Acceuil', async ({ page }) => {
//   console.log('\nTESTS 5 : RECEPION DU COOKIE CSRF POSÉ PAR LE SERVEUR A L\'ARRIVÉE SUR /terms');
//   // Supprime tous les cookies du navigateur avant de charger la page
//   await page.context().clearCookies();

//   await page.goto('/terms');

//   await expect.poll(async () => {
//     const cookies = await page.context().cookies();
//     console.log('LISTE DES COOKIES REÇUS :', cookies);
//     return cookies.some(cookie => cookie.name === 'csrftoken');
//     console.log('csrftoken renvoyé et posé par le serveur :', cookies.find(cookie => cookie.name === 'csrftoken'));
//   }).toBe(true);
// });

// // privacy
// test('test 6 : login : le cookie CSRF est posé en arrivant sur la page Acceuil', async ({ page }) => {
//   console.log('\nTESTS 6 : RECEPION DU COOKIE CSRF POSÉ PAR LE SERVEUR A L\'ARRIVÉE SUR /privacy');
//   // Supprime tous les cookies du navigateur avant de charger la page
//   await page.context().clearCookies();

//   await page.goto('/privacy');

//   await expect.poll(async () => {
//     const cookies = await page.context().cookies();
//     console.log('LISTE DES COOKIES REÇUS :', cookies);
//     return cookies.some(cookie => cookie.name === 'csrftoken');
//     console.log('csrftoken renvoyé et posé par le serveur :', cookies.find(cookie => cookie.name === 'csrftoken'));
//   }).toBe(true);
// });

// // profil
// test('test 7 : login : le cookie CSRF est posé en arrivant sur la page Acceuil', async ({ page }) => {
//   console.log('\nTESTS 7 : RECEPION DU COOKIE CSRF POSÉ PAR LE SERVEUR A L\'ARRIVÉE SUR /profil');
//   // Supprime tous les cookies du navigateur avant de charger la page
//   await page.context().clearCookies();

//   await page.goto('/profil');

//   await expect.poll(async () => {
//     const cookies = await page.context().cookies();
//     console.log('LISTE DES COOKIES REÇUS :', cookies);
//     return cookies.some(cookie => cookie.name === 'csrftoken');
//     console.log('csrftoken renvoyé et posé par le serveur :', cookies.find(cookie => cookie.name === 'csrftoken'));
//   }).toBe(true);
// });

// // dashboard
// test('test 8 : login : le cookie CSRF est posé en arrivant sur la page Acceuil', async ({ page }) => {
//   console.log('\nTESTS 8 : RECEPION DU COOKIE CSRF POSÉ PAR LE SERVEUR A L\'ARRIVÉE SUR /dashboard');
//   // Supprime tous les cookies du navigateur avant de charger la page
//   await page.context().clearCookies();

//   await page.goto('/dashboard');

//   await expect.poll(async () => {
//     const cookies = await page.context().cookies();
//     console.log('LISTE DES COOKIES REÇUS :', cookies);
//     return cookies.some(cookie => cookie.name === 'csrftoken');
//     console.log('csrftoken renvoyé et posé par le serveur :', cookies.find(cookie => cookie.name === 'csrftoken'));
//   }).toBe(true);
// });

// // tictactoe
// test('test 9 : login : le cookie CSRF est posé en arrivant sur la page Acceuil', async ({ page }) => {
//   console.log('\nTESTS 9 : RECEPION DU COOKIE CSRF POSÉ PAR LE SERVEUR A L\'ARRIVÉE SUR /tictactoe');
//   // Supprime tous les cookies du navigateur avant de charger la page
//   await page.context().clearCookies();

//   await page.goto('/tictactoe');

//   await expect.poll(async () => {
//     const cookies = await page.context().cookies();
//     console.log('LISTE DES COOKIES REÇUS :', cookies);
//     return cookies.some(cookie => cookie.name === 'csrftoken');
//     console.log('csrftoken renvoyé et posé par le serveur :', cookies.find(cookie => cookie.name === 'csrftoken'));
//   }).toBe(true);
// });

// // tchat
// test('test 10 : login : le cookie CSRF est posé en arrivant sur la page Acceuil', async ({ page }) => {
//   console.log('\nTESTS 10 : RECEPION DU COOKIE CSRF POSÉ PAR LE SERVEUR A L\'ARRIVÉE SUR /tchat');
//   // Supprime tous les cookies du navigateur avant de charger la page
//   await page.context().clearCookies();

//   await page.goto('/tchat');

//   await expect.poll(async () => {
//     const cookies = await page.context().cookies();
//     console.log('LISTE DES COOKIES REÇUS :', cookies);
//     return cookies.some(cookie => cookie.name === 'csrftoken');
//     console.log('csrftoken renvoyé et posé par le serveur :', cookies.find(cookie => cookie.name === 'csrftoken'));
//   }).toBe(true);
// });

// // 404
// test('test 11 : login : le cookie CSRF est posé en arrivant sur la page Acceuil', async ({ page }) => {
//   console.log('\nTESTS 11 : RECEPION DU COOKIE CSRF POSÉ PAR LE SERVEUR A L\'ARRIVÉE SUR /404');
//   // Supprime tous les cookies du navigateur avant de charger la page
//   await page.context().clearCookies();

//   await page.goto('/notfound');

//   await expect.poll(async () => {
//     const cookies = await page.context().cookies();
//     console.log('LISTE DES COOKIES REÇUS :', cookies);
//     return cookies.some(cookie => cookie.name === 'csrftoken');
//     console.log('csrftoken renvoyé et posé par le serveur :', cookies.find(cookie => cookie.name === 'csrftoken'));
//   }).toBe(true);
// });