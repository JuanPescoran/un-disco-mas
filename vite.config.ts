import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { publicacion } from './complemento-publicacion'

export default defineConfig({
  base: './',
  plugins: [react(), publicacion()],
  build: { chunkSizeWarningLimit: 600, assetsInlineLimit: 0 },
})
