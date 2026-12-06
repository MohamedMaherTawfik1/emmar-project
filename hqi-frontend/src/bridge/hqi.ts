/**
 * Typed access to the app's logic (src/core).
 *
 * src/core/main.ts exposes `window.HQI` (see «[react-bridge]» at its end). React screens read data and call
 * helpers only through this module, so when the logic is reorganised, only this file changes.
 */
import { useSyncExternalStore } from 'react';

export type Doc = { id: string; [k: string]: unknown };

export interface LegacyView {
  shell(): void;
  update(): void;
}

export interface Gloss { k: string; full: string; def: string; ex: string; go: string; src?: string }

export interface Supplier extends Doc {
  name?: string;
  category?: string;
  contact?: string;
  evals?: SupplierEval[];
}
export interface SupplierEval {
  date?: string;
  byName?: string;
  note?: string;
  hotel?: string;
  [criterion: string]: unknown;
}

export interface PubReport extends Doc {
  kind?: string; title?: string; hotel?: string; period?: string; approvedByName?: string; approvedAt?: string;
  audience?: string[]; note?: string;
}

export interface WorkOrder extends Doc {
  no?: number | string; issue?: string; hotel?: string; location?: string; priority?: string; status?: string;
  category?: string; assignee?: string; source?: string; dueAt?: string; doneAt?: string; createdAt?: string;
  after?: string[];
}
export interface WoState { k: 'done' | 'late' | 'prog' | 'new'; label: string; cls: string; rem?: number }

export interface Walk extends Doc {
  title?: string; hotel?: string; date?: string; by?: string; byName?: string; createdAt?: string;
  sent?: Record<string, { at: string }>;
}
/** an observation of a walk (stored in `capa` with walkId) */
export interface WalkItem extends Doc {
  walkId?: string; wn?: number; desc?: string; observation?: string; observationPro?: string; loc?: string; area?: string;
  ftype?: string; dept?: string; due?: string; status?: string; closedAt?: string; createdAt?: string; date?: string;
  deptNote?: string; deptAt?: string; deptStatus?: string; room?: string; hotel?: string;
  photos?: string[]; afterPhotos?: string[]; videos?: { poster: string }[];
}
export interface FState { k: 'closed' | 'review' | 'progress' | 'late' | 'open'; label: string; cls: string }
export interface WalkStats { total: number; closed: number; review: number; progress: number; open: number; late: number; pct: number }
export interface WalkState {
  id: string | null; tab: 'list' | 'an'; ff: string; fd: string; an: { hotel: string; months: string };
}

export interface Schedule extends Doc { date?: string; title?: string; dept?: string; hotel?: string; auditId?: string; checklistId?: string; assigneeName?: string }
export interface DocRecord extends Doc {
  code?: string; title?: string; dept?: string; hotel?: string; version?: string; status?: string; effective?: string;
  review?: string; fileName?: string; fileId?: string; url?: string;
  history?: { version?: string; effective?: string; at?: string; byName?: string; note?: string }[];
}
export interface Compliance extends Doc {
  type?: string; title?: string; ref?: string; authority?: string; owner?: string; dept?: string; hotel?: string;
  issue?: string; expiry?: string; freq?: string | number; lastDone?: string; likelihood?: string | number;
  impact?: string | number; mitigation?: string; note?: string; status?: string; photos?: string[];
}
export interface CmpState { k: 'ok' | 'warn' | 'bad' | 'none'; label: string; cls: string; s?: number; left?: number }

export interface AiRec { title?: string; hotel?: string; dept?: string; priority?: string; days?: number; why?: string; st?: 'pending' | 'ok' | 'no'; as?: string }
export interface AiRun extends Doc {
  agent?: string; agentName?: string; scope?: string; from?: string; to?: string; at?: string; question?: string;
  summary?: string; findings?: string[]; recommendations?: AiRec[]; auto?: boolean;
}
/** [key, Arabic name, English name, icon, tasks, prompt] */
export type AiAgent = [string, string, string, string, string[], string?];
export interface AiCfg { on?: boolean; auto?: Record<string, boolean>; secReviewAt?: string; notesDoneAt?: string; rolledOutAt?: string; [k: string]: unknown }
export interface PilotStats {
  p: { hotels: string[]; since: string } | null; since: string; days: number;
  n: { complaints: number; findings: number; closures: number; audits: number };
  fb: { ok: number; bad: number }; cat: [number, number]; dept: [number, number]; close: [number, number];
  sched: number; recs: { ok: number; no: number; pending: number };
}

