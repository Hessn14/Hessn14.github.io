import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/**
 * Proxy de développement : contourne CORS en relayant les appels ESPN
 * (et BALLDONTLIE si une clé est fournie) via le serveur Vite.
 * La clé BALLDONTLIE reste côté serveur : elle n'est jamais envoyée au navigateur.
 */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const bdlKey = env.BALLDONTLIE_API_KEY || ''

  const strip = (prefix) => (path) => path.replace(new RegExp(`^${prefix}`), '')

  const proxy = {
    '/api/espn-site': {
      target: 'https://site.api.espn.com',
      changeOrigin: true,
      rewrite: strip('/api/espn-site'),
    },
    '/api/espn-cdn': {
      target: 'https://cdn.espn.com',
      changeOrigin: true,
      rewrite: strip('/api/espn-cdn'),
    },
  }

  if (bdlKey) {
    proxy['/api/bdl'] = {
      target: 'https://api.balldontlie.io',
      changeOrigin: true,
      rewrite: strip('/api/bdl'),
      headers: { Authorization: bdlKey },
    }
  }

  return {
    plugins: [react(), tailwindcss()],
    define: {
      __BDL_ENABLED__: JSON.stringify(Boolean(bdlKey)),
    },
    server: { proxy, port: 5173 },
    preview: { proxy, port: 4173 },
  }
})
