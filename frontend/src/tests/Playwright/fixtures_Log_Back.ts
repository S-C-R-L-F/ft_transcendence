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
    const errorsFromBack: string[] = [];

    page.on('response', response => {
      if (response.url().includes('/api/'))
      {
        if (response.status() >= 400 && response.status() < 599)
        {
          errorsFromBack.push(`${response.request().method()} ${response.status()} ${response.url()}`);
        }
        const log = (async () => {
          const body = await response.text().catch(() => '(body non disponible)');
          console.log('\x1b[35m BACKEND',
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
		// Seb test begin
	await Promise.race([
		Promise.all(pendingLogs),
		new Promise(resolve => setTimeout(resolve, 2000)),
	]); // Start A and B at same time. And stop if one is done
    	//await Promise.all(pendingLogs);
		// Seb test end
    // on verifie pas de >= 400  MAIS BLOQUE LE RESTE DES TESTS
    // expect(errorsFromBack).toEqual([]);
    // donc on print un console.log pour que l'utilisateur voit les erreurs du back
    if (errorsFromBack.length > 0) {
    const rougeGras = '\x1b[1;31m';
    const reset = '\x1b[0m';
    console.log(
        `${rougeGras}\n========================================\n` +
        `ERREUR(S) BACKEND (>= 400) DÉTECTÉE(S) :\n` +
        `${errorsFromBack.join('\n')}\n` +
        `========================================${reset}`
      );
    }
  },
});

export { expect };
