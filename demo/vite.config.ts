import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',  // This allows access from your network (important for ngrok)
    port: 5173,
    allowedHosts:['8fd10b8c73ee.ngrok-free.app']
  }
})