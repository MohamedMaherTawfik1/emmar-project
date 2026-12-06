import type { ReactNode } from 'react';
import { hqi, useLegacyTick, type Audit } from '../bridge/hqi';
import { Act } from '../components/Act';
import { HomeGroups, MyScheds, MyTasks } from '../components/DayCards';
import { Icon } from '../components/Icon';
import { TpList } from '../components/TrainingParts';
import { Mix } from '../components/Mix';
import { PageHeader } from '../components/PageHeader';
import { gloss } from '../components/gloss';

/**
 * لوحتي — one dashboard per account, built from its permissions and department (legacy V.home).
 * The cards shared with «يومي» are in components/DayCards.tsx, training plan items in components/TrainingParts.tsx.
 */
export function HomeView() {
  useLegacyTick();
  const h = hqi();
  const d = h.myDept();
  const hs = h.MYHOTELS.length ? h.MYHOTELS.map(h.hName).join('، ') : 'كل الفنادق';
  return gloss(
    <>
      <PageHeader title="لوحتي" sub={`${h.roleName(h.ROLE)}${d ? ' · ' + d : ''} · ${hs} · ${h.fLong(h.NOW)}`}>
        {h.can('training') ? <>
          <Act className="btn pri" act="tr-new" icon="plus" label="جلسة تدريب" />
          <Act className="btn" act="tp-new" icon="today" label="جدولة تدريب" />
          <Act className="btn" act="sopr-new" icon="book" label="تقرير SOP" />
        </> : null}
      </PageHeader>
      <div id="hDel" />
      {h.loaded ? <Board /> : <div id="body"><div className="card empty">جارٍ تحميل البيانات…</div></div>}
    </>,
  );
}

const Kpi = ({ href, ic, v, l, cls }: { href: string; ic: string; v: ReactNode; l: string; cls: string }) => {
  const t = <><span className="ic"><Icon name={ic} /></span><span className="v num">{v}</span><span className="l">{gloss(l)}</span></>;
  return hqi().viewAllowed(href) ? <a className={`card kpi ${cls}`} href={`#${href}`}>{t}</a> : <div className={`card kpi ${cls}`}>{t}</div>;
};
const gated = (act: string) => hqi().ROLE !== 'admin' && !hqi().canAct(act);

