import { Fragment } from 'react';
import { hqi, type Audit, type MyTask } from '../bridge/hqi';
import { Act } from './Act';
import { Icon } from './Icon';
import { Mix } from './Mix';
import { gloss } from './gloss';

/**
 * Cards shared by «يومي» and «لوحتي» (were legacy myTasksCard, schedCard, periodicCard, focusCard, aiTodayCard,
 * homeGroups, paintReviewQueue / paintFollowUps). Same markup and classes. Their buttons run the legacy actions
 * (mark done, edit, schedule…), which save and call updateView().
 * Each component renders the card's content; the page renders the <section> around it, as before.
 */

const gated = (act: string) => hqi().ROLE !== 'admin' && !hqi().canAct(act);

/* ---------- مهامي ---------- */
export function MyTasks() {
  const h = hqi();
  const MT = h.MT;
  const all = h.myTasks();
  const byTime = (a: MyTask, b: MyTask) => (a.time || '99').localeCompare(b.time || '99') || (a.title || '').localeCompare(b.title || '', 'ar');
  const now = all.filter((t) => { const s = h.mtState(t); return t.freq === 'daily' || s.k === 'today' || s.k === 'late' || (s.k === 'done' && s.due === h.today()); }).sort(byTime);
  const lists: Record<string, MyTask[]> = {
    today: now, weekly: all.filter((t) => t.freq === 'weekly'), monthly: all.filter((t) => t.freq === 'monthly'),
    yearly: all.filter((t) => t.freq === 'yearly' || t.freq === 'once'),
  };
  const tabs: [string, string, number?][] = [['today', 'اليوم', now.filter((t) => h.mtState(t).k !== 'done').length], ['weekly', 'الأسبوع'], ['monthly', 'الشهر'], ['yearly', 'السنة'], ['all', 'إدارة الكل']];
  const doneN = now.filter((t) => h.mtState(t).k === 'done').length;
  let body = null;
  if (MT.tab === 'all') {
    const groups = Object.keys(h.FREQ).map((f) => [f, all.filter((t) => t.freq === f).sort(byTime)] as const).filter(([, l]) => l.length);
    body = groups.length ? groups.map(([f, l]) => (
      <Fragment key={f}>
        <div className="lbl"><Mix parts={[`${h.FREQ[f]} · `, <span className="num">{l.length}</span>]} /></div>
        <ul className="mt-list">{l.map((t) => <TaskRow t={t} manage key={t.id} />)}</ul>
      </Fragment>
    )) : null;
  } else {
    const l = (lists[MT.tab] || []).slice().sort((a, b) => (MT.tab === 'today' ? 0 : h.mtDue(a).localeCompare(h.mtDue(b))) || byTime(a, b));
    body = l.length ? <ul className="mt-list">{l.map((t) => <TaskRow t={t} key={t.id} />)}</ul> : null;
  }
  const empty = !all.length;
  return gloss(
    <>
      <h2>
        <Icon name="flag" />مهامي
        {MT.tab === 'today' && now.length ? <span className="meta num">{`أُنجز ${doneN} من ${now.length}`}</span> : null}
        <Act className="btn sm pri" act="mt-new" icon="plus" label="مهمة" style="margin-inline-start:auto" />
      </h2>
      <div className="mt-tabs" role="tablist">
        {tabs.map(([k, t, n]) => (
          <button role="tab" aria-selected={MT.tab === k} data-act="mt-tab" data-t={k} key={k} hidden={gated('mt-tab')}>
            <Mix parts={[t, n ? ' ' : '', n ? <span className="cnt num">{n}</span> : null]} />
          </button>
        ))}
      </div>
      {body || <p className="note" style={{ margin: '8px 0 0' }}>{empty ? 'أضف مهامك اليومية والأسبوعية والشهرية والسنوية، وكل مهمة تظهر لك في موعدها مع تذكير إذا تأخرت.' : 'لا توجد مهام هنا.'}</p>}
      {empty && h.can('day') ? (
        <div className="mfoot" style={{ justifyContent: 'flex-start' }}>
          <Act className="btn sm gold" act="mt-import" icon="repeat" label="نقل جدولي الحالي ومهامي الدورية إلى «مهامي» لتعديلها" />
        </div>
      ) : null}
    </>,
  );
}

