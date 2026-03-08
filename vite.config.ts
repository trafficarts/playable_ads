import path from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig(({ command }) => ({
  base: '',
  resolve: {
    alias: {
      '@runtime-config': path.resolve(
        __dirname,
        command === 'build' ? 'src/runtimeConfig.prod.ts' : 'src/runtimeConfig.ts'
      )
    }
  },
  build: {
    target: 'es2018',
    outDir: 'dist',
    sourcemap: false,
    minify: 'terser',
    cssCodeSplit: false,
    modulePreload: false,
    terserOptions: {
      compress: {
        module: true,
        passes: 3,
        toplevel: true
      },
      format: {
        comments: false
      },
      mangle: {
        toplevel: true
      }
    },
    rollupOptions: {
      output: {
        // Ensure a single JS chunk so we can safely inline it.
        inlineDynamicImports: true,
        manualChunks: undefined
      }
    }
  }
}));
