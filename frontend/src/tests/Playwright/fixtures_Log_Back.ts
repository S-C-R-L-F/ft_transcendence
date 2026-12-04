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

// true : le test échoue si le back renvoie un vrai statut d'erreur ou si la console du navigateur contient un problème
// false : les problèmes sont seulement affichés dans le terminal
const FAIL_ON_PROBLEMS = true;

// Statut inventé par les tests pour simuler une erreur du back : ce n'est pas un problème du code
const SIMULATED_STATUS = 599;

export const test = base.extend({
  page: async ({ page }, use) => {
    // Liste des lectures de réponses encore en cours
    const pendingLogs: Promise<void>[] = [];
    // Statuts d'erreur réellement renvoyés par le back (>= 400, hors statut simulé)
    const errorsFromBack: string[] = [];
    // Erreurs, avertissements et exceptions de la console du navigateur
    const consoleProblems: string[] = [];

    // ---------- CONSOLE DU NAVIGATEUR ----------
    page.on('console', msg => {
      if (msg.type() !== 'error' && msg.type() !== 'warning')
        return;
      const text = msg.text();
      // console.error('DEBUG: ...') du code de l'appli : supprimés à la fin du projet, ignorés d'ici là
      if (text.startsWith('DEBUG'))
        return;
      // erreurs que le navigateur affiche à cause des simulations des tests (statut 599, réseau coupé par route.abort)
      if (text.includes(`status of ${SIMULATED_STATUS}`) || text.includes('net::ERR_FAILED'))
        return;
      consoleProblems.push(`[${msg.type()}] ${text} (${msg.location().url})`);
    });
    // exceptions non rattrapées et promesses rejetées
    page.on('pageerror', error => consoleProblems.push(`[exception] ${error.message}`));

    // ---------- RÉPONSES DU BACK ----------
    page.on('response', response => {
      if (!response.url().includes('/api/'))
        return;
      // flux continu (SSE) : le body ne se termine jamais, on ne le lit pas
      if (response.headers()['content-type']?.includes('text/event-stream'))
        return;

      if (response.status() >= 400 && response.status() < SIMULATED_STATUS)
        errorsFromBack.push(`${response.request().method()} ${response.status()} ${response.url()}`);

      const log = (async () => {
        // On lit la reponse brute
        const buffer = await response.body().catch(() => null);

        let body = '(body non disponible)';
        if (buffer)
        {
          // on convertit en texte le buffer (si image binaire, ça fout le bordel dans la console)
          const text = buffer.toString('utf-8');
          const isBinary = text.includes('\uFFFD') || text.includes('\0');
          // pour ne pas avoir toutes les info du tchat dans la console
          const maxLength = 200;
          if (isBinary)
            body = `(contenu binaire, ${buffer.length} octets)`;
          else if (text.length > maxLength)
            body = `${text.slice(0, maxLength)}... (tronqué, ${text.length} caractères)`;
          else
            body = text;
        }

        console.log('\x1b[35m BACKEND',
          response.request().method(),
          response.status(),
          response.url(),
          body
        );
      })();
      pendingLogs.push(log);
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

    const rougeGras = '\x1b[1;31m';
    const jauneGras = '\x1b[1;33m';
    const reset = '\x1b[0m';

    if (errorsFromBack.length > 0) {
      console.log(
        `${rougeGras}\n========================================\n` +
        `ERREUR(S) BACKEND (>= 400) DÉTECTÉE(S) :\n` +
        `${errorsFromBack.join('\n')}\n` +
        `========================================${reset}`
      );
    }
    if (consoleProblems.length > 0) {
      console.log(
        `${jauneGras}\n========================================\n` +
        `CONSOLE DU NAVIGATEUR : ERREUR(S) / AVERTISSEMENT(S) :\n` +
        `${consoleProblems.join('\n')}\n` +
        `========================================${reset}`
      );
    }

    // soft : les deux vérifications sont rapportées, même si la première échoue
    if (FAIL_ON_PROBLEMS) {
      expect.soft(errorsFromBack, "Le back a renvoyé un statut d'erreur (>= 400) :").toEqual([]);
      expect.soft(consoleProblems, 'La console du navigateur contient des erreurs ou des avertissements :').toEqual([]);
    }
  }
})


export { expect };