export interface MsgNumber { n: string; st?: 'sent' | 'failed'; manual?: boolean; err?: string; reply?: '' | 'yes' | 'no'; replyText?: string }
export interface MsgJob extends Doc {
  hotel?: string; tplName?: string; lang?: string; bookDate?: string; byName?: string; sendAt?: string; text?: string;
  resId?: string; stayId?: string; room?: string; status?: string; mode?: string; numbers?: MsgNumber[];
}
export interface SopReport extends Doc { date?: string; hotel?: string; dept?: string; byName?: string; items?: { title?: string; trainer?: string }[] }
export interface TrainPlan extends Doc { dept?: string; date?: string; status?: string; draft?: boolean; hotel?: string; auditId?: string; topic?: string; ref?: string; method?: string; time?: string; duration?: number | string; trainer?: string; place?: string; note?: string; sessionId?: string; sentAt?: string }
export interface Audit extends Doc {
  date?: string; status?: string; role?: string; title?: string; hotel?: string; dept?: string; kind?: string; checklistId?: string;
  room?: string; pfRoom?: string; bookingNo?: string; pct?: number | null; fail?: number; critFail?: boolean | number;
  by?: string; byName?: string; startedAt?: string; reviewedAt?: string; reviewedByName?: string;
}
export interface ChecklistItem { t?: string; g?: string; c?: boolean }
export interface Checklist extends Doc {
  title?: string; kind?: string; dept?: string; hotel?: string; owner?: string; order?: number; archived?: boolean; needRoom?: boolean;
  items?: ChecklistItem[];
}
export interface Training extends Doc {
  sop?: string; hotel?: string; dept?: string; date?: string; trainer?: string; method?: string; duration?: number | string;
  attendees?: number | string; before?: number | string; after?: number | string;
  people?: { n: string; d?: string; e?: number | string; tm?: string; q?: number | string | null }[];
  agreement?: Record<string, { to?: string; at?: string }>;
}
export interface Pick {
  hotel: string | null; cl: string | null; room: string; role: string; q?: string; bk?: string; pf?: string; qc?: string; cmp?: string;
  arch?: boolean; fold?: boolean;
}
export interface PathStage { t: string; d: string | number; done?: boolean; date?: string; note?: string }
export interface TrainPerson {
  key: string; name: string; dept?: string; hotel?: string; n: number; hours: number; lv: number; last: string;
  path: PathStage[]; pathDone: number; rec: { t: Training; p: TrainPersonRec }[];
  pts30: number; pts: number; q0: number | null; q1: number | null; engPct: number | null; engAvg: number | null; coop: number; need: number;
}
export interface TrainPersonRec { n?: string; e?: number | string; tm?: string; q?: number | string | null; c?: string; cert?: string; certNo?: string }
export interface DevPath { id: string; t: string; dept?: string; desc?: string; stages: PathStage[] }
export interface DevReq extends Doc { emp?: string; job?: string; pathName?: string; dept?: string; hotel?: string; createdAt?: string; byName?: string; goal?: string; reply?: string; status?: string }

export interface Capa extends Doc {
  no?: number | string; hotel?: string; dept?: string; observation?: string; owner?: string; due: string; dueAt?: string;
  status?: string; closedAt?: string; escalatedAt?: string; source?: string; afterPhotos?: string[];
  verifiedAt?: string; effective?: boolean;
}
export interface AState { k: 'closed' | 'overdue' | 'near' | 'open'; label: string; cls: string; days?: number }
export interface Rca extends Doc {
  problem?: string; root?: string; whys?: string[]; hotel?: string; date?: string; followUp?: string; status?: string;
  owner?: string; solution?: string; prevention?: string; capaId?: string; auto?: boolean; autoWhy?: string;
  photosBefore?: string[]; photosAfter?: string[]; log?: { at?: string; by?: string; note?: string }[];
  deptInput?: { byName?: string; at?: string; what?: string; causes?: string; proposal?: string };
}
export interface Courtesy extends Doc {
  hotel?: string; date?: string; time?: string; resId?: string; depart?: string; guest?: string; room?: string; source?: string;
  online?: string; comments?: string; noAnswer?: boolean; reqDept?: string; staff?: string; action?: string; fuTime?: string;
  fuNotes?: string; sat?: string; score?: string | number; notes?: string; by?: string;
}
export interface InHouse extends Doc {
  hotel?: string; room?: string; resId?: string; guest?: string; n?: string; source?: string; ad: string; at?: string; dd: string; dt?: string;
}
export interface IhLeft { k: 'now' | 'soon' | 'gone'; label: string; cls: string; pct: number; nights: number }

