import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

/** The build is one self-contained HTML file: it opens with a double click, with no server. */
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  server: { port: 5342, strictPort: false },
  build: { target: 'es2022' },
});
