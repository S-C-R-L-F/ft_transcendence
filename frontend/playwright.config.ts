
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './src/tests/Playwright',
  timeout: 30_000,

  workers: 1,
  
  reporter: [
    ['list'],
  ],

  use: {
    baseURL: 'https://localhost:8443',
    ignoreHTTPSErrors: true,
    trace: 'off',
    screenshot: 'off',
    video: 'off',


    launchOptions: {
      slowMo: 150,
    },
  },
})

// run ces cmds depuis le directory frontend avant d'envoyer les test
// il faut que les utilisateurs existe en local bien sur
// les export ne sont valable que le temps du session de terminal
// cad nouveau terminal ouvert = faut relancer les cmds
// export E2E_USER_EMAIL="your_first_account_email"
// export E2E_USER_PASSWORD="your_first_account_password"
// export E2E_USER2_EMAIL="your_second_account_email"
// export E2E_USER2_PASSWORD="your_second_account_password"