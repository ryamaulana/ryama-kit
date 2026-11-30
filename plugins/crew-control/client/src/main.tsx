import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { AppRoutes } from './app/routes.js';
import './ui/styles/tokens.css';
import './ui/styles/fonts.css';
import './ui/styles/base.css';

// Tanpa ini serviceWorker.ready (usePush) tidak pernah selesai. Gagal daftar: aplikasi tetap jalan.
if ('serviceWorker' in navigator) void navigator.serviceWorker.register('/sw.js').catch((e) => console.warn('service worker gagal didaftarkan', e));

createRoot(document.getElementById('root')!).render(<BrowserRouter><AppRoutes /></BrowserRouter>);
