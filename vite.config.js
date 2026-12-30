import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Vercel serves from the domain root. Keep relative assets for subfolder hosts.
  base: process.env.VERCEL ? '/' : './',
});
