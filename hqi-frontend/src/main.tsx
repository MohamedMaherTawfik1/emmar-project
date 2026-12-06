import { StrictMode, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import './legacy/legacy.css';
import './styles/react.css';
import './styles/emaar/tokens.css';
import './styles/emaar/theme.css';
import './s01/s01.css';

const mode = import.meta.env.VITE_APP_MODE || 'api';
const guest = new URLSearchParams(location.search).get('complaint') === '1';
const Application = mode === 'api' ? guest ? lazy(() => import('./s02/GuestComplaints')) : lazy(() => import('./s01/S01App')) : mode === 'legacy' ? lazy(() => import('./legacy-entry')) : null;
async function start() {
  if (mode === 'api' && 'serviceWorker' in navigator) {
    const registration = await navigator.serviceWorker.getRegistration('/');
    if (registration) { const controlled = !!navigator.serviceWorker.controller; await registration.unregister(); if (controlled) { location.reload(); return; } }
  }
  createRoot(document.getElementById('root')!).render(<StrictMode><Suspense fallback={<div className="auth"><div className="auth-card">جارٍ التحميل…</div></div>}>{Application ? <Application /> : <div role="alert">إعداد وضع التطبيق غير صالح.</div>}</Suspense></StrictMode>);
}
void start();
