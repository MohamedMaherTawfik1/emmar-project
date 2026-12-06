import type { CSSProperties, ReactNode } from 'react';
import { hqi, useLegacyTick, type Kpi, type KpiEval } from '../bridge/hqi';
import { AiCommand, Optimise } from '../components/AiParts';
import { PlatformBreakdown, SlaList } from '../components/MiscCards';
import { Icon } from '../components/Icon';
import { PageHeader } from '../components/PageHeader';
import { gloss } from '../components/gloss';

/**
 * مؤشرات الأداء — replaces legacy V.kpi. The KPI tab (scorecard, hotel ranking, service recovery, one card per KPI)
 * is React. For the quality manager two more tabs: «لوحة القيادة الذكية» (`AiCommand`) and «تحسين العمليات»
 * (`Optimise`), both in components/AiParts.tsx.
 * The SLA list and the platforms breakdown inside two of the cards are in components/MiscCards.tsx.
 */
export function KpiView() {
  useLegacyTick();
  const h = hqi();
  const quality = h.ROLE === 'quality';
  const tab = quality ? h.KTAB : 'kpi';
  const tabs = quality ? <KpiTabs /> : null;

  if (tab === 'aic') {
    return gloss(
      <>
        <PageHeader title="مؤشرات الأداء" sub="لوحة القيادة الذكية: ما يحتاج قرارك الآن (الملاحظات الحرجة والمتأخر وأدلة الإغلاق وتوصيات الذكاء الاصطناعي)، مع درجة الجودة لكل فندق. الأهداف الشهرية في تبويب «مؤشرات الأداء»." below={tabs} />
        {h.loaded ? <AiCommand /> : <div className="card empty">جارٍ تحميل البيانات…</div>}
      </>,
    );
  }
  if (tab === 'opt') {
    return gloss(
      <>
        <PageHeader title="مؤشرات الأداء" sub="تحسين العمليات: خطة الفحص حسب الخطورة وأولوية العمل — محسوبة من سجلات المنصة" below={tabs} />
        <Optimise />
      </>,
    );
  }
  return <KpiTab tabs={tabs} />;
}

const KTABS: ['kpi' | 'aic' | 'opt', string, string][] = [['kpi', 'chart', 'مؤشرات الأداء'], ['aic', 'focus', 'لوحة القيادة الذكية'], ['opt', 'flag', 'تحسين العمليات']];

