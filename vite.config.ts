import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { fileURLToPath } from 'node:url';

// jsPDF can optionally load these for HTML/SVG rendering, which this app does not use.
const empty = fileURLToPath(new URL('./src/lib/empty.ts', import.meta.url));

export default defineConfig({
  plugins: [react(), viteSingleFile()],
  resolve: { alias: { html2canvas: empty, dompurify: empty, canvg: empty } },
});
