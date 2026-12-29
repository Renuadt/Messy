import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { localOcr } from './scripts/local-ocr.ts';

export default defineConfig({
  base: './',
  plugins: [react(), localOcr()],
  server: { host: '127.0.0.1' },
  preview: { host: '127.0.0.1' },
});
