import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
		testDir: './src/tests/Playwright',
		timeout: 30_000,

		workers: 1,
		retries: 0,

		// Result in Logs Actions
		reporter: [
				['list'],
				['html', { outputFolder: 'report-playwright', open: 'never' }],
			],

		use: {
				baseURL: 'https://localhost:8443',
				ignoreHTTPSErrors: true,
				trace: 'retain-on-failure',
				screenshot: 'only-on-failure',
				video: 'off',
		},

		// Choice Nav : Chromium
		projects: [
			{
				name: 'chromium',
				use: { ...devices['Desktop Chrome'] },
			},
		],
	})

