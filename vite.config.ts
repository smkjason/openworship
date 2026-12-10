import path from 'node:path';
import { defineConfig } from 'vite';

// Renderer build (operator + output pages). Main and preload are built by
// Scripts/electron-build.mjs.
export default defineConfig({
  root: path.resolve(import.meta.dirname, 'src/renderer'),
  base: './',
  build: {
    outDir: path.resolve(import.meta.dirname, 'dist/renderer'),
    emptyOutDir: true,
    target: 'chrome140',
    rolldownOptions: {
      input: {
        operator: path.resolve(import.meta.dirname, 'src/renderer/operator/index.html'),
        output: path.resolve(import.meta.dirname, 'src/renderer/output/index.html'),
      },
    },
  },
  server: { port: 5173, strictPort: true },
});