export interface Incident extends Doc {
  type?: string; location?: string; severity?: string; status?: string; datetime?: string; hotel?: string; description?: string;
  people?: string; actions?: string; authorities?: boolean; reportedByName?: string; capaId?: string;
}
export interface LostItem extends Doc {
  item?: string; description?: string; place?: string; status?: string; date?: string; hotel?: string; foundBy?: string;
  storedAt?: string; owner?: string;
}
export interface DeptItem extends Capa {
  observationPro?: string; desc?: string; loc?: string; area?: string; walkId?: string; photos?: string[];
  deptStatus?: string; deptEta?: string; deptNote?: string; deptAt?: string; deptBy?: string; createdAt?: string;
}
export interface DeptFolder {
  k: string; l: DeptItem[]; title: string; hotel?: string; date: string; by: string; kind: string;
  closed: number; replied: number; wait: number; late: number; pct: number;
}
export interface Complaint extends Doc {
  datetime: string; hotel?: string; room?: string; category?: string; description?: string; action?: string; status?: string;
  rcSat?: string; rcComp?: string; rcApology?: boolean; rcCall?: boolean; rcNote?: string; source?: string; needsInfo?: boolean;
  dept?: string; ticketNo?: string; shift?: string; guestName?: string; guestPhone?: string; tower?: string; receivedBy?: string;
  enteredByName?: string; escalated?: boolean; closedAt?: string; fo?: boolean; foSentAt?: string; guestConfirm?: string;
  guestNo?: number | string; guestSat?: string; score?: string | number; notes?: string; lang?: string;
}
export interface CState { k: 'closed' | 'overdue' | 'near' | 'open'; label: string; cls: string; rem?: number }
export interface RepeatGroup { room: string; hotel?: string; prob: string; last: Complaint; list: Complaint[]; rca?: Rca }
export interface ExtComplaint extends Doc {
  no?: string; subject?: string; summary?: string; hotel?: string; recvDate?: string; recvTime?: string; source?: string;
  complainant?: string; nationality?: string; bookingNo?: string; bookingSource?: string; room?: string; phone?: string;
  reviewWhy?: string; aiHotel?: string; aiConf?: string | number; aiNote?: string; hours?: string | number; owner?: string;
  replyAt?: string; reply?: string; notes?: string; fwdAt?: string; fwdTo?: string[]; fwdBy?: string;
  mail?: { from?: string; subject?: string; date?: string; atts?: string[]; text?: string };
  hotelReplies?: { from?: string; at: string; text?: string; atts?: string[] }[];
  log?: { at: string; by?: string; act?: string; note?: string }[];
}
export interface XcState { k: 'closed' | 'dismissed' | 'review' | 'replied' | 'late' | 'open'; cls: string; label: string; rem?: number | null }
export interface Survey extends Doc {
  at?: string; hotel?: string; room?: string; nps: number; comment?: string; guestName?: string; guestPhone?: string; src?: string; lang?: string;
  overall?: number | string; clean?: number | string; staff?: number | string; food?: number | string; value?: number | string;
}
export interface Review extends Doc {
  date?: string; hotel?: string; platform?: string; item?: string; note?: string; stars?: number | string;
  replied?: boolean; contacted?: boolean; bookingNo?: string; guest?: string; room?: string; responder?: string; fuNote?: string;
  fuPhotos?: string[]; source?: string;
}
export interface MyTask extends Doc { title?: string; note?: string; freq: 'daily' | 'weekly' | 'monthly' | 'yearly' | 'once'; time?: string; go?: string }
export interface Periodic { key: string; period: string; title: string; when: string; out: string; go: string; rep?: string }
export interface DayBlock { key: string; s: string; e: string; title: string; brk?: boolean; day?: boolean; axis?: string; out?: string; go?: string }
export type KpiVal = { v: number; txt: string } | null;
export interface Kpi {
  id: string; title: string; kind: 'rate' | 'change'; target: number; tgtTxt: string; def: string; unit?: string;
  axisMax?: number; fmt: (v: number) => string;
}
export interface KpiEval { cur: KpiVal; prev: KpiVal; base?: KpiVal; yearly?: boolean; chg?: number | null; delta?: number | null; st: 'ok' | 'bad' | 'neu' }

export interface SopRow {
  r: { id: string; role?: string; hotel?: string }; cl?: { title?: string; dept?: string }; ev: [string, string, number];
  last?: { date: string; pct?: number | null }; due?: string; st: { k: string; cls: string; label: string }; why: string; redo?: boolean;
}
type RepHubTile = [string, string, string, string, string, string[]?];

