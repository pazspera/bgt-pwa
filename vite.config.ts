import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'
import path from 'path'
import { copyFileSync } from "fs";

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [
    vue(),
    // Para apagar la PWA no alcanza con sacar el plugin: los celulares conservan el service worker instalado. Hay que
    // publicar una versión con selfDestroying: true.
    VitePWA({
      // 'prompt': la versión nueva espera a que el usuario la acepte (aviso en la campana, useAppUpdate.ts). Con 'autoUpdate' la página se
      // recarga sola y se pierde lo que estuviera cargando.
      registerType: 'prompt',
      injectRegister: false,
      manifest: {
        id: '/',
        name: 'Board Game Tracker',
        short_name: 'BGT',
        description: 'Llevá el registro de tu ludoteca, tus jugadores y tus partidas.',
        lang: 'es',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        // Mismo verde que las barras de la app (surface del tema oscuro, NEUTRAL_800 en main.ts).
        theme_color: '#36453D',
        background_color: '#242E28',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,svg,png,woff,woff2}'],
        // config.js cambia entre dev y prod con la misma imagen: nunca en el precache (ver abajo).
        globIgnores: ['config.js', 'mockServiceWorker.js'],
        // Desde la primera visita guarda las miniaturas, sin esperar a otra carga.
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//, /^\/auth\//, /^\/config\.js$/, /^\/VERSION$/],
        runtimeCaching: [
          {
            // Siempre la del servidor; la copia es para abrir la app sin conexión.
            urlPattern: ({ sameOrigin, url }) => sameOrigin && url.pathname === '/config.js',
            handler: 'NetworkFirst',
            options: { cacheName: 'bgt-config', networkTimeoutSeconds: 3 },
          },
          {
            // Miniaturas de los juegos. BGG no manda CORS: las respuestas son opacas (status 0). edge tiene que permitir
            // este dominio en connect-src (local-dev-stack, nginx_csp_bgt).
            urlPattern: /^https:\/\/cf\.geekdo-images\.com\//,
            handler: 'CacheFirst',
            options: {
              cacheName: 'bgt-miniaturas',
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 300, maxAgeSeconds: 30 * 24 * 60 * 60, purgeOnQuotaError: true },
            },
          },
        ],
      },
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
        // DEV_API_TARGET (.env.local): otra API, por ejemplo una local. Sin el prefijo VITE_, no llega al navegador.
        target: loadEnv(mode, process.cwd(), 'DEV_API_').DEV_API_TARGET || 'https://bgt-api.lonqui.local',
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
}))
