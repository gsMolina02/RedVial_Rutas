import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// base relativa: el resultado de "npm run build" puede servirse desde cualquier carpeta estática.
export default defineConfig({
  base: './',
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    restoreMocks: true,
  },
});
