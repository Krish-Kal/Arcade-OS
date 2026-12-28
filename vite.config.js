import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const statsPlugin = require('./electron/statsPlugin.cjs')
export default defineConfig({
  plugins: [react(), statsPlugin()],
  base: './',

  server: {
    port: 5173
  },

  build: {
    outDir: 'dist',
    emptyOutDir: true,

    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        splash: resolve(__dirname, 'splash.html')
      }
    }
  }
})