import { Fragment, type CSSProperties, type ReactNode } from 'react';
import { CcBody, Ed, GrBody, H, OpsBody, PaperFoot, PaperHead, PfPeriodTable, PfStats, html, type Any } from './parts';
import { wklPaginate } from './weekly';

/**
 * Monthly reports: the KPI report by hotel (legacy monthlyHtml / monthlyHtml0) and the management report shown in
 * «التقارير» (legacy mrPapers / mrPapers0): cover, scorecard, executive summary, complaints and satisfaction,
 * guest voice, hotels compared, weekly breakdown, platforms, negative reviews, departments, training, operations.
 */

/* ---------- KPI report by hotel ---------- */
export function MonthlyKpi({ d }: { d: Any }) {
  const h = H();
  const stTxt = (e: Any) => (e.st === 'ok' ? '✓ محقق' : e.st === 'bad' ? '✗ غير محقق' : e.cur == null ? '' : 'بلا مقارنة');
  const stCls = (e: Any) => (e.st === 'ok' ? 'ok' : e.st === 'bad' ? 'bad' : 'mut');
  const cell = (k: Any, e: Any, key: string | number) => (e.cur == null && e.st !== 'ok' && e.st !== 'bad'
    ? <td className="n mut" key={key}>—</td>
    : <td className={`n ${e.st === 'ok' ? 'okc' : e.st === 'bad' ? 'badc' : ''}`} key={key}><b className="num">{h.fmtV(k, e.cur)}</b>{stTxt(e) ? <><br /><span className={stCls(e)}>{stTxt(e)}</span></> : null}</td>);
  // hotels with nothing recorded this month and indicators with no number anywhere are left out of the table (named under it)
  const val = (c: Any) => (c != null && typeof c === 'object' ? c.v : c);
  const has = (p: Any) => p.nC || p.nR || p.nA || p.kp.some((x: Any) => x.e.cur != null && val(x.e.cur) !== 0);
  const per = d.per.filter(has), idle = d.per.filter((p: Any) => !has(p)), n = per.length + 1;
  const rows = h.KPIS.map((_: Any, i: number) => i).filter((i: number) => d.group[i].e.cur != null || per.some((p: Any) => p.kp[i].e.cur != null));
  const emptyK = h.KPIS.filter((_: Any, i: number) => !rows.includes(i));
  const okN = d.per.reduce((s: number, p: Any) => s + p.kp.filter((x: Any) => x.e.st === 'ok').length, 0);
  const totN = d.per.reduce((s: number, p: Any) => s + p.kp.filter((x: Any) => x.e.st !== 'neu').length, 0);
  const prevM = h.shiftMonth(d.m, -1);
  const judged = per.filter((p: Any) => p.kp.some((x: Any) => x.e.st !== 'neu'));
  return (
    <>
      <div className="paper">
        <PaperHead title={`التقرير الشهري · ${h.monthName(d.m)}`} sub={h.kpiOn(prevM) ? `مؤشرات الأداء للفنادق مقارنة بشهر ${h.monthName(prevM)}` : 'مؤشرات الأداء للفنادق · أول شهر في الاحتساب'} />
        <h2>الملخص</h2>
        <p><Ed k={'m-sum-' + d.m} text={`تحقق ${okN} من ${totN} هدفاً على مستوى الفنادق هذا الشهر. ` + per.map((p: Any) => `${p.h.name}: ${p.kp.filter((x: Any) => x.e.st === 'ok').length} من ${p.kp.filter((x: Any) => x.e.st !== 'neu').length}`).join('، ') + '.'} /></p>
        {judged.length ? (
          <div className="k-evd-r">
            {judged.map((p: Any) => (
              <p key={p.h.id}>
                <b>{`${p.h.name}:`}</b>{' '}
                {p.kp.filter((x: Any) => x.e.st !== 'neu').map((x: Any, i: number) => (
                  <Fragment key={i}>{i ? ' · ' : null}<span className={x.e.st === 'ok' ? 'ok' : 'bad'}>{`${x.e.st === 'ok' ? '✓' : '✗'} ${x.k.title} `}<span className="num">{h.fmtV(x.k, x.e.cur)}</span></span></Fragment>
                ))}
              </p>
            ))}
            <p className="mut" style={{ fontSize: 11 }}>تُحسب الأهداف فقط للمؤشرات التي فيها بيانات في الشهر.</p>
          </div>
        ) : null}
        <h2>بطاقة الأداء</h2>
        <table className={`kc-t ${per.length > 3 ? 'many' : ''}`}>
          <colgroup><col style={{ width: `${per.length > 3 ? 22 : 26}%` }} /><col style={{ width: '10%' }} /></colgroup>
          <thead><tr><th>المؤشر</th><th className="n">الهدف</th><th className="n">المجموعة</th>{per.map((p: Any) => <th className="n" key={p.h.id}>{p.h.name}</th>)}</tr></thead>
          <tbody>
            {rows.map((i: number) => { const k = h.KPIS[i]; return <tr key={k.id}><td>{k.title}</td><td className="n">{k.tgtTxt}</td>{cell(k, d.group[i].e, 'g')}{per.map((p: Any) => cell(k, p.kp[i].e, p.h.id))}</tr>; })}
          </tbody>
        </table>
        <p className="mut" style={{ marginTop: 10, fontSize: 12 }}>
          {'النسب تُحسب تلقائياً من سجلات التطبيق. الشكاوى المتكررة والتقييمات تُقارن بالشهر السابق بالمكافئ الشهري للهدف السنوي، و«بلا مقارنة» تعني أنه لا توجد بيانات للشهر السابق.'
            + (emptyK.length ? ` مؤشرات بلا بيانات هذا الشهر: ${emptyK.map((k: Any) => k.title).join('، ')}.` : '')
            + (idle.length ? ` فنادق لم تُسجَّل لها بيانات هذا الشهر: ${idle.map((p: Any) => p.h.name).join('، ')}.` : '')}
        </p>
        <PaperFoot i={1} n={n} />
      </div>
      {per.map((p: Any, pi: number) => (
        <div className="paper" key={p.h.id}>
          <PaperHead title={p.h.name} sub={`التقرير الشهري · ${h.monthName(d.m)}`} />
          <h2>المؤشرات</h2>
          <table>
            <thead><tr><th>المؤشر</th><th className="n">الهدف</th><th className="n">{h.monthName(d.m)}</th><th className="n">{h.monthName(prevM)}</th><th className="n">التغير</th><th className="n">الحالة</th></tr></thead>
            <tbody>
              {p.kp.filter(({ e }: Any) => e.cur != null).map(({ k, e }: Any) => (
                <tr key={k.id}>
                  <td>{k.title}</td><td className="n">{k.tgtTxt}</td><td className="n"><b className="num">{h.fmtV(k, e.cur)}</b></td><td className="n mut">{h.fmtV(k, e.prev)}</td>
                  <td className="n">{h.deltaTxt(k, e)}</td>
                  <td className={`n ${e.st === 'ok' ? 'okc' : e.st === 'bad' ? 'badc' : ''}`}><span className={stCls(e)}>{stTxt(e) || '—'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          <h2>أرقام الشهر</h2>
          <div className="pstats">
            <div><b className="num">{p.nC}</b>شكوى</div><div><b className="num">{p.nR}</b>تقييم</div><div><b className="num">{p.nA}</b>جولة وتدقيق مكتمل</div>
            <div><b className="num">{p.nT}</b>{`جلسة تدريب · ${p.att} متدرب`}</div>
          </div>
          <div className="pstats"><PfStats R={p.R} /></div>
          {p.cats.length ? <>
            <h3>أكثر تصنيفات الشكاوى</h3>
            <p>{p.cats.map(([c, nn]: [string, number], i: number) => <Fragment key={c}>{i ? ' · ' : null}{`${c} (`}<span className="num">{nn}</span>)</Fragment>)}</p>
          </> : null}
          <h2>التوصيات</h2>
          <div className="rec"><ol>{p.recs.map((r: string, i: number) => <li key={i}><span className="ln">{`${i + 1}.`}</span><Ed k={`m-r${i}-${p.h.id}-${d.m}`} text={r} /></li>)}</ol></div>
          <PaperFoot i={pi + 2} n={n} />
        </div>
      ))}
    </>
  );
}

export const monthlyHtml0 = (d: Any) => html(<MonthlyKpi d={d} />);
export function monthlyHtml(d: Any): string {
  const h = H();
  const mE = h.ymd(h.addDays(h.parseD(h.shiftMonth(d.m, 1) + '-01'), -1));
  return monthlyHtml0(d) + html(
    <div className="paper">
      <PaperHead title="تقييم المواقع خلال الشهر" sub={h.monthName(d.m)} />
      <p className="note">قراءة كل منصة على مقياسها (Booking وAgoda من 10، وGoogle وTripadvisor من 5) من «المؤشرات اليومية للمنصات».</p>
      <PfPeriodTable from={d.m + '-01'} to={mE} label="الشهر" />
    </div>,
  );
}

/* ---------- the monthly management report ---------- */
const C = { ok: '#1E8150', bad: '#B53A31', warn: '#B8650F', mut: '#6B7686', red: '#C62828', green: '#2E7D32' };
const fmt = (v: Any, u = '') => (v == null ? '—' : `${v}${u}`);
const Delta = ({ x }: { x: Any }) => {
  if (x.v == null || x.p == null || x.v === x.p) return <span className="mr-d">بدون تغيير</span>;
  const up = x.v > x.p, good = (up ? 1 : -1) * x.good > 0, diff = Math.round(Math.abs(x.v - x.p) * 100) / 100;
  return <span className={`mr-d ${good ? 'ok' : 'bad'}`}>{`${up ? '▲' : '▼'} ${diff}${x.unit === '%' ? ' نقطة' : ''} عن الشهر السابق`}</span>;
};
const Head = ({ t, pill }: { t: string; pill?: string }) => <div className="wkl-head"><h2>{t}</h2>{pill ? <span className="wkl-pill">{pill}</span> : null}</div>;
const Tbl = ({ mini, cls = '', head, children }: { mini?: boolean; cls?: string; head: ReactNode; children: ReactNode }) => (
  <table className={`wkl-tbl mr-tbl${mini ? ' mr-mini' : ''}${cls ? ' ' + cls : ''}`}><thead><tr>{head}</tr></thead><tbody>{children}</tbody></table>
);
/** a coloured bar split by share, with the percentage written on parts of 8% or more */
const Stack = ({ parts, total }: { parts: [string, number, string][]; total: number }) => (
  <div className="mr-stack">
    {parts.filter((x) => x[1]).map(([k, n, c]) => <i key={k} style={{ width: `${n / total * 100}%`, background: c }}>{n / total >= 0.08 ? Math.round(n / total * 100) + '%' : ''}</i>)}
  </div>
);
const Legend = ({ parts, total }: { parts: [string, number, string][]; total?: number }) => (
  <div className="mr-legend">
    {parts.map(([k, n, c]) => <span key={k}><i style={{ background: c }} />{`${k} `}<b className="num">{n}</b>{total ? <>{' '}<small className="num">{`(${Math.round(n / total * 100)}%)`}</small></> : null}</span>)}
  </div>
);
const Tile = ({ t, v, sub, delta, alert, cls = '', vStyle }: { t: string; v: ReactNode; sub?: ReactNode; delta?: Any; alert?: boolean; cls?: string; vStyle?: CSSProperties }) => (
  <div className={`mr-tile${cls ? ' ' + cls : ''}${alert ? ' alert' : ''}`}><span>{t}</span><b className="num" style={vStyle}>{v}</b>{sub ? <small>{sub}</small> : null}{delta ? <Delta x={delta} /> : null}</div>
);

export function mrPapers0(m: string): string {
  const h = H();
  const d = h.mrData(m), mn = h.monthName(m);
  const pages: ReactNode[] = [];
  const page = (body: ReactNode, cls = '') => {
    const pg = pages.length + 1;
    pages.push(
      <div className={`paper wkl ${cls}`} key={pg}>
        {body}
        <div className="wkl-foot"><span className="wkl-pg num">{pg}</span><span className="mr-ft">{`${h.appName()} · ${h.brandName()} · ${mn}`}</span></div>
      </div>,
    );
  };
  const multi = d.hs.length > 1;
  const today = h.today();

  page(<>
    <img className="wkl-logo" src={h.repLogo()} alt="" />
    <div className="wkl-cover">
      <div className="wkl-bldg" dangerouslySetInnerHTML={{ __html: h.BLDG_SVG }} />
      <h1>التقرير الشهري للجودة</h1><p className="mr-month">{mn}</p><i className="wkl-line" />
      <p className="wkl-by">{`أعدّه: ${h.ME.name || ''}${h.signTitle() ? ' · ' + h.signTitle() : ''}`}</p><p className="wkl-by">{h.fDateY(today)}</p>
    </div>
  </>, 'cover');

  // the monthly performance card (every indicator × hotel, met or missed) right after the cover
  { const ids = [...(multi ? [null] : []), ...d.hs.map((x: Any) => x.id)];
    const col = (st: string) => (st === 'ok' ? C.ok : st === 'bad' ? C.bad : C.mut);
    page(<>
      <Head t="بطاقة الأداء الشهرية" pill={mn} />
      <Tbl mini head={<><th>المؤشر · الهدف</th>{multi ? <th>المجموعة</th> : null}{d.hs.map((x: Any) => <th key={x.id}>{x.name}</th>)}</>}>
        {h.KPIS.map((k: Any) => (
          <tr key={k.id}>
            <td className="tx"><b>{k.title}</b><br /><small>{k.tgtTxt}</small></td>
            {ids.map((id, i) => { const e = h.evalKpi(k, id, m); return (
              <td className="num" key={i}>
                <b style={{ color: col(e.st) }}>{h.fmtV(k, e.cur)}</b>
                {e.st === 'ok' ? <><br /><small style={{ color: C.ok }}>✓ محقق</small></> : e.st === 'bad' ? <><br /><small style={{ color: C.bad }}>✗ غير محقق</small></> : null}
              </td>
            ); })}
          </tr>
        ))}
      </Tbl>
    </>); }

  page(<>
    <Head t="الملخص التنفيذي" pill={mn} />
    <div className="mr-tiles">
      {d.tiles.map((x: Any, i: number) => {
        const unitText = x.unit && x.unit !== '%';
        return <div className="mr-tile" key={i}><span>{x.t}</span><b className="num">{fmt(x.v, unitText ? '' : x.unit || '')}</b>{unitText ? <small>{x.unit.trim()}</small> : null}<Delta x={x} /></div>;
      })}
    </div>
    <h3 className="wkl-h3">أبرز التوصيات</h3>
    <ol className="mr-recs">{d.recs.slice(0, 5).map((r: string, i: number) => <li key={i}>{r}</li>)}</ol>
  </>);

  { const c = d.cs, p = d.csp, tot = d.satDist.reduce((a: number, x: Any) => a + x[1], 0);
    const T = [
      { t: 'إجمالي البلاغات', v: c.n, p: p.n, good: -1, sub: `مغلقة ${c.cl} من ${c.n}` },
      { t: 'نسبة المعالجة', v: c.pct, p: p.pct, unit: '%', good: 1, sub: `${c.cl} بلاغاً تمت معالجته` },
      { t: 'متوسط رضا الضيف', v: c.score, p: p.score, good: 1, sub: c.scN ? `من 5 · على ${c.scN} بلاغاً` : 'لم تُسجَّل درجات' },
      { t: 'الضيوف الراضون', v: c.satPct, p: p.satPct, unit: '%', good: 1, sub: `${c.sat} من ${c.n} ضيفاً` },
      { t: 'حالات مفتوحة', v: c.open, p: p.open, good: -1, sub: c.open ? 'تحتاج متابعة' : 'لا يوجد', alert: c.open > 0 },
    ];
    const SC: Record<string, string> = { 'راضٍ': '#2E7D32', 'محايد': '#C9A227', 'غير راضٍ': '#C62828', 'غير مسجل': '#CFC6B8' };
    const sat: [string, number, string][] = d.satDist.map(([k, n]: [string, number]) => [k, n, SC[k]]);
    page(<>
      <Head t="شكاوى النزلاء ورضاهم" pill={mn} />
      <div className="mr-tiles mr-five">{T.map((x, i) => <Tile key={i} t={x.t} v={fmt(x.v, x.unit || '')} sub={x.sub} delta={x} alert={x.alert} />)}</div>
      <h3 className="wkl-h3">رضا الضيوف بعد معالجة البلاغات</h3>
      {tot ? <><Stack parts={sat} total={tot} /><Legend parts={sat} total={tot} /></> : <p className="note">لا توجد بلاغات هذا الشهر.</p>}
      <div className="mr-cols">
        {d.catsPct.length ? <div><h3 className="wkl-h3">أكثر البلاغات</h3>
          <Tbl mini head={<><th>نوع البلاغ</th><th>العدد</th><th>النسبة</th></>}>
            {d.catsPct.map(([t, n, q]: Any) => <tr key={t}><td className="tx"><b>{t}</b></td><td className="num">{n}</td><td className="num">{`${q}%`}</td></tr>)}
          </Tbl></div> : null}
        {d.deptsC.length ? <div><h3 className="wkl-h3">حسب القسم المسؤول</h3>
          <Tbl mini head={<><th>القسم</th><th>البلاغات</th><th>نسبة المعالجة</th><th>الضيوف الراضون</th></>}>
            {d.deptsC.map(([t, n, q, r]: Any) => <tr key={t}><td className="tx"><b>{t}</b></td><td className="num">{n}</td><td className="num">{fmt(q, '%')}</td><td className="num">{fmt(r, '%')}</td></tr>)}
          </Tbl></div> : null}
      </div>
    </>); }

  if (d.gv.n) { const g = d.gv, p = d.gvp;
    const T = [
      { t: 'استبيانات مكتملة', v: g.n, p: p.n, good: 1, sub: 'استبيان ما بعد الإقامة' },
      { t: 'مؤشر التوصية NPS', v: g.nps, p: p.nps, good: 1, sub: g.nps == null ? '' : g.nps >= 50 ? 'ممتاز' : g.nps >= 0 ? 'جيد' : 'يحتاج تدخّلاً' },
      { t: 'الرضا العام', v: g.overall, p: p.overall, good: 1, sub: 'من 5' },
      { t: 'المروّجون', v: g.proPct, p: p.proPct, unit: '%', good: 1, sub: `${g.pro} من ${g.n} نزيلاً` },
      { t: 'تعليقات النزلاء', v: g.com, p: p.com, good: 1, sub: g.com ? `منها ${g.comNeg} من منتقدين` : 'لا يوجد' },
    ];
    const tn = g.pro + g.pas + g.det;
    const NC: [string, number, string][] = [['مروّجون (9–10)', g.pro, '#2E7D32'], ['محايدون (7–8)', g.pas, '#C9A227'], ['منتقدون (0–6)', g.det, '#C62828']];
    page(<>
      <Head t="صوت النزيل" pill={mn} />
      <div className="mr-tiles mr-five">{T.map((x, i) => <Tile key={i} t={x.t} v={`${x.t === 'مؤشر التوصية NPS' && x.v > 0 ? '+' : ''}${fmt(x.v, x.unit || '')}`} sub={x.sub} delta={x} />)}</div>
      {tn ? <><h3 className="wkl-h3">توزيع النزلاء حسب احتمال التوصية بالفندق</h3><Stack parts={NC} total={tn} /><Legend parts={NC} /></> : null}
      <div className="mr-cols">
        {g.n ? <div><h3 className="wkl-h3">تقييم النزلاء لكل جانب (من 5)</h3>
          <Tbl mini head={<><th>الجانب</th><th>هذا الشهر</th><th>الشهر السابق</th></>}>
            {d.gvDims.map(([t, v, q]: Any) => (
              <tr key={t}><td className="tx"><b>{t}</b></td><td className="num"><b>{fmt(v)}</b>{v != null && q != null && v !== q ? <>{' '}<span className={`mr-d ${v > q ? 'ok' : 'bad'}`}>{v > q ? '▲' : '▼'}</span></> : null}</td><td className="num">{fmt(q)}</td></tr>
            ))}
          </Tbl></div> : null}
        {d.gvQuotes.length ? <div><h3 className="wkl-h3">من تعليقات النزلاء</h3>
          {d.gvQuotes.map((q: Any, i: number) => (
            <blockquote className={`mr-q${q.nps <= 6 ? ' neg' : ''}`} key={i}>
              {`«${q.comment.trim().slice(0, 160)}»`}
              <small>{`${h.hName(q.hotel)}${q.room ? ' · غرفة ' + q.room : ''} · ${q.nps <= 6 ? 'منتقد' : 'مروّج'} (${q.nps}/10)`}</small>
            </blockquote>
          ))}</div> : null}
      </div>
    </>); }

  if (multi) page(<>
    <Head t="مقارنة الفنادق" pill={mn} />
    <Tbl head={<><th>الفندق</th><th>الشكاوى</th><th>نسبة الإغلاق</th>{h.PLATFORMS.map((p: string) => <th key={p}>{`${p} (من ${h.defScale(p)})`}</th>)}<th>الامتثال في الجولات</th><th>الإجراءات التصحيحية</th><th>إغلاقها</th><th>ملاحظات الجولات</th><th>إغلاقها</th></>}>
      {d.byHotel.map((x: Any) => (
        <tr key={x.h.id}>
          <td className="tx"><b>{x.h.name}</b></td><td className="num">{x.nC}</td><td className="num">{fmt(x.cl, '%')}</td>
          {x.sa.map((y: Any, i: number) => <td className="num" key={i}>{fmt(y.avg)}</td>)}
          <td className="num">{fmt(x.aud, '%')}</td><td className="num">{x.nA}</td><td className="num">{fmt(x.aCl, '%')}</td><td className="num">{x.nW}</td><td className="num">{fmt(x.wCl, '%')}</td>
        </tr>
      ))}
    </Tbl>
  </>);

  if (multi) {
    // guest voice by hotel: surveys, satisfaction, NPS and each aspect
    const SVm = (h.S.surveys || []).filter((x: Any) => h.inM(x.at, m)), SVp = (h.S.surveys || []).filter((x: Any) => h.inM(x.at, h.shiftMonth(m, -1)));
    const asp: [string, string][] = [['clean', 'النظافة'], ['staff', 'الموظفون'], ['food', 'الطعام'], ['value', 'القيمة مقابل السعر']];
    const av = (l: Any[], k: string) => { const v = l.map((x) => Number(x[k])).filter((x) => x > 0); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10 : null; };
    const gv = d.hs.map((ht: Any) => {
      const l = SVm.filter((x: Any) => x.hotel === ht.id), lp = SVp.filter((x: Any) => x.hotel === ht.id);
      const ok = l.filter((x: Any) => (Number(x.overall) > 0 ? Number(x.overall) >= 4 : Number(x.nps) >= 7)).length;
      return { h: ht, n: l.length, sat: l.length ? Math.round(ok / l.length * 100) : null, nps: h.npsOf(l), npsP: h.npsOf(lp), a: asp.map(([k]) => av(l, k)) };
    });
    if (gv.some((x: Any) => x.n)) page(<>
      <Head t="صوت النزيل حسب الفندق" pill={mn} />
      <Tbl head={<><th>الفندق</th><th>الاستبيانات</th><th>الرضا العام</th><th>NPS</th><th>الشهر السابق</th>{asp.map(([, t]) => <th key={t}>{`${t} (من 5)`}</th>)}</>}>
        {gv.map((x: Any) => { const lo = Math.min(...x.a.filter((v: Any) => v != null)); return (
          <tr key={x.h.id}>
            <td className="tx"><b>{x.h.name}</b></td><td className="num">{x.n}</td><td className="num">{fmt(x.sat, '%')}</td><td className="num"><b>{fmt(x.nps)}</b></td><td className="num">{fmt(x.npsP)}</td>
            {x.a.map((v: Any, i: number) => <td className="num" key={i} style={v != null && v === lo ? { color: C.bad, fontWeight: 700 } : undefined}>{fmt(v)}</td>)}
          </tr>
        ); })}
      </Tbl>
      <p className="mr-qr">الأحمر = أضعف جانب في الفندق. NPS = نسبة المروّجين (9–10) ناقص نسبة المنتقدين (0–6).</p>
    </>);
    // department performance by hotel: closure rate and what is late now, department by department
    const capaD = (c: Any) => (c.createdAt || c.date || '').slice(0, 10);
    const Cm = h.S.complaints.filter((c: Any) => h.inM(c.datetime, m)), Am = h.S.capa.filter((c: Any) => h.inM(capaD(c), m));
    const cell = (dep: string, hid: string) => {
      const l = [...Cm.filter((c: Any) => c.dept === dep && c.hotel === hid), ...Am.filter((c: Any) => c.dept === dep && c.hotel === hid)], cl = l.filter((c: Any) => c.status === 'مغلقة').length;
      const late = h.S.capa.filter((c: Any) => c.dept === dep && c.hotel === hid && c.status !== 'مغلقة' && c.due && c.due < today).length;
      if (!l.length && !late) return <td className="num" style={{ color: '#9AA3AE' }} key={hid}>—</td>;
      const pc = l.length ? Math.round(cl / l.length * 100) : null;
      return (
        <td className="num" key={hid}>
          <b style={{ color: pc == null ? C.mut : pc >= 90 ? C.ok : pc >= 70 ? C.warn : C.bad }}>{fmt(pc, '%')}</b><br />
          <small>{`${l.length} بلاغ`}{late ? <>{' · '}<span style={{ color: C.bad }}>{`${late} متأخر`}</span></> : null}</small>
        </td>
      );
    };
    const deps: string[] = d.depts.map((x: Any) => x.d);
    if (deps.length) page(<>
      <Head t="أداء الأقسام حسب الفندق" pill={mn} />
      <Tbl mini head={<><th>القسم</th>{d.hs.map((x: Any) => <th key={x.id}>{x.name}</th>)}</>}>
        {deps.map((dep) => <tr key={dep}><td className="tx"><b>{dep}</b></td>{d.hs.map((x: Any) => cell(dep, x.id))}</tr>)}
      </Tbl>
      <p className="mr-qr">في كل خانة: نسبة إغلاق الشكاوى والإجراءات التصحيحية للقسم في الفندق خلال الشهر، وعددها، والمتأخر حالياً.</p>
    </>);
  }

  page(<>
    <Head t="الشكاوى أسبوعاً بأسبوع" pill={mn} />
    <Tbl head={<><th>الأسبوع</th><th>البلاغات</th><th>نسبة المعالجة</th><th>متوسط رضا الضيف</th><th>الضيوف الراضون</th><th>أكثر البلاغات</th></>}>
      {d.weeks.map((w: Any, i: number) => (
        <tr key={i}>
          <td className="tx"><b>{`الأسبوع ${i + 1}`}</b><br /><small>{`${h.cwDay(w.f)} – ${h.cwDay(w.t)}`}</small></td>
          <td className="num">{w.n}</td><td className="num">{fmt(w.cl, '%')}</td><td className="num">{fmt(w.score)}</td><td className="num">{fmt(w.sat, '%')}</td>
          <td className="tx">{w.top ? w.top[0] + ' (' + w.top[1] + ')' : '—'}</td>
        </tr>
      ))}
    </Tbl>
  </>);

  if (d.nR) page(<>
    <Head t="تقييمات المنصات" pill={mn} />
    <Tbl head={<><th>المنصة</th><th>عدد التقييمات</th><th>متوسط التقييم</th><th>الشهر السابق</th><th>تقييمات سلبية (نجمتان أو أقل)</th><th>التواصل مع السيئة</th></>}>
      {d.platforms.map((x: Any) => (
        <tr key={x.p}>
          <td className="tx"><b>{x.p}</b></td><td className="num">{x.n}</td>
          <td className="num">{fmt(x.avg)}{x.avg != null ? <>{' '}<small>{`من ${x.sc}`}</small></> : null}</td>
          <td className="num">{fmt(x.prev)}{x.avg != null && x.prev != null && x.avg !== x.prev ? <>{' '}<span className={`mr-d ${x.avg > x.prev ? 'ok' : 'bad'}`}>{x.avg > x.prev ? '▲' : '▼'}</span></> : null}</td>
          <td className="num">{x.neg ? <b style={{ color: C.red }}>{x.neg}</b> : '0'}</td><td className="num">{fmt(x.rep, '%')}</td>
        </tr>
      ))}
    </Tbl>
    <h3 className="wkl-h3">التقييمات أسبوعاً بأسبوع (كل منصة لحالها: العدد · المتوسط)</h3>
    <Tbl mini head={<><th>المنصة</th>{d.weeks.map((_: Any, i: number) => <th key={i}>{`الأسبوع ${i + 1}`}</th>)}</>}>
      {h.PLATFORMS.map((p: string, pi: number) => (
        <tr key={p}>
          <td className="tx"><b>{p}</b> <small>{`(من ${h.defScale(p)})`}</small></td>
          {d.weeks.map((w: Any, i: number) => { const x = w.pfs[pi]; return <td className="num" key={i}>{x.n ? <>{`${x.n} · `}<b>{x.avg ?? '—'}</b></> : <span className="mut">—</span>}</td>; })}
        </tr>
      ))}
      <tr><td className="tx"><b>الإجمالي</b></td>{d.weeks.map((w: Any, i: number) => <td className="num" key={i}><b>{w.nR}</b></td>)}</tr>
    </Tbl>
    <h3 className="wkl-h3">رضا الضيوف على المنصات</h3>
    <Stack parts={d.rvSat} total={d.nR} />
    <Legend parts={d.rvSat} total={d.nR} />
    {d.negThemes.length ? (
      <p className="mr-qr"><b>أكثر ما ذكره الضيوف في التقييمات السلبية:</b>{' '}
        {d.negThemes.map(([t, n]: [string, number], i: number) => <Fragment key={t}>{i ? ' · ' : null}{`${t} `}<span className="num">{`(${n})`}</span></Fragment>)}
      </p>
    ) : null}
    {d.rvQuotes.length ? <>
      <h3 className="wkl-h3">ماذا قال الضيوف</h3>
      <div className="mr-qgrid">
        {d.rvQuotes.map((q: Any, i: number) => (
          <blockquote className={`mr-q${Number(q.stars) <= 2 ? ' neg' : ''}`} key={i}>
            {`«${q.note.trim().slice(0, 150)}»`}
            <small><bdi>{q.platform}</bdi>{' · '}<bdi>{'★'.repeat(Number(q.stars))}</bdi>{' · '}<bdi>{h.fDateY(q.date)}</bdi>{Number(q.stars) <= 2 ? ' · ' + h.fuTxt(q) : null}</small>
          </blockquote>
        ))}
      </div>
    </> : null}
  </>);

  if (d.negF.n) { const n = d.negF, pc = (k: number) => h.pctOf(k, n.n);
    const T = [
      { t: 'تقييمات سلبية', b: n.n, sub: '3 نجوم أو أقل' },
      { t: 'بانتظار رد النزيل', b: n.waiting, sub: 'بعد التواصل' },
      { t: 'تم التواصل مع النزيل', b: pc(n.contacted) + '%', sub: `${n.contacted} من ${n.n}` },
      { t: 'غيّروا تقييمهم', b: n.changed + n.removed, sub: `${n.changed} رفع التقييم${n.removed ? ` · ${n.removed} حذف التقييم` : ''}`, ok: 1 },
      { t: 'لم يتم التواصل', b: n.none, sub: n.none ? 'تحتاج متابعة' : 'لا يوجد', alert: n.none > 0 },
    ];
    const rows = n.list.slice(0, 9), more = n.list.length - rows.length;
    page(<>
      <Head t="التقييمات السلبية ومتابعتها" pill={mn} />
      <div className="mr-tiles mr-five">{T.map((x, i) => <Tile key={i} t={x.t} v={x.b} sub={x.sub} alert={x.alert} vStyle={x.ok && x.b ? { color: C.green } : undefined} />)}</div>
      <Tbl mini cls="mr-neg" head={<><th>المنصة</th><th>التاريخ</th><th>التقييم</th><th>ماذا قال الضيف</th><th>تم التواصل</th><th>المسؤول</th><th>النتيجة</th></>}>
        {rows.map((r: Any, i: number) => { const ok = ['غيّر تقييمه', 'حذف التقييم'].includes(r.fuResult); return (
          <tr key={i}>
            <td className="tx"><b>{r.platform}</b><br /><small>{h.hName(r.hotel)}</small></td>
            <td className="num">{h.fDate(r.date)}</td>
            <td className="num"><b style={{ color: C.red }}>{'★'.repeat(Number(r.stars))}</b></td>
            <td className="tx">{(r.note || '').slice(0, 110)}{r.item ? <><br /><small>{r.item}</small></> : null}</td>
            <td>{r.contacted || r.replied ? <>✓{r.contactOn ? <><br /><small className="num">{h.fDate(r.contactOn)}</small></> : null}</> : <b style={{ color: C.red }}>لا</b>}</td>
            <td className="tx">{r.responder || '—'}</td>
            <td className="tx">{ok ? <b style={{ color: C.green }}>{h.fuTxt(r)}</b> : h.fuTxt(r)}{r.fuNote ? <><br /><small>{r.fuNote.slice(0, 70)}</small></> : null}</td>
          </tr>
        ); })}
      </Tbl>
      {more > 0 ? <p className="mr-qr">{`و${more} تقييمات سلبية أخرى في سجل التقييمات.`}</p> : null}
    </>); }

  const mF = m + '-01', mT = h.ymd(h.addDays(h.parseD(h.shiftMonth(m, 1) + '-01'), -1));
  const PR = d.hs.flatMap((ht: Any) => h.PLATFORMS.map((pf: string) => { const r = h.pfPeriod(ht.id, pf, mF, mT); return r ? { h: ht, ...r } : null; }).filter(Boolean));
  if (PR.length) {
    const cc = (v: number | null) => (v == null || v === 0 ? '' : v > 0 ? 'ok' : 'bad');
    page(<><Head t="علاقات الضيوف" pill={mn} /><GrBody g={h.grData(mF, mT)} per="الشهر" prev="الشهر السابق" /></>);
    page(<><Head t="مكالمات المجاملة" pill={mn} /><CcBody g={h.ccData(mF, mT)} per="الشهر" prev="الشهر السابق" /></>);
    const down = PR.filter((r: Any) => r.down.length).flatMap((r: Any) => r.down.map(([c, v, b]: Any) => ({ r, c, v, b }))).slice(0, 8);
    page(<>
      <Head t="مؤشرات المنصات خلال الشهر" pill={mn} />
      <Tbl mini head={<>{multi ? <th>الفندق</th> : null}<th>المنصة</th><th>التقييم في آخر الشهر</th><th>النسبة</th><th>متوسط الشهر</th><th>التغيّر خلال الشهر</th><th>تقييمات جديدة</th><th>أقوى فئة</th><th>أضعف فئة</th></>}>
        {PR.map((r: Any, i: number) => (
          <tr key={i}>
            {multi ? <td className="tx"><b>{r.h.name}</b></td> : null}
            <td className="tx"><b>{r.pf}</b></td>
            <td className="num"><b>{r.cur ?? '—'}</b> <small>{`من ${r.sc}`}</small></td>
            <td className="num"><b>{`${r.pct ?? '—'}%`}</b></td>
            <td className="num">{r.avg ?? '—'}</td>
            <td className="num"><span className={`mr-d ${cc(r.ch)}`}>{h.fmtCh(r.ch)}</span></td>
            <td className="num">{r.newRev ?? '—'}</td>
            <td className="tx">{r.best ? <>{`${r.best[0]} `}<b className="num">{r.best[1]}</b></> : '—'}</td>
            <td className="tx">{r.worst ? <>{`${r.worst[0]} `}<b className="num">{r.worst[1]}</b></> : '—'}</td>
          </tr>
        ))}
      </Tbl>
      {down.length ? <>
        <h3 className="wkl-h3">فئات انخفضت خلال الشهر</h3>
        <ul className="mr-list">
          {down.map(({ r, c, v, b }: Any, i: number) => <li key={i}><span>{multi ? r.h.name + ' · ' : null}<bdi>{r.pf}</bdi>{` · ${c}`}</span><b className="num bad">{`${b} ← ${v}`}</b></li>)}
        </ul>
      </> : null}
      <p className="mr-qr">النسبة = التقييم ÷ أعلى درجة في المنصة. التغيّر محسوب من آخر إدخال يومي قبل بداية الشهر، والتقييمات الجديدة من فرق العدد الكلي.</p>
    </>);
  }

  const RG = h.rgRows('');
  if (RG.length) page(<>
    <Head t="أهداف التقييم على المنصات" pill={mn} />
    <Tbl head={<>{multi ? <th>الفندق</th> : null}<th>المنصة</th><th>التقييم الحالي</th><th>الهدف</th><th>المطلوب للوصول</th><th>التقدم</th></>}>
      {RG.map((x: Any, i: number) => (
        <tr key={i}>
          {multi ? <td className="tx"><b>{x.hotel}</b></td> : null}
          <td className="tx"><b>{x.pf}</b></td>
          <td className="num"><b>{x.cur}</b> <small>{`من ${x.S} · ${x.n} تقييم`}</small></td>
          <td className="num"><b>{x.target}</b></td>
          <td className="tx">{x.done ? <b style={{ color: C.green }}>{x.need}</b> : x.need}{x.perWeek ? <><br /><small>{`≈ ${x.perWeek} أسبوعياً`}</small></> : null}</td>
          <td><div className="mr-prog"><i style={{ width: `${x.pct}%` }} /></div><small className="num">{`${x.pct}%`}</small></td>
        </tr>
      ))}
    </Tbl>
  </>);

  const IR = h.impactRows('');
  if (IR.length) page(<>
    <Head t="أثر التقييمات ورصيد النقاط" pill="آخر 30 يوماً" />
    <Tbl head={<>{multi ? <th>الفندق</th> : null}<th>المنصة</th><th>الحالي</th><th>التقييمات الجديدة</th><th>رصيد النقاط</th><th>تقييمات سيئة</th><th>تعويض تقييم 1</th><th>الوصول للهدف</th></>}>
      {IR.map((x: Any, i: number) => (
        <tr key={i}>
          {multi ? <td className="tx"><b>{x.hotel}</b></td> : null}
          <td className="tx"><b>{x.pf}</b></td>
          <td className="num"><b>{x.cur}</b> <small>{`من ${x.S}`}</small></td>
          <td className="num">{`${x.n} `}<small>{`(${x.rate} يومياً)`}</small>{x.avg != null ? <><br /><small>{`متوسط ${x.avg}`}</small></> : null}</td>
          <td className="num" style={{ color: x.bal30 > 0 ? C.green : x.bal30 < 0 ? C.red : 'inherit' }}><b>{x.known ? (x.bal30 > 0 ? '+' : '') + x.bal30 : '—'}</b></td>
          <td className="num">{x.bad}</td>
          <td className="num">{x.undo1 ? `${x.undo1} × ${x.S}/${x.S}` : '—'}</td>
          <td className="tx">{x.eta || '—'}</td>
        </tr>
      ))}
    </Tbl>
    <p className="mr-qr">رصيد النقاط = مجموع (درجة كل تقييم جديد − الدرجة الحالية). الموجب يعني أن التقييم يرتفع. «تعويض تقييم 1» = عدد التقييمات بالدرجة الكاملة اللازمة لإلغاء أثر تقييم بدرجة 1. في Booking وTripadvisor تأخذ التقييمات الأحدث وزناً أكبر، فالأرقام تقديرية.</p>
  </>);

  page(<>
    <Head t="أداء الأقسام" pill={mn} />
    {d.depts.length ? (
      <Tbl head={<><th>القسم</th><th>الشكاوى</th><th>الإجراءات التصحيحية</th><th>ملاحظات الجولات</th><th>نسبة الإغلاق</th><th>متأخر حالياً</th><th>متوسط أيام الإغلاق</th><th>التقييم</th></>}>
        {d.depts.map((x: Any) => (
          <tr key={x.d}>
            <td className="tx"><b>{x.d}</b></td><td className="num">{x.c.length}</td><td className="num">{x.a.length}</td><td className="num">{x.wf.length}</td>
            <td className="num">{fmt(x.rate, '%')}</td><td className="num">{x.overdueNow ? <b style={{ color: C.red }}>{x.overdueNow}</b> : '0'}</td>
            <td className="num">{fmt(x.avgDays)}</td><td className={`st ${x.grade[1] === 'ok' ? 'ok' : x.grade[1] === 'warn' ? 'last' : 'late'}`}>{x.grade[0]}</td>
          </tr>
        ))}
      </Tbl>
    ) : <p className="wkl-sub">لا توجد بيانات أقسام في هذا الشهر.</p>}
  </>);

  d.depts.forEach((x: Any) => {
    const box = (t: string, n: ReactNode, sub: ReactNode) => <Tile key={t} cls="sm" t={t} v={n} sub={sub} />;
    const late = h.S.capa.filter((c: Any) => c.dept === x.d && c.status !== 'مغلقة' && c.due && c.due < today).slice(0, 5);
    page(<>
      <Head t={`قسم ${x.d}`} pill={mn} />
      <div className={`mr-dgrade ${x.grade[1]}`}>
        التقييم العام: <b>{x.grade[0]}</b>{x.rate != null ? <>{' · نسبة الإغلاق '}<b className="num">{`${x.rate}%`}</b></> : null}
      </div>
      <div className="mr-tiles">
        {x.c.length ? box('الشكاوى', x.c.length, `مغلقة ${x.cCl}${x.lateC ? ` · متأخرة ${x.lateC}` : ''}`) : null}
        {x.a.length ? box('الإجراءات التصحيحية', x.a.length, `مغلقة ${x.aCl}`) : null}
        {x.wf.length ? box('ملاحظات جولات الملاحظات', x.wf.length, `مغلقة ${x.wCl}`) : null}
        {box('مفتوح حالياً', x.openNow, x.overdueNow ? <span className="bad">{`منها ${x.overdueNow} متأخرة`}</span> : 'لا يوجد متأخر')}
        {x.avgDays != null ? box('متوسط أيام الإغلاق', x.avgDays, 'يوم') : null}
      </div>
      <div className="mr-cols">
        {x.cats.length ? <div><h3 className="wkl-h3">أكثر الشكاوى</h3><ul className="mr-list">{x.cats.map(([t, n]: [string, number]) => <li key={t}><span>{t}</span><b className="num">{n}</b></li>)}</ul></div> : null}
        {x.reps.length ? <div><h3 className="wkl-h3">ملاحظات تكررت</h3><ul className="mr-list">{x.reps.map(([t, n]: [string, number]) => <li key={t}><span>{t}</span><b className="num">{`×${n}`}</b></li>)}</ul></div> : null}
        {x.overdueNow ? <div><h3 className="wkl-h3">إجراءات متأخرة</h3><ul className="mr-list">{late.map((c: Any) => <li key={c.id}><span>{(c.observation || '').slice(0, 70)}</span><b className="num bad">{`${h.dayDiff(today, c.due)} يوم`}</b></li>)}</ul></div> : null}
      </div>
    </>);
  });

  { // training and SOP application: the summary of the training manager's report
    const T = h.S.trainings.filter((t: Any) => h.inM(t.date, m)), Tp = h.S.trainings.filter((t: Any) => h.inM(t.date, h.shiftMonth(m, -1)));
    const P = (h.S.trplan || []).filter((x: Any) => h.inM(x.date, m) && x.status !== 'ملغاة'), SA = h.sopAudits().filter((a: Any) => h.inM(a.date, m));
    const att = (l: Any[]) => l.reduce((a, t) => a + ((t.people || []).length || Number(t.attendees) || 0), 0);
    const eg = T.flatMap((t: Any) => (t.people || []).map((q: Any) => Number(q.e)).filter((v: number) => v > 0));
    const ep = eg.length ? Math.round(eg.reduce((a: number, b: number) => a + b, 0) / eg.length / 5 * 100) : null;
    const sp = h.sopPct(SA), below = SA.filter((a: Any) => a.pct != null && a.pct < h.SOP_TARGET);
    const RT = (h.S.trplan || []).filter((x: Any) => x.auditId && h.inM(x.date, m)), RP = (h.S.trreports || []).filter((r: Any) => h.inM(r.date, m));
    if (T.length || P.length || SA.length) {
      const t = (tt: string, v: ReactNode, sub: ReactNode, c?: string) => <div className="mr-tile" key={tt}><span>{tt}</span><b className="num" style={c ? { color: c } : undefined}>{v}</b>{sub ? <small>{sub}</small> : null}</div>;
      const ds: string[] = [...new Set([...T.map((x: Any) => x.dept), ...P.map((x: Any) => x.dept), ...SA.map((a: Any) => a.dept)].filter(Boolean))] as string[];
      page(<>
        <Head t="التدريب وتطبيق الـSOP" pill={mn} />
        <div className="mr-tiles mr-five">
          {t('جلسات التدريب', T.length, `${att(T)} حضور · السابق ${Tp.length}`)}
          {t('متوسط التفاعل', ep == null ? '—' : ep + '%', '', ep == null ? '' : ep >= 70 ? C.ok : C.warn)}
          {t('تنفيذ جدول التدريب', P.length ? `${P.filter(h.tpIsDone).length}/${P.length}` : '—', `${RP.length} تقرير SOP من الأقسام`)}
          {t('تطبيق الـSOP', sp == null ? '—' : sp + '%', `الهدف ${h.SOP_TARGET}% · ${SA.length} تدقيق`, sp == null ? '' : sp >= h.SOP_TARGET ? C.ok : C.bad)}
          {t('تدقيقات دون الهدف', below.length, `إعادة تدريب: ${RT.filter((x: Any) => x.status === 'منفذة').length} منفذ من ${RT.length}`, below.length ? C.bad : C.ok)}
        </div>
        {ds.length ? <>
          <h3 className="wkl-h3">حسب القسم</h3>
          <Tbl mini head={<><th>القسم</th><th>الجلسات</th><th>الحضور</th><th>جدول التدريب</th><th>تطبيق الـSOP</th><th>دون الهدف</th></>}>
            {ds.map((dd) => {
              const tt = T.filter((x: Any) => x.dept === dd), pp = P.filter((x: Any) => x.dept === dd), aa = SA.filter((x: Any) => x.dept === dd), v = h.sopPct(aa);
              return (
                <tr key={dd}>
                  <td className="tx"><b>{dd}</b></td><td className="num">{tt.length}</td><td className="num">{att(tt)}</td>
                  <td className="num">{pp.length ? `${pp.filter(h.tpIsDone).length}/${pp.length}` : '—'}</td>
                  <td className="num"><b style={{ color: v == null ? C.mut : v >= h.SOP_TARGET ? C.ok : C.bad }}>{v == null ? '—' : v + '%'}</b></td>
                  <td className="num">{aa.filter((a: Any) => a.pct != null && a.pct < h.SOP_TARGET).length}</td>
                </tr>
              );
            })}
          </Tbl>
        </> : null}
        <p className="mr-qr">التفاصيل الكاملة (سجل الجلسات، والتطبيق لكل إجراء ووظيفة، وتقارير الأقسام، ومسارات الموظفين) في «تقرير التدريب وإجراءات التشغيل» عند مدير التدريب.</p>
      </>);
    }
  }

  { const od = h.opsData(mF, mT), fl = html(<OpsBody d={od} prevTxt="الشهر السابق" part="follow" />);
    page(<><Head t="التشغيل والتدريب والامتثال" pill={mn} /><OpsBody d={od} prevTxt="الشهر السابق" part="main" /></>);
    if (fl) page(<><Head t="يحتاج متابعة" pill={mn} /><OpsBody d={od} prevTxt="الشهر السابق" part="follow-list" /></>);
  }

  if (d.cats.length || d.rooms.length) page(<>
    <Head t="أبرز ما تكرر هذا الشهر" pill={mn} />
    <div className="mr-cols">
      {d.cats.length ? <div><h3 className="wkl-h3">تصنيفات الشكاوى</h3>
        <div className="wkl-bars mr-one"><div>
          {d.cats.map(([t, n]: [string, number]) => <div className="wkl-br" key={t}><span>{t}</span><i><b style={{ width: `${Math.round(n / d.cats[0][1] * 100)}%` }} /></i><em className="num">{n}</em></div>)}
        </div></div></div> : null}
      {d.rooms.length ? <div><h3 className="wkl-h3">غرف تكررت فيها نفس المشكلة</h3><ul className="mr-list">{d.rooms.map(([t, n]: [string, number]) => <li key={t}><span>{t}</span><b className="num">{`${n} مرات`}</b></li>)}</ul></div> : null}
    </div>
  </>);

  return html(<>{pages}</>);
}

export const mrPapers = (m: string) => wklPaginate(H().withRepHotels(() => mrPapers0(m)));