function TaskRow({ t, manage }: { t: MyTask; manage?: boolean }) {
  const h = hqi();
  const s = h.mtState(t);
  const cls = { done: 'ok', late: 'bad', today: 'warn', soon: 'neu' }[s.k];
  const lbl = { done: 'تمت', late: 'متأخرة', today: t.freq === 'daily' ? '' : 'اليوم', soon: t.freq === 'daily' ? '' : 'موعدها ' + h.fDate(s.due) }[s.k];
  const done = s.k === 'done';
  const go = t.go && h.VIEWS[t.go] && h.viewAllowed(t.go) ? t.go : '';
  const armed = h.MT.arm === t.id;
  return gloss(
    <li className={`mt ${done ? 'done' : ''}`}>
      <button className={`donebtn ${done ? 'on' : ''}`} data-act="mt-done" data-id={t.id} aria-pressed={done} hidden={gated('mt-done')}><Icon name="check" />{done ? 'تمت' : 'تم'}</button>
      <div className="mt-b">
        <b>{t.title}</b>
        <small><Mix parts={[h.mtWhen(t) + (t.note ? ' · ' + t.note : ''), go ? ' · ' : '', go ? <a href={`#${go}`}>{`فتح ${h.VIEWS[go].title}`}</a> : null]} /></small>
      </div>
      <span className="mt-r">
        {manage ? <span className="chip">{h.FREQ[t.freq]}</span> : lbl ? <span className={`pill ${cls}`}>{lbl}</span> : null}
        <button className="btn sm ghost" data-act="mt-edit" data-id={t.id} aria-label="تعديل" hidden={gated('mt-edit')}><Icon name="edit" /></button>
        <button className={`btn sm ghost ${armed ? 'danger' : ''}`} data-act="mt-del" data-id={t.id} aria-label="حذف" hidden={gated('mt-del')}>{armed ? 'تأكيد الحذف' : <Icon name="trash" />}</button>
      </span>
    </li>,
  );
}

/* ---------- جولاتي المجدولة ---------- */
export function MyScheds() {
  const h = hqi();
  const l = h.myScheds();
  return gloss(
    <>
      <h2><Icon name="rounds" />جولاتي المجدولة<span className="meta num">{l.length}</span></h2>
      {l.length ? l.slice(0, 6).map((s) => {
        const x = h.schState(s);
        return (
          <button className="arow" data-act="sch-open" data-id={s.id} key={s.id} hidden={gated('sch-open')}>
            <span><b>{s.title}</b></span>
            <span className={`pill ${x.cls}`}>{x.label}</span>
            <small>{`${h.fDateY(s.date || '')} · ${h.hName(s.hotel)}${s.dept ? ' · ' + s.dept : ''}${s.assigneeName ? ' · ' + s.assigneeName : ''}`}</small>
          </button>
        );
      }) : <p className="note" style={{ margin: 0 }}>لا توجد جولات مجدولة خلال الأسبوع.</p>}
    </>,
  );
}

/* ---------- المهام الدورية ---------- */
export function PeriodicTasks() {
  const h = hqi();
  const due = h.periodicOn(h.NOW);
  const upcoming: { p: (typeof due)[number]; d: Date }[] = [];
  const seen = new Set(due.map(h.perId));
  for (let i = 1; i <= 75 && upcoming.length < 4; i++) {
    const d = h.addDays(h.NOW, i);
    h.periodicOn(d).forEach((p) => { if (!seen.has(h.perId(p)) && upcoming.length < 4) { seen.add(h.perId(p)); upcoming.push({ p, d }); } });
  }
  const fmt = new Intl.DateTimeFormat(h.LOCALE, { weekday: 'short', day: 'numeric', month: 'short' });
  return gloss(
    <>
      <h2><Icon name="repeat" />المهام الدورية</h2>
      {due.length ? (
        <ul className="per-list">
          {due.map((p) => {
            const done = !!(h.find('tasks', h.perId(p)) as { done?: boolean } | undefined)?.done;
            return (
              <li className={done ? 'done' : ''} key={h.perId(p)}>
                <b>{p.title}</b>
                <button className={`donebtn ${done ? 'on' : ''}`} data-act="ptask" data-k={p.key} data-p={p.period} hidden={gated('ptask')}><Icon name="check" />{done ? 'تمت' : 'تم'}</button>
                <small>
                  {`${p.when} · المخرج: ${p.out} · `}
                  <a href={`#${p.go}`} data-act="per-go" data-rep={p.rep || ''} style={{ color: 'var(--navy-ink)' }} hidden={gated('per-go')}>فتح</a>
                </small>
              </li>
            );
          })}
        </ul>
      ) : <p className="note" style={{ margin: 0 }}>لا توجد مهام دورية مستحقة اليوم.</p>}
      {upcoming.length ? <>
        <div className="lbl" style={{ marginTop: 14 }}>القادمة</div>
        <ul className="upc">{upcoming.map(({ p, d }) => <li key={h.perId(p)}><span>{p.title}</span><span className="num">{fmt.format(d)}</span></li>)}</ul>
      </> : null}
    </>,
  );
}