export interface HQIBridge {
  readonly V: Record<string, LegacyView>;
  readonly S: Record<string, Doc[]> & {
    suppliers: Supplier[]; pubreports: PubReport[]; workorders: WorkOrder[]; walks: Walk[]; capa: (WalkItem & Capa)[];
    trainings: Training[]; trplan?: TrainPlan[]; msgjobs?: MsgJob[]; trreports?: SopReport[]; inhouse?: InHouse[]; rca: Rca[]; courtesy?: Courtesy[];
    incidents: Incident[]; lostfound: LostItem[]; complaints: Complaint[]; reviews: Review[];
    extcomplaints?: ExtComplaint[]; surveys: Survey[];
    dayclose: ({ id: string; checks?: Record<string, boolean>; closed?: boolean; closedAt?: string })[];
    priorities: ({ id: string; date?: string; rank?: number; task?: string })[]; audits: Audit[]; checklists: Checklist[]; schedules: Schedule[]; docs: DocRecord[]; compliance?: Compliance[];
  };
  readonly RAW: Record<string, Doc[]>;
  readonly VIEWS: Record<string, { title: string; short?: string; ic: string }>;
  readonly IC: Record<string, string>;
  readonly GLOSS: Gloss[];
  readonly ROLE: string;
  readonly ME: { id: string | null; name: string; email: string | null; isOwner: boolean };
  readonly cur: string;
  readonly loaded: boolean;
  readonly DEMO: boolean;
  readonly NOACCESS: boolean;
  readonly NOW: Date;
  /** chosen row of each list/detail view, shared with legacy code */
  readonly LD: Record<string, string>;
  can(perm: string): boolean;
  canAct(act: string): boolean;
  viewAllowed(view: string): boolean;
  hotels(): { id: string; name: string }[];
  hName(id?: string): string;
  fTime(s: string): string;
  dur(ms: number): string;
  dayDiff(a: string, b: string): number;
  today(): string;
  ymd(d: Date): string;
  addDays(d: Date, n: number): Date;
  fullRender(): void;
  /** photo by id: a placeholder first, then the image once loaded (the app re-renders) */
  photoSrc(id: string): string;
  /** marks glossary terms in legacy-made HTML (React output uses components/gloss.tsx) */
  glossify(root: ParentNode): void;
  /** English UI: the dictionary translation the legacy page translator applies to each text run (Arabic UI: unchanged) */
  trText(t: string): string;
  countBy<T>(arr: T[], f: (x: T) => string | undefined): [string, number][];
  icon(name: string, cls?: string): string;
  esc(s: unknown): string;
  fDate(s: string): string;
  fDateY(s: string): string;
  toast(msg: string): void;
  find<T extends Doc = Doc>(col: string, id: string): T | undefined;
  scheduleUpdate(): void;
  updateView(): void;
  header(title: string, sub: string, acts?: string): string;
  // suppliers
  SUP_CRIT: [string, string][];
  supAvg(e: SupplierEval): number | null;
  supGrade(v: number | null): [string, 'ok' | 'warn' | 'bad' | 'neu'];
  supForm(x?: Supplier): void;
  supEval(x: Supplier): void;
  // approved reports
  PUB_AUD: [string, string][];
  pubMine(): PubReport[];
  canPub(): boolean;
  // maintenance work orders
  WV: { hotel: string; st: string };
  woState(w: WorkOrder): WoState;
  // observation walks
  W: WalkState;
  walkOf(id: string): Walk | undefined;
  walkItems(id: string): WalkItem[];
  walkStats(items: WalkItem[]): WalkStats;
  fState(c: WalkItem): FState;
  canWalk(): boolean;
  ownRounds(): boolean;
  // training & SOP monthly report
  TRR: { m: string; hotel: string };
  /** the report page as HTML: the same markup the PDF export reads */
  trrPaper(): string;
  fitPapers(): void;
  monthName(m: string): string;
  sopAudits(): { date?: string }[];
  // round planning calendar
  PLAN: { m: string | null };
  schState(s: Schedule): { k: 'done' | 'run' | 'late' | 'plan'; label: string; cls: string };
  // documents
  DV: { q: string; dept: string };
  readonly DEPTS: string[];
  // compliance, licences, risks
  CMP: { type: string; hotel: string; q: string };
  CMP_TYPES: [string, string][];
  cmpType(k?: string): string;
  cmpNext(x: Compliance): string;
  cmpState(x: Compliance): CmpState;
  // AI quality center
  AIC: { tab: string; days: number; hotel: string; out: Record<string, AiRun>; busy: string };
  AI_AGENTS: AiAgent[];
  aiOn(): boolean;
  aiCfg(): AiCfg;
  aiPilot(): { hotels: string[]; since: string } | null;
  agentOn(k: string): boolean;
  aicLog(): AiRun[];
  pilotStats(): PilotStats;
  // guest WhatsApp messages
  MV: { tab: 'due' | 'done'; id: string | null; hotel: string };
  IH: { hotel: string; tab: 'now' | 'soon' | 'gone' };
  /** WhatsApp sending set up in the messaging service: null = not checked yet */
  readonly MSG_WA: boolean | null;
  msgCheckWa(): void;
  msgState(j: MsgJob): { k: 'done' | 'due' | 'sched'; cls: string; label: string };
  msgDue(j: MsgJob): boolean;
  msgPending(j: MsgJob): number;
  msgLangName(l: string): string;
  msgFmtN(n: string): string;
  msgReplySet(id: string, i: number, part: Partial<MsgNumber>): Promise<void>;
  hotelOf(id?: string): { name?: string; waFrom?: string; callFrom?: string };
  canDelC(): boolean;
  /** in-house guests card, shared with «مكالمات المجاملة» */
  ihCard(kind: 'msg' | 'cc'): string;
  ihBind(): void;
  // department SOP training reports
  SOPR: { dept: string; hotel: string; m: string };
  soprMine(): boolean;
  soprOn(): boolean;
  soprList(): SopReport[];
  myDept(): string;
  canSee(p: string): boolean;
  tpSent(x: TrainPlan): boolean;
  tpState(x: TrainPlan): [string, string];
  tpIsDone(x: TrainPlan): boolean;
  /** this month's training plan items, shared with «التدريب» */
  tpFold(list: TrainPlan[]): string;
  /** development-path requests card, shared with «التدريب» */
  drHtml(mine: boolean): string;
  // employee training files
  TFL: { dept: string; hotel: string; q: string };
  trfMine(): boolean;
  trnPeople(): TrainPerson[];
  trnNorm(v: string): string;
  trfCerts(x: TrainPerson): number;
  TRN_LV: [string, string][];
  inM(s: string | undefined, m: string): boolean;
  /** one employee's training profile, shared with «التدريب» */
  trnProfile(x: TrainPerson): string;
  // corrective actions
  F: {
    a: { hotel: string; st: string; src: string }; x: { hotel: string; st: string }; t: { hotel: string; dept: string };
    c: { hotel: string; st: string; src?: string; from: string; to: string; by: string; room?: string; roomH?: string };
    r: { hotel: string; pf: string; rep: string; wk: string };
  };
  aState(a: Capa): AState;
  capaOk(a: Capa, f: { hotel: string; st: string; src: string }): boolean;
  verifyDue(a: Capa): boolean;
  CAPA_SRC: [string, string][];
  capaSrc(a: Capa): string;
  capaBy(a: Capa): string;
  dueTxt(a: Capa): string;
  /** AI suggestion box with its 👍/👎, shared with complaints, rounds and the AI center */
  aiBox(x: Doc, kind: 'close' | 'finding' | 'complaint' | 'audit'): string;
  // root cause analysis
  rcaState(r: Rca): { k: 'closed' | 'open' | 'overdue' | 'near'; label: string; cls: string };
  rcaSource(r: Rca): string;
  WHY_Q: string[];
  rcaDept(r: Rca): string;
  // courtesy calls + in-house guests
  CCV: { hotel: string; from: string; to: string; st: string };
  CC_OPEN: Set<string> & { init?: number };
  /** courtesy calls after the page's filters */
  ccRows(): Courtesy[];
  ccState(x: Courtesy): { k: 'none' | 'req' | 'done' | 'ok'; cls: string; label: string };
  fLong(d: Date): string;
  parseD(s: string): Date;
  ihRows(hotel: string): Record<'now' | 'soon' | 'gone', InHouse[]>;
  ihCalls(x: InHouse): Courtesy[];
  ihJobs(x: InHouse): MsgJob[];
  ihLeft(x: InHouse): IhLeft;
  ihFull(x: InHouse): boolean;
  ihMiss(x: InHouse): string;
  // incidents and lost & found
  readonly INC: { tab: 'inc' | 'lf' };
  LF_KEEP: number;
  sevCls(v?: string): string;
  // my department
  DF: { tab: 'open' | 'done' | 'closed'; sec: 'f' | 'c' | 'r' | 'a'; fold: string };
  dfFolders(all: DeptItem[]): DeptFolder[];
  myDeptItems(): DeptItem[];
  myDeptComplaints(): Complaint[];
  myDeptReviews(): Review[];
  myDeptRca(): Rca[];
  deptRevItems(d: string): string[];
  isNeg(r: Review): boolean;
  scoreTxt(r: Review): string;
  cState(c: Complaint): CState;
  // KPIs
  readonly KTAB: 'kpi' | 'aic' | 'opt';
  KSEL: string[];
  kpiMonth: string | null;
  KPIS: Kpi[];
  evalKpi(k: Kpi, hotel: string | null, m: string): KpiEval;
  kpiMonths(): string[];
  kpiOn(m: string): boolean;
  shiftMonth(m: string, n: number): string;
  signed(n: number): string;
  r1(x: number): number;
  fmtV(k: Kpi, x: KpiVal | undefined): string;
  deltaTxt(k: Kpi, e: KpiEval): string;
  /** SLA breakdown under the SLA card */
  slaListHtml(m: string): string;
  /** platform readings breakdown under the platforms card */
  pfBreakHtml(m: string): string;
  /** the AI center's other tabs, drawn into an element (the KPI page shows its «cmd» board) */
  aicRender(tab: string, el: HTMLElement): void;
  optShell(): string;
  optBind(): void;
  optRender(): void;
  // complaints
  C_OPEN: Set<string>;
  readonly C_ALLD: boolean;
  roomN(r?: string): string;
  /** rooms where the same problem came back (last 30 days), with their root-cause analysis */
  rcaRepeats(): RepeatGroup[];
  rcaAutoScan(): void;
  overdueUnesc(): Complaint[];
  /** complaints after the page's filters */
  cFiltered(): Complaint[];
  cDept(c: Complaint): string;
  /** «the guest says it isn't solved» card */
  guestNoCard(): string;
  /** front-desk complaints card */
  foCard(): string;
  /** complaints per type and day */
  cTallyHtml(): string;
  // external complaints
  XV: { hotel: string; auth: string; st: string; src: string; from: string; to: string };
  XC_AUTH: string[];
  XC_OPEN: string[];
  xcCfg(): { auto?: boolean } | null;
  xcIsMgr(): boolean;
  xcState(x: ExtComplaint): XcState;
  xcRows(): { x: ExtComplaint; s: XcState }[];
  xcOnTime(x: ExtComplaint): boolean | null;
  xcDeadline(x: ExtComplaint): Date | null;
  xcAuth(x: ExtComplaint): string;
  fDT(d: Date | null): string;
  // guest voice
  GV: { tab: 'nps' | 'codes' | 'qr'; m: string | null; src: string };
  SV_SRC: [string, string][];
  SRC_OPEN: Set<string>;
  SRC_KEYS: string[];
  srcName(src: string): string;
  srcLbl(k: string): string;
  srcMatch(src: string, s: Survey): boolean;
  npsOf(l: Survey[]): number | null;
  svSrc(k?: string): string;
  /** printable QR codes; paintQrs() draws them once they are in the page */
  qrCodesHtml(): string;
  paintQrs(): void;
  // day close
  /** tomorrow's three priorities being typed (kept while the page is open) */
  prioDraft: { for: string; v: string[] } | null;
  nextWorkday(d: string): string;
  overdueA(): Capa[];
  dayPlan(day: number): { hotels: string[] } | null;
  // SOP follow-up
  SOPF: { hotel: string };
  sopRows(): SopRow[];
  sopPct(l: { pass?: number; fail?: number }[]): number | null;
  SOP_TARGET: number;
  SOP_REDO: number;
  tpRows(m: string, opts?: { all?: boolean; dept?: string }): TrainPlan[];
  /** one training-plan item, shared with «التدريب» */
  tpItem(x: TrainPlan, ed: boolean | 'dept'): string;
  // reports
  REP: { tab: 'weekly' | 'monthly' | 'smart'; week: string | null; month: string | null; mine?: boolean; edits: Record<string, string>; hs?: string[] };
  REP_HUB: [string, string, RepHubTile[]][];
  AIR: { k: string };
  MINE(): boolean;
  readonly OTPCFG: { url: string; on: boolean; mail: boolean };
  weekSun(d: Date): Date;
  repHs(): string[];
  winAll(): boolean;
  /** the AI report builder (smart reports) */
  airTab(): string;
  /** the report pages (A4) — the same markup print, PDF and Word export */
  mrPapers(m: string): string;
  withRepHotels<T>(fn: () => T): T;
  weeklyHtml(d: unknown): string;
  weeklyData(week: string): unknown;
  monthlyHtml(d: unknown): string;
  monthlyData(m: string): unknown;
  mineHtml(from: string, to: string, title: string): string;
  // audit rounds
  AUR: { tab: 's' | 'r' | 'a' | 'c'; hotel: string; dept: string; m: string; kind: '' | 'sop' };
  aurSopOnly(): boolean;
  aurCl(id?: string): Checklist | undefined;
  aurAudits(): Audit[];
  aurCapa(): Capa[];
  audrUse(): boolean;
  hubOn(): boolean;
  gradeCls(p: number | null | undefined): string;
  fPct(p: number | null | undefined): string;
  sopMatrixHtml(A: Audit[]): string;
  // training
  TRN: { tab: 's' | 'c' | 'n' | 'd' | 'p'; q: string; m?: string; dpOpen?: Set<string> };
  trnEng(): string[];
  improvement(t: Training): { pts: number; cls: string } | null;
  trnPath(): { t: string; d: string | number }[];
  trnPathTable(pid: string, L: { key: string; name: string; dept?: string; hotel?: string; st: unknown }[]): string;
  trnDevHtml(): string;
  trplanHtml(): string;
  pad(n: number): string;
  // field rounds
  readonly RUN: Run;
  curAudit(): RunAudit | undefined;
  itemMap(): Record<number, RunItem>;
  calc(a: RunAudit, items: RunItem[]): { p: number; f: number; n: number; cf: number; total: number; answered: number; pct: number | null };
  gradeLbl(p: number | null): string;
  /** answer buttons: [label, result, class, icon, paired?] */
  scaleOf(a: RunAudit, it: RunAudit['items'][number]): [string, string, string, string, unknown?][];
  resLabel(it: RunItem, a: RunAudit): string;
  resCls(r: string): string;
  readonly LSEP: string;
  readonly DUE_OPTS: [key: string, title: string][];
  runCan(a: RunAudit): boolean;
  canAfter(a: RunAudit): boolean;
  saveFields(i: number): Promise<void>;
  setItemDept(i: number, d: string): Promise<void>;
  setItemDue(i: number, k: string): Promise<void>;
  uploadPhoto(i: number, f: File): Promise<void>;
  uploadVideo(i: number, f: File): Promise<void>;
  capaAddPhotos(id: string, files: File[], opts?: { close?: boolean }): Promise<void>;
  capaAddVideo(id: string, file: File, opts?: { close?: boolean; key?: string }): Promise<void>;
  patch(col: string, id: string, d: Record<string, unknown>): Promise<void>;
  reportText(a: RunAudit, items: RunItem[]): string;
  readonly PICK: Pick;
  KIND_LBL: Record<string, string>;
  RM_PF: string[];
  QC_TYPES: string[];
  ROOMS_ONLY(): boolean;
  formVisible(c: Checklist): boolean;
  toReview(): Audit[];
  auditWaitingAfter(a: Audit): number;
  roundsResume(): void;
  setAuShown(l: Audit[]): void;
  // «يومي»
  blocksFor(d: Date): DayBlock[];
  toMin(t: string): number;
  t12(t: string): string;
  openC(): Doc[];
  overdueC(): Doc[];
  unreplied(): Review[];
  tFolded(k: string): boolean;
  focusCard(): string;
  periodicCard(): string;
  myTasksCard(): string;
  myTasks(): MyTask[];
  schedCard(): string;
  aiTodayCard(L: unknown[]): string;
  paintReviewQueue(): void;
  // «لوحتي»
  roleName(r: string): string;
  readonly MYHOTELS: string[];
  homeGroups(): string;
  sopLate(): number;
  trnDPaths(): DevPath[];
  // reviews
  PLATFORMS: string[];
  rvWeeks(): string[];
  wkLabel(w: string, i: number): string;
  wkRange(w: string): { from: string; to: string } | null;
  fuTxt(r: Review): string;
  byLine(r: Review): string;
  sentimentCard(): string;
  rgTabs(): string;
  pfWeekCard(): string;
  kudosHtml(): string;
  repeatAlerts(): { month: string; item: string; list: Review[] }[];
  badImpactAlerts(): { d: string; pf: string; hotel: string; v: number; S: number; n: number; top: number; typ: number; typS: number }[];
  RVX: { rows: Review[] };
  RVSEL: { on: boolean; ids: Set<string> };
  readonly LD_ALL: Record<string, boolean>;
  setPFW(v: string): void;
  // settings
  ACC: { tab: string; q: string; role: string; hotel: string; usel?: string; rsel?: string; tools?: boolean | 'checking'; listsRedraw?: () => void; fh?: string[]; paintFH?: () => void };
  readonly ROLE_DEF: Record<string, { name: string }>;
  tempPass(): string;
  readonly XC_SRC: string[];
  readonly XC_ST: string[];
  readonly SHIFTS: string[];
  readonly GUEST_SAT: string[];
  readonly RC_COMP: string[];
  cCloseEst(c: Complaint): boolean;
  shiftOf(t: string): string;
  ACC_SECTIONS: Record<string, [title: string, icon: string, group: string, desc: string]>;
  ACC_GROUPS: string[];
  accTabs(): [key: string, title: string, icon: string, group: string, desc: string][];
  railSettings(): boolean;
  accHotelOf(): string;
  accHotelName(h: string): string;
  inHotel(m: Doc, h: string): boolean;
  roleDefs(): Record<string, { name: string; desc?: string; custom?: boolean }>;
  accTilesHtml(): string;
  // settings sections (React since the settings batch)
  readonly PERMS: [key: string, title: string][];
  readonly PERM_GROUPS: [title: string, icon: string, keys: string[]][];
  readonly ROLE_PILL: Record<string, string>;
  permsOf(r: string): string[];
  viewOf(r: string): string[];
  rolePages(r: string): string[];
  roleHides(r: string): string[];
  rolesDoc(): { hidden?: string[] };
  roundDayOf(h: Doc): number | null | undefined;
  roundNoteOf(h: Doc): string;
  readonly WEEKDAYS: string[];
  LOGV: { col: string; q: string; rows: LogRow[] | null; busy: boolean };
  loadLogs(): Promise<void>;
  readonly LOG_COLS: Record<string, string>;
  delegIn(): Deleg | null | undefined | false;
  delegOut(): Deleg | null | undefined | false;
  actingDeleg(): boolean;
  readonly HOTEL_ROLES: string[];
  adminCall(name: string, data: unknown): Promise<unknown>;
  readonly MEMBER_ERR: string;
  readonly MEMBER: Member | null;
  isDark(): boolean;
  isStandalone(): boolean;
  isIOS(): boolean;
  readonly INSTALL_EVT: unknown;
  readonly LANG: string;
  appName(): string;
  /** fills the fixed part of a settings section (forms with their own handlers); runs once per visit */
  accStaticFill(tab: string, el: HTMLElement): void;
  /** redraws the refreshed part of the current settings section, as legacy update() did */
  accMainFill(el: HTMLElement): void;
  readonly USAGE: Usage;
  // settings forms (lists, notifications, services, password, messages, brand, data)
  accStaticBind(tab: string): void;
  readonly REQ_TYPES: [name: string, dept: string, sla: number][];
  kpiStart(): string;
  loadUsage(): Promise<void>;
  checkWorker(): Promise<void>;
  fMB(b: number): string;
  dbProgGet(): { done: string[]; cols?: string[] } | null;
  readonly DB: { d1?: unknown } | null;
  readonly OTP_LOGIN: boolean;
  readonly PW_RULES: [text: string, test: (v: string) => boolean][];
  brandName(): string;
  signTitle(): string;
  brandLogo(): string;
  readonly BRAND: { bg?: string };
  readonly BG_OPTS: [key: string, title: string][];
  demoCfg(p: Doc): { on: boolean; until: string };
  demoOpen(p: Doc): boolean;
  usageEst(): { pct: number; ph: number; dt: number; est: number; photos: number; at: string };
  // shared cards of «يومي» and «لوحتي»
  MT: { tab: string; arm: string | null };
  FREQ: Record<string, string>;
  mtState(t: MyTask): { k: 'done' | 'late' | 'today' | 'soon'; due: string };
  mtDue(t: MyTask): string;
  mtWhen(t: MyTask): string;
  myScheds(): Schedule[];
  periodicOn(d: Date): Periodic[];
  perId(p: Periodic): string;
  NAV_GROUPS: [string, string[]][];
  navHidden(k: string): boolean;
  homeStats(k: string, d: string): { n: string | number; l: string; cls?: string };
  LOCALE: string;
  roundFollowUps(): { c: Capa; by: string; st: AState; noAfter: boolean }[];
  isQualityLead(): boolean;
  // training plan, paths and profiles
  tpRep(x: TrainPlan): SopReport | undefined;
  tpTitle(x: TrainPlan): string;
  drList(d: string): DevReq[];
  DR_CLS: Record<string, string>;
  trnPathOf(pid: string): DevPath | undefined;
  trnCfg(): { prog?: Record<string, Record<string, { name: string; dept?: string; hotel?: string }>> };
  trnStages(pid: string, key: string, rec: unknown): PathStage[];
  r1(x: number): number;
}

