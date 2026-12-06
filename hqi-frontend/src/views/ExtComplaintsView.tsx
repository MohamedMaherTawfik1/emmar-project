import { hqi, useLegacyTick, type ExtComplaint, type XcState } from '../bridge/hqi';
import { Act } from '../components/Act';
import { Icon } from '../components/Icon';
import { KvRow, ListDetail, type LdItem } from '../components/ListDetail';
import { PageHeader } from '../components/PageHeader';
import { gloss } from '../components/gloss';

const STATUS: [string, string][] = [['open', 'المفتوحة'], ['', 'الكل'], ['review', 'بانتظار المراجعة'], ['late', 'المتأخرة عن المهلة'], ['replied', 'تم الرد'], ['closed', 'المغلقة من الجهة'], ['dismissed', 'ليست شكوى']];
const SOURCES: [string, string][] = [['', 'الكل'], ['email', 'من البريد'], ['manual', 'إدخال يدوي']];
const ORDER: Record<XcState['k'], number> = { review: 0, late: 1, open: 2, replied: 3, closed: 4, dismissed: 5 };

/**
 * الشكاوى الخارجية — replaces legacy V.ext: complaints from official bodies and their reply deadline.
 * The KPI tiles are the legacy «xc-kpi» action (they set the status filter); forms, forwarding and export run the legacy actions.
 */
