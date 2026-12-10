import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Le proxy /api redirigera vers le backend ASP.NET Core quand il sera prêt.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': { target: 'http://localhost:5080', changeOrigin: true },
    },
  },
})
