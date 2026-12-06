import { hqi, type Audit } from '../bridge/hqi';
import { Act } from '../components/Act';
import { MyScheds, MyTasks, ReviewQueue, RoundFollowUps } from '../components/DayCards';
import { Icon } from '../components/Icon';
import { Mix } from '../components/Mix';
import { PageHeader } from '../components/PageHeader';
import { gloss } from '../components/gloss';

/**
 * The two other forms of «يومي» (were legacy fieldShell/fieldToday and liteToday):
 * - `FieldDay`: the field page of an account that sees only its own rounds (`MINE()`, e.g. the room inspector):
 *   big start tiles, my open findings with «صورة بعد الإصلاح», my rounds, open complaints.
 * - `LiteDay`: an account without the «day» permission: numbers, my tasks, open complaints, today's reviews,
 *   recent rounds.
 */

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any -- legacy records
const gated = (act: string) => hqi().ROLE !== 'admin' && !hqi().canAct(act);

/* ---------- field page ---------- */
export function FieldDay() {
  const h = hqi() as Any;
  const first = (h.ME.name || '').trim().split(/\s+/)[0] || '';
  const tiles: [string, string, string, string, string, string][] = []; // kind, target, icon, title, sub, cls
  if (h.can('rounds')) tiles.push(['href', 'rounds', 'rounds', 'ابدأ جولة', h.ROOMS_ONLY() ? 'فحص غرفة' : 'فحص غرفة أو قسم', 'pri']);
  if (h.can('complaints')) tiles.push(['act', 'add-c', 'complaints', 'شكوى جديدة', 'تسجيل طلب أو شكوى نزيل', '']);
  if (h.can('reviews')) tiles.push(['act', 'add-r', 'reviews', 'تقييم جديد', 'من Google أو Booking وغيرها', '']);
  if (h.can('incidents')) tiles.push(['href', 'incidents', 'alert', 'حادثة أو مفقودات', 'تسجيل ما حدث أو ما وُجد', '']);
  return gloss(
    <>
      <PageHeader title={first ? `أهلاً ${first}` : 'يومي'} sub={h.fLong(h.NOW)} />
      <div className={`ftiles n${tiles.length}`}>
        {tiles.map(([kind, target, ic, t, sub, cls]) => {
          const inner = <><span className="ic"><Icon name={ic} /></span><b>{t}</b><small>{sub}</small></>;
          return kind === 'href'
            ? <a className={`card ftile ${cls}`} href={`#${target}`} key={t}>{inner}</a>
            : <button className={`card ftile ${cls}`} data-act={target} key={t} hidden={gated(target)}>{inner}</button>;
        })}
      </div>
      {h.loaded ? (
        <div className="grid2">
          <div className="stack">
            <section className="card" id="fNotes"><FieldNotes /></section>
            <section className="card" id="fRuns"><FieldRuns /></section>
          </div>
          <div className="stack">
            {h.can('complaints') ? <section className="card" id="myC"><FieldComplaints /></section> : <section className="card" id="myC" hidden />}
            {h.can('rounds') ? <section className="card" id="schd"><MyScheds /></section> : <section className="card" id="schd" hidden />}
          </div>
        </div>
      ) : <div id="body"><div className="card empty">جارٍ تحميل البيانات…</div></div>}
    </>,
  );
}

function FieldNotes() {
  const h = hqi() as Any;
  const notes: Any[] = h.fieldNotes();
  const waiting = notes.filter((c) => !(c.afterPhotos || []).length).length;
  // «صورة بعد الإصلاح»: upload the after photos of one finding (the legacy capaAddPhotos does the upload)
  const upload = async (id: string, input: HTMLInputElement) => {
    const files = [...(input.files || [])];
    input.value = '';
    if (!files.length) return;
    h.FIELD.up[id] = true;
    h.updateView();
    try { await h.capaAddPhotos(id, files); } finally { delete h.FIELD.up[id]; h.updateView(); }
  };
  return gloss(
    <>
      <h2><Icon name="capa" />ملاحظاتي المفتوحة<span className="meta num">{notes.length}</span></h2>
      {notes.length ? <>
        <p className="note" style={{ margin: '0 0 10px' }}>
          {waiting ? <Mix parts={[<b className="num">{waiting}</b>, ' بانتظار صورة بعد الإصلاح. صوّر المكان بعد إصلاحه ليراجعه فريق الجودة ويغلق الملاحظة.']} /> : 'أضفت صور كل الملاحظات، وفريق الجودة يراجعها الآن.'}
        </p>
        {notes.slice(0, 20).map((c) => {
          const st = h.aState(c), n = (c.afterPhotos || []).length, up = h.FIELD.up[c.id];
          return (
            <div className="fnote" key={c.id}>
              <div>
                <b>{c.observation || ''}</b>
                <small>{`${h.hName(c.hotel)}${c.dept ? ' · ' + c.dept : ''} · `}<span className={`pill ${st.cls}`}>{st.label}</span></small>
              </div>
              <div className="fnote-act">
                {n ? <span className="pill ok"><Icon name="check" /><span className="num">{n}</span>{' صورة بعد'}</span> : null}
                <label className={`btn sm ${n ? '' : 'pri'}`}>
                  <Icon name="camera" />{up ? 'جارٍ الرفع…' : n ? 'صورة أخرى' : 'صورة بعد الإصلاح'}
                  <input type="file" accept="image/*" capture="environment" multiple data-ffp={c.id} disabled={!!up}
                    style={{ position: 'absolute', opacity: 0, width: 1, height: 1, pointerEvents: 'none' }}
                    onChange={(e) => upload(c.id, e.currentTarget)} />
                </label>
              </div>
            </div>
          );
        })}
      </> : <div className="empty">لا توجد ملاحظات مفتوحة عليك. عمل ممتاز 👏</div>}
    </>,
  );
}

