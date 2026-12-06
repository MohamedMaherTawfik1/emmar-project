import { useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';

/*
 * The shell's own state: which screen shows (loading, sign-in, setup, the app), which sign-in form is open, the
 * version line, and a counter per part of the rail. The original app wrote these parts as HTML; now its
 * renderNav / renderSync / tickClock / renderPrefs / renderNotice / showScreen / authMode call window.__hqiShell,
 * and the React parts read the legacy state through the bridge and draw themselves.
 *
 * Each part has its own counter, so a part is redrawn exactly when legacy asked for it (the menu's counts, for
 * instance, still refresh with renderNav as before, not with every clock tick). Updates are flushed at once: legacy
 * code right after renderNav() and the rest expects the new markup in place.
 */

export type Part = 'nav' | 'who' | 'prefs' | 'sync' | 'clock' | 'notice' | 'auth' | 'screen' | 'ver';
export type Screen = 'boot' | 'login' | 'setup' | 'app';
export type AuthMode = 'login' | 'otp' | 'otpmail' | 'forgot' | 'first';

interface State { screen: Screen; auth: AuthMode; ver: string; d1: boolean; ticks: Record<Part, number> }
let st: State = {
  screen: 'boot', auth: 'login', ver: '', d1: false,
  ticks: { nav: 0, who: 0, prefs: 0, sync: 0, clock: 0, notice: 0, auth: 0, screen: 0, ver: 0 },
};
const listeners = new Set<() => void>();
const sub = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

function commit(next: Partial<State>, parts: Part[]) {
  const ticks = { ...st.ticks };
  parts.forEach((p) => { ticks[p]++; });
  st = { ...st, ...next, ticks };
  flushSync(() => listeners.forEach((l) => l()));
}

/** redraws the given parts of the shell (all when none is given) */
export function paint(...parts: Part[]) {
  commit({}, parts.length ? parts : (Object.keys(st.ticks) as Part[]));
}
/** once the legacy bridge is in place: redraw the parts legacy already asked for before it was there */
export function repaintAsked() {
  commit({}, (Object.keys(st.ticks) as Part[]).filter((p) => st.ticks[p] > 0));
}
export const setScreen = (screen: Screen) => commit({ screen }, ['screen']);
export const setAuthMode = (auth: AuthMode) => commit({ auth }, ['auth']);
export function setVer(ver: string | null, d1?: boolean) {
  commit({ ...(ver != null ? { ver } : {}), ...(d1 ? { d1: true } : {}) }, ['ver']);
}

/** the counter of one part: a component that reads it redraws when legacy repaints that part */
export const usePart = (p: Part) => useSyncExternalStore(sub, () => st.ticks[p]);
export const useScreen = () => useSyncExternalStore(sub, () => st.screen);
export const useAuthMode = () => useSyncExternalStore(sub, () => st.auth);
export const useVer = () => useSyncExternalStore(sub, () => (st.ver ? `${st.ver}${st.d1 ? '|d1' : ''}` : ''));

/** the legacy bridge is in place (the legacy script has finished loading) */
export const ready = () => !!window.HQI;

declare global {
  interface Window {
    __hqiShell?: {
      paint(...parts: Part[]): void; screen(s: Screen): void; authMode(m: AuthMode): void; navGrp(g: string): void;
      ver(v: string | null, d1?: boolean): void;
    };
  }
}
