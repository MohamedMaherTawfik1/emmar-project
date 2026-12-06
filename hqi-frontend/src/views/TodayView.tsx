import type { ReactNode } from 'react';
import { hqi, useLegacyTick } from '../bridge/hqi';
import { Icon } from '../components/Icon';
import { AiToday, FocusCard, MyScheds, MyTasks, PeriodicTasks, ReviewQueue, RoundFollowUps } from '../components/DayCards';
import { Mix } from '../components/Mix';
import { PageHeader } from '../components/PageHeader';
import { gloss } from '../components/gloss';
import { FieldDay, LiteDay } from './TodayModes';

/**
 * يومي — the day page of an account with the «day» permission (legacy V.today, full mode).
 * React: numbers, the day timeline and the priorities written at day close.
 * The cards shared with «لوحتي» (my tasks, scheduled rounds…) are in components/DayCards.tsx.
 * The field page (`MINE()`) and the short page of an account without «day» are in TodayModes.tsx.
 */
export function TodayView() {
  useLegacyTick();
  const h = hqi();
  if (h.MINE()) return <FieldDay />;
  if (!h.can('day')) return <LiteDay />;
  return gloss(
    <>
      <PageHeader title="يومي" sub={h.fLong(h.NOW)}>
        {h.viewAllowed('close') ? <a className="btn" href="#close"><Icon name="check" />إغلاق اليوم</a> : null}
      </PageHeader>
      {h.loaded ? <Day /> : <>
        <div id="body"><div className="card empty">جارٍ تحميل البيانات…</div></div>
      </>}
    </>,
  );
}

function Day() {
  const h = hqi();
  const oc = h.openC().length, od = h.overdueC().length, oa = h.overdueA().length, ur = h.unreplied().length;
  const kpi = (href: string, ic: string, v: number, l: string, cls: string) => (
    <a className={`card kpi ${cls}`} href={`#${href}`} key={l}><span className="ic"><Icon name={ic} /></span><span className="v num">{v}</span><span className="l">{l}</span></a>
  );
  const hasTasks = h.myTasks().length > 0;
  const pr = h.S.priorities.filter((p) => p.date === h.today()).sort((a, b) => (a.rank || 0) - (b.rank || 0));
  const quality = h.ROLE === 'quality';
  const fold = (k: string) => `card tfold${h.tFolded(k) ? ' folded' : ''}`;
  return gloss(
    <>
      <div id="body">
        <section className="kpis" id="kpis">
          {kpi('complaints', 'complaints', oc, 'شكاوى مفتوحة', oc ? '' : 'ok')}
          {kpi('complaints', 'late', od, 'شكاوى متأخرة عن SLA', od ? 'bad' : 'ok')}
          {kpi('capa', 'capa', oa, 'إجراءات تصحيحية متأخرة', oa ? 'bad' : 'ok')}
          {kpi('reviews', 'reply', ur, 'تقييمات سيئة بلا تواصل', ur ? 'warn' : 'ok')}
        </section>
      </div>
      <div className="grid2">
        <div className="stack">
          <section className="card" id="myT"><MyTasks /></section>
          {quality ? <section className="card ai-today" id="aiLogT"><AiToday /></section> : <section className="card ai-today" id="aiLogT" hidden />}
          <section className="card" id="tlSec" hidden={hasTasks}><Timeline /></section>
        </div>
        <div className="stack">
          <ReviewQueue />
          <RoundFollowUps />
          {h.can('rounds') ? <section className="card" id="schd"><MyScheds /></section> : <section className="card" id="schd" hidden />}
          <section className={fold('per')} id="per" data-fold="per" hidden={hasTasks}><PeriodicTasks /></section>
          <section className="card" id="prio" hidden={!pr.length}>
            {pr.length ? <>
              <h2><Icon name="flag" />أولوياتي اليوم</h2>
              <ol className="prio">
                {pr.map((p) => <li key={p.id}><span className="n num">{p.rank}</span><div>{p.task}</div></li>)}
              </ol>
              <p className="note" style={{ margin: '12px 0 0' }}>{`كُتبت عند إغلاق يوم ${h.fDateY((pr[0] as { writtenOn?: string }).writtenOn || h.today())}`}</p>
            </> : null}
          </section>
          <section className={fold('focus')} id="focus" data-fold="focus"><FocusCard /></section>
        </div>
      </div>
    </>,
  );
}

/* ---------- the day's timeline ---------- */
function Timeline() {
  const h = hqi();
  const blocks = h.blocksFor(h.NOW);
  const nm = h.NOW.getHours() * 60 + h.NOW.getMinutes();
  const td = h.today();
  const task = (k: string) => (h.S.tasks || []).find((t) => t.id === `${td}_${k}`) as { done?: boolean } | undefined;
  const done = blocks.filter((b) => !b.brk && task(b.key)?.done).length;
  const gated = h.ROLE !== 'admin' && !h.canAct('task');
  return gloss(
    <>
      <h2>
        <Icon name="today" />جدول اليوم<span className="meta" id="tlMeta">{`أُنجز ${done} من ${blocks.length - 1}`}</span>
        <button className="btn sm ghost" data-act="plan-edit" style={{ marginInlineStart: 8 }} hidden={h.ROLE !== 'admin' && !h.canAct('plan-edit')}><Icon name="edit" />تخصيص</button>
      </h2>
      <div className="tl" id="tl">
        {blocks.map((b) => {
          const isDone = !!task(b.key)?.done;
          const isNow = nm >= h.toMin(b.s) && nm < h.toMin(b.e), past = nm >= h.toMin(b.e);
          const cls = ['blk', isNow && 'now', past && 'past', isDone && 'done', b.brk && 'brk'].filter(Boolean).join(' ');
          const ds: ReactNode[] = [
            b.day ? <span className="tag">مهمة اليوم</span> : null,
            `المحور: ${b.axis} · المخرج: ${b.out}`,
            b.go ? ' · ' : '',
            b.go ? <a href={`#${b.go}`} style={{ color: 'var(--navy-ink)' }}>فتح القسم</a> : null,
          ];
          return (
            <div className={cls} key={b.key}>
              <div className="t num">{h.t12(b.s)}{h.toMin(b.e) - h.toMin(b.s) > 30 ? <small>{`حتى ${h.t12(b.e)}`}</small> : null}</div>
              <div className="dot" />
              <div>
                {isNow ? <span className="nowlbl">الآن</span> : null}
                <div className="ttl">{b.title}</div>
                {b.brk ? null : <div className="ds"><Mix parts={ds} /></div>}
              </div>
              <div className="act">
                {b.brk ? null : <button className={`donebtn ${isDone ? 'on' : ''}`} data-act="task" data-k={b.key} hidden={gated}><Icon name="check" />{isDone ? 'تمت' : 'تم'}</button>}
              </div>
            </div>
          );
        })}
      </div>
    </>,
  );
}
