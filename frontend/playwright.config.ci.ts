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
			// { 
			// 	name: 'firefox', 
			// 	use: { ...devices['Desktop Firefox'] } 
			// },
// besoin d'installer Edge
// sudo dnf config-manager addrepo --from-repofile=https://packages.microsoft.com/yumrepos/edge/config.repo
// sudo dnf install microsoft-edge-stable
			// { 
			// 	name: 'microsoft-edge', 
			// 	use: { ...devices['Desktop Edge'], channel: 'msedge' } 
			// },
// besoin d'installer opera Developer version Fedora
// https://www.opera.com/fr/download
			// { 
			// 	name: 'opera', 
			// 	use: { ...devices['Desktop Chrome'], 
			// 		launchOptions: { executablePath: '/usr/lib64/opera-developer/opera-developer'}},
			// }
		],
	})