/* ---------- محور اليوم ---------- */
export function FocusCard() {
  const h = hqi();
  const d = h.NOW.getDay();
  const p = h.dayPlan(d) as { hotel?: string; field?: string; ana?: string } | null;
  if (!p) return gloss(<><h2><Icon name="focus" />محور اليوم</h2><p className="note" style={{ margin: 0 }}>عطلة نهاية الأسبوع. يبدأ الجدول من جديد يوم الأحد.</p></>);
  let body;
  if (d === 0) {
    const since = h.ymd(new Date(h.NOW.getTime() - 30 * 864e5));
    const cnt: Record<string, number> = {};
    h.S.complaints.filter((c) => c.datetime.slice(0, 10) >= since).forEach((c) => { cnt[c.category || ''] = (cnt[c.category || ''] || 0) + 1; });
    const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 3);
    body = <>
      <p className="note" style={{ margin: '0 0 10px' }}>أكثر تصنيفات الشكاوى تكراراً خلال آخر 30 يوماً، كمدخل للتحليل:</p>
      <ul className="focus-list">{top.length ? top.map(([c, n]) => <li key={c}><span>{c}</span><b className="num">{`${n} شكوى`}</b></li>) : <li>لا توجد شكاوى مسجلة</li>}</ul>
    </>;
  } else if (p.hotel) {
    const hc = h.S.capa.filter((a) => a.hotel === p.hotel && h.aState(a).k !== 'closed');
    const ho = h.S.complaints.filter((c) => c.hotel === p.hotel && h.cState(c).k !== 'closed');
    const g = h.S.reviews.filter((r) => r.platform === 'Google' && !r.replied).length;
    body = <>
      <p className="note" style={{ margin: '0 0 10px' }}>{`ما يجب التحقق منه أثناء جولة ${h.hName(p.hotel)}:`}</p>
      <ul className="focus-list">
        <li><span>إجراءات تصحيحية مفتوحة</span><b className="num">{hc.length}</b></li>
        <li><span>منها متأخرة</span><b className="num" style={{ color: 'var(--bad)' }}>{hc.filter((a) => h.aState(a).k === 'overdue').length}</b></li>
        <li><span>شكاوى مفتوحة الآن</span><b className="num">{ho.length}</b></li>
      </ul>
      {d === 3 ? <p className="note" style={{ margin: '10px 0 0' }}>تقييمات Google بلا رد: <b className="num">{g}</b></p> : null}
      <button className="btn pri" style={{ marginTop: 14 }} data-act="go-round" data-h={p.hotel} hidden={gated('go-round')}><Icon name="rounds" />{`بدء جولة ${h.hName(p.hotel)}`}</button>
    </>;
  } else {
    const wk = h.ymd(new Date(h.NOW.getTime() - 7 * 864e5));
    const closedC = h.S.complaints.filter((c) => c.datetime.slice(0, 10) >= wk);
    const rv = h.S.reviews.filter((r) => (r.date || '') >= wk);
    const avg = rv.length ? (rv.reduce((s, r) => s + Number(r.stars), 0) / rv.length).toFixed(1) : '—';
    body = <>
      <p className="note" style={{ margin: '0 0 10px' }}>مؤشرات آخر 7 أيام للمراجعة الأسبوعية:</p>
      <ul className="focus-list">
        <li><span>شكاوى مسجلة</span><b className="num">{closedC.length}</b></li>
        <li><span>متوسط التقييم</span><b className="num">{avg}</b></li>
        <li><span>إجراءات تصحيحية متأخرة</span><b className="num">{h.overdueA().length}</b></li>
      </ul>
    </>;
  }
  return gloss(
    <>
      <h2><Icon name="focus" />محور اليوم</h2>
      <p style={{ margin: '0 0 4px', fontWeight: 600 }}>{p.field}</p>
      <p className="note" style={{ margin: '0 0 12px' }}>{`ثم: ${p.ana}`}</p>
      {body}
    </>,
  );
}

