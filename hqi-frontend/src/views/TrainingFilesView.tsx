import { useEffect, useRef, useState } from 'react';
import { hqi, useLegacyTick, type TrainPerson } from '../bridge/hqi';
import { Icon } from '../components/Icon';
import { TrnProfile } from '../components/TrainingParts';
import { ListDetail, type LdItem } from '../components/ListDetail';
import { PageHeader } from '../components/PageHeader';
import { Runs } from '../components/Runs';
import { gloss } from '../components/gloss';

/**
 * ملفات تدريب الموظفين — replaces legacy V.trfile. A department head sees their staff; the training manager sees
 * a summary per department and each department's staff.
 * The employee profile is the shared React part `TrnProfile` (components/TrainingParts.tsx).
 */
export function TrainingFilesView() {
  useLegacyTick();
  const h = hqi();
  const TFL = h.TFL;
  const mine = h.trfMine();
  const dept = h.myDept();

  // the search waits 250 ms after typing, as in the original
  const [q, setQ] = useState(TFL.q);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const onSearch = (v: string) => {
    setQ(v);
    TFL.q = v;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => h.updateView(), 250);
  };
  const set = (k: 'dept' | 'hotel', v: string) => { TFL[k] = v; h.updateView(); };

  const header = (
    <>
      <PageHeader
        title={mine ? `ملفات تدريب موظفي ${dept}` : 'ملفات تدريب الموظفين'}
        sub={mine ? 'كل موظف في قسمك: الدورات اللي حضرها، والساعات، ومسار الموظف الجديد، والشهادات' : 'ملف تدريب كل موظف حسب القسم: الدورات والساعات والمسار والشهادات والمستوى'}
      />
      <section className="card">
        <div className="filters">
          {mine ? null : (
            <label className="fld">القسم
              <select value={TFL.dept} onChange={(e) => set('dept', e.target.value)}>
                <option value="">كل الأقسام</option>
                {[...new Set([...h.DEPTS, ...(h.loaded ? h.trnPeople().map((x) => x.dept || '').filter(Boolean) : [])])].map((d) => <option key={d}>{d}</option>)}
              </select>
            </label>
          )}
          {h.hotels().length > 1 ? (
            <label className="fld">الفندق
              <select value={TFL.hotel} onChange={(e) => set('hotel', e.target.value)}>
                <option value="">كل الفنادق</option>
                {h.hotels().map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
            </label>
          ) : null}
          <label className="fld">بحث باسم الموظف<input value={q} placeholder="اسم الموظف" onChange={(e) => onSearch(e.target.value)} /></label>
        </div>
      </section>
    </>
  );
  if (!h.loaded) return gloss(<>{header}<div className="card empty">جارٍ تحميل البيانات…</div></>);

  const dd = mine ? dept : TFL.dept;
  const needle = h.trnNorm(TFL.q);
  const month = h.today().slice(0, 7);
  const all = h.trnPeople().filter((x) => (!dd || x.dept === dd) && (!TFL.hotel || x.hotel === TFL.hotel));
  const list = all.filter((x) => !needle || h.trnNorm(x.name).includes(needle));
  const trainedThisMonth = (l: TrainPerson[]) => l.filter((x) => x.rec.some((r) => h.inM(r.t.date, month))).length;
  const hours = (l: TrainPerson[]) => Math.round(l.reduce((a, x) => a + x.hours, 0) * 10) / 10;
  const certs = (l: TrainPerson[]) => l.reduce((a, x) => a + h.trfCerts(x), 0);
  const pathOn = all.filter((x) => x.path.length);
  const pathDone = pathOn.filter((x) => x.pathDone === x.path.length).length;
  const sorted = (l: TrainPerson[]) => l.slice().sort((a, b) => a.name.localeCompare(b.name, 'ar'));

  const kpi = (ic: string, v: string | number, l: string, cls = '') => (
    <div className={`card kpi ${cls}`} key={l}><span className="ic"><Icon name={ic} /></span><span className="v num">{v}</span><span className="l">{l}</span></div>
  );
  const card = (x: TrainPerson): LdItem => {
    const c = h.trfCerts(x);
    const [lvLabel, lvCls] = h.TRN_LV[x.lv];
    return {
      id: x.key,
      title: x.name,
      sub: <Runs parts={[
        `${x.dept || ''} · ${h.hName(x.hotel)} · `, { n: x.n }, ' دورة · ', { n: x.hours }, ' ساعة',
        x.path.length > 0 && ' · المسار ', x.path.length > 0 && { n: `${x.pathDone}/${x.path.length}` },
        c > 0 && ' · ', c > 0 && { n: c }, c > 0 && ' شهادة',
        !!x.last && ` · آخر تدريب ${h.fDate(x.last)}`,
      ]} />,
      badge: [lvCls, lvLabel],
      search: `${x.name} ${x.dept}`,
      detail: () => <TrnProfile x={x} />,
    };
  };

  const kpis = (
    <section className="kpis">
      {kpi('user', all.length, 'موظف له ملف تدريب')}
      {kpi('training', trainedThisMonth(all), 'تدرّب هذا الشهر')}
      {kpi('today', hours(all), 'ساعة تدريب')}
      {kpi('flag', pathOn.length ? `${pathDone}/${pathOn.length}` : '—', 'أكملوا مسار الموظف الجديد', pathOn.length && pathDone < pathOn.length ? 'warn' : '')}
      {kpi('check', certs(all), 'شهادة مستحقة')}
    </section>
  );

  if (mine || dd) {
    return gloss(
      <>
        {header}
        {kpis}
        <section className="card">
          <h2><Icon name="user" />{dd || 'الموظفون'}<span className="meta num">{list.length}</span></h2>
          <ListDetail listKey="tf" items={sorted(list).map(card)} empty="لا يوجد موظفون لهم تدريب مسجّل بعد. يظهر الموظف هنا بعد تسجيله في جلسة تدريب." />
        </section>
      </>,
    );
  }

  // the training manager, all departments: a summary row per department, then each department's staff
  const depts = [...new Set([...h.DEPTS, ...list.map((x) => x.dept || '')])].filter((d) => list.some((x) => x.dept === d));
  const canDept = h.canAct('tf-dept');
  return gloss(
    <>
      {header}
      {kpis}
      <section className="card">
        <h2><Icon name="chart" />ملخص الأقسام</h2>
        <div className="tbl-wrap">
          <table className="sla-t">
            <thead><tr><th>القسم</th><th>الموظفون</th><th>تدرّبوا هذا الشهر</th><th>الساعات</th><th>مسار الموظف الجديد</th><th>الشهادات</th></tr></thead>
            <tbody>
              {depts.map((d) => {
                const l = list.filter((x) => x.dept === d);
                const po = l.filter((x) => x.path.length);
                return (
                  <tr key={d}>
                    <td><button className="btn sm ghost" data-act="tf-dept" data-d={d} hidden={!canDept}>{d}</button></td>
                    <td className="num">{l.length}</td>
                    <td className="num">{trainedThisMonth(l)}</td>
                    <td className="num">{hours(l)}</td>
                    <td className="num">{po.length ? `${po.filter((x) => x.pathDone === x.path.length).length}/${po.length}` : '—'}</td>
                    <td className="num">{certs(l)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      {depts.length ? depts.map((d, i) => {
        const l = sorted(list.filter((x) => x.dept === d));
        return (
          <details className="card sr-dept" key={d}>
            <summary><h2><Icon name="user" />{d}<span className="meta num">{`${l.length} موظف`}</span></h2></summary>
            <ListDetail listKey={`tf${i}`} items={l.map(card)} />
          </details>
        );
      }) : <section className="card"><div className="empty">لا يوجد موظفون لهم تدريب مسجّل بعد.</div></section>}
    </>,
  );
}
