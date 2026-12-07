/*
* - Fonction qui connecte le user et dirige sur la page Dashboard
* - Fonction qui verifie que le coockie CSRF est posé et le print
* - Fonction qui verifie que les coockie JWT sont posés(acces/refresh) et les print   
* - Fonction qui ouvre le menu burger 
* - Fonction vers un lien du menu burger
* - Fonction de navigation vers une page précise
*/


import { test, expect } from './fixtures_Log_Back';
import type { Page } from '@playwright/test';

// export const userName = 'hello66';
export const userMail = 'Hello66@yahoo.fr';
export const userPassword = 'aaaaaaA0&';


/********************************
* Fonction qui connecte le user *
* dirige sur la page Dashboard  *
* *******************************/

export async function handleLogin(page: Page, userMail: string, userPassword: string) {
  await page.goto('/')
  const submitButton = page.locator('#submitBtnLogin');
//  await submitButton.click()
   await page.goto('/login')
  await expect(page).toHaveURL(/login/);
//   console.log('DEBUG : ', page.url());
// click input mail + fill mail 
  const emailInput = page.locator('#userMail');
  const passwordInput = page.locator('#userPassword');
  const submitButton2 = page.locator('#submitBtn');

  await emailInput.fill(userMail);
  await passwordInput.fill(userPassword);

// click submit button
  await submitButton2.click();
  await expect(page).toHaveURL(/dashboard/);

  // console.log('\x1b[36m CONNEXION REUSSIE')
}

/**********************************
* Fonction qui déconnecte le user *
* dirige sur la page login        *
* *********************************/
export async function handleLogout(page: Page) {
	
	await openDropDownMenu(page)
	// On prépare l'écoute de la réponse du back AVANT le clic
	const logOutResponse = page.waitForResponse(
		(response) => response.url().includes('/api/logout/') && response.request().method() === 'POST'
	)
	const menuItem = page.locator('#out');
	await menuItem.click()
	
	expect((await logOutResponse).ok()).toBeTruthy()
	await expect(page).toHaveURL('/login');

	// console.log('\x1b[36m DECONNEXION REUSSIE')
}


/*******************************************
* Fonction qui verifie que le coockie CSRF *
* est posé et le print                     *
* ******************************************/
export async function checkCSRFcookie(page: Page) {
  // poll teste en boucle pendant 5s(par defaut) la fonction async pour vérifier si le cookie CSRF est bien posé par le serveur
  // laisse le temps au code d'^etre lu et a l'API de renvoyer le cookie CSRF
  await expect.poll(async () => {
    const cookies = await page.context().cookies();
	// A DECOMMENTER POUR PRINT LE COOKIE CSRF
    // console.log('\x1b[36m LISTE DES COOKIES REÇUS :', cookies);
    return cookies.some(cookie => cookie.name === 'csrftoken');
	// A DECOMMENTER POUR PRINT LE COOKIE CSRF
	// console.log('\x1b[36m csrftoken renvoyé et posé par le serveur :', cookies.find(cookie => cookie.name === 'csrftoken'));
	}).toBe(true);
	// 2. Une fois validé, on récupère et on retourne les cookies 
  	const cookies = await page.context().cookies();
	const cookieNames = cookies.map(cookie => cookie.name);
	console.log('\x1b[36m NOMS DES COOKIES REÇUS :', cookieNames);
	console.log('\x1b[36m csrftoken renvoyé :', cookies.find(cookie => cookie.name === 'csrftoken'));

  	return cookies;
}

