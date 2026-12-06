/*
 * The collections the app reads, and the records it holds in memory (legacy COLS, RAW, SCOPED, S, and the load
 * windows). src/core fills and replaces their entries, so they must stay
 * the same objects for the life of the page.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Rec = { id: string; [k: string]: any };

/** every collection loaded for a signed-in account (each one only if the account may read it) */
export const COLS = [
  'compliance', 'ailog', 'pubreports', 'inhouse', 'hotels', 'complaints', 'reviews', 'reviewLog', 'capa', 'walks', 'tasks', 'priorities',
  'dayclose', 'checklists', 'audits', 'rca', 'trainings', 'members', 'settings', 'resetRequests', 'surveys', 'schedules', 'docs',
  'workorders', 'mytasks', 'incidents', 'lostfound', 'suppliers', 'extcomplaints', 'courtesy', 'msgjobs', 'msgtpl', 'trplan',
  'trreports', 'devreq',
] as const;

/** collections whose records belong to one hotel: a hotel-limited account loads and sees only its hotels' records */
export const SCOPED = [
  'compliance', 'pubreports', 'inhouse', 'msgjobs', 'courtesy', 'extcomplaints', 'complaints', 'reviews', 'reviewLog', 'capa', 'walks',
  'audits', 'rca', 'trainings', 'surveys', 'schedules', 'workorders', 'incidents', 'lostfound',
];

/** what the database sent, per collection */
export const RAW: Record<string, Rec[]> = {};
/** what this account sees (RAW limited to its hotels), per collection, plus the items of the open round */
export const S: Record<string, Rec[]> = { auditItems: [] };
COLS.forEach((c) => { RAW[c] = []; S[c] = []; });

/*
 * How far back each log is loaded when the site opens (fewer database reads on the free daily allowance);
 * «تحميل كل السجلات» in Reports loads everything for the session.
 */
export const WIN_FIELDS: Record<string, string> = {
  complaints: 'datetime', reviews: 'date', reviewLog: 'date', audits: 'date', courtesy: 'date', walks: 'date', inhouse: 'dd',
  msgjobs: 'sendAt', dayclose: 'date', ailog: 'at',
};
export const WIN_DAYS = 185;
export const WIN_DAYS_OF: Record<string, number> = { complaints: 92, reviews: 92, courtesy: 60, inhouse: 14, msgjobs: 45, dayclose: 60, ailog: 30 };
/** collections whose dated query needs an index the database lacks: they load whole */
export const WIN_NOIDX: Record<string, boolean> = {};

/** the oldest date loaded for a collection */
export const winFrom = (c: string) => new Date(Date.now() - (WIN_DAYS_OF[c] || WIN_DAYS) * 864e5).toISOString().slice(0, 10);
/** «تحميل كل السجلات» was asked for in this session */
export function winAll() { try { return sessionStorage.getItem('hqi_all') === '1'; } catch { return false; } }
