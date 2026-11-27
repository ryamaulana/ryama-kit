import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { AppRoutes } from './app/routes.js';
import './ui/styles/tokens.css';
import './ui/styles/fonts.css';
import './ui/styles/base.css';

createRoot(document.getElementById('root')!).render(<BrowserRouter><AppRoutes /></BrowserRouter>);
