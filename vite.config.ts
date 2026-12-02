import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig(({ command }) => ({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [react(), {
    name: 'production-csp',
    transformIndexHtml(html) {
      if (command !== 'build') return html
      const policy = "default-src 'self'; script-src 'self' https://js.puter.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.puter.com; font-src 'self'; connect-src 'self' https://api.wanikani.com https://puter.com https://*.puter.com wss://*.puter.com; frame-src https://puter.com https://*.puter.com; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self' https://puter.com https://*.puter.com"
      return html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*\/>/, `<meta http-equiv="Content-Security-Policy" content="${policy}" />`)
    },
  }],
}))
