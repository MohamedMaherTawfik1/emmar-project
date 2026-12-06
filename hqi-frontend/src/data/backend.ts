import type { Db } from './types';

/*
 * Which database the site runs on, and the empty database of the demo (legacy DB_BACKEND, SVC_URL, d1Wanted,
 * dbMainNow, demoDB).
 *
 * The main database is Firebase or D1. The messaging service knows which one is current (/health → dbMain), and a
 * device remembers the last answer (localStorage hqi_dbm). `?db=d1` / `?db=firebase` in the link overrides it for
 * the visit (kept in sessionStorage).
 */

/** the default when nothing else says otherwise */
export const DB_BACKEND: 'firebase' | 'd1' = 'firebase';
/** the messaging service's link, used when this device hasn't saved one yet (settings/public.otpUrl is the place to change it) */
export const SVC_URL = 'https://emaar-otp.alshareefloomy.workers.dev';

/** this device should open on D1 */
export function d1Wanted(): boolean {
  try {
    const q = new URLSearchParams(location.search).get('db');
    if (q) sessionStorage.setItem('hqi_db', q);
    return (sessionStorage.getItem('hqi_db') || localStorage.getItem('hqi_dbm') || DB_BACKEND) === 'd1';
  } catch {
    return DB_BACKEND === 'd1';
  }
}

/** the main database as the messaging service sees it ('d1' | 'firebase'); asked up to `tries` times, 8 s apart, until it answers `want` */
export async function dbMainNow(u: string, want: string, tries = 1): Promise<string> {
  for (let i = 0; i < tries; i++) {
    if (i) await new Promise((r) => setTimeout(r, 8000));
    try {
      const h = await fetch(u + '/health', { cache: 'no-store' }).then((r) => r.json());
      const m = h.dbMain ? 'd1' : 'firebase';
      if (m === want || i === tries - 1) return m;
    } catch {
      if (i === tries - 1) return '';
    }
  }
  return '';
}

/** the demo's database: reads find nothing and writes go nowhere (the demo keeps its records in memory) */
export function createDemoDb(): Db {
  const meta = { hasPendingWrites: false, fromCache: false };
  const snap = (id: string) => ({ id, exists: false, data: () => undefined, metadata: meta });
  const qs = { docs: [], empty: true, size: 0, forEach() {}, docChanges: () => [] };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const later = (a: any, b: any, v: unknown) => { const fn = typeof a === 'function' ? a : b; setTimeout(() => fn && fn(v), 0); return () => {}; };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const doc = (id = 'd' + Math.random().toString(36).slice(2, 8)): any => ({
    id, set: async () => {}, update: async () => {}, delete: async () => {},
    get: async () => snap(id), onSnapshot: (a: unknown, b: unknown) => later(a, b, snap(id)), collection: () => col(),
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const col = (): any => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const c: any = {
      doc: (id?: string) => doc(id), add: async () => doc(), where: () => c, orderBy: () => c, limit: () => c, startAfter: () => c,
      get: async () => qs, onSnapshot: (a: unknown, b: unknown) => later(a, b, qs),
    };
    return c;
  };
  return {
    collection: () => col(), doc: () => doc(),
    batch: () => ({ set() {}, update() {}, delete() {}, commit: async () => {} }),
    runTransaction: async (fn) => fn({ get: async () => snap('t'), set() {}, update() {}, delete() {} }),
    waitForPendingWrites: async () => {}, enablePersistence: async () => {}, settings() {}, useEmulator() {},
  };
}
