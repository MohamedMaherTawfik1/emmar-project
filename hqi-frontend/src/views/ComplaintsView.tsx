import { useEffect } from 'react';
import { hqi, useLegacyTick, type Complaint, type CState } from '../bridge/hqi';
import { Act } from '../components/Act';
import { ComplaintTally, FrontOfficeCard, GuestReopened } from '../components/MiscCards';
import { Icon } from '../components/Icon';
import { PageHeader } from '../components/PageHeader';
import { gloss } from '../components/gloss';

const STATUS: [string, string][] = [['active', 'غير المغلقة'], ['', 'الكل'], ['overdue', 'متأخرة'], ['near', 'قريبة من الموعد'], ['open', 'مفتوحة ضمن الوقت'], ['closed', 'مغلقة']];
const SOURCES: [string, string][] = [['', 'الكل'], ['qr', 'بلاغات النزلاء عبر QR'], ['staff', 'مسجّلة من الموظفين']];
const COLS = ['رقم البلاغ', 'التاريخ', 'الشفت', 'وقت البلاغ', 'اسم النزيل', 'رقم الغرفة', 'نوع المشكلة', 'وصف المشكلة', 'القسم المسؤول', 'اسم الموظف المستلم', 'الإجراء المتخذ', 'الحالة', 'تاريخ المعالجة', 'رضا الضيف', 'درجة الرضا', 'ملاحظات إضافية', ''];

/**
 * الشكاوى — replaces legacy V.complaints: the guest-problems log grouped by day, the repeated-rooms card and the
 * imported complaints that need completing. The guest «not solved» card, the front-desk card and
 * the per-department tally are in components/MiscCards.tsx.
 * Opening a day, «فتح الكل», «عرض كل الأيام», the room chip and every form run the legacy actions.
 */
