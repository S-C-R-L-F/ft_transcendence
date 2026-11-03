// configure Playwright
// Importe defineConfig, qui aide à écrire une configuration Playwright correctement reconnue par TypeScript
// Indique où se trouvent tes fichiers de tests. Le chemin est relatif au dossier frontend
// Définit le délai maximal d’un test à 10 secondes (par défaut 30s)
// defini l'adresse de base du site web à tester, pour ne pas répéter l'URL dans chaque test
// Autorise les certificats HTTPS non reconnus

import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './src/tests/Playwright',
  timeout: 10_000,
  use: {
    baseURL: 'https://localhost:8443',
    ignoreHTTPSErrors: true,
  },
})