function Board() {
  const h = hqi();
  const td = h.today(), mo = td.slice(0, 7);
  const T: ReactNode[] = [];
  const k = (href: string, ic: string, v: ReactNode, l: string, cls: string) => T.push(<Kpi key={T.length} href={href} ic={ic} v={v} l={l} cls={cls} />);
  const d = h.can('training') ? '' : h.myDept();
  const dn = h.myDeptItems().filter((c) => c.status !== 'مغلقة' && c.deptStatus !== 'تم');
  if (h.can('reply') || d) k('deptf', 'reply', dn.length, d ? `ملاحظات قسم ${d} المفتوحة` : 'ملاحظات قسمي المفتوحة', dn.length ? 'warn' : 'ok');
  // the account's department: its complaints, overdue actions, SOP compliance and training this month
  const dC = d ? h.S.complaints.filter((c) => c.dept === d && h.cState(c).k !== 'closed') : [];
  const dA = d ? h.S.capa.filter((c) => c.dept === d && h.aState(c).k === 'overdue') : [];
  const dSop = d ? h.sopPct((h.sopAudits() as Audit[]).filter((a) => a.dept === d && h.inM(a.date, mo))) : null;
  const dTp = d ? (h.S.trplan || []).filter((x) => x.dept === d && h.tpSent(x) && h.inM(x.date, mo) && x.status !== 'ملغاة') : [];
  if (d) {
    k('complaints', 'complaints', dC.length, 'شكاوى قسمي المفتوحة', dC.some((c) => h.cState(c).k === 'overdue') ? 'bad' : dC.length ? 'warn' : 'ok');
    k('capa', 'capa', dA.length, 'إجراءات قسمي المتأخرة', dA.length ? 'bad' : 'ok');
    if (dSop != null) k('audr', 'check', `${dSop}%`, `التزام قسمي بالـSOP هذا الشهر · الهدف ${h.SOP_TARGET}%`, dSop >= h.SOP_TARGET ? 'ok' : 'bad');
    if (dTp.length) k('sopr', 'training', `${dTp.filter(h.tpIsDone).length}/${dTp.length}`, 'تدريب قسمي هذا الشهر (منفذ/مجدول)', '');
  }
  if (h.can('complaints') && (!d || ['manager', 'opsmgr', 'roomsmgr', 'quality'].includes(h.ROLE))) {
    const od = h.overdueC().length;
    k('complaints', 'complaints', h.openC().length, 'شكاوى مفتوحة', '');
    k('complaints', 'late', od, 'شكاوى متأخرة عن SLA', od ? 'bad' : 'ok');
  }
  if (h.can('reviews')) { const ur = h.unreplied().length; k('reviews', 'reply', ur, 'تقييمات سيئة بلا تواصل', ur ? 'warn' : 'ok'); }
  if (h.can('capa')) { const oa = h.overdueA().length; k('capa', 'capa', oa, 'إجراءات تصحيحية متأخرة', oa ? 'bad' : 'ok'); }
  if (h.can('maint')) {
    const w = (h.S.workorders || []).filter((x) => h.woState(x).k !== 'done'), wl = w.filter((x) => h.woState(x).k === 'late').length;
    k('maint', 'focus', w.length, `أوامر صيانة مفتوحة${wl ? ` · ${wl} متأخر` : ''}`, wl ? 'bad' : '');
  }
  if (h.can('rca')) { const r = h.S.rca.filter((x) => x.status !== 'مغلق').length; k('rca', 'rca', r, 'تحليلات سبب جذري مفتوحة', r ? 'warn' : 'ok'); }
  if (h.can('sop')) { const l = h.sopLate(); k('audr', 'check', l, 'تدقيقات SOP متأخرة', l ? 'bad' : 'ok'); }
  if (h.can('training')) {
    const m = (h.S.trplan || []).filter((x) => (x.date || '').slice(0, 7) === mo && x.status !== 'ملغاة');
    const up = m.filter((x) => x.status === 'مجدولة' && (x.date || '') >= td).length;
    const ses = h.S.trainings.filter((t) => h.inM(t.date, mo));
    const att = ses.reduce((a, t) => a + ((t.people || []).length || Number(t.attendees) || 0), 0);
    const eg = ses.flatMap((t) => (t.people || []).map((q) => Number(q.e)).filter((v) => v > 0));
    const ep = eg.length ? Math.round(eg.reduce((a, b) => a + b, 0) / eg.length / 5 * 100) : null;
    const rp = (h.S.trreports || []).filter((r) => h.inM(r.date, mo));
    const sp = h.sopPct((h.sopAudits() as Audit[]).filter((a) => h.inM(a.date, mo)));
    k('training', 'training', ses.length, `جلسات هذا الشهر · ${att} حضور`, '');
    k('training', 'reviews', ep == null ? '—' : `${ep}%`, 'متوسط التفاعل هذا الشهر', ep == null ? '' : ep >= 70 ? 'ok' : 'warn');
    k('training', 'today', m.length ? `${m.filter(h.tpIsDone).length}/${m.length}` : '0', `جدول التدريب: منفذ/مجدول · ${up} قادم`, '');
    k('sopr', 'book', rp.length, 'تقارير SOP من الأقسام هذا الشهر', '');
    if (sp != null) k('audr', 'check', `${sp}%`, `الالتزام بالـSOP هذا الشهر · الهدف ${h.SOP_TARGET}%`, sp >= h.SOP_TARGET ? 'ok' : 'bad');
  }
  if (h.can('docs')) { const c = (h.S.compliance || []).filter((x) => h.cmpState(x).cls === 'bad').length; k('comp', 'flag', c, 'تراخيص وفحوص متأخرة', c ? 'bad' : 'ok'); }
  if (!T.length && h.can('kpi')) k('kpi', 'chart', '', 'مؤشرات الأداء', '');

  const dR = d ? (h.S.trreports || []).filter((r) => r.dept === d).sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))).slice(0, 3) : [];
  const wo = h.can('maint')
    ? (h.S.workorders || []).filter((x) => h.woState(x).k !== 'done' && (!d || !(x as { dept?: string }).dept || (x as { dept?: string }).dept === d))
      .sort((a, b) => (h.woState(a).rem ?? 0) - (h.woState(b).rem ?? 0)).slice(0, 6)
    : [];
  const roomB = (hotel: string | undefined, room?: string, tail = '') => (
    <Mix parts={[h.hName(hotel) + (room ? ' · غرفة ' : tail), room ? <span className="num">{room}</span> : null, room ? tail : '']} />
  );

  return gloss(
    <>
      <section className="kpis" id="hK" hidden={!T.length}>{T.slice(0, 8)}</section>
      <div className="hgs">
        <div id="hG" style={{ display: 'contents' }}><HomeGroups /></div>
        {h.can('training') ? <section className="card" id="hTm"><TrainingFollow /></section> : <section className="card" id="hTm" hidden />}
      </div>
      <div className="grid2">
        <div className="stack">
          <section className="card" id="myT"><MyTasks /></section>
          <section className="card" id="hDept" hidden={!dn.length}>
            {dn.length ? <>
              <h2>
                <Icon name="reply" />ملاحظات قسمي<span className="meta num">{dn.length}</span>
                {h.viewAllowed('deptf') ? <a className="btn sm" href="#deptf" style={{ marginInlineStart: 'auto' }}>فتح الكل</a> : null}
              </h2>
              {dn.slice().sort((a, b) => String(a.due || '9').localeCompare(String(b.due || '9'))).slice(0, 6).map((c) => {
                const s = h.aState(c as never);
                return (
                  <a className="arow" href="#deptf" key={c.id}>
                    <span><b>{roomB(c.hotel, c.room as string | undefined)}</b></span>
                    <span className={`pill ${s.cls || ''}`}>{s.label || c.status || ''}</span>
                    <small>{String(c.observation || '').slice(0, 110)}</small>
                  </a>
                );
              })}
            </> : null}
          </section>
          <section className="card" id="hDc" hidden={!dC.length && !dR.length}>
            {dC.length ? <>
              <h2><Icon name="complaints" />شكاوى قسمي المفتوحة<span className="meta num">{dC.length}</span></h2>
              {dC.slice().sort((a, b) => (h.cState(a).rem ?? 0) - (h.cState(b).rem ?? 0)).slice(0, 5).map((c) => {
                const st = h.cState(c);
                const inner = <>
                  <span><b>{roomB(c.hotel, c.room, ` · ${c.category || ''}`)}</b></span>
                  <span className={`pill ${st.cls || ''}`}>{st.label || ''}</span>
                  <small>{String(c.description || '').slice(0, 100)}</small>
                </>;
                return h.viewAllowed('complaints')
                  ? <button className="arow" data-act="edit-c" data-id={c.id} key={c.id} hidden={gated('edit-c')}>{inner}</button>
                  : <div className="arow" key={c.id}>{inner}</div>;
              })}
            </> : null}
            {dR.length ? <>
              <h2 style={{ marginTop: dC.length ? 14 : 0 }}>
                <Icon name="book" />آخر تقارير تدريب SOP لقسمي
                {h.viewAllowed('sopr') ? <a className="btn sm" href="#sopr" style={{ marginInlineStart: 'auto' }}>ملف القسم</a> : null}
              </h2>
              {dR.map((r) => (
                <div className="arow" key={r.id}>
                  <span><b>{(r.items || []).map((x) => x.title).join(' · ')}</b></span>
                  <small>{`${h.fDateY(r.date || '')} · ${h.hName(r.hotel)}`}</small>
                </div>
              ))}
            </> : null}
          </section>
        </div>
        <div className="stack">
          <TrainingPlan d={d} />
          {h.can('rounds') ? <section className="card" id="schd"><MyScheds /></section> : <section className="card" id="schd" hidden />}
          <section className="card" id="hWo" hidden={!wo.length}>
            {wo.length ? <>
              <h2><Icon name="focus" />أوامر الصيانة المفتوحة<span className="meta num">{wo.length}</span><a className="btn sm" href="#maint" style={{ marginInlineStart: 'auto' }}>فتح الكل</a></h2>
              {wo.map((x) => {
                const s = h.woState(x);
                return (
                  <a className="arow" href="#maint" key={x.id}>
                    <span><b>{h.hName(x.hotel) + (x.location ? ` · ${x.location}` : '')}</b></span>
                    <span className={`pill ${s.cls}`}>{s.label}</span>
                    <small>{String(x.issue || (x as { title?: string }).title || '').slice(0, 110)}</small>
                  </a>
                );
              })}
            </> : null}
          </section>
        </div>
      </div>
    </>,
  );
}