function FieldRuns() {
  const h = hqi() as Any;
  const mine = (h.S.audits as Audit[]).filter((a) => a.by === h.ME.id && a.kind !== 'sop');
  const runs = mine.filter((a) => a.status !== 'مكتملة').sort((a, b) => String(b.startedAt || b.date || '').localeCompare(String(a.startedAt || a.date || '')));
  const done = mine.filter((a) => a.status === 'مكتملة').sort((a: Any, b: Any) => (b.finishedAt || b.date || '').localeCompare(a.finishedAt || a.date || '')).slice(0, 4);
  const row = (a: Audit) => (
    <button className="arow" data-act="open-audit" data-id={a.id} key={a.id} hidden={gated('open-audit')}>
      <span><b><Mix parts={[a.title || '', a.room ? ' · غرفة ' : '', a.room ? <span className="num">{a.room}</span> : null, a.bookingNo ? ' · حجز ' : '', a.bookingNo ? <span className="num" dir="ltr">{a.bookingNo}</span> : null]} /></b></span>
      <span className={`pill ${a.status === 'مكتملة' ? 'ok' : 'warn'}`}>{a.status === 'مكتملة' ? h.fPct(a.pct) : 'أكمل الجولة'}</span>
      <small>{`${h.fDateY(a.date || '')} · ${h.hName(a.hotel)}`}</small>
    </button>
  );
  return gloss(
    <>
      <h2><Icon name="rounds" />جولاتي</h2>
      {runs.length ? <><div className="lbl">لم تكتمل</div>{runs.map(row)}</> : null}
      {done.length ? <><div className="lbl" style={{ marginTop: runs.length ? 10 : 0 }}>آخر جولات مكتملة</div>{done.map(row)}</> : null}
      {!runs.length && !done.length ? <p className="note" style={{ margin: 0 }}>لم تبدأ أي جولة بعد. <a href="#rounds">ابدأ جولة</a></p> : null}
    </>,
  );
}

function FieldComplaints() {
  const h = hqi() as Any;
  const ol: { c: Any; s: Any }[] = h.openC().map((c: Any) => ({ c, s: h.cState(c) })).sort((a: Any, b: Any) => (a.s.rem ?? 0) - (b.s.rem ?? 0));
  return gloss(
    <>
      <h2><Icon name="complaints" />الشكاوى والطلبات المفتوحة<span className="meta num">{ol.length}</span></h2>
      {ol.length ? <>
        {ol.slice(0, 10).map(({ c, s }) => (
          <div className="fnote" key={c.id}>
            <div>
              <b><Mix parts={[c.category || '', c.room ? ' · غرفة ' : '', c.room ? <span className="num">{c.room}</span> : null]} /></b>
              <small>{(c.description || '').slice(0, 90)}</small>
              <small>{`${h.hName(c.hotel)} · `}<span className={`pill ${s.cls}`}>{s.label}</span></small>
            </div>
            <div className="fnote-act">
              <Act className="btn sm pri" act="close-c" id={c.id} icon="check" label="إقفال" />
              <Act className="btn sm" act="edit-c" id={c.id} icon="edit" label="تعديل" />
            </div>
          </div>
        ))}
        {ol.length > 10 ? <p className="note" style={{ margin: '8px 0 0' }}><a href="#complaints">{`عرض كل الشكاوى (${ol.length})`}</a></p> : null}
      </> : <div className="empty">لا توجد شكاوى مفتوحة.</div>}
    </>,
  );
}

/* ---------- short page (no «day» permission) ---------- */
export function LiteDay() {
  const h = hqi() as Any;
  return gloss(
    <>
      <PageHeader title="يومي" sub={h.fLong(h.NOW)}>
        <Act className="btn" act="add-r" icon="plus" label="تقييم جديد" />
        <a className="btn" href="#rounds"><Icon name="rounds" />جولة جديدة</a>
      </PageHeader>
      {h.loaded ? <LiteBody /> : <div id="body"><div className="card empty">جارٍ تحميل البيانات…</div></div>}
    </>,
  );
}

