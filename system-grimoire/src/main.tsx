import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.css';

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);

// Abre sem internet quando instalado. Só no site hospedado: nunca em desenvolvimento nem dentro de um iframe.
if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol.startsWith('http') && isSecureContext && window.top === window.self) {
  navigator.serviceWorker.register('./sw.js').catch(() => { /* sem modo offline; o resto funciona igual */ });
}
