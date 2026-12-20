import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  worker: {
    format: 'es',
  },
  optimizeDeps: {
    exclude: ['pdfjs-dist'],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom', 'zustand'],
          'ui-vendor': ['lucide-react', 'qrcode'],
          'pdf-lib-vendor': ['pdf-lib', '@pdf-lib/fontkit', 'fflate'],
          'pdfjs-vendor': ['pdfjs-dist'],
        },
      },
    },
  },
});