/*******************************************
* Fonction qui verifie que les coockie JWT *
* sont posés(acces/refresh) et les print   *
* ******************************************/
export async function checkJWTcookies(page: Page) {
  const cookies = await page.context().cookies();
  const accessCookie = cookies.find(cookie => cookie.name === 'access_token');
  const refreshCookie = cookies.find(cookie => cookie.name === 'refresh_token');

  // s'assure que le serveur a bien renvoyé et posé
  expect(accessCookie).toBeDefined();
  expect(refreshCookie).toBeDefined();
  
  // vérifie l'option de sécurité HttpOnly sur les cookies
  // ? = retourne  undefined si cookie pas trouvé (evite plantage)
  expect(accessCookie?.httpOnly).toBe(true);
  expect(refreshCookie?.httpOnly).toBe(true);

  // print la liste des cookies reçus(acces refresh CSRF)
  // avec leur name value domain path expires httpOnly secure
  //   console.log('\x1b[36m LISTE DES COOKIES REÇUS :', cookies);

  // Affiche un tableau contenant uniquement les noms des cookies présents
  const cookieNames = cookies.map(cookie => cookie.name);
  console.log('\x1b[36m NOMS DES COOKIES REÇUS :', cookieNames);
  
  //   console.log('\x1b[36m 👍 access_token renvoyé et posé par le serveur :', accessCookie);
  //   console.log('\x1b[36m 👍 refresh_token renvoyé et posé par le serveur :', refreshCookie);
  //   console.log('\x1b[36m 👍 access_token httpOnly :', accessCookie?.httpOnly);
  //   console.log('\x1b[36m 👍 refresh_token httpOnly :', refreshCookie?.httpOnly);
  
//   console.log('\x1b[36m 👍 access_token renvoyé et posé par le serveur');
//   console.log('\x1b[36m 👍 refresh_token renvoyé et posé par le serveur');
//   console.log('\x1b[36m 👍 access_token httpOnly');
//   console.log('\x1b[36m 👍 refresh_token httpOnly');
}

/************************************
* Fonction qui ouvre le menu burger *
* ***********************************/
export async function openDropDownMenu(page: Page)
{
	const DropDownMenu = page.locator('#menu');
	await DropDownMenu.waitFor({ state: 'visible' });
	await DropDownMenu.click()
}


/***************************************
* Fonction vers un lien du menu burger *
* dash, tcha, tic, prof, out
* ***************************************/
export  function findmenuItem(page: Page, name: string){
	const DropDownMenu = page.locator('#menu');
	DropDownMenu.click()
	return page.locator(`#${name}`)
}

/*****************************************************************************************************
* Attend que la page ait fini de charger ses fichiers (Vite les charge un par un en mode dev).       *
* Maximum 3 secondes : sur /chat une connexion SSE reste ouverte, le réseau n'est jamais "au repos". *
* ****************************************************************************************************/
export async function waitPageSettled(page: Page)
{
	await page.waitForLoadState('networkidle', { timeout: 3000 }).catch(() => {});
}

export async function gotoAndSettle(page: Page, route: string)
{
	await page.goto(route);
	await waitPageSettled(page);
}

/***********************************************
* Fonction de navigation vers une page précise *
* **********************************************/
export async function goToLocalhost(page: Page){
	// await page.goto('https://localhost:8443')
	await page.goto('/')
	await expect(page).toHaveURL('/')
}
export async function goToLogin(page: Page){
	await page.goto('/login')
	await expect(page).toHaveURL('/login')
}
export async function goToRegister(page: Page){
	await page.goto('/register')
	await expect(page).toHaveURL('/register')
}
export async function goToDashboard(page: Page){
	await page.goto('/dashboard')
	await expect(page).toHaveURL('/dashboard')
}
export async function goToChat(page: Page){
	await page.goto('/chat')
	await expect(page).toHaveURL('/chat')
}
export async function goToTictactoe(page: Page){
	await page.goto('/tictactoe')
	await expect(page).toHaveURL('/tictactoe')
}
export async function goToProfil(page: Page){
	await page.goto('/profil')
	await expect(page).toHaveURL('/profil')
}
export async function goToPublicProfil(page: Page, id: number){
	await page.goto(`/users/${id}`)
	await expect(page).toHaveURL(`/users/${id}`)
}
export async function goToSetting(page: Page){
	await page.goto('/settings')
	await expect(page).toHaveURL('/settings')
}
export async function goToPrivacy(page: Page){
	await page.goto('/privacy')
	await expect(page).toHaveURL('/privacy')
}
export async function goToTerms(page: Page){
	await page.goto('/terms')
	await expect(page).toHaveURL('/terms')
}
export async function goToAbout(page: Page){
	await page.goto('/about')
	await expect(page).toHaveURL('/about')
}
