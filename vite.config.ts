import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { offline, recordingsSize } from './scripts/offline-plugin.ts';
import { preloadFirstPage } from './scripts/preload-plugin.ts';

export default defineConfig({
  plugins: [react(), tailwindcss(), preloadFirstPage(), offline()],
  define: { __RECORDINGS_MB__: recordingsSize() },
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // One fixed address: progress is stored per address, so the port must not move.
  server: { port: 5174, strictPort: true },
  test: { include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'] },
});
