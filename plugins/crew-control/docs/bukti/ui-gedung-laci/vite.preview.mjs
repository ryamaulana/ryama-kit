import react from '@vitejs/plugin-react';
export default { root: new URL('./preview/', import.meta.url).pathname.slice(1), plugins: [react()], base: './', publicDir: new URL('../../../client/public/', import.meta.url).pathname.slice(1), server: { fs: { strict: false }, port: 5199 }, build: { outDir: 'dist', emptyOutDir: true } };
