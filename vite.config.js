import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import basicSsl from '@vitejs/plugin-basic-ssl'

const useHttps = globalThis.process?.env?.VITE_HTTPS === 'true'

// https://vite.dev/config/
export default defineConfig({
  plugins: useHttps ? [react(), basicSsl()] : [react()],
  envPrefix: ['VITE_', 'SARVAM_'],
  server: {
    host: '0.0.0.0',
    port: useHttps ? 5174 : 5173,
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
  },
})
