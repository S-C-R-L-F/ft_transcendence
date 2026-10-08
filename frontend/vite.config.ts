import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  // Dev Server behind nginx (HTTPS on port 8443)
  server: {
    hmr: {
	// nav couldn't reach port 8443 (nginx)
	// reload auto connec should pass by :
	clientPort: 8443,
    },
  },
})
