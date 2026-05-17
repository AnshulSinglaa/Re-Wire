import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
  proxy: {
    '/api/auth': {
      target: 'http://localhost:4000',
      changeOrigin: true,
    },
    '/api/listings': {
      target: 'http://localhost:4000',
      changeOrigin: true,
    },
    '/api/repair-shops': {
      target: 'http://localhost:4000',
      changeOrigin: true,
    },
    '/api/chat': {
      target: 'http://localhost:4000',
      changeOrigin: true,
    },
    '/api/eco-points': {
      target: 'http://localhost:4000',
      changeOrigin: true,
    },
    '/api/pickups': {
      target: 'http://localhost:4000',
      changeOrigin: true,
    },
    '/api/analyze': {
      target: 'http://localhost:5000',
      changeOrigin: true,
    }
  }
}
})