/** The quality manager's tabs; switching is the legacy «k-tab» action. On the AI board, its hotel and period filters. */
function KpiTabs() {
  const h = hqi();
  const can = h.canAct('k-tab');
  const AIC = h.AIC;
  const set = (k: 'hotel' | 'days', v: string) => { if (k === 'days') AIC.days = Number(v); else AIC.hotel = v; h.updateView(); };
  return (
    <div className="aic-tabs kpi-tabs" role="tablist">
      {KTABS.map(([k, ic, l]) => (
        <button role="tab" key={k} className={h.KTAB === k ? 'on' : ''} data-act="k-tab" data-k={k} hidden={!can}><Icon name={ic} />{l}</button>
      ))}
      {h.KTAB === 'aic' ? (
        <span className="aic-flt">
          <select aria-label="الفندق" value={AIC.hotel} onChange={(e) => set('hotel', e.target.value)}>
            <option value="">كل الفنادق</option>
            {h.hotels().map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
          <select aria-label="الفترة" value={String(AIC.days)} onChange={(e) => set('days', e.target.value)}>
            <option value="7">آخر 7 أيام</option><option value="30">آخر 30 يوماً</option><option value="90">آخر 90 يوماً</option>
          </select>
        </span>
      ) : null}
    </div>
  );
}

/* ---------- the KPI tab ---------- */
function KpiTab({ tabs }: { tabs: ReactNode }) {
  const h = hqi();
  const months = h.loaded ? h.kpiMonths() : [h.today().slice(0, 7)];
  if (!h.kpiMonth || !months.includes(h.kpiMonth)) h.kpiMonth = months[0];
  const m = h.kpiMonth!;
  const current = h.today().slice(0, 7);
  const setMonth = (v: string) => { h.kpiMonth = v; h.updateView(); };

  const header = (
    <>
      <PageHeader
        title="مؤشرات الأداء"
        sub="تُحسب تلقائياً من الشكاوى والشكاوى الخارجية والإجراءات التصحيحية وملاحظات الجولات والتدقيق وSOP والتقييمات وقراءات المنصات واستبيانات النزلاء ومكالمات المجاملة، مع المقارنة بالشهر السابق"
        below={tabs}
      >
        <label className="fld" style={{ minWidth: 170 }}>الشهر
          <select value={m} onChange={(e) => setMonth(e.target.value)}>
            {months.map((x) => <option key={x} value={x}>{`${h.monthName(x)}${x === current ? ' (حتى اليوم)' : ''}`}</option>)}
          </select>
        </label>
      </PageHeader>
      <HotelPicker />
    </>
  );
  if (!h.loaded) return gloss(<>{header}<div className="card empty">جارٍ تحميل البيانات…</div></>);

  const pm = h.shiftMonth(m, -1);
  const all = h.hotels();
  const ids = h.KSEL.filter((id) => all.some((x) => x.id === id));
  const hs = ids.length ? all.filter((x) => ids.includes(x.id)) : all;
  const sub = hs.length < all.length;
  const cols = [...(sub ? [] : [{ id: null as string | null, name: 'المجموعة' }]), ...hs.map((x) => ({ id: x.id as string | null, name: x.name }))];
  const meta = h.kpiOn(pm) ? `${h.monthName(m)} مقارنة بـ ${h.monthName(pm)}` : `${h.monthName(m)} · أول شهر في الاحتساب، والمقارنة تبدأ من الشهر القادم`;
  const detail = (k: Kpi, x: KpiEval['cur']) => `${h.fmtV(k, x)}${x ? ' (' + x.txt + ')' : ''}`;

  return gloss(
    <>
      {header}
      <div />
      <div className="grid2">
        <section className="card"><Ranking m={m} hs={hs} /></section>
        <section className="card"><Recovery m={m} hotels={sub ? hs.map((x) => x.id) : null} /></section>
      </div>
      <details className="card kfold">
        <summary><h2><Icon name="list" />بطاقة الأداء<span className="meta">{meta}</span><span className="kfold-hint">اضغطي لعرض التفاصيل</span></h2></summary>
        <div className="sc-wrap">
          <table className="sc-tbl">
            <thead><tr><th>المؤشر · الهدف</th>{cols.map((c) => <th key={c.id ?? 'g'}>{c.name}</th>)}</tr></thead>
            <tbody>
              {h.KPIS.map((k) => (
                <tr key={k.id}>
                  <td><b>{k.title}</b><div className="note">{k.tgtTxt}</div></td>
                  {cols.map((c) => {
                    const e = h.evalKpi(k, c.id, m);
                    return (
                      <td key={c.id ?? 'g'} className={e.st === 'neu' ? '' : e.st} data-tip={`${c.name} · ${k.title}\n${h.monthName(m)}: ${detail(k, e.cur)}\n${h.monthName(pm)}: ${detail(k, e.prev)}`}>
                        <span className="v num">{h.fmtV(k, e.cur)}</span><span className="d num">{h.deltaTxt(k, e)}</span><StTag st={e.st} />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <div className="kc-grid">{h.KPIS.map((k) => <KpiCard k={k} m={m} hs={hs} key={k.id} />)}</div>
    </>,
  );
}

/** Which hotels the page counts (kept on this device, as in the original). */
function HotelPicker() {
  const h = hqi();
  const all = h.hotels();
  if (all.length < 2) return null;
  const pick = (id: string) => {
    let sel = !id ? [] : h.KSEL.includes(id) ? h.KSEL.filter((x) => x !== id) : [...h.KSEL, id];
    if (sel.length && sel.length >= all.length) sel = [];
    h.KSEL = sel;
    try { localStorage.setItem('hqi_kpi_hotels', JSON.stringify(sel)); } catch { /* private mode */ }
    h.updateView();
  };
  return (
    <div className="fld">
      <span>الفنادق</span>
      <div className="seg ksel" role="group" aria-label="الفنادق">
        <button type="button" aria-pressed={!h.KSEL.length} onClick={() => pick('')}>كل الفنادق</button>
        {all.map((x) => <button type="button" key={x.id} aria-pressed={h.KSEL.includes(x.id)} onClick={() => pick(x.id)}>{x.name}</button>)}
      </div>
    </div>
  );
}

function StTag({ st }: { st: KpiEval['st'] }) {
  if (st === 'ok') return <span className="st ok"><Icon name="check" />محقق</span>;
  if (st === 'bad') return <span className="st bad"><Icon name="x" />غير محقق</span>;
  return <span className="st neu">لا توجد بيانات</span>;
}

function Ranking({ m, hs }: { m: string; hs: { id: string; name: string }[] }) {
  const h = hqi();
  const rk = hs.map((x) => {
    let met = 0, tot = 0, sum = 0, n = 0;
    h.KPIS.forEach((k) => {
      const e = h.evalKpi(k, x.id, m);
      if (e.st !== 'neu') { tot++; if (e.st === 'ok') met++; }
      if (k.kind === 'rate' && e.cur) { sum += e.cur.v; n++; }
    });
    return { x, met, tot, avg: n ? sum / n : null };
  }).filter((r) => r.tot || r.avg != null)
    .sort((a, b) => (b.tot ? b.met / b.tot : -1) - (a.tot ? a.met / a.tot : -1) || (b.avg ?? -1) - (a.avg ?? -1));
  const medal = (i: number) => ['🥇', '🥈', '🥉'][i] ?? <span className="num">{i + 1}</span>;
  return gloss(
    <>
      <h2><Icon name="chart" />ترتيب الفنادق<span className="meta">{h.monthName(m)}</span></h2>
      {rk.length ? (
        <>
          <div className="rank">
            {rk.map((r, i) => (
              <div className={`rank-r ${i === rk.length - 1 && rk.length > 2 ? 'last' : ''}`} key={r.x.id}>
                <span className="rank-m">{medal(i)}</span><b>{r.x.name}</b>
                <span className="rank-b"><i style={{ width: `${r.tot ? Math.round((r.met / r.tot) * 100) : 0}%` }} /></span>
                <span className="num rank-v">{`${r.met}/${r.tot} هدف${r.avg != null ? ` · ${Math.round(r.avg)}%` : ''}`}</span>
              </div>
            ))}
          </div>
          <p className="note" style={{ margin: '8px 0 0' }}>الترتيب حسب عدد الأهداف المحققة، ثم متوسط مؤشرات النسب (SLA، الإغلاق، التدقيق، SOP، الشكاوى الخارجية، رضا النزلاء، المنصات).</p>
        </>
      ) : <div className="empty">لا توجد بيانات كافية لهذا الشهر.</div>}
    </>,
  );
}

function Recovery({ m, hotels }: { m: string; hotels: string[] | null }) {
  const h = hqi();
  const C = h.S.complaints.filter((c) => (c.datetime || '').slice(0, 7) === m && (!hotels || hotels.includes(c.hotel || '')));
  const asked = C.filter((c) => c.rcSat);
  const happy = asked.filter((c) => c.rcSat === 'راضٍ');
  const comp: Record<string, number> = {};
  C.filter((c) => c.rcComp).forEach((c) => { comp[c.rcComp!] = (comp[c.rcComp!] || 0) + 1; });
  const pct = asked.length ? Math.round((happy.length / asked.length) * 100) : null;
  return gloss(
    <>
      <h2><Icon name="reply" />استعادة رضا النزلاء<span className="meta">{h.monthName(m)}</span></h2>
      <div className="sumgrid">
        <div><b className="num" style={{ color: pct == null ? 'var(--muted)' : pct >= 80 ? 'var(--ok)' : 'var(--warn)' }}>{pct == null ? '—' : `${pct}%`}</b>راضٍ بعد الحل</div>
        <div><b className="num">{C.filter((c) => c.rcApology).length}</b>اعتذار</div>
        <div><b className="num">{C.filter((c) => c.rcCall).length}</b>اتصال متابعة</div>
      </div>
      {Object.keys(comp).length ? (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
          {Object.entries(comp).sort((a, b) => b[1] - a[1]).map(([k, v]) => <span className="chip" key={k}>{`${k} · `}<span className="num">{v}</span></span>)}
        </div>
      ) : null}
      <p className="note" style={{ margin: '8px 0 0' }}>{`من ${C.length} شكوى هذا الشهر، سُئل ${asked.length} نزيل عن رضاه بعد الحل.`}</p>
    </>,
  );
}

/** One KPI: the group's value, then a bar per hotel against the target (rates) or the earlier period (counts). */
function KpiCard({ k, m, hs }: { k: Kpi; m: string; hs: { id: string; name: string }[] }) {
  const h = hqi();
  const g = h.evalKpi(k, hs.length === 1 && h.hotels().length > 1 ? hs[0].id : null, m);
  const pm = h.shiftMonth(m, -1);
  const rows = hs.map((x) => ({ x, e: h.evalKpi(k, x.id, m) }));
  const val = (x: KpiEval['cur']) => `${h.fmtV(k, x)}${x ? ' (' + x.txt + ')' : ''}`;
  let chart;

  if (k.kind === 'rate') {
    chart = (
      <>
        <div className="hbars">
          {rows.map(({ x, e }) => {
            const tip = `${x.name}\n${h.monthName(m)}: ${val(e.cur)}\n${h.monthName(pm)}: ${val(e.prev)}\nالهدف: ${k.tgtTxt}`;
            return (
              <div className="hrow" data-tip={tip} key={x.id}>
                <span className="nm">{x.name}</span>
                <div className="track" role="img" aria-label={tip.replace(/\n/g, '، ')}>
                  {e.cur ? <span className={`bar ${e.st}`} style={{ width: `${Math.max(0.5, e.cur.v)}%` }} /> : null}
                  <span className="tg" style={{ insetInlineStart: `${k.target}%` }} />
                  {e.prev ? <span className="pm" style={{ insetInlineStart: `${e.prev.v}%` }} /> : null}
                </div>
                <span className="val"><b className="num">{h.fmtV(k, e.cur)}</b><StTag st={e.st} /></span>
              </div>
            );
          })}
        </div>
        <div className="axis" aria-hidden="true"><span /><span className="tk num"><span>0%</span><span>25%</span><span>50%</span><span>75%</span><span>100%</span></span><span /></div>
        <div className="legend">
          <span><i className="ok" />محقق</span><span><i className="bad" />غير محقق</span>
          {h.kpiOn(pm) ? <span><i className="pm" />{`الشهر السابق (${h.monthName(pm)})`}</span> : null}
          <span><i className="tg" />{`الهدف ${k.target}%`}</span>
        </div>
      </>
    );
  } else {
    const vals = rows.flatMap(({ e }) => [e.cur?.v, e.base?.v]).filter((v): v is number => v != null);
    const step = k.axisMax ? 1 : Math.max(1, Math.ceil(Math.max(1, ...vals) / 4));
    const max = k.axisMax || step * 4;
    const ticks = [0, 1, 2, 3, 4].map((i) => (k.axisMax ? String((max / 4) * i) : step * i));
    const trackBg: CSSProperties = { backgroundSize: '25% 100%' };
    chart = (
      <>
        <div className="hbars">
          {rows.map(({ x, e }) => {
            const bl = e.yearly ? h.monthName(h.shiftMonth(m, -12)) : h.monthName(pm);
            const tip = `${x.name}\n${h.monthName(m)}: ${h.fmtV(k, e.cur)} ${k.unit}${e.cur ? ' (' + e.cur.txt + ')' : ''}\n${bl}: ${h.fmtV(k, e.base)} ${k.unit}${e.base ? ' (' + e.base.txt + ')' : ''}\nالتغير: ${h.deltaTxt(k, e)}`;
            return (
              <div className="hrow" data-tip={tip} key={x.id}>
                <span className="nm">{x.name}</span>
                <div className="track" role="img" aria-label={tip.replace(/\n/g, '، ')} style={trackBg}>
                  {e.base ? <span className="bar prev" style={{ width: `${Math.max(0.5, (e.base.v / max) * 100)}%` }} /> : null}
                  {e.cur ? <span className={`bar cur ${e.st}`} style={{ width: `${Math.max(0.5, (e.cur.v / max) * 100)}%` }} /> : null}
                </div>
                <span className="val">
                  <b className="num">{h.fmtV(k, e.cur)}</b>
                  <span className="note num" style={{ fontSize: 11.5 }}>{e.chg != null ? `${h.signed(e.chg)}%` : '—'}</span>
                </span>
              </div>
            );
          })}
        </div>
        <div className="axis" aria-hidden="true"><span /><span className="tk num">{ticks.map((t, i) => <span key={i}>{t}</span>)}</span><span /></div>
        <div className="legend">
          {g.base ? <span><i className="prev" />{`${g.yearly ? 'نفس الشهر من العام الماضي' : 'الشهر السابق'} (${g.yearly ? h.monthName(h.shiftMonth(m, -12)) : h.monthName(pm)})`}</span> : null}
          <span><i className="ok" />{`${h.monthName(m)}: محقق`}</span><span><i className="bad" />غير محقق</span>
        </div>
      </>
    );
  }

  return gloss(
    <section className="card">
      <h2><Icon name="chart" />{k.title}<span className="meta">{`الهدف: ${k.tgtTxt}`}</span></h2>
      {k.id === 'sla' ? <SlaList m={m} /> : k.id === 'pf' ? <PlatformBreakdown m={m} /> : null}
      <div className="kc-head">
        <span className="big num" style={{ color: g.st === 'ok' ? 'var(--ok)' : g.st === 'bad' ? 'var(--bad)' : 'var(--muted)' }}>
          {k.kind === 'change' && g.cur ? `${h.fmtV(k, g.cur)} ` : h.fmtV(k, g.cur)}
          {k.kind === 'change' && g.cur ? <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--muted)' }}>{k.unit}</span> : null}
        </span>
        <StTag st={g.st} />
        <span className="note num">{`المجموعة · ${h.deltaTxt(k, g)}`}</span>
      </div>
      {chart}
      <p className="kc-def">{k.def}</p>
    </section>,
  );
}
