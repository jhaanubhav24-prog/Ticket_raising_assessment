import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The frontend runs on port 5173 and the backend on port 3000.
// The proxy forwards every /api request to the backend, so the browser
// thinks both live on the same address. That means no CORS or cookie problems.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
});
