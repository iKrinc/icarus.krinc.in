import { defineConfig } from 'vite';

export default defineConfig({
  base: '/',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    minify: 'esbuild',
    // Phaser is intentionally large — suppress the default 500 kB warning
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      output: {
        // Split Phaser into its own chunk — improves cache hit rate on redeploys
        manualChunks: {
          phaser: ['phaser'],
        },
      },
    },
  },
  server: {
    port: 3004,
    open: true,
  },
});
