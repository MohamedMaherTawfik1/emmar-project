/*
 * The data layer: the database API every backend provides (types.ts), the D1 backend (d1.ts), the choice of database
 * and the demo's empty database (backend.ts), the collections and the records in memory (collections.ts), the demo's
 * records (demoData.ts), and the session's state (session.ts). src/core uses them directly.
 */
export * from './types';
export { RAW, S, COLS, SCOPED } from './collections';
export { state } from './session';
export type { SessionState, Me, MemberRec, Mode } from './session';
