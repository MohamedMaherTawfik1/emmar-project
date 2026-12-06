# Frontend data models

[Documentation index](README.md) · [Providers](09-data-providers-and-demo-mode.md) · [API contracts](08-api-contracts.md)

These declarations are client-facing view types, not a database schema or proof of required backend fields. `Doc` has required `id` and an open index; most entity fields are optional, and `src/data/collections.ts` uses `Rec` with `[k: string]: any`. Forms and save handlers can impose additional runtime requirements. Do not infer persistence defaults from optional TypeScript fields. The following exact authored declarations include names, optional markers, unions and relationships.

### `Doc`

[Source](../src/bridge/hqi.ts#L9)

```ts
export type Doc = { id: string; [k: string]: unknown };
```

### `LegacyView`

[Source](../src/bridge/hqi.ts#L11)

```ts
export interface LegacyView {
  shell(): void;
  update(): void;
}
```

### `Gloss`

[Source](../src/bridge/hqi.ts#L16)

```ts
export interface Gloss { k: string; full: string; def: string; ex: string; go: string; src?: string }
```

### `Supplier`

[Source](../src/bridge/hqi.ts#L18)

```ts
export interface Supplier extends Doc {
  name?: string;
  category?: string;
  contact?: string;
  evals?: SupplierEval[];
}
```

### `SupplierEval`

[Source](../src/bridge/hqi.ts#L24)

```ts
export interface SupplierEval {
  date?: string;
  byName?: string;
  note?: string;
  hotel?: string;
  [criterion: string]: unknown;
}
```

### `PubReport`

[Source](../src/bridge/hqi.ts#L32)

```ts
export interface PubReport extends Doc {
  kind?: string; title?: string; hotel?: string; period?: string; approvedByName?: string; approvedAt?: string;
  audience?: string[]; note?: string;
}
```

### `WorkOrder`

[Source](../src/bridge/hqi.ts#L37)

```ts
export interface WorkOrder extends Doc {
  no?: number | string; issue?: string; hotel?: string; location?: string; priority?: string; status?: string;
  category?: string; assignee?: string; source?: string; dueAt?: string; doneAt?: string; createdAt?: string;
  after?: string[];
}
```

### `WoState`

[Source](../src/bridge/hqi.ts#L42)

```ts
export interface WoState { k: 'done' | 'late' | 'prog' | 'new'; label: string; cls: string; rem?: number }
```

### `Walk`

[Source](../src/bridge/hqi.ts#L44)

```ts
export interface Walk extends Doc {
  title?: string; hotel?: string; date?: string; by?: string; byName?: string; createdAt?: string;
  sent?: Record<string, { at: string }>;
}
/** an observation of a walk (stored in `capa` with walkId) */
```

### `WalkItem`

[Source](../src/bridge/hqi.ts#L49)

```ts
export interface WalkItem extends Doc {
  walkId?: string; wn?: number; desc?: string; observation?: string; observationPro?: string; loc?: string; area?: string;
  ftype?: string; dept?: string; due?: string; status?: string; closedAt?: string; createdAt?: string; date?: string;
  deptNote?: string; deptAt?: string; deptStatus?: string; room?: string; hotel?: string;
  photos?: string[]; afterPhotos?: string[]; videos?: { poster: string }[];
}
```

### `FState`

[Source](../src/bridge/hqi.ts#L55)

```ts
export interface FState { k: 'closed' | 'review' | 'progress' | 'late' | 'open'; label: string; cls: string }
```

### `WalkStats`

[Source](../src/bridge/hqi.ts#L56)

```ts
export interface WalkStats { total: number; closed: number; review: number; progress: number; open: number; late: number; pct: number }
```

### `WalkState`

[Source](../src/bridge/hqi.ts#L57)

```ts
export interface WalkState {
  id: string | null; tab: 'list' | 'an'; ff: string; fd: string; an: { hotel: string; months: string };
}
```

### `Schedule`

[Source](../src/bridge/hqi.ts#L61)

```ts
export interface Schedule extends Doc { date?: string; title?: string; dept?: string; hotel?: string; auditId?: string; checklistId?: string; assigneeName?: string }
```

### `DocRecord`

[Source](../src/bridge/hqi.ts#L62)

```ts
export interface DocRecord extends Doc {
  code?: string; title?: string; dept?: string; hotel?: string; version?: string; status?: string; effective?: string;
  review?: string; fileName?: string; fileId?: string; url?: string;
  history?: { version?: string; effective?: string; at?: string; byName?: string; note?: string }[];
}
```

### `Compliance`

[Source](../src/bridge/hqi.ts#L67)

```ts
export interface Compliance extends Doc {
  type?: string; title?: string; ref?: string; authority?: string; owner?: string; dept?: string; hotel?: string;
  issue?: string; expiry?: string; freq?: string | number; lastDone?: string; likelihood?: string | number;
  impact?: string | number; mitigation?: string; note?: string; status?: string; photos?: string[];
}
```

### `CmpState`

[Source](../src/bridge/hqi.ts#L72)

```ts
export interface CmpState { k: 'ok' | 'warn' | 'bad' | 'none'; label: string; cls: string; s?: number; left?: number }
```

### `AiRec`

[Source](../src/bridge/hqi.ts#L74)

```ts
export interface AiRec { title?: string; hotel?: string; dept?: string; priority?: string; days?: number; why?: string; st?: 'pending' | 'ok' | 'no'; as?: string }
```

### `AiRun`

[Source](../src/bridge/hqi.ts#L75)

```ts
export interface AiRun extends Doc {
  agent?: string; agentName?: string; scope?: string; from?: string; to?: string; at?: string; question?: string;
  summary?: string; findings?: string[]; recommendations?: AiRec[]; auto?: boolean;
}
/** [key, Arabic name, English name, icon, tasks, prompt] */
```

### `AiAgent`

[Source](../src/bridge/hqi.ts#L80)

```ts
export type AiAgent = [string, string, string, string, string[], string?];
```

### `AiCfg`

[Source](../src/bridge/hqi.ts#L81)

```ts
export interface AiCfg { on?: boolean; auto?: Record<string, boolean>; secReviewAt?: string; notesDoneAt?: string; rolledOutAt?: string; [k: string]: unknown }
```

### `PilotStats`

[Source](../src/bridge/hqi.ts#L82)

```ts
export interface PilotStats {
  p: { hotels: string[]; since: string } | null; since: string; days: number;
  n: { complaints: number; findings: number; closures: number; audits: number };
  fb: { ok: number; bad: number }; cat: [number, number]; dept: [number, number]; close: [number, number];
  sched: number; recs: { ok: number; no: number; pending: number };
}
```

### `MsgNumber`

[Source](../src/bridge/hqi.ts#L89)

```ts
export interface MsgNumber { n: string; st?: 'sent' | 'failed'; manual?: boolean; err?: string; reply?: '' | 'yes' | 'no'; replyText?: string }
```

### `MsgJob`

[Source](../src/bridge/hqi.ts#L90)

```ts
export interface MsgJob extends Doc {
  hotel?: string; tplName?: string; lang?: string; bookDate?: string; byName?: string; sendAt?: string; text?: string;
  resId?: string; stayId?: string; room?: string; status?: string; mode?: string; numbers?: MsgNumber[];
}
```

### `SopReport`

[Source](../src/bridge/hqi.ts#L94)

```ts
export interface SopReport extends Doc { date?: string; hotel?: string; dept?: string; byName?: string; items?: { title?: string; trainer?: string }[] }
```

### `TrainPlan`

[Source](../src/bridge/hqi.ts#L95)

```ts
export interface TrainPlan extends Doc { dept?: string; date?: string; status?: string; draft?: boolean; hotel?: string; auditId?: string; topic?: string; ref?: string; method?: string; time?: string; duration?: number | string; trainer?: string; place?: string; note?: string; sessionId?: string; sentAt?: string }
```

### `Audit`

[Source](../src/bridge/hqi.ts#L96)

```ts
export interface Audit extends Doc {
  date?: string; status?: string; role?: string; title?: string; hotel?: string; dept?: string; kind?: string; checklistId?: string;
  room?: string; pfRoom?: string; bookingNo?: string; pct?: number | null; fail?: number; critFail?: boolean | number;
  by?: string; byName?: string; startedAt?: string; reviewedAt?: string; reviewedByName?: string;
}
```

### `ChecklistItem`

[Source](../src/bridge/hqi.ts#L101)

```ts
export interface ChecklistItem { t?: string; g?: string; c?: boolean }
```

### `Checklist`

[Source](../src/bridge/hqi.ts#L102)

```ts
export interface Checklist extends Doc {
  title?: string; kind?: string; dept?: string; hotel?: string; owner?: string; order?: number; archived?: boolean; needRoom?: boolean;
  items?: ChecklistItem[];
}
```

### `Training`

[Source](../src/bridge/hqi.ts#L106)

```ts
export interface Training extends Doc {
  sop?: string; hotel?: string; dept?: string; date?: string; trainer?: string; method?: string; duration?: number | string;
  attendees?: number | string; before?: number | string; after?: number | string;
  people?: { n: string; d?: string; e?: number | string; tm?: string; q?: number | string | null }[];
  agreement?: Record<string, { to?: string; at?: string }>;
}
```

### `Pick`

[Source](../src/bridge/hqi.ts#L112)

```ts
export interface Pick {
  hotel: string | null; cl: string | null; room: string; role: string; q?: string; bk?: string; pf?: string; qc?: string; cmp?: string;
  arch?: boolean; fold?: boolean;
}
```

### `PathStage`

[Source](../src/bridge/hqi.ts#L116)

```ts
export interface PathStage { t: string; d: string | number; done?: boolean; date?: string; note?: string }
```

### `TrainPerson`

[Source](../src/bridge/hqi.ts#L117)

```ts
export interface TrainPerson {
  key: string; name: string; dept?: string; hotel?: string; n: number; hours: number; lv: number; last: string;
  path: PathStage[]; pathDone: number; rec: { t: Training; p: TrainPersonRec }[];
  pts30: number; pts: number; q0: number | null; q1: number | null; engPct: number | null; engAvg: number | null; coop: number; need: number;
}
```

### `TrainPersonRec`

[Source](../src/bridge/hqi.ts#L122)

```ts
export interface TrainPersonRec { n?: string; e?: number | string; tm?: string; q?: number | string | null; c?: string; cert?: string; certNo?: string }
```

### `DevPath`

[Source](../src/bridge/hqi.ts#L123)

```ts
export interface DevPath { id: string; t: string; dept?: string; desc?: string; stages: PathStage[] }
```

### `DevReq`

[Source](../src/bridge/hqi.ts#L124)

```ts
export interface DevReq extends Doc { emp?: string; job?: string; pathName?: string; dept?: string; hotel?: string; createdAt?: string; byName?: string; goal?: string; reply?: string; status?: string }
```

### `Capa`

[Source](../src/bridge/hqi.ts#L126)

```ts
export interface Capa extends Doc {
  no?: number | string; hotel?: string; dept?: string; observation?: string; owner?: string; due: string; dueAt?: string;
  status?: string; closedAt?: string; escalatedAt?: string; source?: string; afterPhotos?: string[];
  verifiedAt?: string; effective?: boolean;
}
```

### `AState`

[Source](../src/bridge/hqi.ts#L131)

```ts
export interface AState { k: 'closed' | 'overdue' | 'near' | 'open'; label: string; cls: string; days?: number }
```

### `Rca`

[Source](../src/bridge/hqi.ts#L132)

```ts
export interface Rca extends Doc {
  problem?: string; root?: string; whys?: string[]; hotel?: string; date?: string; followUp?: string; status?: string;
  owner?: string; solution?: string; prevention?: string; capaId?: string; auto?: boolean; autoWhy?: string;
  photosBefore?: string[]; photosAfter?: string[]; log?: { at?: string; by?: string; note?: string }[];
  deptInput?: { byName?: string; at?: string; what?: string; causes?: string; proposal?: string };
}
```

### `Courtesy`

[Source](../src/bridge/hqi.ts#L138)

```ts
export interface Courtesy extends Doc {
  hotel?: string; date?: string; time?: string; resId?: string; depart?: string; guest?: string; room?: string; source?: string;
  online?: string; comments?: string; noAnswer?: boolean; reqDept?: string; staff?: string; action?: string; fuTime?: string;
  fuNotes?: string; sat?: string; score?: string | number; notes?: string; by?: string;
}
```

### `InHouse`

[Source](../src/bridge/hqi.ts#L143)

```ts
export interface InHouse extends Doc {
  hotel?: string; room?: string; resId?: string; guest?: string; n?: string; source?: string; ad: string; at?: string; dd: string; dt?: string;
}
```

### `IhLeft`

[Source](../src/bridge/hqi.ts#L146)

```ts
export interface IhLeft { k: 'now' | 'soon' | 'gone'; label: string; cls: string; pct: number; nights: number }
```

### `Incident`

[Source](../src/bridge/hqi.ts#L148)

```ts
export interface Incident extends Doc {
  type?: string; location?: string; severity?: string; status?: string; datetime?: string; hotel?: string; description?: string;
  people?: string; actions?: string; authorities?: boolean; reportedByName?: string; capaId?: string;
}
```

### `LostItem`

[Source](../src/bridge/hqi.ts#L152)

```ts
export interface LostItem extends Doc {
  item?: string; description?: string; place?: string; status?: string; date?: string; hotel?: string; foundBy?: string;
  storedAt?: string; owner?: string;
}
```

### `DeptItem`

[Source](../src/bridge/hqi.ts#L156)

```ts
export interface DeptItem extends Capa {
  observationPro?: string; desc?: string; loc?: string; area?: string; walkId?: string; photos?: string[];
  deptStatus?: string; deptEta?: string; deptNote?: string; deptAt?: string; deptBy?: string; createdAt?: string;
}
```

### `DeptFolder`

[Source](../src/bridge/hqi.ts#L160)

```ts
export interface DeptFolder {
  k: string; l: DeptItem[]; title: string; hotel?: string; date: string; by: string; kind: string;
  closed: number; replied: number; wait: number; late: number; pct: number;
}
```

### `Complaint`

[Source](../src/bridge/hqi.ts#L164)

```ts
export interface Complaint extends Doc {
  datetime: string; hotel?: string; room?: string; category?: string; description?: string; action?: string; status?: string;
  rcSat?: string; rcComp?: string; rcApology?: boolean; rcCall?: boolean; rcNote?: string; source?: string; needsInfo?: boolean;
  dept?: string; ticketNo?: string; shift?: string; guestName?: string; guestPhone?: string; tower?: string; receivedBy?: string;
  enteredByName?: string; escalated?: boolean; closedAt?: string; fo?: boolean; foSentAt?: string; guestConfirm?: string;
  guestNo?: number | string; guestSat?: string; score?: string | number; notes?: string; lang?: string;
}
```

### `CState`

[Source](../src/bridge/hqi.ts#L171)

```ts
export interface CState { k: 'closed' | 'overdue' | 'near' | 'open'; label: string; cls: string; rem?: number }
```

### `RepeatGroup`

[Source](../src/bridge/hqi.ts#L172)

```ts
export interface RepeatGroup { room: string; hotel?: string; prob: string; last: Complaint; list: Complaint[]; rca?: Rca }
```

### `ExtComplaint`

[Source](../src/bridge/hqi.ts#L173)

```ts
export interface ExtComplaint extends Doc {
  no?: string; subject?: string; summary?: string; hotel?: string; recvDate?: string; recvTime?: string; source?: string;
  complainant?: string; nationality?: string; bookingNo?: string; bookingSource?: string; room?: string; phone?: string;
  reviewWhy?: string; aiHotel?: string; aiConf?: string | number; aiNote?: string; hours?: string | number; owner?: string;
  replyAt?: string; reply?: string; notes?: string; fwdAt?: string; fwdTo?: string[]; fwdBy?: string;
  mail?: { from?: string; subject?: string; date?: string; atts?: string[]; text?: string };
  hotelReplies?: { from?: string; at: string; text?: string; atts?: string[] }[];
  log?: { at: string; by?: string; act?: string; note?: string }[];
}
```

### `XcState`

[Source](../src/bridge/hqi.ts#L182)

```ts
export interface XcState { k: 'closed' | 'dismissed' | 'review' | 'replied' | 'late' | 'open'; cls: string; label: string; rem?: number | null }
```

### `Survey`

[Source](../src/bridge/hqi.ts#L183)

```ts
export interface Survey extends Doc {
  at?: string; hotel?: string; room?: string; nps: number; comment?: string; guestName?: string; guestPhone?: string; src?: string; lang?: string;
  overall?: number | string; clean?: number | string; staff?: number | string; food?: number | string; value?: number | string;
}
```

### `Review`

[Source](../src/bridge/hqi.ts#L187)

```ts
export interface Review extends Doc {
  date?: string; hotel?: string; platform?: string; item?: string; note?: string; stars?: number | string;
  replied?: boolean; contacted?: boolean; bookingNo?: string; guest?: string; room?: string; responder?: string; fuNote?: string;
  fuPhotos?: string[]; source?: string;
}
```

### `MyTask`

[Source](../src/bridge/hqi.ts#L192)

```ts
export interface MyTask extends Doc { title?: string; note?: string; freq: 'daily' | 'weekly' | 'monthly' | 'yearly' | 'once'; time?: string; go?: string }
```

### `Periodic`

[Source](../src/bridge/hqi.ts#L193)

```ts
export interface Periodic { key: string; period: string; title: string; when: string; out: string; go: string; rep?: string }
```

### `DayBlock`

[Source](../src/bridge/hqi.ts#L194)

```ts
export interface DayBlock { key: string; s: string; e: string; title: string; brk?: boolean; day?: boolean; axis?: string; out?: string; go?: string }
```

### `KpiVal`

[Source](../src/bridge/hqi.ts#L195)

```ts
export type KpiVal = { v: number; txt: string } | null;
```

### `Kpi`

[Source](../src/bridge/hqi.ts#L196)

```ts
export interface Kpi {
  id: string; title: string; kind: 'rate' | 'change'; target: number; tgtTxt: string; def: string; unit?: string;
  axisMax?: number; fmt: (v: number) => string;
}
```

### `KpiEval`

[Source](../src/bridge/hqi.ts#L200)

```ts
export interface KpiEval { cur: KpiVal; prev: KpiVal; base?: KpiVal; yearly?: boolean; chg?: number | null; delta?: number | null; st: 'ok' | 'bad' | 'neu' }
```

### `SopRow`

[Source](../src/bridge/hqi.ts#L202)

```ts
export interface SopRow {
  r: { id: string; role?: string; hotel?: string }; cl?: { title?: string; dept?: string }; ev: [string, string, number];
  last?: { date: string; pct?: number | null }; due?: string; st: { k: string; cls: string; label: string }; why: string; redo?: boolean;
}
type RepHubTile = [string, string, string, string, string, string[]?];
```

### `LogRow`

[Source](../src/bridge/hqi.ts#L716)

```ts
export interface LogRow { id: string; col: string; action: string; byName?: string; summary?: string; hotel?: string; at: string }
```

### `Deleg`

[Source](../src/bridge/hqi.ts#L717)

```ts
export interface Deleg { role?: string; toName?: string; byName?: string; from: string; until: string }
```

### `Member`

[Source](../src/bridge/hqi.ts#L718)

```ts
export interface Member extends Doc { name?: string; email?: string; phone?: string; role: string; active?: boolean; mustChange?: boolean; removed?: boolean; createdAt?: string; dept?: string; hotels?: string[] }
```

### `Usage`

[Source](../src/bridge/hqi.ts#L719)

```ts
export interface Usage {
  loaded: boolean; scanning: boolean; denied?: boolean; worker?: 'ok' | 'bad' | 'off' | null; files?: boolean; dbOn?: boolean; dbMain?: boolean;
  totals: { photoBytes?: number; photoCount?: number; fileCount?: number; fileBytes?: number; scannedAt?: string } | null;
  mig?: { run: boolean; n: number; msg: string }; db?: { run?: boolean; copied?: boolean; msg?: string; cols?: { col: string; n: number; d?: number }[] };
}
```

### `Run`

[Source](../src/bridge/hqi.ts#L724)

```ts
export interface Run {
  id: string | null; view: 'run' | 'summary'; items: RunItem[]; loaded: boolean; open: Record<number, boolean>; dirty: Record<number, boolean>;
  uploading: Record<number, number>; vprog?: Record<string, string>; avprog?: Record<string, string>; afterUp?: Record<string, boolean>;
  built: boolean; sumBuilt: boolean; delArm: boolean;
}
```

### `RunItem`

[Source](../src/bridge/hqi.ts#L729)

```ts
export interface RunItem {
  id?: string; idx: number; item?: string; result?: string; label?: string; note?: string; value?: string; dept?: string; dueK?: string;
  photos?: string[]; videos?: { poster: string }[]; capaId?: string;
}
```

### `RunAudit`

[Source](../src/bridge/hqi.ts#L733)

```ts
export interface RunAudit extends Audit {
  items: { t: string; g?: string; m?: string; h?: string; c?: boolean }[]; owner?: string;
}
```

## Collections and relationships

`COLS` and `SCOPED` contain the canonical loaded collection list and hotel-scoping list ([collections](../src/data/collections.ts#L11)); other nested or direct collections such as `auditItems`, `prefs`, `docfiles` and `usage` appear in handlers. Walk findings are CAPA records with `walkId`; audits reference checklists and audit items; complaint/CAPA/RCA relationships are established by IDs. Dynamic fields and legacy records can exceed the interfaces above. See each [screen guide](modules/README.md) for observed collection references and form IDs; exact persisted schema, historical records and runtime defaults remain unverified.
