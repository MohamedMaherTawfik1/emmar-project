/*
 * The database API the app is written against: the part of the Firestore (compat) API it uses. Firebase itself
 * provides it, and so do the other backends in this folder (D1 through the messaging service, and the empty demo
 * database). A new backend (the planned Node server) only has to provide this same shape.
 */

export type Data = Record<string, unknown>;
export type Where = [field: string, op: '==' | '>=' | '<=' | 'in', value: unknown];
export type Order = [field: string, dir: 'asc' | 'desc'];
export type Unsubscribe = () => void;

export interface SnapMeta { hasPendingWrites: boolean; fromCache: boolean }

export interface DocSnap {
  id: string;
  exists: boolean;
  data(): Data | undefined;
  ref?: DocRef;
  metadata: SnapMeta;
}

export interface QuerySnap {
  docs: DocSnap[];
  empty: boolean;
  size: number;
  forEach(f: (d: DocSnap) => void): void;
  docChanges(): unknown[];
  metadata?: SnapMeta;
}

type Listener<T> = (s: T) => void;
type ErrorListener = (e: { code?: string; message?: string }) => void;
/** onSnapshot(fn), onSnapshot(fn, err), or onSnapshot(options, fn, err), as in Firestore */
export type OnSnapshot<T> = (a: Listener<T> | object, b?: Listener<T> | ErrorListener, c?: ErrorListener) => Unsubscribe;

export interface DocRef {
  id: string;
  path?: string;
  _col?: string;
  get(): Promise<DocSnap>;
  set(d: Data, o?: { merge?: boolean }): Promise<unknown>;
  update(d: Data): Promise<unknown>;
  delete(): Promise<unknown>;
  onSnapshot: OnSnapshot<DocSnap>;
  collection(sub: string): ColRef;
}

export interface ColRef {
  _col?: string;
  doc(id?: string): DocRef;
  add(d: Data): Promise<DocRef>;
  where(f: string | object, op: Where[1], v: unknown): ColRef;
  orderBy(f: string | object, dir?: Order[1]): ColRef;
  limit(n: number): ColRef;
  startAfter(d: { id: string }): ColRef;
  get(): Promise<QuerySnap>;
  onSnapshot: OnSnapshot<QuerySnap>;
}

export interface Batch {
  set(r: DocRef, d: Data, o?: { merge?: boolean }): void;
  update(r: DocRef, d: Data): void;
  delete(r: DocRef): void;
  commit(): Promise<void>;
}

export interface Tx {
  get(r: DocRef): Promise<DocSnap>;
  set(r: DocRef, d: Data, o?: { merge?: boolean }): void;
  update(r: DocRef, d: Data): void;
  delete(r: DocRef): void;
}

export interface Db {
  /** set by the D1 backend */
  d1?: boolean;
  collection(c: string): ColRef;
  doc(path: string): DocRef;
  batch(): Batch;
  runTransaction(fn: (t: Tx) => Promise<unknown>): Promise<unknown>;
  waitForPendingWrites(): Promise<void>;
  enablePersistence(o?: object): Promise<void>;
  settings(o?: object): void;
  useEmulator(...a: unknown[]): void;
}

/** the signed-in user, as far as the database backends need it */
export interface AuthUser { getIdToken(): Promise<string> }
