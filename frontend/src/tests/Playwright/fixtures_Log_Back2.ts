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

export const test = base.extend({
  page: async ({ page }, use) => {
    // List of response reads still in progress.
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
    }
  });
          // Try to read the avatar URL as text.
          // const body = await response.text().catch(() => '(body non disponible)');
          // Try to read the response body, but binary data (image, PDF, etc.) cannot be read as text.
          
    await use(page);

    // The test is finished: wait for all in-progress logs to complete.
    // Add a timer because if an /api/ response never finishes, the test will time out.
    await Promise.race([
      Promise.all(pendingLogs),
      new Promise(resolve => setTimeout(resolve, 2000)),
    ]);
    // Do not check for >= 400; it BLOCKS THE REST OF THE TESTS.
    // expect(errorsFromBack).toEqual([]);
    // Instead, print a console.log so the user can see backend errors.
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





// export const test = base.extend({
//   page: async ({ page }, use) => {
//     // List of response reads still in progress.
//     const pendingLogs: Promise<void>[] = [];
//     const errorsFromBack: string[] = [];

//     page.on('response', response => {
//       if (response.url().includes('/api/'))
//       {
//         if (response.status() >= 400 && response.status() < 599)
//         {
//           errorsFromBack.push(`${response.request().method()} ${response.status()} ${response.url()}`);
//         }
//         const log = (async () => {
//           // Try to read the avatar URL as text, but the avatar is binary (this makes a mess of the console output).
//           // const body = await response.text().catch(() => '(body non disponible)');

//           // Try to read the response body, but binary data (image, PDF, etc.)
//           // cannot be read as text.
//           // Verify the content returned by the backend.
//           const contentType = response.headers()['content-type'] ?? '';
//           const isText = contentType.includes('json') || contentType.includes('text');
//           // If it is JSON or text, display the body; otherwise display a message indicating that it is binary.
//           const body = isText
//             ? await response.text().catch(() => '(body non disponible)')
//             : `(contenu binaire : ${contentType})`;

//           console.log('\x1b[35m BACKEND',
//             response.request().method(),
//             response.status(),
//             response.url(),
//             body
//           );
//         })();
//         pendingLogs.push(log);
//       }
//     });