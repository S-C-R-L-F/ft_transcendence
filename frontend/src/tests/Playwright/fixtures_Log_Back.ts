/*
 * FIXTURE : affiche dans la console toutes les réponses du back pendant un test
 *
 * NOUVELLE VERSION
 * - Une seule condition `includes('/api/')` : toutes les routes du back sont
 *   loguées, y compris les futures routes
 * - Le listener n'est plus `async` : il lance la lecture du body et range la
 *   promesse dans `pendingLogs`.
 * - Après `await use(page)` (le test est fini), `await Promise.all(pendingLogs)`
 *   attend que tous les logs soient écrits avant de fermer la page.
 * - `.catch(...)` sur `response.text()` : si le body n'est pas lisible
 *   (redirection, requête annulée), on affiche un texte au lieu de planter.
 *
 * Note : "BACKEND" veut dire "réponse reçue par le navigateur". Pour une route
 * simulée avec `page.route` + `route.fulfill`, c'est la réponse simulée qui
 * s'affiche, pas celle du vrai serveur.
 */
import {
  test as base,
  expect,
} from '@playwright/test';

export const test = base.extend({
  page: async ({ page }, use) => {
    // Liste des lectures de réponses encore en cours
    const pendingLogs: Promise<void>[] = [];

    page.on('response', response => {
      if (response.url().includes('/api/'))
      {
        const log = (async () => {
          const body = await response.text().catch(() => '(body non disponible)');
          console.log(
            'BACKEND',
            response.request().method(),
            response.status(),
            response.url(),
            body
          );
        })();
        pendingLogs.push(log);
      }
    });

    await use(page);

    // Le test est fini : on attend que tous les logs en cours se terminent
    await Promise.all(pendingLogs);
  },
});

export { expect };

/*
 * FIXTURE : affiche dans la console toutes les réponses du back pendant un test
 *
 * ANCIENNE VERSION
 * - Le listener ést `async` et filtre avec une longue liste de
 *   `response.url().includes('/api/xxx/') ||`.
 * - Problèmes :
 *   1. Playwright ne peut pas attendre un listener `async` : si le test se
 *      termine pendant `await response.text()`, on obtient l'erreur
 *      "response.text: Test ended".
 */
  
//ne log pas si le test fini avant que le back ait répondu (ex: test 5 de coockies_et_CSRF.spec.ts)
// export const test = base.extend({
//   page: async ({ page }, use) => {
//     page.on('response', async response => {
//       if (
//         response.url().includes('/api/register/') ||
//         response.url().includes('/api/csrf/') ||
//         response.url().includes('/api/login/') ||
//         response.url().includes('/api/token/refresh/') ||
//         response.url().includes('/api/logout/') ||
//         response.url().includes('/api/profile/') ||
//         response.url().includes('/api/me/')
//       ) {
//         console.log(
//           'BACKEND',
//           response.request().method(),
//           response.status(),
//           response.url(),
//           await response.text()
//         );
//       }
//     });

//     await use(page);
//   },
// });
// export { expect };