import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { offline, recordingsSize } from './scripts/offline-plugin.ts';

export default defineConfig({
  plugins: [react(), tailwindcss(), offline()],
  define: { __RECORDINGS_MB__: recordingsSize() },
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: { include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'] },
});
