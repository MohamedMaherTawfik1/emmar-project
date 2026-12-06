import { hqi, useLegacyTick, type SopReport } from '../bridge/hqi';
import { Act } from '../components/Act';
import { Icon } from '../components/Icon';
import { DevRequests, TpFold } from '../components/TrainingParts';
import { PageHeader } from '../components/PageHeader';
import { Runs } from '../components/Runs';
import { gloss } from '../components/gloss';

/**
 * تقارير تدريب SOP للأقسام — replaces legacy V.sopr. Two views: a department head sees their own department's plan
 * and file; the training manager sees every department.
 * The month's plan items and the development-path requests are shared React parts (components/TrainingParts.tsx).
 * New report / edit / PowerPoint run the legacy actions.
 */
export function SopReportsView() {
  useLegacyTick();
  const h = hqi();
  const SOPR = h.SOPR;
  const mine = h.soprMine();
  const dept = h.myDept();

  if (mine && !dept) {
    return gloss(
      <>
        <PageHeader title="تقارير تدريب SOP" sub="خطة تدريب القسم وتقاريره" />
        <section className="card">
          <div className="alert warn"><Icon name="alert" /><div><b>حسابك بدون قسم</b>هذي الصفحة تعرض خطة التدريب وتقارير قسمك. اطلبي من مسؤول المنصة يحدد قسمك في حسابك (المستخدمون ← تعديل الحساب ← القسم)، وبعدها تظهر خطة قسمك هنا.</div></div>
        </section>
      </>,
    );
  }

  const month = (d?: string) => String(d || '').slice(0, 7);
  const months = [...new Set([
    h.today().slice(0, 7),
    ...(h.S.trreports || []).map((r) => month(r.date)),
    ...(mine ? (h.S.trplan || []).filter((x) => x.dept === dept).map((x) => month(x.date)) : []),
  ].filter(Boolean))].sort().reverse();
  const set = (k: 'dept' | 'hotel' | 'm', v: string) => { SOPR[k] = v; h.updateView(); };

  const header = (
    <>
      <PageHeader
        title={mine ? `تقارير تدريب SOP — ${dept}` : 'تقارير تدريب SOP للأقسام'}
        sub={mine ? 'ملف قسمك: كل تقرير تدريب على إجراءات التشغيل بصوره، وينحفظ عند مدير التدريب أيضاً' : 'ملف لكل قسم: تقارير تدريب إجراءات التشغيل (SOP) بالصور، وتنزيلها PowerPoint بتصميم الشركة'}
      >
        <Act className="btn pri" act="sopr-new" icon="plus" label="تقرير جديد" />
      </PageHeader>
      <section className="card">
        <div className="filters">
          {mine ? null : (
            <label className="fld">القسم
              <select value={SOPR.dept} onChange={(e) => set('dept', e.target.value)}>
                <option value="">كل الأقسام</option>
                {h.DEPTS.map((d) => <option key={d}>{d}</option>)}
              </select>
            </label>
          )}
          {h.hotels().length > 1 ? (
            <label className="fld">الفندق
              <select value={SOPR.hotel} onChange={(e) => set('hotel', e.target.value)}>
                <option value="">كل الفنادق</option>
                {h.hotels().map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
            </label>
          ) : null}
          <label className="fld">الشهر
            <select value={SOPR.m} onChange={(e) => set('m', e.target.value)}>
              <option value="">كل الأشهر</option>
              {months.map((m) => <option key={m} value={m}>{h.monthName(m)}</option>)}
            </select>
          </label>
        </div>
      </section>
    </>
  );
  if (!h.loaded) return gloss(<>{header}<div className="card empty">جارٍ تحميل البيانات…</div></>);

  const list = h.soprList();

  if (mine) {
    const pm = SOPR.m || h.today().slice(0, 7);
    const plan = (h.S.trplan || [])
      .filter((x) => x.dept === dept && h.tpSent(x) && x.status !== 'ملغاة'
        && (month(x.date) === pm || (!SOPR.m && h.tpState(x)[0] === 'bad')))
      .sort((a, b) => String(a.date).localeCompare(String(b.date)));
    return gloss(
      <>
        {header}
        <section className="card">
          <h2>
            <Icon name="today" />{`خطة تدريب قسمي — ${h.monthName(pm)}`}
            <span className="meta num">{`${plan.filter(h.tpIsDone).length}/${plan.length}`}</span>
          </h2>
          <p className="note" style={{ marginTop: 0 }}>يرسلها مدير التدريب. في يوم كل تدريب اضغطي «كتابة تقرير التدريب» وأضيفي الصور: ينحفظ في ملف القسم ويظهر لمدير التدريب ومدير الجودة. التدريب اللي فات موعده بلا تقرير يظهر «متأخر».</p>
          {plan.length ? <TpFold plan={plan} /> : <div className="empty">لا توجد خطة تدريب لقسمك في هذا الشهر.</div>}
        </section>
        <DevRequests mine />
        <section className="card">
          <h2><Icon name="book" />ملف القسم<span className="meta num">{list.length}</span></h2>
          {list.length ? list.map((r) => <ReportRow r={r} key={r.id} />) : <div className="empty">لا توجد تقارير بعد. اضغطي «تقرير جديد»: أدخلي العنوان والمدرب والصور ثم نزّلي الملف.</div>}
        </section>
      </>,
    );
  }

  const depts = [...new Set([...h.DEPTS, ...list.map((r) => r.dept || '')])].filter((d) => list.some((r) => r.dept === d));
  return gloss(
    <>
      {header}
      {depts.length ? depts.map((d) => {
        const l = list.filter((r) => r.dept === d);
        return (
          <details className="card sr-dept" open={depts.length === 1 || !!SOPR.dept} key={d}>
            <summary><h2><Icon name="book" />{d}<span className="meta num">{`${l.length} تقرير`}</span></h2></summary>
            {l.map((r) => <ReportRow r={r} key={r.id} />)}
          </details>
        );
      }) : <section className="card"><div className="empty">لا توجد تقارير بعد.</div></section>}
    </>,
  );
}

function ReportRow({ r }: { r: SopReport }) {
  const h = hqi();
  const items = r.items || [];
  const canEdit = h.canSee('training') || (h.soprOn() && r.dept === h.myDept());
  return gloss(
    <div className="sr-row">
      <div className="sr-b">
        <b>{items.map((x) => x.title).filter(Boolean).join(' · ') || 'تقرير تدريب'}</b>
        <small>
          <Runs parts={[
            `${r.date ? h.fDateY(r.date) : ''} · ${h.hName(r.hotel)}`,
            items.length > 1 && ' · ', items.length > 1 && { n: items.length }, items.length > 1 && ' تدريبات',
            items[0]?.trainer && ' · المدرب: ' + items[0].trainer,
            r.byName && ' · أعدّه ' + r.byName,
          ]} />
        </small>
      </div>
      <span className="row-btns">
        <Act className="btn sm pri" act="sopr-ppt" id={r.id} icon="download" label="PowerPoint" />
        {canEdit ? <Act className="btn sm ghost" act="sopr-edit" id={r.id} icon="edit" label="" ariaLabel="تعديل" /> : null}
      </span>
    </div>,
  );
}
