import { defineConfig } from 'vite';

export default defineConfig({
  publicDir: 'public',
  build: {
    rollupOptions: {
      input: {
        background: 'src/background.ts',
        foreground: 'src/foreground.ts',
        'only-video': 'src/only-video.css'
      },
      output: {
        entryFileNames: '[name].js',
        assetFileNames: '[name][extname]',
        // Each click reinjects this classic script into the same isolated world.
        banner: chunk => chunk.name === 'foreground' ? '(() => {' : '',
        footer: chunk => chunk.name === 'foreground' ? '})();' : ''
      }
    },
    outDir: 'dist',
    emptyOutDir: true
  }
});
