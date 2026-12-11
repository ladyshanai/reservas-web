/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

const DEFAULT_API_TARGET = 'http://127.0.0.1:8080'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Empty prefix: reads non-VITE_ variables too. They are only used here (Node side)
  // and are never bundled into the browser code.
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      // Fails instead of silently moving to another port: the backend CORS allows only this origin.
      strictPort: true,
      proxy: {
        // The browser sees a single origin, so the HttpOnly session cookie and the CSRF cookie just work.
        '/api': { target: env.API_PROXY_TARGET || DEFAULT_API_TARGET },
      },
    },
    build: {
      // Do not ship source maps to production.
      sourcemap: false,
    },
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      css: false,
      restoreMocks: true,
      env: { VITE_COMPANY_SLUG: 'test-company' },
    },
  }
})
