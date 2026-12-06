import { Component, useSyncExternalStore, type ComponentType, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { hqi } from '../bridge/hqi';
import { reactViews } from '../views';

/*
 * The page inside #view, and the hash router.
 *
 * Every page is a React screen now (src/views). The app's logic (src/core) still decides WHICH page (its `cur`, changed by the
 * account's role, a delegation, a finished round…) and asks for it with V[cur].shell(), as before; the page host
 * below draws it. Each shell() is a fresh page, as it was (filters and open panels kept by legacy state survive; the
 * page's own React state starts over), so the page is keyed by the shell count.
 *
 * The hash (#today, #complaints…) is read here: a link or the back button changes it, and the router picks the page
 * the account may open (else its first page), redirects the old #sopf link, then draws it like legacy route() did.
 */

let page: { key: string | null; n: number } = { key: null, n: 0 };
const listeners = new Set<() => void>();
const sub = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** draws the page `key` (null: none) at once — legacy code right after shell() expects it in place */
export function showPage(key: string | null) {
  page = { key, n: page.n + 1 };
  flushSync(() => listeners.forEach((l) => l()));
}
export const currentPage = () => page.key;

/**
 * A page that fails to draw leaves the page empty, and the menu and the rest of the app keep working (as when each
 * page had its own root). The error still reaches the browser's error handling, so it is seen and reported.
 */
class PageBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) { setTimeout(() => { throw e; }); }
  render() { return this.state.failed ? null : this.props.children; }
}

export function PageHost() {
  const p = useSyncExternalStore(sub, () => page);
  const View: ComponentType | undefined = p.key ? reactViews[p.key] : undefined;
  return View ? <PageBoundary key={p.n}><div data-react-view={p.key!}><View /></div></PageBoundary> : null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/** the hash changed (a link, the back button, code setting location.hash): open that page (legacy route) */
export function route() {
  if (!window.HQI) return;
  const h = hqi() as Any;
  let k = location.hash.slice(1);
  if (k === 'sopf') { k = 'audr'; h.AUR.kind = 'sop'; h.AUR.tab = 'c'; history.replaceState(null, '', '#audr'); }
  h.setCur(h.VIEWS[k] && h.viewAllowed(k) ? k : h.firstView());
  h.fullRender();
  // the page slides in again on each visit
  const vw = document.getElementById('view');
  if (vw) { vw.classList.remove('enter'); void vw.offsetWidth; vw.classList.add('enter'); }
  window.scrollTo(0, 0);
}

export function installRouter() {
  addEventListener('hashchange', route);
}
