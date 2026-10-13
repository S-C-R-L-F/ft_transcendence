import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import Components from 'unplugin-vue-components/vite'
import {BootstrapVueNextResolver} from 'bootstrap-vue-next/resolvers'
import vueDevTools from 'vite-plugin-vue-devtools'

Components({
  resolvers: [
    BootstrapVueNextResolver({
      aliases: {
        BInput: 'BFormInput',
      },
    }),
  ],
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    Components({
     resolvers: [BootstrapVueNextResolver()],
    }),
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
