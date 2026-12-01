import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'
import path from 'path'
import { copyFileSync } from "fs";

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    VitePWA({
      registerType: 'autoUpdate',
      disable: true,
      includeAssets: ['favicon.ico', 'vite.svg'],
      manifest: {
        name: 'BGT PWA',
        short_name: 'BGT',
        description: 'Board games tracker migrated to Vite PWA',
        theme_color: '#9A67BD',
        icons: [
          {
            src: '/favicon.ico',
            sizes: '64x64 32x32 24x24 16x16',
            type: 'image/x-icon'
          }
        ]
      }
    }),
    {
      name: "copy-version",
      closeBundle() { 
        // Copia VERSION al dist/ para que Nginx lo sirva 
        copyFileSync("VERSION", "dist/VERSION"); 
      },
    },
  ],
  resolve: {
    alias: [
      {
        find: '@',
        replacement: path.resolve(__dirname, './src')
      }
    ]
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    proxy: {
      // Desarrollo local con login (ver docs/desarrollo-local.md): el token y la API pasan por este proxy porque
      // Authelia solo habilita CORS para origins https y localhost:3000 es http.
      '/auth': {
        target: 'https://auth.lonqui.local',
        rewrite: (path) => path.replace(/^\/auth/, ''),
        secure: false,
        changeOrigin: true,
      },
      '/api': {
        target: 'https://bgt-api.lonqui.local',
        secure: false,
        changeOrigin: true,
      },
    },
  },
  // @ts-ignore - test property is from Vitest, not included in base Vite types
  test: {
    globals: true,
    environment: "jsdom",
    alias: [
      {
        find: 'vuetify/styles',
        replacement: path.resolve(__dirname, '__mocks__/styleMock.js'),
      }
    ],
    setupFiles: ['./src/tests/setup.ts', './src/tests/utils/createRouterMock.ts'],
    poolOptions: {
      threads: {
        singleThread: true,
      }
    },
    server: {
      deps: {
        inline: ["vuetify"]
      }
    },
  }
})
