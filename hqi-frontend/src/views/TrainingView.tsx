import { Fragment, type ReactNode } from 'react';
import { hqi, useLegacyTick, type Training } from '../bridge/hqi';
import { Act } from '../components/Act';
import { Icon } from '../components/Icon';
import { KvRow, ListDetail, type LdItem } from '../components/ListDetail';
import { PageHeader } from '../components/PageHeader';
import { Runs } from '../components/Runs';
import { DevPaths, PathTable, TrainPlanMonth } from '../components/TrainingParts';
import { gloss } from '../components/gloss';

/**
 * التدريب — replaces legacy V.training. Page state stays in legacy `TRN` and the filter in `F.t`.
 * The monthly plan, the new-employee path table and the development paths are shared React parts
 * (components/TrainingParts.tsx). New session, settings, edit and the agreement e-mail/PDF run the legacy actions.
 */
export function TrainingView() {
  useLegacyTick();
  const h = hqi();
  const TRN = h.TRN;
  const F = h.F;
  const ed = h.can('training');
  if (TRN.tab === 'p') { location.hash = '#trfile'; return null; }
  const setF = (k: 'hotel' | 'dept', v: string) => { F.t = { ...F.t, [k]: v }; h.updateView(); };

  const tabs: [typeof TRN.tab, string, string][] = [['s', 'الجلسات', 'training'], ['c', 'جدول التدريب الشهري', 'today'], ['n', 'مسار الموظف الجديد', 'flag'], ['d', 'مسارات التطوير', 'repeat']];
  const top = (
    <>
      <PageHeader title="التدريب" sub="جلسات التدريب ومتدربوها ودرجة تفاعلهم، واتفاقية التدريب للمدير المباشر، وملف كل موظف ومسار الموظف الجديد">
        {ed ? <>
          <Act className="btn pri" act="tr-new" icon="plus" label="جلسة جديدة" />
          <Act className="btn" act="tr-cfg" icon="edit" label="إعدادات التدريب" />
        </> : null}
      </PageHeader>
    </>
  );
  const rest = (
    <>
      <div className="aic-tabs" role="tablist" style={{ marginBottom: 12 }}>
        {tabs.map(([k, t, ic]) => (
          <button role="tab" key={k} className={TRN.tab === k ? 'on' : ''} data-act="tr-tab" data-t={k} hidden={h.ROLE !== 'admin' && !h.canAct('tr-tab')}><Icon name={ic} />{t}</button>
        ))}
      </div>
      <section className="card">
        <div className="filters">
          <label className="fld">الفندق
            <select value={F.t.hotel} onChange={(e) => setF('hotel', e.target.value)}>
              <option value="">كل الفنادق</option>
              {h.hotels().map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </label>
          <label className="fld">القسم
            <select value={F.t.dept} onChange={(e) => setF('dept', e.target.value)}>
              <option value="">كل الأقسام</option>
              {h.DEPTS.map((d) => <option key={d}>{d}</option>)}
            </select>
          </label>
          {TRN.tab !== 's' ? (
            <label className="fld">بحث باسم الموظف
              <input value={TRN.q} placeholder="اسم الموظف" onChange={(e) => { TRN.q = e.target.value; h.updateView(); }} />
            </label>
          ) : null}
        </div>
      </section>
    </>
  );
  if (!h.loaded) return gloss(<>{top}<section className="kpis" />{rest}<div className="card empty">جارٍ تحميل البيانات…</div></>);

  const rows = h.S.trainings.filter((t) => (!F.t.hotel || t.hotel === F.t.hotel) && (!F.t.dept || t.dept === F.t.dept))
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  const att = rows.reduce((s, t) => s + ((t.people || []).length || Number(t.attendees) || 0), 0);
  const mins = rows.reduce((s, t) => s + (Number(t.duration) || 0), 0);
  const engs = rows.flatMap((t) => (t.people || []).map((p) => Number(p.e)).filter((v) => v > 0));
  const engPct = engs.length ? Math.round(engs.reduce((a, b) => a + b, 0) / engs.length / 5 * 100) : null;
  const agr = rows.reduce((s, t) => s + Object.keys(t.agreement || {}).length, 0);
  const kpi = (ic: string, v: ReactNode, l: string, cls = '') => (
    <div className={`card kpi ${cls}`} key={l}><span className="ic"><Icon name={ic} /></span><span className="v num">{v}</span><span className="l">{l}</span></div>
  );
  const kpis = (
    <section className="kpis" id="tk">
      {kpi('training', rows.length, 'جلسة')}
      {kpi('user', att, 'حضور')}
      {kpi('late', Math.round(mins / 6) / 10, 'ساعة تدريب')}
      {kpi('reviews', engPct == null ? '—' : `${engPct}%`, 'متوسط درجة التفاعل', engPct == null ? '' : engPct >= 70 ? 'ok' : 'warn')}
      {kpi('mail', agr, 'اتفاقية أُرسلت للمدير')}
    </section>
  );
  return gloss(<>{top}{kpis}{rest}<div id="body"><Body rows={rows} /></div></>);
}

function Body({ rows }: { rows: Training[] }) {
  const h = hqi();
  const TRN = h.TRN;
  const F = h.F;

  if (TRN.tab === 'n') {
    const P = h.trnPath();
    const q = h.trnNorm(TRN.q);
    const ppl = h.trnPeople().filter((x) => (!F.t.hotel || x.hotel === F.t.hotel) && (!F.t.dept || x.dept === F.t.dept));
    const L = ppl.filter((x) => !q || h.trnNorm(x.name).includes(q)).sort((a, b) => a.pathDone - b.pathDone || a.name.localeCompare(b.name, 'ar'));
    return gloss(
      <section className="card">
        <h2>
          <Icon name="flag" />مسار الموظف الجديد
          <span className="meta"><Runs parts={P.flatMap((p, i) => [i ? ' · ' : '', `${h.pad(i + 1)} ${p.t} (`, { n: p.d }, ' يوم)'])} /></span>
        </h2>
        <p className="note" style={{ marginTop: 0 }}>تُحتسب المرحلة منجزة إذا حضر الموظف جلسة اسمها يحتوي اسم المرحلة، أو سجّلها مدير التدريب. اضغطي على اسم الموظف لتسجيل إنجاز المراحل والملاحظات. يعدّل مدير التدريب المراحل من «إعدادات التدريب».</p>
        {L.length
          ? <PathTable pid="new" rows={L.map((x) => ({ key: x.key, name: x.name, dept: x.dept, hotel: x.hotel, st: x.path }))} />
          : <div className="empty">لا يوجد متدربون بعد.</div>}
      </section>,
    );
  }
  if (TRN.tab === 'd') return <DevPaths />;
  if (TRN.tab === 'c') return <TrainPlanMonth />;

  const E = h.trnEng();
  const items: LdItem[] = rows.map((t) => {
    const im = h.improvement(t);
    const pp = t.people || [];
    const sent = Object.entries(t.agreement || {});
    const eg = pp.map((p) => Number(p.e)).filter((v) => v > 0);
    const ep = eg.length ? Math.round(eg.reduce((a, b) => a + b, 0) / eg.length / 5 * 100) : null;
    return {
      id: t.id,
      title: t.sop || '',
      sub: <Runs parts={[`${h.hName(t.hotel)} · ${t.dept || ''} · ${h.fDate(t.date || '')}`, pp.length > 0 && ' · ', pp.length > 0 && { n: pp.length }, pp.length > 0 && ' متدرب']} />,
      badge: ep != null ? [ep >= 70 ? 'ok' : 'warn', `تفاعل ${ep}%`] : im ? [im.cls, `${h.signed(im.pts)} نقطة`] : undefined,
      search: `${t.sop} ${t.dept} ${h.hName(t.hotel)} ${pp.map((p) => p.n).join(' ')}`,
      detail: () => (
        <>
          <div className="ld-head">
            <span className="ld-big">{t.sop || ''}</span>
            {ep != null ? <span className={`pill ${ep >= 70 ? 'ok' : 'warn'}`}>{`متوسط التفاعل ${ep}%`}</span> : null}
          </div>
          <div className="ud-rows">
            <KvRow k="التاريخ">{h.fDateY(t.date || '')}</KvRow>
            <KvRow k="الفندق">{h.hName(t.hotel)}</KvRow>
            <KvRow k="القسم">{t.dept || ''}</KvRow>
            {t.trainer ? <KvRow k="المدرب">{t.trainer}</KvRow> : null}
            {t.method ? <KvRow k="طريقة التدريب">{t.method}</KvRow> : null}
            <KvRow k="المدة"><span className="num">{String(t.duration ?? '')}</span>{' دقيقة'}</KvRow>
            <KvRow k="عدد الحضور"><span className="num">{pp.length || String(t.attendees ?? '')}</span></KvRow>
            {im ? <KvRow k="الالتزام بالـSOP"><span className="num">{`${t.before}% ← ${t.after}%`}</span>{' '}<span className={`imp num ${im.cls}`}>{h.signed(im.pts)}</span></KvRow> : null}
          </div>
          {pp.length ? (
            <div className="tbl-wrap" style={{ marginTop: 10 }}>
              <table className="sla-t">
                <thead><tr><th>المتدرب</th><th>القسم</th><th>درجة التفاعل</th><th>العمل الجماعي</th><th>الاختبار</th></tr></thead>
                <tbody>
                  {pp.map((p, i) => (
                    <tr key={i}>
                      <td><b>{p.n}</b></td>
                      <td>{p.d || t.dept || ''}</td>
                      <td>{p.e ? E[Number(p.e) - 1] || '' : '—'}</td>
                      <td>{p.tm || '—'}</td>
                      <td className="num">{p.q !== '' && p.q != null ? `${p.q}%` : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
          <div className="note" style={{ marginTop: 8 }}><Icon name="mail" /><Agreement sent={sent} /></div>
          <div className="mfoot ld-acts">
            {h.can('training') ? <>
              <Act className="btn sm" act="tr-edit" id={t.id} icon="edit" label="تعديل" />
              {pp.length ? <Act className="btn sm" act="tr-agr" id={t.id} icon="mail" label="إرسال الاتفاقية للمدير" /> : null}
            </> : null}
            {pp.length ? <Act className="btn sm" act="tr-agr-pdf" id={t.id} icon="download" label="PDF الاتفاقيات" /> : null}
          </div>
        </>
      ),
    };
  });
  return gloss(
    <section className="card">
      <h2><Icon name="training" />سجل الجلسات<span className="meta num">{`${rows.length} جلسة`}</span></h2>
      <ListDetail listKey="tr" items={items} empty="لا توجد جلسات مسجلة بعد. سجّلي أول جلسة بزر «جلسة جديدة»." />
    </section>,
  );
}

/** « اتفاقية التدريب: dept ← <ltr>email</ltr> (date) · …» with the text split exactly as the original */
function Agreement({ sent }: { sent: [string, { to?: string; at?: string }][] }) {
  const h = hqi();
  if (!sent.length) return <>{' اتفاقية التدريب: ' + 'لم تُرسل بعد'}</>;
  const out: ReactNode[] = [];
  let txt = ' اتفاقية التدريب: ';
  sent.forEach(([d, x], i) => {
    txt += `${i ? ' · ' : ''}${d} ← `;
    out.push(gloss(txt), <span dir="ltr" key={`m${i}`}>{x.to || ''}</span>);
    txt = ` (${h.fDate(String(x.at || '').slice(0, 10))})`;
  });
  out.push(gloss(txt));
  return <>{out.map((n, i) => <Fragment key={i}>{n}</Fragment>)}</>;
}
