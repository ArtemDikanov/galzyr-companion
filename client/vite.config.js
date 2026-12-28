import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // Разрешает доступ с других устройств в домашней сети (телефонов)
    port: 5173
  }
})



