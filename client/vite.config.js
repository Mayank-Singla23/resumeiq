import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // The API only accepts requests from this exact address (CORS), so fail
    // loudly if the port is taken instead of silently moving to 5174.
    strictPort: true,
  },
});
