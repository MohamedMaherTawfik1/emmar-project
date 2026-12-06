import { hqi, useLegacyTick } from '../bridge/hqi';
import { Act } from '../components/Act';
import { Icon } from '../components/Icon';
import { PageHeader } from '../components/PageHeader';
import { gloss } from '../components/gloss';

const WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const pad = (n: number) => String(n).padStart(2, '0');

/** جدولة الجولات — replaces legacy V.plan. Opening or adding a planned round runs the legacy form. */
export function PlanView() {
  useLegacyTick();
  const h = hqi();
  const PLAN = h.PLAN;
  if (!PLAN.m) PLAN.m = h.today().slice(0, 7);
  const m = PLAN.m;

  const header = (
    <PageHeader title="جدولة الجولات" sub="خطة الجولات الشهرية وتوزيعها على المسؤولين، مع متابعة المنجز والمتأخر">
      <Act className="btn pri" act="sch-new" icon="plus" label="جدولة جولة" />
    </PageHeader>
  );
  if (!h.loaded) return gloss(<>{header}<div className="card empty">جارٍ تحميل البيانات…</div></>);

  const [y, mo] = m.split('-').map(Number);
  const lead = new Date(y, mo - 1, 1).getDay();
  const days = new Date(y, mo, 0).getDate();
  const today = h.today();
  const list = h.S.schedules.filter((s) => (s.date || '').startsWith(m));
  const done = list.filter((s) => h.schState(s).k === 'done').length;
  const late = list.filter((s) => h.schState(s).k === 'late').length;
  const canOpen = h.canAct('sch-open');
  const kpis: [string | number, string, string][] = [
    [list.length, 'جولة مجدولة هذا الشهر', ''], [done, 'منجزة', 'ok'], [late, 'متأخرة', late ? 'bad' : 'ok'],
    [list.length ? `${Math.round((done / list.length) * 100)}%` : '—', 'نسبة الإنجاز', ''],
  ];

  return gloss(
    <>
      {header}
      <section className="kpis">
        {kpis.map(([v, l, c]) => (
          <div className={`card kpi ${c}`} key={l}>
            <span className="ic"><Icon name="rounds" /></span><span className="v num">{v}</span><span className="l">{l}</span>
          </div>
        ))}
      </section>
      <section className="card">
        {/* month switching is the legacy «plan-m» action, so other code moving the month keeps working */}
        <div className="cal-bar">
          <Act className="btn sm" act="plan-m" data={{ d: '-1' }} label="‹ الشهر السابق" />
          <b>{h.monthName(m)}</b>
          <Act className="btn sm" act="plan-m" data={{ d: '1' }} label="الشهر التالي ›" />
        </div>
        <div className="cal">
          {WEEKDAYS.map((w) => <div className="cal-h" key={w}>{w}</div>)}
          {Array.from({ length: lead }, (_, i) => <div className="cal-c out" key={`o${i}`} />)}
          {Array.from({ length: days }, (_, i) => {
            const ds = `${m}-${pad(i + 1)}`;
            return gloss(
              <div className={`cal-c ${ds === today ? 'today' : ''}`} key={ds}>
                <span className="cal-d num">{i + 1}</span>
                {/* like legacy applyGates: roles that can't open a planned round don't see the entries */}
                {canOpen && list.filter((s) => s.date === ds).map((s) => {
                  const x = h.schState(s);
                  return gloss(
                    <button
                      type="button"
                      key={s.id}
                      className={`cal-i ${x.cls}`}
                      data-act="sch-open"
                      data-id={s.id}
                      title={`${s.title || ''}${s.dept ? ' · ' + s.dept : ''}`}
                    >
                      {h.hName(s.hotel).slice(0, 14)} · {(s.title || '').slice(0, 22)}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
        <p className="note">اضغطي على أي جولة لبدئها أو تعديلها. اللون الأخضر منجزة، والأحمر متأخرة، والذهبي مجدولة.</p>
      </section>
    </>
  );
}
