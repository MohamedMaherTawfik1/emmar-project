import { useEffect } from 'react';
import { installBootGuard } from './boot';
import { installReactViews } from './bridge/reactViews';
import { installDocs } from './reports';
import { installModals } from './modals';
import { reactViews, splitViews } from './views';
import { installShell, Shell } from './shell';
import { repaintAsked } from './shell/store';

let started = false;

/**
 * The page (src/shell) and the screens are React; src/core/main.ts starts the app's logic (sign-in, data, actions).
 * Screens listed in src/views/index.ts are swapped in before the first render.
 */
export function App() {
  useEffect(() => {
    // React StrictMode runs effects twice in development; the app's logic must start once
    if (started) return;
    started = true;
    installShell(); // the shell parts the app's logic asks to redraw
    installBootGuard();
    installDocs(); // the report documents the app's logic calls
    installModals(); // the dialogs the app's logic opens by name
    window.__hqiReady = (h) => { installReactViews(h, reactViews, splitViews); repaintAsked(); };
    // the app's logic (src/core) starts last, as the legacy script did: sign-in, the data, the page
    import('./core/main').catch((e) => window.__bootFail?.('تعذّر تحميل ملفات الموقع. أعيدي المحاولة.', e));
  }, []);

  return <div style={{ display: 'contents' }}><Shell /></div>;
}
