/*
 * FIXTURE: log all backend responses to the console during a test.
 *
 * NEW VERSION
 * - A single `includes('/api/')` condition: all backend routes are
 *   logged, including future routes.
 * - The listener is no longer `async`: it starts reading the body and stores the
 *   promise in `pendingLogs`.
 * - After `await use(page)` (when the test is finished), `await Promise.all(pendingLogs)`
 *   waits for all logs to be written before closing the page.
 * - `.catch(...)` on `response.text()`: if the body cannot be read
 *   (redirect, canceled request), display a message instead of crashing.
 *
 * Note: "BACKEND" means "response received by the browser". For a route
 * mocked with `page.route` + `route.fulfill`, the mocked response is
 * displayed, not the real server's response.
 */
import {
  test as base,
  expect,
} from '@playwright/test';

// true: the test fails if the backend returns a real error status or the browser console contains a problem.
// false: problems are only displayed in the terminal.
const FAIL_ON_PROBLEMS = true;

// Status invented by tests to simulate a backend error; it is not a code issue.
const SIMULATED_STATUS = 599;

export const test = base.extend({
  page: async ({ page }, use) => {
    // List of response reads still in progress.
    const pendingLogs: Promise<void>[] = [];
    // Actual error statuses returned by the backend (>= 400, excluding the simulated status).
    const errorsFromBack: string[] = [];
    // Errors, warnings, and exceptions from the browser console.
    const consoleProblems: string[] = [];

    // ---------- BROWSER CONSOLE ----------
    page.on('console', msg => {
      if (msg.type() !== 'error' && msg.type() !== 'warning')
        return;
      const text = msg.text();
      // console.error('DEBUG: ...') from the app code: remove at the end of the project; ignore for now.
      if (text.startsWith('DEBUG'))
        return;
      // Errors displayed by the browser due to test simulations (status 599, network cut off by route.abort).
      if (text.includes(`status of ${SIMULATED_STATUS}`) || text.includes('net::ERR_FAILED'))
        return;
      consoleProblems.push(`[${msg.type()}] ${text} (${msg.location().url})`);
    });
    // Uncaught exceptions and rejected promises.
    page.on('pageerror', error => consoleProblems.push(`[exception] ${error.message}`));

    // ---------- BACKEND RESPONSES ----------
    page.on('response', response => {
      if (!response.url().includes('/api/'))
        return;
      // Continuous stream (SSE): the body never ends, so do not read it.
      if (response.headers()['content-type']?.includes('text/event-stream'))
        return;

      if (response.status() >= 400 && response.status() < SIMULATED_STATUS)
        errorsFromBack.push(`${response.request().method()} ${response.status()} ${response.url()}`);

      const log = (async () => {
        // Read the raw response.
        const buffer = await response.body().catch(() => null);

        let body = '(body non disponible)';
        if (buffer)
        {
          // Convert the buffer to text (binary images would make a mess in the console).
          const text = buffer.toString('utf-8');
          const isBinary = text.includes('\uFFFD') || text.includes('\0');
          // Avoid logging all chat information to the console.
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

    // The test is finished: wait for all in-progress logs to complete.
		// Seb test begin
	await Promise.race([
		Promise.all(pendingLogs),
		new Promise(resolve => setTimeout(resolve, 2000)),
	]); // Start A and B at same time. And stop if one is done
    	//await Promise.all(pendingLogs);
		// Seb test end
    // Do not check for >= 400; it BLOCKS THE REST OF THE TESTS.
    // expect(errorsFromBack).toEqual([]);
    // Instead, print a console.log so the user can see backend errors.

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

    // soft: report both checks even if the first one fails.
    if (FAIL_ON_PROBLEMS) {
      expect.soft(errorsFromBack, "Le back a renvoyé un statut d'erreur (>= 400) :").toEqual([]);
      expect.soft(consoleProblems, 'La console du navigateur contient des erreurs ou des avertissements :').toEqual([]);
    }
  }
})


export { expect };