import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // Installability only — no offline/precaching. The service worker exists
      // purely because browsers require one registered before showing an install
      // prompt; dashboard data is real-time and intentionally not cached.
      registerType: 'autoUpdate',
      injectRegister: null,
      workbox: {
        globPatterns: [],
        // Skip the "no assets matched" warning workbox-build would otherwise raise
        // since globPatterns is intentionally empty (nothing to precache).
        globIgnores: ['**/*'],
      },
      manifest: {
        name: 'GiftuPoint Dashboard',
        short_name: 'GiftuPoint',
        start_url: '/dashboard',
        scope: '/dashboard',
        display: 'standalone',
        theme_color: '#925ED1',
        background_color: '#925ED1',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  base: '/',
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
    css: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
    },
  },
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
  resolve: {
    extensions: ['.js', '.jsx', '.ts', '.tsx']
  },
  esbuild: {
    loader: 'tsx',
    include: /src\/.*\.[tj]sx?$/,
    exclude: []
  },
  optimizeDeps: {
    esbuildOptions: {
      loader: {
        '.js': 'jsx',
        '.ts': 'tsx',
        '.tsx': 'tsx'
      }
    }
  }
})
