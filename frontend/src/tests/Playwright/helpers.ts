/*
* - Function that logs in the user and navigates to the Dashboard page
* - Function that verifies the CSRF cookie is set and prints it
* - Function that verifies the JWT cookies (access/refresh) are set and prints them
* - Function that opens the burger menu
* - Function that navigates to a burger menu link
* - Function that navigates to a specific page
*/


import { expect } from './fixtures_Log_Back';
import type { Page } from '@playwright/test';

// export const userName = 'hello66';
export const userMail = 'Hello66@yahoo.fr';
export const userPassword = 'aaaaaaA0&';


/********************************
* Function that logs in the user *
* and navigates to the Dashboard  *
* *******************************/

export async function handleLogin(page: Page, userMail: string, userPassword: string) {
  await page.goto('/')
  await page.locator('#submitBtnLogin');
//  await submitButton.click()
   await page.goto('/login')
  await expect(page).toHaveURL(/login/);
//   console.log('DEBUG : ', page.url());
// Click the email input and fill it in.
  const emailInput = page.locator('#userMail');
  const passwordInput = page.locator('#userPassword');
  const submitButton2 = page.locator('#submitBtn');

  await emailInput.fill(userMail);
  await passwordInput.fill(userPassword);

// Click the submit button.
  await submitButton2.click();
  await expect(page).toHaveURL(/dashboard/);

  // console.log('\x1b[36m CONNEXION REUSSIE')
}

/**********************************
* Function that logs out the user *
* and navigates to the login page  *
* *********************************/
export async function handleLogout(page: Page) {
	
	await openDropDownMenu(page)
	// Set up the backend response listener BEFORE clicking.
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
* Function that verifies the CSRF cookie *
* is set and prints it                    *
* ******************************************/
export async function checkCSRFcookie(page: Page) {
  // poll repeatedly calls the async function for 5 seconds (by default) to verify that the server set the CSRF cookie.
  // Allow time for the code to run and the API to return the CSRF cookie.
  await expect.poll(async () => {
    const cookies = await page.context().cookies();
	// UNCOMMENT TO PRINT THE CSRF COOKIE.
    // console.log('\x1b[36m RECEIVED COOKIES LIST:', cookies);
    return cookies.some(cookie => cookie.name === 'csrftoken');
	// UNCOMMENT TO PRINT THE CSRF COOKIE.
	// console.log('\x1b[36m csrftoken returned and set by the server:', cookies.find(cookie => cookie.name === 'csrftoken'));
	}).toBe(true);
	// 2. Once verified, retrieve and return the cookies.
  	const cookies = await page.context().cookies();
	const cookieNames = cookies.map(cookie => cookie.name);
	console.log('\x1b[36m NOMS DES COOKIES REÇUS :', cookieNames);
	console.log('\x1b[36m csrftoken renvoyé :', cookies.find(cookie => cookie.name === 'csrftoken'));

  	return cookies;
}

/*******************************************
* Function that verifies the JWT cookies *
* (access/refresh) are set and prints them *
* ******************************************/
export async function checkJWTcookies(page: Page) {
  const cookies = await page.context().cookies();
  const accessCookie = cookies.find(cookie => cookie.name === 'access_token');
  const refreshCookie = cookies.find(cookie => cookie.name === 'refresh_token');

  // Ensure that the server returned and set the cookies.
  expect(accessCookie).toBeDefined();
  expect(refreshCookie).toBeDefined();
  
  // Verify the HttpOnly security option on the cookies.
  // ? = returns undefined if the cookie is not found (prevents a crash).
  expect(accessCookie?.httpOnly).toBe(true);
  expect(refreshCookie?.httpOnly).toBe(true);

  // Print the list of received cookies (access, refresh, CSRF)
  // with their name, value, domain, path, expiration, httpOnly, and secure properties.
  //   console.log('\x1b[36m RECEIVED COOKIES LIST:', cookies);

  // Display an array containing only the names of the cookies that are present.
  const cookieNames = cookies.map(cookie => cookie.name);
  console.log('\x1b[36m NOMS DES COOKIES REÇUS :', cookieNames);
  
  //   console.log('\x1b[36m 👍 access_token returned and set by the server:', accessCookie);
  //   console.log('\x1b[36m 👍 refresh_token returned and set by the server:', refreshCookie);
  //   console.log('\x1b[36m 👍 access_token httpOnly :', accessCookie?.httpOnly);
  //   console.log('\x1b[36m 👍 refresh_token httpOnly :', refreshCookie?.httpOnly);
  
//   console.log('\x1b[36m 👍 access_token returned and set by the server');
//   console.log('\x1b[36m 👍 refresh_token returned and set by the server');
//   console.log('\x1b[36m 👍 access_token httpOnly');
//   console.log('\x1b[36m 👍 refresh_token httpOnly');
}

/************************************
* Function that opens the burger menu *
* ***********************************/
export async function openDropDownMenu(page: Page)
{
	const DropDownMenu = page.locator('#menu');
	await DropDownMenu.waitFor({ state: 'visible' });
	await DropDownMenu.click()
}


/***************************************
* Function that navigates to a burger menu link *
* dash, tcha, tic, prof, out
* ***************************************/
export  function findmenuItem(page: Page, name: string){
	const DropDownMenu = page.locator('#menu');
	DropDownMenu.click()
	return page.locator(`#${name}`)
}

/*****************************************************************************************************
* Wait for the page to finish loading its files (Vite loads them one at a time in dev mode).          *
* Maximum 3 seconds: an SSE connection remains open on /chat, so the network is never "idle".       *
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
* Function that navigates to a specific page *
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
