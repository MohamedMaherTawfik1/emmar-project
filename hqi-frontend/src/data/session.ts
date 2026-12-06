import type { Db } from './types';

/*
 * The session: which database is open, whether the data has arrived, who is signed in and with which role, and the
 * open page. src/core reads and writes them as `ST.<name>` (they were top-level variables of the old legacy
 * script, moved here by tools/hoist-state.cjs), and React reads them from here.
 */

/** the signed-in person (members/{id} holds the rest) */
export interface Me { id: string | null; name: string; email: string | null; isOwner: boolean }

/** an account record: role, hotels, department, delegation */
export interface MemberRec {
  id: string; name?: string; email?: string; role: string; hotels?: string[]; dept?: string; active?: boolean; mustChange?: boolean;
  deleg?: { by?: string; byName?: string; role?: string; hotels?: string[]; dept?: string; from?: string; until?: string };
  delegOut?: { to?: string; toName?: string; from?: string; until?: string };
  [k: string]: unknown;
}

/** the connection state shown under the menu */
export type Mode = 'loading' | 'db' | 'slow' | 'offline' | 'demo';

export interface SessionState {
  /** the open database (Firebase, D1 or the demo's), null before it opens */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  DB: (Db & Record<string, any>) | null;
  /** firebase.auth(), or the demo's stand-in */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  AUTH: any;
  mode: Mode;
  /** every collection this account reads has arrived (or the wait for the slow ones is over) */
  loaded: boolean;
  /** the demo is running (?demo, while it is allowed) */
  DEMO: boolean;
  ME: Me;
  /** the role in effect: the account's own, or the delegated one while working under a delegation */
  ROLE: string;
  /** the hotels in effect (empty: all hotels) */
  MYHOTELS: string[];
  /** no active account record: only «الحساب» is open */
  NOACCESS: boolean;
  MEMBER: MemberRec | null;
  /** why the account record is missing ('missing', 'cache', or the database's error code) */
  MEMBER_ERR: string;
  /** the account record has been read at least once since sign-in */
  MEM_READY: boolean;
  /** the last «must change the temporary password» state, to notice when it changes */
  LAST_MC: boolean | null;
  /** live database listeners to close when the account or its role changes */
  SUBS: (() => void)[];
  MEM_UNSUB: (() => void) | null;
  /** the role/hotels/permissions the current listeners were opened for */
  SUB_SIG: string;
  /** a system admin exists (otherwise the sign-in screen offers to create one) */
  OWNER_EXISTS: boolean | null;
  /** this person's own settings (prefs/{id}): their day plan and the like */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  MYPREFS: Record<string, any>;
  /** the open page */
  cur: string;
}

export const state: SessionState = {
  DB: null, AUTH: null, mode: 'loading', loaded: false, DEMO: false,
  ME: { id: null, name: '', email: null, isOwner: false }, ROLE: 'none', MYHOTELS: [], NOACCESS: true, MEMBER: null, MEMBER_ERR: '',
  MEM_READY: false, LAST_MC: null, SUBS: [], MEM_UNSUB: null, SUB_SIG: '', OWNER_EXISTS: null, MYPREFS: {}, cur: 'today',
};

export const HOISTED = Object.keys(state) as (keyof SessionState)[];
