import { Fragment, type ReactNode } from 'react';
import { hqi, type Review } from '../bridge/hqi';
import { Act } from './Act';
import { Icon } from './Icon';
import { Mix } from './Mix';
import { gloss } from './gloss';

/**
 * Cards of «التقييمات» (were legacy pfWeekCard, rgTabs → rgCard / impactCard, sentimentCard, kudosHtml).
 * Same markup and classes. The figures (platform week, goal progress, review impact, sentiment) are still computed
 * by the legacy helpers, which move with the data layer.
 */

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any -- results of legacy calculators

/* ---------- المؤشرات اليومية للمنصات ---------- */
export function PlatformWeek() {
  const h = hqi() as Any;
  const F = h.F;
  const hs = h.hotels(), hid = F.r.hotel || hs[0]?.id;
  if (!hid) return null;
  const weeks: string[] = Array.from({ length: 8 }, (_, i) => h.ymd(h.addDays(h.cwSat(h.NOW), -7 * i)));
  if (F.r.wk && weeks.includes(F.r.wk)) h.setPFW(F.r.wk);
  if (!h.PFW || !weeks.includes(h.PFW)) h.setPFW(weeks[0]);
  const PFW: string = h.PFW;
  const to0 = h.ymd(h.addDays(h.parseD(PFW), 6)), to = to0 > h.today() ? h.today() : to0;
  const rows: Any[] = h.PLATFORMS.map((pf: string) => h.pfPeriod(hid, pf, PFW, to)).filter(Boolean);
  const edit = h.can('reviews');
  const chCls = (v: number | null | undefined) => (v == null || v === 0 ? '' : v > 0 ? 'ok' : 'bad');
  const days: string[] = [];
  for (let d = h.parseD(PFW); h.ymd(d) <= to; d = h.addDays(d, 1)) days.push(h.ymd(d));
  const wday = new Intl.DateTimeFormat(h.LOCALE, { weekday: 'short' });
  const setWeek = (v: string) => { h.setPFW(v); if (F.r.wk) F.r.wk = v; h.updateView(); };
  return gloss(
    <>
      <h2>
        <Icon name="chart" />{`المؤشرات اليومية للمنصات — ${h.hName(hid)}`}
        {edit ? <Act className="btn sm pri" act="sn-open" icon="plus" label="إدخال اليوم" style="margin-inline-start:auto" /> : null}
      </h2>
      <div className="filters" style={{ marginBottom: 10 }}>
        <label className="fld">الأسبوع
          <select id="pfwW" value={PFW} onChange={(e) => setWeek(e.target.value)}>
            {weeks.map((w, i) => <option key={w} value={w}>{i === 0 ? 'هذا الأسبوع' : `${h.cwDay(w)} – ${h.cwDay(h.ymd(h.addDays(h.parseD(w), 6)))}`}</option>)}
          </select>
        </label>
      </div>
      {rows.length ? <>
        <div className="pfw">
          {rows.map((r) => (
            <div className="pfw-c" key={r.pf}>
              <div className="pfw-h">
                <b>{r.pf}</b>
                <span className="num pfw-big">{String(r.cur ?? '—')}<small>{`/${r.sc}`}</small></span>
                <span className={`pill ${r.pct >= 90 ? 'ok' : r.pct >= 80 ? 'warn' : 'bad'} num`}>{`${r.pct ?? '—'}%`}</span>
              </div>
              <div className="pfw-k">
                <span>التغيّر خلال الأسبوع<b className={`num ${chCls(r.ch)}`}><button type="button" className="pfw-why" data-act="pfw-why" data-pf={r.pf} title="عرض تقييمات الأسبوع">{h.fmtCh(r.ch)}</button></b></span>
                <span>متوسط الأسبوع<b className="num">{`${r.avg ?? '—'} · ${r.avgPct ?? '—'}%`}</b></span>
                <span>تقييمات جديدة<b className="num">{String(r.newRev ?? '—')}</b></span>
              </div>
              {r.cats.length ? (
                <table className="pfw-t">
                  <tbody>
                    {r.cats.map(([c, v, b]: [string, number, number | null]) => {
                      const d = b == null ? null : Math.round((v - b) * 100) / 100;
                      return (
                        <tr key={c}>
                          <td>{c}</td><td className="num"><b>{v}</b></td><td className="num">{`${h.pctS(v, r.sc)}%`}</td>
                          <td className={`num ${chCls(d)}`}><button type="button" className="pfw-why" data-act="pfw-why" data-pf={r.pf} data-c={c} title="عرض تقييمات الأسبوع">{h.fmtCh(d)}</button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : null}
              <div className="pfw-days">
                {days.map((d) => {
                  const x = r.days.find((y: Any) => y.d === d);
                  const sn = x ? h.snapsOf(hid).find((y: Any) => y.date === d) : null;
                  const who = sn ? `أدخله: ${sn.byName || '—'}${sn.at ? ' · ' + h.fDate(sn.at.slice(0, 10)) + ' ' + h.fTime(sn.at) : ''}` : 'لا يوجد إدخال';
                  const n = (h.RAW.reviews || []).filter((rv: Review) => rv.hotel === hid && rv.platform === r.pf && rv.date === d).length;
                  return (
                    <button type="button" className={x ? '' : 'miss'} title={h.fDateY(d) + ' · ' + who} key={d} {...(edit ? { 'data-act': 'sn-day', 'data-d': d } : { disabled: true })}>
                      <i>{wday.format(h.parseD(d))}</i><b className="num">{String(x?.score ?? '·')}</b>{n ? <small className="num">{`+${n}`}</small> : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <p className="note" style={{ margin: '6px 0 0' }}>اضغطي على أي يوم لرؤية من أدخله وتعديله أو حذفه.</p>
        <p className="note">{'النسبة = التقييم ÷ أعلى درجة في المنصة. التغيّر محسوب من آخر إدخال قبل بداية الأسبوع'
          + (rows.some((r) => !r.hasBase) ? ' (أو من أول يوم أُدخل في الأسبوع إذا ما فيه إدخال قبله)' : '')
          + '. التقييمات الجديدة = عدد التقييمات المُدخلة في سجل التقييمات خلال الفترة.'}</p>
      </> : <div className="empty">{'ما فيه إدخالات لهذا الأسبوع.' + (edit ? ' اضغطي «إدخال اليوم» وانسخي أرقام كل منصة.' : '')}</div>}
    </>,
  );
}

/* ---------- أهداف التقييم / أثر التقييمات (quality manager) ---------- */
export function RatingGoals() {
  const h = hqi() as Any;
  const RGT = h.RGT;
  return gloss(
    <>
      <div className="seg wk-tabs rg-tabs" role="tablist">
        {[['goals', 'أهداف التقييم'], ['impact', 'أثر التقييمات']].map(([k, t]) => RGT === k
          ? <button type="button" aria-pressed="true" key={k}>{t}</button>
          : <button type="button" data-act="rg-tab" data-t={k} aria-pressed="false" key={k}>{t}</button>)}
      </div>
      {RGT === 'impact' ? <Impact /> : <Goals />}
    </>,
  );
}

const RvTable = ({ list, n }: { list: Review[]; n?: number }) => {
  const h = hqi();
  return (
    <div className="tbl-wrap">
      <table className="sla-t">
        <thead><tr><th>التاريخ</th><th>المنصة</th><th>التقييم</th><th>الملاحظة</th></tr></thead>
        <tbody>
          {list.slice().sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, n || 999).map((r) => (
            <tr key={r.id}><td className="num">{h.fDate(r.date || '')}</td><td>{r.platform || ''}</td><td className="num">{h.scoreTxt(r as never)}</td><td>{(r.note || '').slice(0, 120)}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

function GoalLog({ c, pf, hid }: { c: Any; pf: string; hid: string }) {
  const h = hqi() as Any;
  const wr = h.wkRange(h.F.r.wk);
  const eff = (v: number) => <span className={`num ${v >= 0 ? 'ok-t' : 'bad-t'}`}>{h.effTxt(v)}</span>;
  if (wr) {
    const w = h.rvStat(hid, pf, wr.from, wr.to, c);
    const lbl = `${h.fDate(wr.from)} – ${h.fDate(wr.to)}`;
    return (
      <details className="rg-log">
        <summary>
          <Mix parts={[
            ...(w.n ? [`في الأسبوع (${lbl}): `, <b className="num">{w.n}</b>, ' تقييم (', <span className="num">{w.top}</span>, ` بدرجة ${w.S}/${w.S}`,
              w.below ? ' · ' : '', w.below ? <span className="num">{w.below}</span> : null, w.below ? ' أقل' : '',
              ') · متوسطها ', <span className="num">{w.avg == null ? '—' : h.r1(w.avg)}</span>, ' · أثرها ', eff(w.eff)]
              : [`لا توجد تقييمات ${pf} في الأسبوع ${lbl}`]),
            ' ', <u>عرض التقييمات</u>,
          ]} />
        </summary>
        {w.n ? <RvTable list={w.list} /> : <p className="note">لم تُدخل تقييمات لهذه المنصة في هذا الأسبوع.</p>}
      </details>
    );
  }
  const more = c.added - c.logTop;
  return (
    <details className="rg-log">
      <summary>
        <Mix parts={[
          ...(c.added ? ['من سجل التقييمات: ', <b className="num">{c.added}</b>, ' تقييم (', <span className="num">{c.logTop}</span>, ` بدرجة ${c.S}/${c.S}`,
            more ? ' · ' : '', more ? <span className="num">{more}</span> : null, more ? ' أقل' : '',
            ') · متوسطها ', <span className="num">{h.r1(c.logAvg)}</span>, ' · أثرها ', eff(c.logEff)]
            : [`لا توجد تقييمات ${pf} في السجل منذ ${h.fDate(c.since || h.today())}`]),
          ' ', <u>عرض التقييمات</u>,
        ]} />
      </summary>
      <GoalLogList c={c} pf={pf} hid={hid} />
    </details>
  );
}

// the reviews behind a goal row; when none match, what is in the log for this hotel, so the reason (date or platform name) is visible
function GoalLogList({ c, pf, hid }: { c: Any; pf: string; hid: string }) {
  const h = hqi() as Any;
  if (c.nwList.length) return <RvTable list={c.nwList} />;
  const all: Review[] = (h.RAW.reviews || []).filter((r: Review) => r.hotel === hid);
  const same = all.filter((r) => r.platform === pf);
  const since = c.since || h.today();
  if (!all.length) return <p className="note">لا توجد أي تقييمات مسجلة لهذا الفندق في سجل التقييمات.</p>;
  if (same.length) return <>
    <p className="note"><Mix parts={['توجد ', <span className="num">{same.length}</span>,
      ` تقييمات ${pf} لكن تاريخها قبل بداية الهدف (${h.fDate(since)})` + (same.some((r) => !(Number((r as Any).score) > 0 || Number(r.stars) > 0)) ? ' أو بدون درجة' : '')
      + '. عدّلي «بداية الهدف» في نموذج الهدف لتاريخ أقدم لتُحسب.']} /></p>
    <RvTable list={same} n={10} />
  </>;
  return <p className="note">{`لا توجد أي تقييمات ${pf} مسجلة لهذا الفندق في سجل التقييمات.`}</p>;
}

function Goals() {
  const h = hqi() as Any;
  const G = h.ratingGoals();
  const hs = h.hotels().filter((x: Any) => !h.F.r.hotel || x.id === h.F.r.hotel);
  const edit = h.can('checklists');
  const blocks = hs.map((ht: Any) => {
    const rows = h.PLATFORMS.map((pf: string) => { const g = G[ht.id]?.[pf]; const c = g && h.rgCalc(g, pf, ht.id); return c ? [pf, g, c] : null; }).filter(Boolean);
    if (!rows.length) return null;
    return (
      <Fragment key={ht.id}>
        <div className="rg-h"><b>{ht.name}</b></div>
        <div className="tbl-wrap">
          <table className="rg-t">
            <thead><tr><th>المنصة</th><th>الحالي</th><th>الهدف</th><th>المطلوب للوصول</th><th style={{ width: '22%' }}>التقدم</th></tr></thead>
            <tbody>
              {rows.map(([pf, , c]: [string, Any, Any]) => {
                const per = c.perWeek ? [' · ', <span className="num">{c.perWeek}</span>, ' أسبوعياً'] : [];
                const alt = c.need2 ? <small><Mix parts={['أو ', <span className="num">{c.need2}</span>, ` تقييم بمتوسط ${c.avgNew}`]} /></small> : null;
                const st: ReactNode = c.done ? <span className="pill ok"><Icon name="check" />تحقق الهدف</span>
                  : c.impossible ? <span className="pill bad">{`الهدف أعلى من أقصى درجة (${c.S})`}</span>
                    : !c.N ? <span className="note">أدخل عدد التقييمات الحالي</span>
                      : c.need0 ? <>
                        <Mix parts={['باقي ', <b className="num">{c.remaining}</b>, ' من ', <span className="num">{c.need0}</span>, ` تقييم بدرجة ${c.S}/${c.S}`, ...per]} />
                        <small><Mix parts={['أُدخل ', <span className="num">{c.gained}</span>, ` تقييم في السجل منذ ${h.fDate(c.since || h.today())}`,
                          c.platGain != null && c.platGain !== c.gained ? ' · زاد عددها في المنصة ' : '', c.platGain != null && c.platGain !== c.gained ? <span className="num">{c.platGain}</span> : null,
                          c.scoreSince ? ' · الباقي محسوب من آخر قراءة للدرجة' : '']} /></small>
                        {alt}
                      </> : <>
                        <Mix parts={[<b className="num">{c.need}</b>, ` تقييم بدرجة ${c.S}/${c.S}`, ...per]} />
                        {alt}
                      </>;
                return (
                  <tr key={pf}>
                    <td>
                      <button type="button" className="rg-pf" data-rgpf={pf} data-rgh={ht.id} title={`عرض تقييمات ${pf} فقط`}>{pf}</button>
                      <small className="note" style={{ display: 'block', maxWidth: 220, whiteSpace: 'normal' }}>{h.PF_RULE[pf] || ''}</small>
                    </td>
                    <td><b className="num">{h.r1(c.est)}</b><small className="num">{`من ${c.S} · ${c.tot} تقييم${c.tot > c.N ? ` (+${c.tot - c.N})` : ''}`}</small></td>
                    <td><b className="num">{c.T}</b></td>
                    <td>{st}</td>
                    <td>
                      <div className="rg-bar"><i style={{ width: `${c.pct}%` }} /></div>
                      <small className="num">{`${c.pct}% · بدأ من ${c.R}${c.lastSn ? ` · آخر قراءة ${h.fDate(c.lastSn)}` : ''}`}</small>
                      <GoalLog c={c} pf={pf} hid={ht.id} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Fragment>
    );
  }).filter(Boolean);
  return gloss(
    <>
      <h2>
        <Icon name="flag" />أهداف التقييم
        {edit ? <Act className="btn sm pri" act="rg-edit" icon="edit" label="تحديد الأهداف" style="margin-inline-start:auto" /> : null}
      </h2>
      {blocks.length ? blocks : <div className="empty">{'لم تُحدَّد أهداف بعد.' + (edit ? ' اضغط «تحديد الأهداف» وأدخل تقييم كل فندق الحالي على كل منصة والهدف والمدة.' : '')}</div>}
    </>,
  );
}

function Impact() {
  const h = hqi() as Any;
  const hs = h.hotels().filter((x: Any) => !h.F.r.hotel || x.id === h.F.r.hotel);
  const pfs = h.PLATFORMS.filter((p: string) => !h.F.r.pf || p === h.F.r.pf);
  const pc = (v: number) => (v > 0 ? 'ok-t' : v < 0 ? 'bad-t' : '');
  const sgn = (v: number) => `${v > 0 ? '+' : ''}${v}`;
  const blocks = hs.map((ht: Any) => {
    const rows = pfs.map((pf: string) => h.pfImpact(ht.id, pf)).filter(Boolean);
    if (!rows.length) return null;
    return (
      <Fragment key={ht.id}>
        <div className="rg-h"><b>{ht.name}</b></div>
        <div className="tbl-wrap">
          <table className="rg-t">
            <thead><tr><th>المنصة</th><th>التقييمات الجديدة (30 يوماً)</th><th>رصيد النقاط</th><th>تعويض تقييم سيئ</th><th>الوصول للهدف</th></tr></thead>
            <tbody>
              {rows.map((x: Any) => {
                const v1 = 1, vm = x.S === 10 ? 5 : 3, u1 = x.undo(v1), um = x.undo(vm);
                return (
                  <tr key={x.pf}>
                    <td><b>{x.pf}</b><small className="num">{`الحالي ${x.est} من ${x.S}${x.tot ? ` · ${x.tot} تقييم` : ''}`}</small></td>
                    <td>
                      <Mix parts={[<b className="num">{x.w30.count}</b>, ' تقييم · ', <span className="num">{x.rate}</span>, ' يومياً']} />
                      {x.avg30 != null
                        ? <small><Mix parts={['متوسط درجتها ', <b className={`num ${x.avg30 >= x.est ? 'ok-t' : 'bad-t'}`}>{x.avg30}</b>, ` (من ${x.w30.list.length} درجة معروفة)`]} /></small>
                        : <small>أضيفي التقييمات في سجل التقييمات ليُحسب متوسطها</small>}
                    </td>
                    <td>
                      {x.w30.list.length ? <>
                        <bdi dir="ltr" className={`num ${pc(x.bal7)}`}>{sgn(x.bal7)}</bdi>{' هذا الأسبوع'}
                        <small className={pc(x.bal30)}><bdi dir="ltr" className="num">{sgn(x.bal30)}</bdi>{' خلال 30 يوماً'}</small>
                      </> : '—'}
                    </td>
                    <td>
                      {u1.top ? <>
                        <Mix parts={['تقييم ', <b className="num">{`${v1}/${x.S}`}</b>, ' يحتاج ', <b className="num">{u1.top}</b>, ` تقييم ${x.S}/${x.S}`,
                          u1.typ ? ' أو ' : '', u1.typ ? <span className="num">{u1.typ}</span> : null, u1.typ ? ` بدرجة ${h.PF_TYPICAL(x.pf)}` : '']} />
                        <small><Mix parts={[`تقييم ${vm}/${x.S} يحتاج `, <span className="num">{um.top}</span>, ` تقييم ${x.S}/${x.S}`]} /></small>
                      </> : '—'}
                    </td>
                    <td>{x.T != null ? <><small>{`الهدف ${x.T}`}</small>{h.pfEtaTxt(x, h.fmtDays)}</> : <small className="note">حدّدي هدفاً لهذه المنصة</small>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Fragment>
    );
  }).filter(Boolean);
  return gloss(
    <>
      <h2><Icon name="chart" />أثر التقييمات<span className="meta">من القراءات اليومية</span></h2>
      {blocks.length ? <>
        {blocks}
        <p className="note" style={{ margin: '8px 0 0' }}>رصيد النقاط: كل تقييم يضيف أو يخصم بقدر بُعده عن الدرجة الحالية (في Booking عند 7.2: تقييم 10 = +2.8، وتقييم 1 = −6.2). الموجب يعني أن التقييم يرتفع. في Booking وTripadvisor تأخذ التقييمات الأحدث وزناً أكبر، فالأرقام تقديرية؛ Google متوسط عادي فحسابها دقيق.</p>
      </> : <div className="empty">أدخلي المؤشرات اليومية للمنصات (التقييم العام وعدد التقييمات) وأضيفي التقييمات في سجل التقييمات ليظهر أثرها هنا.</div>}
    </>,
  );
}

/* ---------- تحليل المشاعر ---------- */
export function Sentiment() {
  const h = hqi() as Any;
  const f = h.F.r;
  const base: Review[] = h.S.reviews.filter((r: Review) => !f.hotel || r.hotel === f.hotel);
  const stat = (l: Review[]) => {
    const c: Record<string, number> = { pos: 0, neu: 0, neg: 0 };
    l.forEach((r) => { c[h.sentOf(r)]++; });
    return { n: l.length, pos: c.pos, neu: c.neu, neg: c.neg, idx: l.length ? Math.round((c.pos - c.neg) / l.length * 100) : null };
  };
  const td = h.today(), dd = (r: Review) => h.dayDiff(td, r.date || '');
  const cm = stat(base.filter((r) => r.date && dd(r) >= 0 && dd(r) < 30));
  const pv = stat(base.filter((r) => r.date && dd(r) >= 30 && dd(r) < 60));
  const last90 = base.filter((r) => h.dayDiff(h.today(), r.date) <= 90);
  const tp: Record<string, Record<string, number>> = {};
  last90.forEach((r) => h.topicsOf(r).forEach((t: string) => { tp[t] = tp[t] || { pos: 0, neg: 0, neu: 0 }; tp[t][h.sentOf(r)]++; }));
  const neg = Object.entries(tp).filter(([, v]) => v.neg).sort((a, b) => b[1].neg - a[1].neg).slice(0, 5);
  const pos = Object.entries(tp).filter(([, v]) => v.pos).sort((a, b) => b[1].pos - a[1].pos).slice(0, 5);
  const bar = (v: number, n: number, cls: string) => <span className={`sbar ${cls}`} style={{ width: `${n ? Math.max(4, Math.round(v / n * 100)) : 0}%` }} />;
  const d = cm.idx != null && pv.idx != null ? cm.idx - pv.idx : null;
  return gloss(
    <>
      <h2><Icon name="chart" />تحليل المشاعر<span className="meta">{f.hotel ? h.hName(f.hotel) : 'كل الفنادق'}</span></h2>
      <div className="sent-grid">
        <div className="sent-idx">
          <b className={`num ${cm.idx == null ? '' : cm.idx >= 50 ? 'ok' : cm.idx >= 0 ? 'warn' : 'bad'}`}>{cm.idx == null ? '—' : (cm.idx > 0 ? '+' : '') + cm.idx}</b>
          <span>مؤشر المشاعر آخر 30 يوماً <span className="num">{`(${cm.n} تقييم)`}</span></span>
          <small className="note">{d == null ? 'لا توجد مقارنة بالثلاثين يوماً السابقة' : `${d >= 0 ? '▲' : '▼'} ${Math.abs(d)} نقطة عن الثلاثين يوماً السابقة`}</small>
        </div>
        <div className="sent-bars">
          <div><span>إيجابي</span>{bar(cm.pos, cm.n, 'p')}<b className="num">{cm.pos}</b></div>
          <div><span>محايد</span>{bar(cm.neu, cm.n, 'u')}<b className="num">{cm.neu}</b></div>
          <div><span>سلبي</span>{bar(cm.neg, cm.n, 'n')}<b className="num">{cm.neg}</b></div>
        </div>
      </div>
      <div className="grid2" style={{ marginTop: 12 }}>
        <div>
          <h4 className="sent-h bad">أكثر ما يزعج النزلاء (آخر 90 يوماً)</h4>
          {neg.length ? neg.map(([t, v]) => <div className="sent-row" key={t}><span>{t}</span><span className="pill bad num">{`${v.neg} سلبي`}</span></div>) : <p className="note">لا توجد مواضيع سلبية متكررة.</p>}
        </div>
        <div>
          <h4 className="sent-h ok">أكثر ما يمدحه النزلاء</h4>
          {pos.length ? pos.map(([t, v]) => <div className="sent-row" key={t}><span>{t}</span><span className="pill ok num">{`${v.pos} إيجابي`}</span></div>) : <p className="note">لا توجد بيانات كافية.</p>}
        </div>
      </div>
      <p className="note" style={{ margin: '10px 0 0' }}>المؤشر = (الإيجابي − السلبي) ÷ الكل × 100. الإيجابي 4–5 نجوم، المحايد 3، السلبي 1–2. المواضيع تُستخرج تلقائياً من نص التقييم.</p>
    </>,
  );
}

/* ---------- تقدير الموظفين: staff named in good reviews ---------- */
export function Kudos() {
  const h = hqi() as Any;
  const names: string[] = h.staffNames();
  const since = h.ymd(h.addDays(h.NOW, -90));
  const found: Record<string, Review[]> = {};
  h.S.reviews.filter((r: Review) => !h.isNeg(r) && (r.date || '') >= since && r.note).forEach((r: Review) => {
    const t = r.note || '';
    names.forEach((n) => {
      const first = n.split(/\s+/)[0];
      const hit = t.includes(n) || (first.length >= 3 && new RegExp('(^|[\\s،,.!؟(])' + first.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[\\s،,.!؟)])').test(t));
      if (hit) (found[n] = found[n] || []).push(r);
    });
  });
  const top = Object.entries(found).sort((a, b) => b[1].length - a[1].length).slice(0, 6);
  return gloss(
    <>
      <h2><Icon name="flag" />تقدير الموظفين<span className="meta">آخر 90 يوماً</span></h2>
      {top.length ? top.map(([n, rs]) => (
        <div className="arow" style={{ cursor: 'default' }} key={n}>
          <span><b>{n}</b><Mix parts={[' · ', <span className="num">{rs.length}</span>, ` ${rs.length === 1 ? 'إشادة' : 'إشادات'}`]} /></span>
          <small>{`«${(rs[0].note || '').slice(0, 110)}» — ${rs[0].platform || ''} · ${h.hName(rs[0].hotel)}`}</small>
        </div>
      )) : <p className="note" style={{ margin: 0 }}>لم تُذكر أسماء موظفين في التقييمات الإيجابية بعد. أضيفي أسماء موظفي الخدمة في «الحساب ← القوائم والأهداف» ليرصدها الموقع تلقائياً.</p>}
    </>,
  );
}
