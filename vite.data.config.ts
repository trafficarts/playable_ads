import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    target: 'es2018',
    outDir: 'dist',
    emptyOutDir: false,
    sourcemap: false,
    minify: false,
    cssCodeSplit: false,
    modulePreload: false,
    lib: {
      entry: 'src/playableData.ts',
      formats: ['es'],
      fileName: () => 'playable-data.js'
    },
    rollupOptions: {
      output: {
        entryFileNames: 'playable-data.js',
        inlineDynamicImports: true
      }
    }
  }
});
