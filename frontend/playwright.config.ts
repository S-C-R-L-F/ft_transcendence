// configure Playwright
// Importe defineConfig, qui aide à écrire une configuration Playwright correctement reconnue par TypeScript
// Indique où se trouvent tes fichiers de tests. Le chemin est relatif au dossier frontend
// Définit le délai maximal d’un test à 10 secondes (par défaut 30s)
// defini l'adresse de base du site web à tester, pour ne pas répéter l'URL dans chaque test
// Autorise les certificats HTTPS non reconnus

import { defineConfig, devices } from '@playwright/test'
import * as path from 'path';

export default defineConfig({
  testDir: './src/tests/Playwright',
  timeout: 30_000,
  workers: 1,           // un seul test à la fois
	fullyParallel: false, // pas de parallélisme entre les tests d'un même fichier
  
  // reporter: 'dot', // 'dot' affiche juste des points, ultra léger
  // outputDir: 'test-results/',// empéche d'écrir dans le dossier test-results (crée par défaut)
  reporter: [
    ['list'], // Affiche toujours les résultats dans le terminal
    // ['json', { outputFile: 'results.json' }], // Sauvegarde automatique en JSON _ A utiliser par un script 
    
	// Sauvegarde dans le dossier classique du projet sur la VM
    // ['html', { 
    //   outputFolder: '/home/celine/Bureau/Dossier_Partage/resultats/playwright-report', 
    //   open: 'never' 
    // }],

    // Sauvegarde simultanée dans le dossier partagé (accessible sur ton PC)
    // ['html', { 
    //   outputFolder: '/home/celine/Bureau/NouveauNewWEB0_T_front/frontend/src/tests/resultats/playwright-report',
    //   open: 'never' }], // Génère un rapport HTML interactif
    // ['./src/tests/Playwright/Resultat/colored-reporter.ts']
  ],

  use: {
    baseURL: 'https://localhost:8443',
    ignoreHTTPSErrors: true,
    trace: 'off', // Désactive enregistrement  traces pour accélérer tests et économiser espace disque
    screenshot: 'off', // Désactive les captures d'écran automatiques
    video: 'off', // Désactive l'enregistrement des vidéos
    launchOptions: {
      slowMo: 150, // Ralentit chaque action (clic, frappe, etc.) de 150 millisecondes
    },
    
  },

// Test sur Google Chrome
  // projects: [
  //   {
  //     name: 'google-chrome',
  //     use: { 
  //       ...devices['Desktop Chrome'], 
  //       // Force l'utilisation du vrai Google Chrome installé sur le système
  //       channel: 'chrome' 
  //     },
  //   },
  // ],
// // Test sur firefox
//     projects: [
//     {
//       name: 'firefox',
//       use: { ...devices['Desktop Firefox'] },
//     },
//   ],
// // Test sur webkit (Safari)
//     projects: [
//     {
//       name: 'webkit',
//       use: { ...devices['Desktop Safari'] },
//     },
//   ],
// // Test sur mobile (Pixel 5)
//     projects: [
//     // Optionnel : tester aussi sur mobile si besoin
//     {
//       name: 'Mobile Chrome',
//       use: { ...devices['Pixel 5'] },
//     },
//   ],
// // Test sur microsoft edge
//     projects: [
//     {
//       name: 'microsoft-edge',
//       use: { 
//         ...devices['Desktop Edge'], 
//         channel: 'msedge' // Utilise le vrai Edge installé sur le système
//       },
//     },
//   ],
})