declare global {
  interface Window {
    HQI?: HQIBridge;
    __hqiReady?: (h: HQIBridge) => void;
    FIREBASE_CONFIG?: Record<string, string>;
    __bootFail?: (msg: string, detail?: unknown) => void;
  }
}

export function hqi(): HQIBridge {
  if (!window.HQI) throw new Error('Legacy app is not loaded yet');
  return window.HQI;
}

/* ---- re-render on legacy data changes ----
   The legacy app calls V[cur].update() whenever data, filters or the user change. Our React views bump a
   version number there; components read it through useLegacyTick() and re-render. */
let version = 0;
const listeners = new Set<() => void>();
export function notifyLegacyChange() {
  version++;
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}
export function useLegacyTick(): number {
  return useSyncExternalStore(subscribe, () => version);
}

export interface LogRow { id: string; col: string; action: string; byName?: string; summary?: string; hotel?: string; at: string }
export interface Deleg { role?: string; toName?: string; byName?: string; from: string; until: string }
export interface Member extends Doc { name?: string; email?: string; phone?: string; role: string; active?: boolean; mustChange?: boolean; removed?: boolean; createdAt?: string; dept?: string; hotels?: string[] }
export interface Usage {
  loaded: boolean; scanning: boolean; denied?: boolean; worker?: 'ok' | 'bad' | 'off' | null; files?: boolean; dbOn?: boolean; dbMain?: boolean;
  totals: { photoBytes?: number; photoCount?: number; fileCount?: number; fileBytes?: number; scannedAt?: string } | null;
  mig?: { run: boolean; n: number; msg: string }; db?: { run?: boolean; copied?: boolean; msg?: string; cols?: { col: string; n: number; d?: number }[] };
}
export interface Run {
  id: string | null; view: 'run' | 'summary'; items: RunItem[]; loaded: boolean; open: Record<number, boolean>; dirty: Record<number, boolean>;
  uploading: Record<number, number>; vprog?: Record<string, string>; avprog?: Record<string, string>; afterUp?: Record<string, boolean>;
  built: boolean; sumBuilt: boolean; delArm: boolean;
}
export interface RunItem {
  id?: string; idx: number; item?: string; result?: string; label?: string; note?: string; value?: string; dept?: string; dueK?: string;
  photos?: string[]; videos?: { poster: string }[]; capaId?: string;
}
export interface RunAudit extends Audit {
  items: { t: string; g?: string; m?: string; h?: string; c?: boolean }[]; owner?: string;
}
