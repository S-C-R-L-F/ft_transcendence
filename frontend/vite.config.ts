import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import Components from 'unplugin-vue-components/vite'
import {BootstrapVueNextResolver} from 'bootstrap-vue-next/resolvers'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    Components({
      resolvers: [
        BootstrapVueNextResolver({
          aliases: {
            BInput: 'BFormInput',
          },
        }),
      ],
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
      // nginx exposes the application on HTTPS port 8443
      clientPort: 8443,
    },
  },
    test: {
    // ... vos autres configurations existantes ...
    exclude: [
      '**/node_modules/**',
      '**/dist/**',
      '**/src/tests/Playwright/**', // Adaptez ce chemin selon l'emplacement exact de vos tests Playwright
      '**/src/tests/Vitest_Front_Alone/A_supprimer'
    ],
  },
})