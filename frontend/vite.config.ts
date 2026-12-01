import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: '/ref-manager-platform/',
  css: {
    minify: false
  },
  build: {
    minify: 'esbuild'
  }
})