export function ExtComplaintsView() {
  useLegacyTick();
  const h = hqi();
  const XV = h.XV;
  const set = (k: keyof typeof XV, v: string) => { XV[k] = v; h.updateView(); };
  const cfg = h.xcCfg();
  const canC = h.can('complaints');

  const header = (
    <>
      <PageHeader title="الشكاوى الخارجية" sub="شكاوى الجهات الرسمية (وزارة السياحة، البلدية، مكتب العمل وغيرها) ومهلة الرد عليها">
        <Act act="xc-xlsx" icon="download" label="تصدير Excel" />
        {h.xcIsMgr() ? <Act act="xc-cfg" icon="mail" label="استقبال الإيميل" /> : null}
        {canC ? <Act className="btn pri" act="xc-new" icon="plus" label="شكوى جديدة" /> : null}
      </PageHeader>
      {cfg ? <p className="note"><Icon name="mail" />استقبال شكاوى الوزارة من البريد: <b>{cfg.auto ? 'تحويل تلقائي للفندق عند التأكد' : 'يدوي (كل شكوى تنتظر مراجعتك)'}</b></p> : null}
    </>
  );
  const filters = (
    <section className="card">
      <div className="filters">
        <label className="fld">الفندق
          <select value={XV.hotel} onChange={(e) => set('hotel', e.target.value)}>
            <option value="">كل الفنادق</option>
            {h.hotels().map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </label>
        <label className="fld">الجهة
          <select value={XV.auth} onChange={(e) => set('auth', e.target.value)}>
            <option value="">كل الجهات</option>
            {h.XC_AUTH.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </label>
        <label className="fld">الحالة
          <select value={XV.st} onChange={(e) => set('st', e.target.value)}>{STATUS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
        </label>
        <label className="fld">المصدر
          <select value={XV.src || ''} onChange={(e) => set('src', e.target.value)}>{SOURCES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
        </label>
        <label className="fld">من<input type="date" value={XV.from || ''} onChange={(e) => set('from', e.target.value)} /></label>
        <label className="fld">إلى<input type="date" value={XV.to || ''} onChange={(e) => set('to', e.target.value)} /></label>
      </div>
    </section>
  );
  if (!h.loaded) return gloss(<>{header}<section className="kpis" />{filters}<div className="card empty">جارٍ تحميل البيانات…</div></>);

  const all = (h.S.extcomplaints || []).map((x) => ({ x, s: h.xcState(x) }));
  const month = h.today().slice(0, 7);
  const replied = all.filter(({ x }) => x.replyAt);
  const onTime = replied.filter(({ x }) => h.xcOnTime(x) !== false).length;
  const review = all.filter((r) => r.s.k === 'review').length;
  const late = all.filter((r) => r.s.k === 'late').length;
  const tiles: [string | number, string, string, string][] = [
    [all.filter((r) => h.XC_OPEN.includes(r.s.k)).length, 'مفتوحة', '', 'open'],
    [review, 'بانتظار المراجعة', review ? 'warn' : 'ok', 'review'],
    [late, 'متأخرة عن المهلة', late ? 'bad' : 'ok', 'late'],
    [replied.length ? `${Math.round((onTime / replied.length) * 100)}%` : '—', 'تم الرد خلال المهلة', '', 'replied'],
    [all.filter(({ x }) => (x.recvDate || '').startsWith(month)).length, 'هذا الشهر', '', ''],
  ];
  const canKpi = h.canAct('xc-kpi');

  const list = h.xcRows().sort((a, b) => ORDER[a.s.k] - ORDER[b.s.k] || (b.x.recvDate || '').localeCompare(a.x.recvDate || '') || (b.x.recvTime || '').localeCompare(a.x.recvTime || ''));

  // per-hotel figures for the filtered period
  type HS = { n: number; open: number; late: number; rep: number; onT: number; hrs: number[] };
  const byHotel: Record<string, HS> = {};
  h.xcRows().filter(({ s }) => s.k !== 'dismissed').forEach(({ x, s }) => {
    const o = (byHotel[x.hotel || ''] ||= { n: 0, open: 0, late: 0, rep: 0, onT: 0, hrs: [] });
    o.n++;
    if (h.XC_OPEN.includes(s.k)) o.open++;
    if (s.k === 'late' || h.xcOnTime(x) === false) o.late++;
    if (x.replyAt) {
      o.rep++;
      if (h.xcOnTime(x) !== false) o.onT++;
      const hrs = (new Date(x.replyAt).getTime() - new Date(`${x.recvDate}T${x.recvTime || '00:00'}`).getTime()) / 36e5;
      if (hrs >= 0 && hrs < 2000) o.hrs.push(hrs);
    }
  });
  const stats = Object.entries(byHotel).sort((a, b) => b[1].n - a[1].n);

  const items: LdItem[] = list.map(({ x, s }) => {
    const reps = x.hotelReplies || [];
    const repTag = reps.length && !x.replyAt;
    const date = h.fDate(x.recvDate || h.today());
    return {
      id: x.id,
      late: s.k === 'late',
      lead: <span className="ld-code" dir="ltr">{x.no || ''}</span>,
      title: <>{x.source === 'email' ? <Icon name="mail" /> : null}{x.subject || ''}</>,
      sub: x.hotel
        ? <>{`${h.xcAuth(x)} · ${h.hName(x.hotel)} · ${date}${repTag ? ' · ' : ''}`}{repTag ? <b className="ok">ردّ الفندق</b> : null}</>
        : <>{`${h.xcAuth(x)} · `}<b className="warn">الفندق غير محدد</b>{` · ${date}${repTag ? ' · ' : ''}`}{repTag ? <b className="ok">ردّ الفندق</b> : null}</>,
      badge: [s.cls, s.rem != null && s.k === 'open' ? `متبقٍ ${h.dur(s.rem)}` : s.label],
      search: `${x.no} ${x.subject} ${x.complainant} ${x.room} ${x.bookingNo} ${h.xcAuth(x)} ${x.mail?.from || ''}`,
      detail: () => <ExtDetail x={x} s={s} />,
    };
  });

  return gloss(
    <>
      {header}
      <section className="kpis">
        {tiles.map(([v, t, c, k]) => (
          <div key={t} className={`card kpi ${c}`} data-act={k ? 'xc-kpi' : undefined} data-id={k || undefined} role={k ? 'button' : undefined} tabIndex={k ? 0 : undefined} style={k ? { cursor: 'pointer' } : undefined} hidden={!!k && !canKpi}>
            <span className="ic"><Icon name="flag" /></span><span className="v num">{v}</span><span className="l">{t}</span>
          </div>
        ))}
      </section>
      {filters}
      {stats.length ? (
        <details className="card">
          <summary><b><Icon name="chart" />إحصائيات حسب الفندق</b><span className="meta num">{stats.reduce((a, [, o]) => a + o.n, 0)}</span></summary>
          <div className="tblw">
            <table className="tbl">
              <thead><tr><th>الفندق</th><th>الشكاوى</th><th>المفتوحة</th><th>تجاوزت المهلة</th><th>تم الرد</th><th>الرد خلال المهلة</th><th>متوسط زمن الرد</th></tr></thead>
              <tbody>
                {stats.map(([hid, o]) => (
                  <tr key={hid}>
                    <td>{hid ? h.hName(hid) : <span className="pill warn">غير محدد</span>}</td>
                    <td className="num">{o.n}</td><td className="num">{o.open}</td>
                    <td className={`num ${o.late ? 'bad' : ''}`}>{o.late}</td>
                    <td className="num">{o.rep}</td>
                    <td className="num">{o.rep ? `${Math.round((o.onT / o.rep) * 100)}%` : '—'}</td>
                    <td className="num">{o.hrs.length ? `${Math.round(o.hrs.reduce((a, b) => a + b, 0) / o.hrs.length)} ساعة` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      ) : null}
      <section className="card">
        <h2><Icon name="flag" />سجل الشكاوى الخارجية<span className="meta num">{list.length}</span></h2>
        <ListDetail listKey="xc" items={items} empty="لا توجد شكاوى خارجية مطابقة. سجّلي أي شكوى تصلكم من جهة رسمية بزر «شكوى جديدة»." />
      </section>
    </>,
  );
}

function ExtDetail({ x, s }: { x: ExtComplaint; s: XcState }) {
  const h = hqi();
  const deadline = h.xcDeadline(x);
  const onTime = h.xcOnTime(x);
  const mail = x.mail || null;
  const reps = x.hotelReplies || [];
  const mgr = h.xcIsMgr();
  const canC = h.can('complaints');
  const log = x.log || [];
  return gloss(
    <>
      <div className="ld-head">
        <span className="ld-big" dir="ltr">{x.no || ''}</span>
        <span className={`pill ${s.cls}`}>{s.label}</span>
        <span className="chip">{h.xcAuth(x)}</span>
        {x.source === 'email' ? <span className="chip">من البريد</span> : null}
      </div>
      {s.k === 'review' ? (
        <p className="note warn-note">
          <Icon name="alert" />
          {`لم تُحوَّل تلقائياً${x.reviewWhy ? ': ' + x.reviewWhy : ''}.${x.aiHotel ? ' اقتراح الذكاء الاصطناعي: ' : ''}`}
          {x.aiHotel ? <><b>{h.hName(x.aiHotel)}</b>{` (ثقة ${x.aiConf}%)`}</> : null}
          {x.aiNote ? <><br /><small>{x.aiNote}</small></> : null}
        </p>
      ) : null}
      <p className="ld-text"><b>{x.subject || ''}</b>{x.summary ? <><br />{x.summary}</> : null}</p>
      <h3 className="wkl-h3">بيانات الشكوى</h3>
      <div className="ud-rows">
        <KvRow k="المنشأة">{x.hotel ? h.hName(x.hotel) : '—'}</KvRow>
        <KvRow k="تاريخ ووقت الاستلام">{h.fDateY(x.recvDate || h.today()) + (x.recvTime ? ' · ' + x.recvTime : '')}</KvRow>
      </div>
      <h3 className="wkl-h3">الشاكي والحجز</h3>
      <div className="ud-rows">
        <KvRow k="اسم الشاكي">{x.complainant || ''}</KvRow>
        <KvRow k="الجنسية">{x.nationality || ''}</KvRow>
        <KvRow k="رقم الحجز الفندقي">{x.bookingNo || ''}</KvRow>
        <KvRow k="مصدر الحجز">{x.bookingSource || ''}</KvRow>
        <KvRow k="رقم الغرفة">{x.room || ''}</KvRow>
        <KvRow k="جوال الشاكي">{x.phone ? <span dir="ltr">{x.phone}</span> : ''}</KvRow>
      </div>
      {mail ? (
        <>
          <h3 className="wkl-h3">الإيميل الوارد</h3>
          <div className="ud-rows">
            <KvRow k="من"><span dir="ltr">{mail.from || ''}</span></KvRow>
            <KvRow k="العنوان">{mail.subject || ''}</KvRow>
            <KvRow k="وقت الوصول">{mail.date ? h.fDT(new Date(mail.date)) : ''}</KvRow>
            <KvRow k="المرفقات">{(mail.atts || []).join('، ')}</KvRow>
          </div>
          <details className="xc-sec"><summary>نص الإيميل الأصلي</summary><pre className="xc-mail" dir="auto">{mail.text || ''}</pre></details>
        </>
      ) : null}
      {x.fwdAt ? (
        <>
          <h3 className="wkl-h3">التحويل للفندق</h3>
          <div className="ud-rows">
            <KvRow k="أُرسلت إلى"><span dir="ltr">{(x.fwdTo || []).join(', ')}</span></KvRow>
            <KvRow k="وقت التحويل">{h.fDT(new Date(x.fwdAt))}</KvRow>
            <KvRow k="بواسطة">{x.fwdBy || ''}</KvRow>
          </div>
        </>
      ) : null}
      {reps.length ? (
        <>
          <h3 className="wkl-h3">ردود الفندق<span className="meta num">{reps.length}</span></h3>
          {reps.map((r, i) => (
            <div className="xc-rep" key={i}>
              <small dir="ltr">{r.from || ''}</small>{' · '}<small>{h.fDT(new Date(r.at))}</small>
              <p dir="auto">{r.text || ''}</p>
              {(r.atts || []).length ? <small>{`مرفقات: ${(r.atts || []).join('، ')}`}</small> : null}
            </div>
          ))}
        </>
      ) : null}
      <h3 className="wkl-h3">المهلة والرد</h3>
      <div className="ud-rows">
        <KvRow k="مدة الرد المطلوبة">{x.hours ? <><span className="num">{x.hours}</span> ساعة</> : ''}</KvRow>
        <KvRow k="آخر موعد للرد">{h.fDT(deadline)}</KvRow>
        <KvRow k="القسم / الموظف المسؤول">{x.owner || ''}</KvRow>
        <KvRow k="تاريخ ووقت الرد">{x.replyAt ? h.fDT(new Date(x.replyAt)) : '—'}</KvRow>
        <KvRow k="هل تم الرد خلال المهلة؟">{onTime == null ? '—' : onTime ? <span className="pill ok">نعم</span> : <span className="pill bad">لا</span>}</KvRow>
        <KvRow k="الرد المرسل للجهة">{x.reply || ''}</KvRow>
        <KvRow k="ملاحظات">{x.notes || ''}</KvRow>
      </div>
      {log.length ? (
        <details className="xc-sec">
          <summary>سجل الإجراءات<span className="meta num">{log.length}</span></summary>
          <ul className="xc-log">
            {log.slice().reverse().map((e, i) => <li key={i}><small>{`${h.fDT(new Date(e.at))} · ${e.by || ''}`}</small><br />{e.act || e.note || ''}</li>)}
          </ul>
        </details>
      ) : null}
      <div className="mfoot ld-acts">
        {canC ? <Act className="btn sm pri" act="xc-edit" id={x.id} icon="edit" label="تعديل وتسجيل الرد" /> : null}
        {mgr && !['closed', 'dismissed'].includes(s.k) ? <Act className={`btn sm${s.k === 'review' ? ' pri' : ''}`} act="xc-fwd" id={x.id} icon="reply" label={x.fwdAt ? 'إعادة التحويل' : 'تحويل للفندق'} /> : null}
        {canC ? <Act className="btn sm" act="xc-log" id={x.id} icon="plus" label="تسجيل متابعة" /> : null}
        {mgr && s.k === 'review' ? <Act className="btn sm" act="xc-notc" id={x.id} label="ليست شكوى" /> : null}
        {mgr && s.k === 'dismissed' ? <Act className="btn sm" act="xc-back" id={x.id} label="إرجاعها للمراجعة" /> : null}
      </div>
    </>,
  );
}
