import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// base relativa: el resultado de "npm run build" puede servirse desde cualquier carpeta estática.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        // Las librerías del mapa en un archivo propio: cambian poco y el navegador lo guarda en caché.
        manualChunks: {
          mapa: ['leaflet', 'react-leaflet'],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    restoreMocks: true,
  },
});
