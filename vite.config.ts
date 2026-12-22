import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Tauri 2 expects a fixed dev port (5173) and clears screen disabled so Rust logs stay visible.
export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  server: {
    port: 5173,
    strictPort: true,
    host: process.env.TAURI_DEV_HOST || false,
  },
});
