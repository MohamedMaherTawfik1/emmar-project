import type { AuthUser, Batch, ColRef, Data, Db, DocRef, DocSnap, Order, QuerySnap, Tx, Where } from './types';

/*
 * The D1 database (Cloudflare) through the messaging service's /db endpoint, behind the same API as Firestore
 * (legacy d1DB). Reads are one request; live listeners are kept fresh by one change check every 45 s for all of
 * them (and when the page becomes visible again); writes update the local listeners at once.
 *
 * Firestore's special values (increment, delete, server time) are sent as plain markers the service understands:
 * see useD1FieldValues().
 */

interface Opts {
  /** the messaging service's link (it can change once the site settings arrive) */
  urlOf: () => string;
  /** the signed-in user, if any: requests carry their token; without one they go out anonymously (guest pages) */
  user: () => AuthUser | null | undefined;
  newId: (prefix: string) => string;
}

type Row = { id: string; d: Data };
interface Sub { col: string; id: string | null; where: Where[] | null; list: Row[]; emit: () => void; off?: boolean }
interface Write { type: 'set' | 'update' | 'delete'; col: string; id: string; data?: Data; merge?: boolean }
type DbError = { code: string; message: string };

export function createD1Db({ urlOf, user, newId }: Opts): Db & { poll(): Promise<void> } {
  const W = { subs: new Set<Sub>(), since: 0, timer: 0 as ReturnType<typeof setInterval> | 0 };

  async function call(body: Data, anon?: boolean) {
    const u = urlOf();
    if (!u) throw { code: 'unavailable', message: 'رابط خدمة الرسائل غير متاح' } satisfies DbError;
    const cu = user();
    const tok = !anon && cu ? await cu.getIdToken() : '';
    let r: Response;
    try {
      r = await fetch(u + '/db', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: 'Bearer ' + tok } : {}) }, body: JSON.stringify(body) });
    } catch {
      throw { code: 'unavailable', message: 'تعذّر الاتصال بقاعدة البيانات' } satisfies DbError;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const j: any = await r.json().catch(() => ({}));
    if (!r.ok || j.ok === false) throw { code: j.code || 'error', message: j.message || 'error' } satisfies DbError;
    return j;
  }
  const anonNow = () => !user();

  const meta = { hasPendingWrites: false, fromCache: false };
  const docSnap = (col: string, id: string, d: Data | null | undefined): DocSnap =>
    ({ id, exists: !!d, data: () => (d ? { ...d } : undefined), ref: docRef(col, id), metadata: meta });
  const qSnap = (col: string, list: Row[]): QuerySnap => {
    const docs = list.map((x) => docSnap(col, x.id, x.d));
    return { docs, empty: !docs.length, size: docs.length, forEach: (f) => docs.forEach(f), docChanges: () => [], metadata: meta };
  };
  const enc = (v: unknown) => (v && typeof v === 'object' && '_d1' in v ? (v as { _d1: unknown })._d1 : v);
  const encData = (d: Data | undefined): Data => Object.fromEntries(Object.entries(d || {}).filter(([, v]) => v !== undefined).map(([k, v]) => [k, enc(v)]));
  const match = (d: Data, where: Where[] | null) => (where || []).every(([f, op, v]) => {
    const x = f === '__id' ? d.__id : String(f).split('.').reduce<unknown>((o, k) => (o == null ? o : (o as Data)[k]), d);
    return op === '==' ? x === v : op === '>=' ? (x as string) >= (v as string) : op === '<=' ? (x as string) <= (v as string) : op === 'in' ? ((v as unknown[]) || []).includes(x) : true;
  });

  // live listeners: one change check for every open listener
  async function poll() {
    if (!W.subs.size || document.hidden) return;
    const cols = [...new Set([...W.subs].map((s) => s.col))];
    try {
      const j = await call({ op: 'changes', cols, since: W.since });
      W.since = j.now;
      for (const s of W.subs) {
        const ch: { id: string; d: Data; del?: boolean }[] = j.cols[s.col] || [];
        if (!ch.length) continue;
        let hit = false;
        for (const x of ch) {
          const i = s.list.findIndex((y) => y.id === x.id), ok = !x.del && (s.id ? x.id === s.id : match({ ...x.d, __id: x.id }, s.where));
          if (ok) { hit = true; if (i >= 0) s.list[i] = { id: x.id, d: x.d }; else s.list.push({ id: x.id, d: x.d }); }
          else if (i >= 0) { hit = true; s.list.splice(i, 1); }
        }
        if (hit) s.emit();
      }
    } catch (e) { console.warn('d1 changes', e); }
  }
  function startPoll() {
    if (W.timer) return;
    W.timer = setInterval(poll, 45000);
    addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function listen(col: string, id: string | null, where: Where[] | null, order: Order | null, lim: number, a: any, b?: any, c?: any) {
    const fn = typeof a === 'function' ? a : b, err = typeof a === 'function' ? b : (typeof b === 'function' ? c : null);
    const s: Sub = { col, id, where, list: [], emit: () => fn(id ? docSnap(col, id, s.list[0]?.d) : qSnap(col, s.list.slice(0, lim || 1e9))) };
    (id
      ? call({ op: 'get', col, id }).then((j) => { if (!W.since || j.now < W.since) W.since = j.now; return j.doc && !j.doc.del ? [{ id: j.doc.id, d: j.doc.d }] : []; })
      : call({ op: 'list', col, where, order, limit: lim }).then((j) => { if (!W.since || j.now < W.since) W.since = j.now; return (j.docs as { id: string; d: Data }[]).map((x) => ({ id: x.id, d: x.d })); }))
      .then((l: Row[]) => { if (s.off) return; s.list = l; W.subs.add(s); startPoll(); s.emit(); })
      .catch((e: unknown) => { if (s.off) return; if (err) err(e); else console.warn('d1 listen', col, e); });
    return () => { s.off = true; W.subs.delete(s); };
  }

  // writes update the local listeners at once
  async function write(ws: Write[]) {
    const j = await call({ op: 'write', writes: ws }, anonNow());
    for (const w of ws) for (const s of W.subs) {
      if (s.col !== w.col) continue;
      const i = s.list.findIndex((y) => y.id === w.id);
      if (w.type === 'delete') { if (i >= 0) { s.list.splice(i, 1); s.emit(); } continue; }
      const base = i >= 0 ? s.list[i].d : {}, d: Data = { ...(w.type === 'update' || w.merge ? base : {}) };
      Object.entries(w.data || {}).forEach(([k, v]) => {
        const op = v && typeof v === 'object' ? (v as { __op?: string; n?: unknown }) : null;
        if (op?.__op === 'inc') d[k] = (Number(d[k]) || 0) + (Number(op.n) || 0);
        else if (op?.__op === 'del') delete d[k];
        else d[k] = v;
      });
      const ok = s.id ? s.id === w.id : match({ ...d, __id: w.id }, s.where);
      if (ok) { if (i >= 0) s.list[i] = { id: w.id, d }; else s.list.push({ id: w.id, d }); s.emit(); }
      else if (i >= 0) { s.list.splice(i, 1); s.emit(); }
    }
    return j;
  }

  function docRef(col: string, id?: string): DocRef {
    const did = id || newId('d');
    return {
      id: did, path: col + '/' + did, _col: col,
      get: async () => { const j = await call({ op: 'get', col, id: did }, anonNow()); return docSnap(col, did, j.doc && !j.doc.del ? j.doc.d : null); },
      set: (d, o) => write([{ type: 'set', col, id: did, data: encData(d), merge: !!o?.merge }]),
      update: (d) => write([{ type: 'update', col, id: did, data: encData(d) }]),
      delete: () => write([{ type: 'delete', col, id: did }]),
      onSnapshot: (a, b, c) => listen(col, did, null, null, 0, a, b, c),
      collection: (sub) => colRef(col + '_' + sub),
    };
  }

  function colRef(col: string, where: Where[] = [], order: Order | null = null, lim = 0, after: { id: string } | null = null): ColRef {
    const key = (f: string | object) => (typeof f === 'object' ? '__id' : f);
    return {
      _col: col,
      doc: (id) => docRef(col, id),
      add: async (d) => { const r = docRef(col); await r.set(d); return r; },
      where: (f, op, v) => colRef(col, [...where, [key(f), op, v]], order, lim, after),
      orderBy: (f, dir) => colRef(col, where, [key(f), dir || 'asc'], lim, after),
      limit: (n) => colRef(col, where, order, n, after),
      startAfter: (d) => colRef(col, where, order, lim, d),
      get: async () => {
        const j = await call({ op: 'list', col, where: where.filter((w) => w[0] !== '__id'), order: order && order[0] !== '__id' ? order : null }, anonNow());
        let l: Row[] = (j.docs as Row[]).map((x) => ({ id: x.id, d: x.d }));
        if (order && order[0] === '__id') l.sort((x, y) => (x.id < y.id ? -1 : 1));
        if (after) { const i = l.findIndex((x) => x.id === after.id); l = l.slice(i + 1); }
        return qSnap(col, lim ? l.slice(0, lim) : l);
      },
      onSnapshot: (a, b, c) => listen(col, null, where, order, lim, a, b, c),
    };
  }

  function batch(): Batch {
    const ws: Write[] = [];
    return {
      set: (r, d, o) => { ws.push({ type: 'set', col: r._col!, id: r.id, data: encData(d), merge: !!o?.merge }); },
      update: (r, d) => { ws.push({ type: 'update', col: r._col!, id: r.id, data: encData(d) }); },
      delete: (r) => { ws.push({ type: 'delete', col: r._col!, id: r.id }); },
      commit: async () => { for (let i = 0; i < ws.length; i += 400) await write(ws.slice(i, i + 400)); },
    };
  }

  return {
    d1: true,
    collection: (c) => colRef(c),
    doc: (p) => { const [c, id] = String(p).split('/'); return docRef(c, id); },
    batch,
    runTransaction: async (fn: (t: Tx) => Promise<unknown>) => {
      const b = batch();
      await fn({ get: (r) => r.get(), set: (r, d, o) => b.set(r, d, o), update: (r, d) => b.update(r, d), delete: (r) => b.delete(r) });
      await b.commit();
    },
    waitForPendingWrites: async () => {}, enablePersistence: async () => {}, settings() {}, useEmulator() {}, poll,
  };
}

/** in D1 mode Firestore's special values become plain markers the messaging service understands */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function useD1FieldValues(firebase: any) {
  const fv = firebase.firestore.FieldValue;
  fv.increment = (n: number) => ({ _d1: { __op: 'inc', n } });
  fv.delete = () => ({ _d1: { __op: 'del' } });
  fv.serverTimestamp = () => ({ _d1: new Date().toISOString() });
  firebase.firestore.FieldPath.documentId = () => ({ __id: true });
}
