import { Fragment } from 'react';
import { hqi, useLegacyTick, type Audit } from '../bridge/hqi';
import { Act } from '../components/Act';
import { Icon } from '../components/Icon';
import { PageHeader } from '../components/PageHeader';
import { Mix } from '../components/Mix';
import { Runs } from '../components/Runs';
import { gloss } from '../components/gloss';
import { RoundRun } from './RoundRun';

/**
 * الجولات الميدانية — legacy V.rounds. The start page (updList): pick a hotel, a checklist (and for SOP the job),
 * start the round, and the recent rounds; page state stays in legacy `PICK`. While a round is open (`RUN.id`),
 * the round itself: answering its items, or its report once finished (views/RoundRun.tsx).
 */
export function RoundsView() {
  useLegacyTick();
  const h = hqi();
  if (h.RUN.id) return <RoundRun key={`${h.RUN.id}:${h.RUN.view}`} />;
  const title = h.VIEWS.rounds.title;
  const pickOn = h.can('rounds') || h.can('sop');
  const sopOnly = !h.can('rounds') && h.can('sop');
  return gloss(
    <>
      <PageHeader
        title={title}
        sub={title !== 'الجولات الميدانية' ? 'اختر الفندق وقائمة الـSOP والوظيفة، ومرّ على البنود؛ النتيجة تظهر في «جولات التدقيق»' : 'قوائم تحقق الالتزام بإجراءات التشغيل، وكل بند غير مطابق يُنشئ إجراءً تصحيحياً تلقائياً'}
      >
        <Act className="btn" act="cl-new" icon="plus" label="قائمة جديدة" />
      </PageHeader>
      <div id="body">{h.loaded ? null : <div className="card empty">جارٍ تحميل البيانات…</div>}</div>
      {pickOn ? <section className="card"><h2><Icon name="rounds" />جولة جديدة</h2><div id="pick">{h.loaded ? <Pick /> : null}</div></section> : null}
      <section className="card">
        {h.loaded ? <Recent sopOnly={sopOnly} /> : <>
          <h2><Icon name="list" />الجولات الأخيرة<span className="meta num" id="aMeta" /></h2>
          {sopOnly ? null : <SearchBox />}
          <div className="alist" id="alist" />
        </>}
      </section>
    </>,
  );
}

const gated = (act: string) => hqi().ROLE !== 'admin' && !hqi().canAct(act);

function SearchBox() {
  const h = hqi();
  const P = h.PICK;
  return (
    <label className="fld" style={{ maxWidth: 340, marginBottom: 10 }}>بحث برقم الغرفة أو الحجز
      <input id="aQ" inputMode="search" value={P.q || ''} placeholder="مثال: 1105 أو 42043" onChange={(e) => { P.q = e.target.value; h.updateView(); }} />
    </label>
  );
}

