import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '^/$': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      '/explorer/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      '/about': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      '/posts': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      '/static': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
})