import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
// Dev proxy avoids CORS: /api -> backend. Set VITE_API_BASE_URL to call a backend directly instead.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5174, proxy: { '/api': process.env.VITE_PROXY_TARGET || 'http://localhost:5000' } },
});