export function ComplaintsView() {
  useLegacyTick();
  const h = hqi();
  const f = h.F.c;
  const canC = h.can('complaints');

  // a filter change rebuilds F.c like the original (and a room filter opens that room's days)
  const apply = (patch: Partial<typeof f>) => {
    const room = (patch.room ?? f.room ?? '').trim();
    h.F.c = {
      hotel: f.hotel, st: f.st, src: f.src || '', from: f.from, to: f.to, ...patch, by: 'day',
      room, roomH: room && room === f.room ? f.roomH || '' : '',
    };
    if (room) h.cFiltered().forEach((c) => h.C_OPEN.add(c.datetime.slice(0, 10)));
    h.updateView();
  };

  const header = (
    <>
      <PageHeader title="الشكاوى" sub="متابعة الشكاوى مقابل مدة الاستجابة المحددة (SLA)">
        <Act className="btn pri" act="add-c" icon="plus" label="شكوى جديدة" />
        {canC && h.ROLE !== 'fodesk' ? <Act act="ci-open" icon="download" label="استيراد من ملف" /> : null}
      </PageHeader>
      <section className="card">
        <div className="filters">
          <label className="fld">الفندق
            <select value={f.hotel} onChange={(e) => apply({ hotel: e.target.value })}>
              <option value="">كل الفنادق</option>
              {h.hotels().map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </label>
          {/* ids kept: the room chip («c-room») resets these two */}
          <label className="fld">الحالة
            <select id="fcS" value={f.st} onChange={(e) => apply({ st: e.target.value })}>
              {STATUS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          </label>
          <label className="fld">المصدر
            <select value={f.src || ''} onChange={(e) => apply({ src: e.target.value })}>
              {SOURCES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          </label>
          <label className="fld">من تاريخ<input type="date" value={f.from} onChange={(e) => apply({ from: e.target.value })} /></label>
          <label className="fld">إلى تاريخ<input type="date" value={f.to} onChange={(e) => apply({ to: e.target.value })} /></label>
          <label className="fld">رقم الغرفة
            {/* applied when the field is left or Enter is pressed, like the original «change» event */}
            <input
              id="fcR" key={f.room || ''} inputMode="numeric" maxLength={10} defaultValue={f.room || ''} placeholder="مثال: 640" style={{ maxWidth: 130 }}
              onBlur={(e) => { if (e.target.value.trim() !== (f.room || '')) apply({ room: e.target.value }); }}
              onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
            />
          </label>
          <Act className="btn sm" act="reset-c" label="مسح الفلاتر" />
        </div>
      </section>
    </>
  );
  if (!h.loaded) return gloss(<>{header}<div className="card empty">جارٍ تحميل البيانات…</div></>);
  return <Body header={header} />;
}

function Body({ header }: { header: JSX.Element }) {
  const h = hqi();
  const f = h.F.c;
  const day = (c: Complaint) => c.datetime.slice(0, 10);

  let rows = h.S.complaints.map((c) => ({ c, s: h.cState(c) })).filter(({ c, s }) =>
    (!f.room || (h.roomN(c.room) === h.roomN(f.room) && (!f.roomH || c.hotel === f.roomH)))
    && (!f.hotel || c.hotel === f.hotel)
    && (!f.src || (f.src === 'qr') === (c.source === 'qr'))
    && (!f.st || (f.st === 'active' ? s.k !== 'closed' : s.k === f.st))
    && (!f.from || day(c) >= f.from) && (!f.to || day(c) <= f.to));
  rows.sort((a, b) => day(b.c).localeCompare(day(a.c)) || Number(a.s.k === 'closed') - Number(b.s.k === 'closed') || a.c.datetime.localeCompare(b.c.datetime));

  const perDay: Record<string, { n: number; closed: number; late: number }> = {};
  rows.forEach(({ c, s }) => {
    const x = (perDay[day(c)] ||= { n: 0, closed: 0, late: 0 });
    x.n++;
    if (s.k === 'closed') x.closed++;
    if (s.k === 'overdue') x.late++;
  });
  const total = rows.length;
  const days = Object.keys(perDay).sort().reverse();
  const limited = !h.C_ALLD && !f.from && !f.to && !f.room && days.length > 5;
  if (limited) { const keep = new Set(days.slice(0, 5)); rows = rows.filter(({ c }) => keep.has(day(c))); }

  const unEscalated = h.overdueUnesc().length;
  const needInfo = h.S.complaints.filter((c) => c.needsInfo && (!f.hotel || c.hotel === f.hotel));
  // repeated rooms (and the automatic root-cause analysis behind them) are for the quality manager only
  const repeats = h.ROLE !== 'quality' ? [] : h.rcaRepeats().filter((g) => !f.hotel || g.hotel === f.hotel);
  const scan = repeats.some((g) => !g.rca || g.rca.status === 'مغلق');
  useEffect(() => { if (scan) { const t = setTimeout(() => h.rcaAutoScan(), 500); return () => clearTimeout(t); } return undefined; });
  const canDel = h.canDelC();
  const OPEN = h.C_OPEN;
  const canDay = h.canAct('c-day');

  const body: JSX.Element[] = [];
  let last = '';
  rows.forEach(({ c, s }) => {
    const d = day(c);
    if (perDay[d] && d !== last) {
      last = d;
      const t = perDay[d];
      body.push(
        <tr className={`day-h ${OPEN.has(d) ? 'open' : ''}`} data-act="c-day" data-d={d} role="button" tabIndex={0} aria-expanded={OPEN.has(d)} hidden={!canDay} key={`d${d}`}>
          <td colSpan={17}>
            <i className="day-chev"><Icon name="next" /></i>
            <b>{h.fLong(h.parseD(d))}</b>
            <span>
              <span className="num">{t.n}</span>{` ${t.n === 1 ? 'شكوى' : 'شكاوى'} · `}
              <span className="ok-t"><span className="num">{t.closed}</span> مغلقة</span>
              {/* text runs exactly as the original joins them (the English UI translates per run) */}
              {t.n - t.closed ? <>{' · '}<span className="num">{t.n - t.closed}</span>{` مفتوحة${t.late ? ' · ' : ''}`}</> : t.late ? ' · ' : null}
              {t.late ? <span className="bad-t"><span className="num">{t.late}</span> متأخرة</span> : null}
            </span>
            {canDel && OPEN.has(d) ? <Act className="btn sm danger day-del" act="c-del-day" data={{ d }} icon="trash" label="حذف شكاوى اليوم" /> : null}
          </td>
        </tr>,
      );
    }
    if (OPEN.has(d)) body.push(<ComplaintRow c={c} s={s} key={c.id} />);
  });

  return gloss(
    <>
      {header}
      {repeats.length ? (
        <section className="card rp-card">
          <h2><Icon name="repeat" />غرف تكررت فيها نفس المشكلة<span className="meta">{'آخر 30 يوماً · '}<span className="num">{repeats.length}</span></span></h2>
          <div className="tbl-wrap">
            <table className="sla-t">
              <thead><tr><th>الغرفة</th><th>الفندق</th><th>المشكلة</th><th>عدد المرات</th><th>التواريخ</th><th>تحليل السبب الجذري</th></tr></thead>
              <tbody>
                {repeats.slice(0, 12).map((g) => (
                  <tr key={`${g.hotel}|${g.room}|${g.prob}`}>
                    <td className="num"><button type="button" className="linkbtn num" data-act="c-room" data-r={g.room} data-h={g.hotel || ''} title={`عرض شكاوى الغرفة ${g.room}`}><b>{g.room}</b></button></td>
                    <td>{h.hName(g.hotel)}</td>
                    <td><b>{g.prob}</b><small className="note" style={{ display: 'block' }}>{String(g.last.description || '').slice(0, 70)}</small></td>
                    <td className="num"><b className="bad-t">{g.list.length}</b></td>
                    <td className="num"><small>{g.list.map((c) => h.fDate(String(c.datetime || '').slice(0, 10))).join(' · ')}</small></td>
                    <td>
                      {g.rca ? (
                        <>
                          <span className={`pill ${g.rca.status === 'مغلق' ? 'ok' : 'warn'}`}>{g.rca.status === 'مغلق' ? 'مغلق' : 'مفتوح'}</span>
                          {' '}{h.can('rca') ? <Act className="btn sm" act="rca-edit" id={g.rca.id} label="فتح التحليل" /> : null}
                        </>
                      ) : h.ROLE === 'quality' ? <span className="note">جارٍ فتح التحليل…</span> : <span className="pill warn">يفتحه مدير الجودة</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="note">تُعرف «نفس المشكلة» من وصف الشكوى (تكييف، سباكة، نظافة…). يفتح التحليل حساب مدير الجودة تلقائياً، تحليلاً واحداً لكل غرفة ومشكلة، ومن جديد إذا رجعت المشكلة بعد إغلاقه.</p>
        </section>
      ) : null}
      <GuestReopened />
      <FrontOfficeCard />
      {needInfo.length ? (
        <section className="card ci-need">
          <h2><Icon name="edit" />شكاوى مستوردة تحتاج إكمال<span className="meta num">{needInfo.length}</span></h2>
          {needInfo.slice(0, 15).map((c) => (
            <button className="arow" data-act="edit-c" data-id={c.id} hidden={!h.canAct('edit-c')} key={c.id}>
              <span><b>{c.room ? `${h.hName(c.hotel)} · غرفة ` : h.hName(c.hotel)}{c.room ? <span className="num">{c.room}</span> : null}</b></span>
              <span className="pill warn">{`ناقص: ${[!c.room && 'الغرفة', !c.category && 'نوع الطلب', !c.dept && 'القسم', !c.description && 'الوصف'].filter(Boolean).join('، ') || 'مراجعة'}`}</span>
              <small>{(c.description || '').slice(0, 90)}</small>
            </button>
          ))}
        </section>
      ) : null}
      {unEscalated ? (
        <div className="alert bad" style={{ marginBottom: 16 }}>
          <Icon name="alert" />
          <div><b>{`${unEscalated} شكوى متأخرة لم تُصعَّد بعد`}</b>استخدمي زر «تصعيد» لتوليد رسالة جاهزة للقسم المسؤول.</div>
        </div>
      ) : null}
      <ComplaintTally />
      <section className="card" id="cLog">
        <h2>
          <Icon name="list" />متابعة مشاكل النزلاء<span className="meta num">{`${total} سجل`}</span>
          {f.room ? (
            <button type="button" className="chip ct-chip" data-act="c-room" data-r={f.room} data-h={f.roomH || ''}>
              {`غرفة ${f.room}${f.roomH && h.hotels().length > 1 ? ' · ' + h.hName(f.roomH) : ''} ✕`}
            </button>
          ) : null}
          {rows.length ? (
            <span className="cs-tools">
              <Act className="btn sm ghost" act="c-open-all" label={OPEN.size ? 'طي الكل' : 'فتح الكل'} />
              <Act className="btn sm" act="c-xlsx" icon="download" label="Excel بنفس النموذج" />
              {canDel ? <Act className="btn sm danger" act="c-del-all" icon="trash" label="حذف الجدول" /> : null}
            </span>
          ) : null}
        </h2>
        {rows.length ? (
          <>
            <div className="tbl-wrap cs-wrap">
              <table className="cs-t">
                <thead><tr>{COLS.map((x, i) => <th key={i}>{x}</th>)}</tr></thead>
                <tbody>{body}</tbody>
              </table>
            </div>
            {limited ? (
              <button className="btn sm ghost more-btn" data-act="c-all-days">{'عرض كل الأيام ('}<span className="num">{days.length}</span>{')'}</button>
            ) : h.C_ALLD && days.length > 5 ? <button className="btn sm ghost more-btn" data-act="c-all-days">عرض آخر 5 أيام فقط</button> : null}
          </>
        ) : (
          <div className="empty">{`لا توجد شكاوى مطابقة للفلاتر.${h.S.complaints.length ? '' : ' سجّلي أول شكوى بزر «شكوى جديدة».'}`}</div>
        )}
      </section>
    </>,
  );
}

function ComplaintRow({ c, s }: { c: Complaint; s: CState }) {
  const h = hqi();
  const sat = c.guestSat && c.guestSat !== 'غير مسجل' ? c.guestSat : '';
  const took = c.closedAt ? new Date(c.closedAt).getTime() - h.parseD(c.datetime).getTime() : -1;
  const no = Number(c.guestNo) || 0;
  return (
    <tr className={`${s.k === 'overdue' ? 'late' : ''}${s.k === 'closed' ? ' done-r' : ''}`}>
      <td className="num" dir="ltr">{c.ticketNo || ''}</td>
      <td className="num" style={{ whiteSpace: 'nowrap' }}>{c.datetime.slice(0, 10)}</td>
      <td>{c.shift || ''}</td>
      <td className="num" style={{ whiteSpace: 'nowrap' }}>{h.fTime(c.datetime)}</td>
      <td>{c.guestName || ''}</td>
      <td className="num" style={{ whiteSpace: 'nowrap' }}>
        {c.tower ? `${c.room || ''} ` : c.room || ''}
        {c.tower ? <small className="note">{c.tower}</small> : null}
        {!c.hotel || h.hotels().length < 2 ? null : <small className="note" style={{ display: 'block' }}>{h.hName(c.hotel)}</small>}
      </td>
      <td>{c.category || ''}</td>
      <td className="cs-desc">{c.description || ''}</td>
      <td>{c.dept ? h.cDept(c) : ''}</td>
      <td>{c.receivedBy || c.enteredByName || ''}</td>
      <td className="cs-desc">{c.action || ''}</td>
      <td style={{ whiteSpace: 'nowrap' }}>
        <span className={`pill ${s.cls}`}>{s.label}</span>
        {s.k !== 'closed' && s.rem != null ? <small className={`cd num ${s.cls === 'neu' ? 'ok' : s.cls}`} style={{ display: 'block' }}>{`${s.k === 'overdue' ? 'متأخرة ' : 'متبقٍ '}${h.dur(s.rem)}`}</small> : null}
        {c.escalated ? <small className="chip esc">صُعِّدت</small> : null}
      </td>
      <td className="num" style={{ whiteSpace: 'nowrap' }}>
        {c.status === 'مغلقة' && c.closedAt ? <>{c.closedAt.slice(0, 10)}{took >= 0 ? <small className="note" style={{ display: 'block' }}>{`استغرق ${h.dur(took)}`}</small> : null}</> : null}
        {c.fo ? <small className="chip" style={{ display: 'block', marginTop: 2 }}>{`الاستقبال${c.foSentAt ? ' · أُرسلت للجودة' : ''}`}</small> : null}
        {c.guestConfirm === 'yes' ? <small className="chip" style={{ display: 'block', marginTop: 2, color: 'var(--ok)' }}>النزيل أكّد الحل ✓</small>
          : no > 0 ? <small className="chip esc" style={{ display: 'block', marginTop: 2 }}>{`النزيل: لم يُحل${no > 1 ? ` (${no})` : ''}`}</small> : null}
      </td>
      <td className={sat === 'راضٍ' ? 'ok-t' : sat === 'غير راضٍ' ? 'bad-t' : ''}>{sat}</td>
      <td className="num">{c.score || ''}</td>
      <td className="cs-desc">{c.notes || c.rcNote || ''}</td>
      <td>
        <div className="row-acts">
          {s.k === 'overdue' && !c.escalated ? <Act className="btn sm danger" act="esc-c" id={c.id} icon="mail" label="" title="تصعيد" /> : null}
          {s.k !== 'closed' ? <Act className="btn sm pri" act="close-c" id={c.id} icon="check" label="إقفال" title="إقفال الشكوى" /> : null}
          <Act className="btn sm" act="rca-from-c" id={c.id} icon="rca" label="" title="تحليل السبب الجذري" ariaLabel="تحليل السبب الجذري" />
          <Act className="btn sm" act="wo-from-c" id={c.id} icon="focus" label="" title="أمر صيانة" ariaLabel="إنشاء أمر صيانة" />
          <Act className="btn sm" act="edit-c" id={c.id} icon="edit" label="" ariaLabel="تعديل" title="تعديل" />
        </div>
      </td>
    </tr>
  );
}