/* the training manager: departments without an SOP report this month, the new employee path, the latest sessions */
function TrainingFollow() {
  const h = hqi();
  const mo = h.today().slice(0, 7);
  const done = new Set((h.S.trreports || []).filter((r) => h.inM(r.date, mo)).map((r) => r.dept));
  const miss = h.DEPTS.filter((x) => !done.has(x));
  const ppl = h.trnPeople();
  const np = ppl.filter((x) => x.path.length && x.pathDone < x.path.length);
  const last = h.S.trainings.slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))).slice(0, 4);
  return gloss(
    <>
      <h2><Icon name="training" />متابعة التدريب</h2>
      <div className="arow" style={{ cursor: 'default' }}>
        <span><b>أقسام بدون تقرير SOP هذا الشهر</b></span>
        <span className={`pill ${miss.length ? 'warn' : 'ok'}`}>{miss.length ? miss.length + ' قسم' : 'كل الأقسام'}</span>
        {miss.length ? <small>{miss.join('، ')}</small> : null}
      </div>
      <a className="arow" href="#training" data-act="tr-tab" data-t="n" hidden={gated('tr-tab')}>
        <span><b>مسار الموظف الجديد</b></span>
        <span className={`pill ${np.length ? 'warn' : 'ok'}`}>{`${np.length} لم يكمل`}</span>
        <small>{`${ppl.filter((x) => x.path.length && x.pathDone === x.path.length).length} أكملوا المسار · ${h.trnDPaths().length} مسار تطوير`}</small>
      </a>
      {last.map((t) => (
        <a className="arow" href="#training" key={t.id}>
          <span><b>{t.sop || ''}</b></span>
          <span className="num">{h.fDate(t.date || '')}</span>
          <small>{`${t.dept || ''} · ${h.hName(t.hotel)} · ${(t.people || []).length || Number(t.attendees) || 0} حضور`}</small>
        </a>
      ))}
      {last.length ? null : <p className="note" style={{ margin: '6px 0 0' }}>لا توجد جلسات بعد. سجّلي أول جلسة بزر «جلسة تدريب».</p>}
    </>,
  );
}

