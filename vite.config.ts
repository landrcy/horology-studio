import { defineConfig } from 'vite';

export default defineConfig({
  base: '/horology-studio/',
  build: {
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 900,
  },
});