function LiteBody() {
  const h = hqi() as Any;
  const td = h.today();
  const oc: Any[] = h.openC(), od = h.overdueC().length, ur = h.unreplied().length;
  const myA: Audit[] = (h.S.audits as Audit[]).filter((a) => a.kind !== 'sop' && (!h.MINE() || a.by === h.ME.id));
  const mA = myA.filter((a) => (a.date || '').slice(0, 7) === td.slice(0, 7)).length;
  const kpi = (href: string, ic: string, v: number, l: string, cls: string) => (
    <a className={`card kpi ${cls}`} href={`#${href}`} key={l}><span className="ic"><Icon name={ic} /></span><span className="v num">{v}</span><span className="l">{l}</span></a>
  );
  const ol = oc.map((c) => ({ c, s: h.cState(c) })).sort((a, b) => (a.s.rem ?? 0) - (b.s.rem ?? 0));
  const rt: Any[] = h.S.reviews.filter((r: Any) => r.enteredOn === td || r.date === td);
  const al = [...myA].sort((a, b) => String(b.startedAt || b.date || '').localeCompare(String(a.startedAt || a.date || ''))).slice(0, 6);
  return gloss(
    <>
      <div id="body">
        <section className="kpis" id="kpis">
          {kpi('complaints', 'complaints', oc.length, 'شكاوى مفتوحة', oc.length ? '' : 'ok')}
          {kpi('complaints', 'late', od, 'شكاوى متأخرة عن SLA', od ? 'bad' : 'ok')}
          {kpi('reviews', 'reply', ur, 'تقييمات سيئة بلا تواصل', ur ? 'warn' : 'ok')}
          {kpi('rounds', 'rounds', mA, 'جولات هذا الشهر', '')}
        </section>
      </div>
      <div className="grid2">
        <div className="stack">
          <section className="card" id="myT"><MyTasks /></section>
          <section className="card" id="myC">
            <h2><Icon name="complaints" />الشكاوى المفتوحة<span className="meta num">{ol.length}</span></h2>
            {ol.length ? ol.slice(0, 12).map(({ c, s }) => (
              <button className="arow" data-act="edit-c" data-id={c.id} key={c.id} hidden={gated('edit-c')}>
                <span><b><Mix parts={[h.hName(c.hotel) + (c.room ? ' · غرفة ' : ''), c.room ? <span className="num">{c.room}</span> : null, ` · ${c.category}`]} /></b></span>
                <span className={`pill ${s.cls}`}><Mix parts={[s.label, s.rem != null ? ' · ' : '', s.rem != null ? <span className="num">{h.dur(s.rem)}</span> : null]} /></span>
                <small>{(c.description || '').slice(0, 110)}</small>
              </button>
            )) : <div className="empty">لا توجد شكاوى مفتوحة.</div>}
          </section>
        </div>
        <div className="stack">
          <ReviewQueue />
          <RoundFollowUps />
          {h.can('rounds') ? <section className="card" id="schd"><MyScheds /></section> : <section className="card" id="schd" hidden />}
          <section className="card" id="myR">
            <h2><Icon name="reviews" />تقييمات اليوم<span className="meta num">{rt.length}</span></h2>
            {rt.length ? rt.slice(0, 8).map((r) => (
              <button className="arow" data-act="edit-r" data-id={r.id} key={r.id} hidden={gated('edit-r')}>
                <span><b>{`${r.platform} · ${h.hName(r.hotel)}`}</b></span>
                <span className="num" style={{ fontWeight: 700 }}>{h.scoreTxt(r)}</span>
                <small>{(r.note || '').slice(0, 90)}</small>
              </button>
            )) : <p className="note" style={{ margin: 0 }}>لم تُسجَّل تقييمات اليوم بعد.</p>}
            <div className="mfoot" style={{ justifyContent: 'flex-start' }}>
              <Act className="btn sm pri" act="ai-rev" icon="focus" label="إدخال بالذكاء الاصطناعي" />
              <Act className="btn sm" act="add-r" icon="plus" label="إدخال يدوي" />
            </div>
          </section>
          <section className="card" id="myA">
            <h2><Icon name="rounds" />{h.MINE() ? 'جولاتي الأخيرة' : 'الجولات الأخيرة'}</h2>
            {al.length ? al.map((a) => (
              <button className="arow" data-act="open-audit" data-id={a.id} key={a.id} hidden={gated('open-audit')}>
                <span><b>{a.title}</b></span>
                <span className={`pct num ${h.gradeCls(a.pct)}`}>{h.fPct(a.pct)}</span>
                <small>{`${h.fDateY(a.date || '')} · ${h.hName(a.hotel)} · `}<span className={`pill ${a.status === 'مكتملة' ? 'ok' : 'warn'}`}>{a.status === 'مكتملة' ? 'مكتملة' : 'جارية'}</span></small>
              </button>
            )) : <p className="note" style={{ margin: 0 }}>لا توجد جولات بعد. <a href="#rounds">ابدأ جولة</a></p>}
          </section>
        </div>
      </div>
    </>,
  );
}
