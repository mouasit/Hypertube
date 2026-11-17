import path from 'path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  publicDir: 'src/assets',
  server: {
    // The server's CORS allowlist hardcodes this origin. Without strictPort
    // Vite silently moves to 5174 when 5173 is busy, and every request fails
    // CORS for no visible reason.
    port: 5173,
    strictPort: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