/* ---------- new round: hotel, checklist, job, room details ---------- */
function Pick() {
  const h = hqi();
  const P = h.PICK;
  const hs = h.hotels();
  if (!P.hotel || !hs.find((x) => x.id === P.hotel)) P.hotel = (h.dayPlan(h.NOW.getDay()) as { hotel?: string } | null)?.hotel || hs[0]?.id || null;
  const avail = h.S.checklists.filter((c) => (P.arch ? c.archived : !c.archived) && (!c.hotel || c.hotel === P.hotel) && (h.can('sop') || c.kind !== 'sop')
    && (h.can('rounds') || c.kind === 'sop') && (!h.ROOMS_ONLY() || c.kind === 'room') && h.formVisible(c))
    .sort((a, b) => (a.order || 99) - (b.order || 99));
  const nArch = h.S.checklists.filter((c) => c.archived).length;
  if (P.cl && !avail.find((c) => c.id === P.cl)) P.cl = null;
  const sel = avail.find((c) => c.id === P.cl);
  const groups = (['dept', 'room', 'sop', 'special'] as const).map((k) => [k, avail.filter((c) => (c.kind || 'dept') === k)] as const).filter(([, l]) => l.length);
  let roles: string[] = [];
  if (sel?.kind === 'sop') {
    roles = [...new Set((sel.items || []).map((i) => i.g).filter(Boolean) as string[])];
    if (P.role && !roles.includes(P.role)) P.role = '';
  }
  const inp = { fontSize: 16, padding: '10px 12px' };
  const selS = { fontSize: 15, padding: '10px 12px' };

  return gloss(
    <>
      <div className="lbl">الفندق</div>
      <div className="hchips">
        {hs.map((x) => (
          <button key={x.id} className={`hchip ${x.id === P.hotel ? 'on' : ''}`} data-act="pick-h" data-id={x.id} aria-pressed={x.id === P.hotel} hidden={gated('pick-h')}>{x.name}</button>
        ))}
      </div>
      {groups.length ? groups.map(([k, l]) => (
        <Fragment key={k}>
          <div className="lbl">{h.KIND_LBL[k] + (k === 'special' ? ' · ' + h.hName(P.hotel || '') : '')}</div>
          <div className="cl-grid">
            {l.map((c) => (
              <div key={c.id} className={`clc ${c.id === P.cl ? 'on' : ''}`} role="button" tabIndex={0} data-act="pick-cl" data-id={c.id} aria-pressed={c.id === P.cl} hidden={gated('pick-cl')}>
                <b>{c.title}</b>
                <small className="num">{`${(c.items || []).length} بند · ${c.owner || ''}`}</small>
                <button className="ed" data-act="cl-edit" data-id={c.id} aria-label={`تعديل قائمة ${c.title}`} hidden={gated('cl-edit')}><Icon name="edit" /></button>
              </div>
            ))}
          </div>
        </Fragment>
      )) : <div className="empty">لا توجد قوائم تحقق بعد. أنشئي قائمة بزر «قائمة جديدة».</div>}
      {sel?.kind === 'sop' ? <>
        <div className="lbl">الوظيفة المراد تدقيقها</div>
        <div className="hchips">
          <button className={`hchip ${!P.role ? 'on' : ''}`} data-act="pick-role" data-r="" hidden={gated('pick-role')}><Runs parts={['كل الوظائف · ', { n: (sel.items || []).length }]} /></button>
          {roles.map((r) => (
            <button key={r} className={`hchip ${P.role === r ? 'on' : ''}`} data-act="pick-role" data-r={r} hidden={gated('pick-role')}>
              <Runs parts={[`${r} · `, { n: (sel.items || []).filter((i) => i.g === r).length }]} />
            </button>
          ))}
        </div>
      </> : null}
      {nArch && h.can('checklists') ? (
        <p className="note" style={{ margin: '8px 0 0' }}>
          <a role="button" tabIndex={0} data-act="pick-arch" hidden={gated('pick-arch')}>{P.arch ? '← العودة للنماذج الحالية' : `النماذج المؤرشفة (${nArch})`}</a>
          {P.arch ? ' · افتحي النموذج بزر التعديل وألغي «أرشفة» لإرجاعه.' : null}
        </p>
      ) : null}
      <div className="start-row">
        {sel?.kind === 'room' ? <Fragment key={sel.id}>
          <label className="fld">رقم الغرفة
            <input id="pickRoom" inputMode="text" autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} dir="ltr" maxLength={12} placeholder="A-1616"
              defaultValue={P.room} style={{ width: 140, ...inp }} onInput={(e) => { P.room = e.currentTarget.value; }} />
          </label>
          <label className="fld">رقم الحجز
            <input id="pickBk" dir="ltr" maxLength={30} defaultValue={P.bk || ''} placeholder="Booking / RES ID" style={{ width: 170, ...inp }} onInput={(e) => { P.bk = e.currentTarget.value; }} />
          </label>
          <label className="fld">منصة الحجز
            <select id="pickPf" style={selS} defaultValue={P.pf || ''} onChange={(e) => { P.pf = e.target.value; }}>
              <option value="">— ليست غرفة منصة —</option>
              {h.RM_PF.map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
          <label className="fld">نوع الفحص
            <select id="pickQc" style={selS} defaultValue={P.qc || ''} onChange={(e) => { P.qc = e.target.value; }}>
              <option value="">—</option>
              {h.QC_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
          <label className="fld">رقم الشكوى المرتبطة (إن وجد)
            <input id="pickCmp" maxLength={20} defaultValue={P.cmp || ''} style={{ width: 150, ...inp }} onInput={(e) => { P.cmp = e.currentTarget.value; }} />
          </label>
        </Fragment> : null}
        <Act className="btn pri lg" act="start-audit" icon="rounds" label={sel ? 'بدء الجولة' : 'اختيار قائمة التحقق'} disabled={!sel} />
      </div>
    </>,
  );
}

/* ---------- recent rounds ---------- */
function Recent({ sopOnly }: { sopOnly: boolean }) {
  const h = hqi();
  const P = h.PICK;
  const MINE = h.MINE();
  const own = MINE || h.ownRounds();
  // an account with SOP audits only (the training manager) sees the audit rounds, not the room inspections and field rounds
  const AU0 = h.S.audits.filter((a) => (h.can('sop') || a.kind !== 'sop') && (!sopOnly || a.kind === 'sop') && (!own || a.by === h.ME.id));
  const FOLD = AU0.filter((a) => a.pfRoom && a.status === 'مكتملة');
  const AU = P.fold ? FOLD : AU0;
  const q = String(P.q || '').trim();
  const AUq = q ? AU.filter((a) => String(a.room || '') === q || String(a.bookingNo || '').includes(q) || String(a.room || '').startsWith(q)) : AU;
  const done = (a: Audit) => Number(a.status === 'مكتملة');
  const list = [...AUq].sort((a, b) => (done(a) - done(b)) || String(b.startedAt || b.date).localeCompare(String(a.startedAt || a.date))).slice(0, 40);
  h.setAuShown(AUq);
  const rev = h.toReview();

  const meta = sopOnly ? <Runs parts={[{ n: AUq.length }, ' جولة']} /> : (
    <Mix parts={[
      <button key="f" className={`btn sm ${P.fold ? 'pri' : ''}`} data-act="pf-fold" style={{ marginInlineEnd: 8 }} title="الغرف المفحوصة لحجوزات المنصات بعد انتهاء الفحص" hidden={gated('pf-fold')}>
        <Icon name="book" />مجلد غرف المنصات <span className="num">{FOLD.length}</span>
      </button>,
      P.fold && FOLD.length ? <button key="x" className="btn sm" data-act="pf-xlsx" style={{ marginInlineEnd: 8 }} hidden={gated('pf-xlsx')}><Icon name="download" />Excel</button> : null,
      AUq.length ? `${AUq.length} ${P.fold ? 'غرفة' : 'جولة'}` : '',
      h.canDelC() && AUq.length ? ' ' : '',
      h.canDelC() && AUq.length ? <Act key="d" className="btn sm danger" act="au-del-all" icon="trash" label="حذف الجولات المعروضة" style="margin-inline-start:8px" /> : null,
    ]} />
  );

  return gloss(
    <>
      <h2><Icon name="list" />الجولات الأخيرة<span className="meta num" id="aMeta">{meta}</span></h2>
      {sopOnly ? null : <SearchBox />}
      <div className="alist" id="alist">
        {list.length ? list.map((a) => {
          const w = a.status === 'مكتملة' ? h.auditWaitingAfter(a) : 0;
          return (
            <button className="arow" data-act="open-audit" data-id={a.id} key={a.id} hidden={gated('open-audit')}>
              <span>
                <b><Mix parts={[h.hName(a.hotel) + ' · ' + (a.title || ''), a.room ? ' · غرفة ' : '', a.room ? <span className="num">{a.room}</span> : null]} /></b>
                {a.pfRoom ? <>{' '}<span className="chip"><Mix parts={[a.pfRoom, a.bookingNo ? ' · ' : '', a.bookingNo ? <span className="num" dir="ltr">{a.bookingNo}</span> : null]} /></span></> : null}
              </span>
              <span className={`pct num ${h.gradeCls(a.pct)}`}>{h.fPct(a.pct)}</span>
              <small>
                <Mix parts={[
                  a.critFail ? <span className="pill bad">راسبة: بند حرج</span> : null,
                  a.critFail ? ' · ' : '',
                  h.fDateY(a.date || ''),
                  a.byName && !MINE ? ` · ${a.byName}` : '',
                  ' · ',
                  <span className={`pill ${a.status === 'مكتملة' ? 'ok' : 'warn'}`}>{a.status === 'مكتملة' ? 'مكتملة' : 'جارية'}</span>,
                  a.fail ? ' · ' : '', a.fail ? <span className="num">{a.fail}</span> : null, a.fail ? ' غير مطابق' : '',
                  w ? ' · ' : '', w ? <span className="pill warn"><Icon name="camera" />{'بانتظار صور بعد '}<span className="num">{w}</span></span> : null,
                  rev.includes(a) ? ' · ' : a.reviewedAt ? ' · ' : '',
                  rev.includes(a) ? <span className="pill bad">بانتظار مراجعة الجودة</span>
                    : a.reviewedAt ? <span className="pill ok">{`راجعها ${a.reviewedByName || 'فريق الجودة'}`}</span> : null,
                ]} />
              </small>
            </button>
          );
        }) : <div className="empty">لم تُسجَّل جولات بعد.</div>}
      </div>
    </>,
  );
}
