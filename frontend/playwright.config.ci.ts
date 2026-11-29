import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
		testDir: './src/tests/Playwright',
		timout: 30_000,

		// Result in Logs Actions
		reporter: 'list',

		use: {
				baseURL: 'https://localhost:8443',
				ignoreHTTPSErrors: true,
				trace: 'on-first-retry',
				screenshot: 'only-on-failure',
				video: 'off',
				// Remove slowMo in CI
		},

		// Choice Nav : Chromium
		project: [
			{
				name: 'chromium',
				use: { ...devices['Desktop Chrome'] },
			},
		],
	})