/* ---------- عمليات الذكاء الاصطناعي اليوم ---------- */
export function AiToday() {
  const h = hqi();
  const L = h.aicLog().filter((x) => String(x.at || '').slice(0, 10) === h.today());
  const pend = h.S.capa.filter((x) => (x as { aiClose?: unknown }).aiClose && x.status !== 'مغلقة').length;
  const rec = h.aicLog().flatMap((r) => r.recommendations || []).filter((x) => (x as { st?: string }).st === 'pending').length;
  return gloss(
    <>
      <h2>
        <Icon name="focus" />عمليات الذكاء الاصطناعي اليوم<span className="meta num">{L.length}</span>
        <button className="btn sm ghost" data-act="ai-log-all" style={{ marginInlineStart: 'auto' }} hidden={gated('ai-log-all')}>السجل كاملاً</button>
      </h2>
      {pend || rec ? (
        <div className="ai-today-k">
          {pend ? <button className="chip warn" data-act="aic-go" data-v="capa" hidden={gated('aic-go')}>{`${pend} دليل إغلاق بانتظار قرارك`}</button> : null}
          {rec ? <button className="chip" data-act="k-ai" hidden={gated('k-ai')}>{`${rec} توصية بانتظار الاعتماد`}</button> : null}
        </div>
      ) : null}
      {L.length ? (
        <ul className="ai-tl">
          {L.slice(0, 8).map((x) => (
            <li className={x.auto ? 'auto' : ''} key={x.id}>
              <span className="num">{String(x.at || '').slice(11, 16)}</span>
              <div>
                <b>{x.question || x.agentName}</b>
                <small>{`${x.agentName || ''}${x.scope ? ' · ' + x.scope : ''}${x.auto ? ' · تلقائي' : ''}`}</small>
                {x.summary ? <small className="note">{String(x.summary).slice(0, 120)}</small> : null}
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="note" style={{ margin: 0 }}>{'لم يعمل الذكاء الاصطناعي اليوم بعد.' + (h.aiCfg().auto?.onEvent ? ' يبدأ التحليل التلقائي مع أول شكوى أو ملاحظة جديدة.' : '')}</p>}
    </>,
  );
}

/* ---------- لوحتي: page groups with one figure each ---------- */
export function HomeGroups() {
  const h = hqi();
  // only a department account sees its own department's figures; the training manager and managers see all
  const d = !h.can('training') && (h.can('reply') || h.soprOn()) ? h.myDept() : '';
  const skip = ['home', 'today', 'account', 'gloss', 'aic', 'close'];
  return gloss(
    <>
      {h.NAV_GROUPS.map(([t, keys], gi) => {
        const ks = keys.filter((k) => !skip.includes(k) && h.VIEWS[k] && h.viewAllowed(k) && !h.navHidden(k));
        if (!ks.length) return null;
        return (
          <section className="card hg" key={gi}>
            <h2><Icon name={h.VIEWS[ks[0]].ic} />{t || 'الأساسيات'}</h2>
            {ks.map((k) => {
              let st: { n: string | number; l: string; cls?: string };
              try { st = h.homeStats(k, d); } catch { st = { n: '', l: '' }; }
              return (
                <a className="hg-row" href={`#${k}`} key={k}>
                  <span className="hg-ic"><Icon name={h.VIEWS[k].ic} /></span>
                  <span className="hg-t"><b>{h.VIEWS[k].title}</b>{st.l ? <small>{st.l}</small> : null}</span>
                  {st.n !== '' && st.n != null ? <b className={`hg-n num ${st.cls || ''}`}>{String(st.n)}</b> : <span className="hg-go">فتح</span>}
                </a>
              );
            })}
          </section>
        );
      })}
    </>,
  );
}

/* ---------- quality lead: new round reports from others, and open round findings by inspector ---------- */
export function RoundFollowUps() {
  const h = hqi();
  const rows = h.isQualityLead() ? h.roundFollowUps() : [];
  if (!rows.length) return <section className="card" id="folQ" hidden />;
  const by: Record<string, typeof rows> = {};
  rows.forEach((r) => (by[r.by] = by[r.by] || []).push(r));
  const people = Object.entries(by).sort((x, y) => y[1].filter((r) => r.st.k === 'overdue').length - x[1].filter((r) => r.st.k === 'overdue').length || y[1].length - x[1].length);
  return gloss(
    <section className="card" id="folQ">
      <h2><Icon name="capa" />متابعة ملاحظات الجولات<span className="meta num">{`${rows.length} مفتوحة`}</span></h2>
      <p className="note" style={{ marginTop: 0 }}>الملاحظات التي لم تُقفل بعد، حسب الموظف الذي قام بالفحص.</p>
      {people.map(([name, list]) => {
        const late = list.filter((r) => r.st.k === 'overdue').length, wait = list.filter((r) => r.noAfter).length;
        return (
          <details className="fol" key={name}>
            <summary>
              <b>{name}</b>
              <span className="pill neu num">{`${list.length} مفتوحة`}</span>
              {late ? <span className="pill bad num">{`${late} متأخرة`}</span> : null}
              {wait ? <span className="pill warn"><Icon name="camera" /><span className="num">{wait}</span>{' بلا صور بعد'}</span> : null}
            </summary>
            {list.slice().sort((x, y) => (x.c.due || '').localeCompare(y.c.due || '')).map(({ c, st }) => (
              <button className="arow" data-act="edit-a" data-id={c.id} key={c.id} hidden={gated('edit-a')}>
                <span><b>{`رقم ${c.no} · ${h.hName(c.hotel)}`}</b></span>
                <span className={`pill ${st.cls}`}>{st.label}</span>
                <small>{`${c.observation} · ${c.owner || ''}`}</small>
              </button>
            ))}
          </details>
        );
      })}
    </section>,
  );
}

export function ReviewQueue() {
  const h = hqi();
  const q: Audit[] = h.toReview();
  if (!q.length) return <section className="card" id="revQ" hidden />;
  return gloss(
    <section className="card" id="revQ">
      <h2><Icon name="rounds" />تقارير جولات جديدة<span className="meta num">{q.length}</span></h2>
      {q.slice(0, 8).map((a) => (
        <button className="arow" data-act="open-audit" data-id={a.id} key={a.id} hidden={gated('open-audit')}>
          <span>
            <b><Mix parts={[`${h.hName(a.hotel)} · ${a.title}`, a.room ? ' · غرفة ' : '', a.room ? <span className="num">{a.room}</span> : null]} /></b>
            {a.pfRoom ? <>{' '}<span className="chip"><Mix parts={[a.pfRoom, a.bookingNo ? ' · ' : '', a.bookingNo ? <span className="num" dir="ltr">{a.bookingNo}</span> : null]} /></span></> : null}
          </span>
          <span className={`pct num ${h.gradeCls(a.pct)}`}>{h.fPct(a.pct)}</span>
          <small><Mix parts={[`${a.byName || ''} · ${h.fDateY(a.date || '')}`, a.fail ? ' · ' : '', a.fail ? <span className="num">{a.fail}</span> : null, a.fail ? ' غير مطابق' : '']} /></small>
        </button>
      ))}
      {q.length > 8 ? <p className="note" style={{ margin: '8px 0 0' }}>{`و${q.length - 8} تقارير أخرى في `}<a href="#rounds">الجولات الميدانية</a>.</p> : null}
    </section>,
  );
}
