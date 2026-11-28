// Pratinjau layar Kota (bukan bagian aplikasi): npx vite docs/bukti/ui-kota-audit/pratinjau --config docs/bukti/ui-kota-audit/pratinjau/vite.config.ts
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const proyek = path.resolve(__dirname, '../../../..');
export default defineConfig({
  root: __dirname,
  publicDir: path.join(proyek, 'client/public'),
  plugins: [react()],
  server: { port: 5197, fs: { allow: [proyek] } },
});