/* upcoming training of the department (all departments for the training manager): late without a report, and the next days */
function TrainingPlan({ d }: { d: string }) {
  const h = hqi();
  const td = h.today();
  const own = !h.can('training');
  const mineT = (x: { dept?: string; draft?: boolean }) => h.can('training') || (!!d && x.dept === d && h.tpSent(x as never));
  const soon = h.ymd(h.addDays(h.NOW, 3));
  const plan = h.S.trplan || [];
  const tl = plan.filter((x) => mineT(x) && h.tpState(x)[0] === 'bad' && (x.date || '') >= h.ymd(h.addDays(h.NOW, -60))).sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const tp = plan.filter((x) => mineT(x) && x.status !== 'ملغاة' && !h.tpIsDone(x) && (x.date || '') >= td && (x.date || '') <= soon)
    .sort((a, b) => `${a.date}${(a as { time?: string }).time}`.localeCompare(`${b.date}${(b as { time?: string }).time}`)).slice(0, 6);
  const tlD = h.can('training') ? h.countBy(tl, (x) => x.dept || '—') : [];
  if (!tp.length && !tl.length) return <section className="card" id="hTrn" hidden />;
  const ed: boolean | 'dept' = own ? 'dept' : false;
  const link = h.viewAllowed(own ? 'sopr' : 'training');
  return gloss(
    <section className="card" id="hTrn">
      <h2>
        <Icon name="today" />{(own ? 'تدريب قسمي' : 'تدريب الأقسام') + ': المتأخر والقادم'}
        {link ? (own
          ? <a className="btn sm" href="#sopr" style={{ marginInlineStart: 'auto' }}>الخطة كاملة</a>
          : <a className="btn sm" href="#training" data-act="tr-tab" data-t="c" style={{ marginInlineStart: 'auto' }} hidden={gated('tr-tab')}>الخطة كاملة</a>) : null}
      </h2>
      {tl.length ? <>
        <h3 className="bad-t" style={{ margin: '4px 0' }}>متأخر بلا تقرير <span className="num">{`(${tl.length})`}</span></h3>
        {tlD.length ? (
          <p className="note" style={{ margin: '0 0 6px' }}>
            <Mix parts={tlD.flatMap(([k, n], i) => [i ? ' · ' : '', `${k} `, <b className="num">{n}</b>])} />
          </p>
        ) : null}
        <TpList items={tl.slice(0, own ? 6 : 4)} ed={ed} />
      </> : null}
      {tp.length ? <>
        <h3 style={{ margin: '10px 0 4px' }}>اليوم والأيام القادمة</h3>
        <TpList items={tp} ed={ed} />
      </> : null}
    </section>,
  );
}
