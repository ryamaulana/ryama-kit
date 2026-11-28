// Pratinjau layar Gedung (bukan bagian aplikasi): npx vite docs/bukti/ui-gedung-audit/pratinjau --config docs/bukti/ui-gedung-audit/pratinjau/vite.config.ts
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const proyek = path.resolve(__dirname, '../../../..');
export default defineConfig({
  root: __dirname,
  publicDir: path.join(proyek, 'client/public'),
  plugins: [react()],
  server: { port: 5196, fs: { allow: [proyek] } },
});
