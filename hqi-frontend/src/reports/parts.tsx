import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { hqi } from '../bridge/hqi';

/**
 * Report documents (the A4 pages of the weekly and monthly reports) as React components.
 *
 * The pages are documents, not screens: the same HTML is shown in «التقارير», printed, turned into PDF and Word,
 * e-mailed by the automatic reports and attached to published reports, and it is split into A4 pages by measuring
 * it in the DOM. So each template is a React component rendered to static HTML (`html()`), and the document
 * functions keep the legacy signatures and return that HTML. The legacy names (weeklyHtml, mrPapers, grBody…) now
 * call these functions (see `installDocs`). The figures still come from the legacy data functions (mrData…).
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- legacy data shapes, typed when the data layer moves
export type Any = any;
export const H = () => hqi() as Any;

/** a React element as the static HTML the exporters and the paginator work on */
export const html = (node: ReactNode) => renderToStaticMarkup(<>{node}</>);
/** legacy HTML that a template places as-is (e.g. a table another legacy template built) */
export const Raw = ({ html: h, as: Tag = 'div', className }: { html: string; as?: 'div' | 'span'; className?: string }) => <Tag className={className} dangerouslySetInnerHTML={{ __html: h }} />;

/* ---------- page parts shared by the report documents ---------- */
/** `raw`: title and sub are HTML from a legacy template (still escaped there) */
export function PaperHead({ title, sub, raw, context }: { title: ReactNode; sub: ReactNode; raw?: boolean; context?: {brandName:()=>string;repLogo:()=>string} }) {
  const h = context ?? H();
  return (
    <div className="ph">
      <div>
        <small>{`${h.brandName()} · إدارة الجودة وخبرة العملاء`}</small>
        {raw ? <h1 dangerouslySetInnerHTML={{ __html: String(title) }} /> : <h1>{title}</h1>}
        {raw ? <div className="sub" dangerouslySetInnerHTML={{ __html: String(sub) }} /> : <div className="sub">{sub}</div>}
      </div>
      <img className="plogo" src={h.repLogo()} alt="" />
    </div>
  );
}
export function PaperFoot({ i, n, context }: { i: number; n: number; context?: {signTitle:()=>string;fDateY:(s:string)=>string;today:()=>string} }) {
  const h = context ?? H();
  return <div className="pfoot"><span>{`أُعدّ بواسطة ${h.signTitle()} · ${h.fDateY(h.today())}`}</span><span className="num">{`صفحة ${i} من ${n}`}</span></div>;
}
/** text the reader may correct on the page before exporting; the correction is kept in REP.edits */
export function Ed({ k, text }: { k: string; text: string }) {
  const v = H().REP.edits[k] ?? text;
  return <span contentEditable suppressContentEditableWarning spellCheck={false} data-ek={k}>{v}</span>;
}
export function PfStats({ R }: { R: Any[] }) {
  return <>{H().pfEach(R).map((x: Any, i: number) => <div key={i}><b className="num">{x.avg ?? '—'}</b>{`${x.p} (من ${x.sc})${x.n ? ` · ${x.n}` : ''}`}</div>)}</>;
}

/* ---------- report sections (also used by legacy documents that are not moved yet) ---------- */
export function RgTable({ RG, multi }: { RG: Any[]; multi: boolean }) {
  return (
    <table className="wkl-tbl mr-tbl">
      <thead><tr>{multi ? <th>الفندق</th> : null}<th>المنصة</th><th>التقييم الحالي</th><th>الهدف</th><th>المطلوب للوصول</th><th>التقدم</th></tr></thead>
      <tbody>
        {RG.map((x, i) => (
          <tr key={i}>
            {multi ? <td className="tx"><b>{x.hotel}</b></td> : null}
            <td className="tx"><b>{x.pf}</b></td>
            <td className="num"><b>{x.cur}</b> <small>{`من ${x.S} · ${x.n} تقييم`}</small></td>
            <td className="num"><b>{x.target}</b></td>
            <td className="tx">{x.done ? <b style={{ color: '#2E7D32' }}>{x.need}</b> : x.need}{x.perWeek ? <><br /><small>{`≈ ${x.perWeek} أسبوعياً`}</small></> : null}</td>
            <td><div className="mr-prog"><i style={{ width: `${x.pct}%` }} /></div><small className="num">{`${x.pct}%`}</small></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function GrBody({ g, per = 'الأسبوع', prev = 'الأسبوع السابق' }: { g: Any; per?: string; prev?: string }) {
  const h = H();
  const OK = h.GR_OK;
  const row = (t: string, v: number | null, ok: boolean | null, txt: string, tgt: string) => (
    <tr><td>{t}</td><td className="n"><b className={`num ${v == null || ok == null ? '' : ok ? 'ok' : 'bad'}`}>{v == null ? '—' : h.fPct(v)}</b></td><td>{txt}</td><td>{tgt}</td></tr>
  );
  const dir = g.share == null || g.share0 == null ? '' : g.share < g.share0 ? ` · أقل من ${prev} (${h.fPct(g.share0)})` : g.share > g.share0 ? ` · أعلى من ${prev} (${h.fPct(g.share0)})` : ` · مثل ${prev}`;
  const cell = (v: number | null, x: number, n: number, ok: boolean | null) => (
    <td className="n">{v == null ? '—' : <><b className={`num ${ok == null ? '' : ok ? 'ok' : 'bad'}`}>{h.fPct(v)}</b> <small className="num">{`(${x}/${n})`}</small></>}</td>
  );
  return (
    <>
      <p className="note">{`التواصل مع النزيل يمنع التقييم السيئ قبل أن يُكتب. القيم من قائمة النزلاء ورسائل النزلاء والتقييمات ومكالمات المجاملة${g.per.length ? '، لمجموع الفنادق ثم لكل فندق' : ''}.`}</p>
      <table>
        <thead><tr><th>المؤشر</th><th className="n">{per}</th><th>التفاصيل</th><th>الهدف</th></tr></thead>
        <tbody>
          {row('النزلاء الواصلون الذين وصلتهم رسالة «بعد تسجيل الدخول»', g.ci, OK.ci(g.ci), g.arr ? `${g.ciN} من ${g.arr} نزيلاً وصلوا خلال ${per}` : `لا يوجد نزلاء بجوالات في قائمة النزلاء خلال ${per}`, '90% فأعلى')}
          {row('التواصل مع أصحاب التقييمات السيئة خلال 48 ساعة', g.on48, OK.on48(g.on48), g.due ? `${g.onT} من ${g.due} تقييماً سيئاً (3 نجوم أو أقل)` : 'لا توجد تقييمات سيئة مستحقة للتواصل', '100%')}
          {row('نسبة التقييمات السيئة (3 نجوم أو أقل)', g.share, g.share0 == null ? null : g.share <= g.share0, g.n ? `${g.neg} من ${g.n} تقييماً${dir}` : `لم ترد تقييمات خلال ${per}`, 'تنخفض كل فترة')}
          {row('رضا النزلاء في مكالمات المجاملة', g.callsV, OK.callsV(g.callsV), g.calls ? `${g.okC} راضٍ من ${g.calls} مكالمة تم الرد فيها` : 'لا توجد مكالمات مجاملة تم الرد فيها', '90% فأعلى')}
        </tbody>
      </table>
      {g.per.length ? <>
        <h3 className="wkl-h3">حسب الفندق</h3>
        <table>
          <thead><tr><th>الفندق</th><th className="n">رسالة بعد الدخول</th><th className="n">التواصل خلال 48 ساعة</th><th className="n">التقييمات السيئة</th><th className="n">رضا المكالمات</th></tr></thead>
          <tbody>
            {g.per.map((x: Any, i: number) => (
              <tr key={i}><td>{x.h.name}</td>{cell(x.ci, x.ciN, x.arr, OK.ci(x.ci))}{cell(x.on48, x.onT, x.due, OK.on48(x.on48))}{cell(x.share, x.neg, x.n, x.share0 == null ? null : x.share <= x.share0)}{cell(x.callsV, x.okC, x.calls, OK.callsV(x.callsV))}</tr>
            ))}
          </tbody>
        </table>
      </> : null}
    </>
  );
}

export function CcBody({ g, per = 'الأسبوع', prev = 'الأسبوع السابق' }: { g: Any; per?: string; prev?: string }) {
  const h = H();
  if (!g.n) return <p className="note">{`لا توجد مكالمات مجاملة خلال ${per}.`}</p>;
  const multi = g.per.length > 0, pp = (v: number | null) => (v == null ? '—' : h.fPct(v));
  const satCls = (v: number | null) => `num ${v == null ? '' : v >= 90 ? 'ok' : 'bad'}`;
  return (
    <>
      <table>
        <thead><tr><th>المؤشر</th><th className="n">{per}</th><th>التفاصيل</th></tr></thead>
        <tbody>
          <tr><td>عدد المكالمات</td><td className="n"><b className="num">{g.n}</b></td><td>{`${prev}: ${g.n0}`}</td></tr>
          <tr><td>نسبة الرد</td><td className="n"><b className="num">{pp(g.ansPct)}</b></td><td>{`رد ${g.ans} من ${g.n}`}</td></tr>
          <tr><td>الراضون</td><td className="n"><b className={satCls(g.satPct)}>{pp(g.satPct)}</b></td><td>{`${g.sat} راضٍ و${g.uns} غير راضٍ · الهدف 90% فأعلى`}</td></tr>
          <tr><td>متوسط الدرجة</td><td className="n"><b className="num">{g.score ?? '—'}</b></td><td>من 5</td></tr>
          <tr><td>طلبات النزلاء</td><td className="n"><b className="num">{g.req}</b></td><td>{`منفّذ ${g.reqDone} · مفتوح ${g.reqOpen}`}</td></tr>
        </tbody>
      </table>
      {multi ? <>
        <h3 className="wkl-h3">حسب الفندق</h3>
        <table>
          <thead><tr><th>الفندق</th><th className="n">المكالمات</th><th className="n">نسبة الرد</th><th className="n">الراضون</th><th className="n">متوسط الدرجة</th><th className="n">طلبات مفتوحة</th></tr></thead>
          <tbody>
            {g.per.map((x: Any, i: number) => (
              <tr key={i}><td>{x.h.name}</td><td className="n">{x.n}</td><td className="n">{pp(x.ansPct)}</td><td className="n"><b className={satCls(x.satPct)}>{pp(x.satPct)}</b></td><td className="n">{x.score ?? '—'}</td><td className="n">{x.reqOpen}</td></tr>
            ))}
          </tbody>
        </table>
      </> : null}
      {g.reqDepts.length ? <>
        <h3 className="wkl-h3">طلبات النزلاء حسب القسم</h3>
        <table><thead><tr><th>القسم</th><th className="n">الطلبات</th></tr></thead><tbody>{g.reqDepts.map(([k, v]: [string, number]) => <tr key={k}><td>{k}</td><td className="n">{v}</td></tr>)}</tbody></table>
      </> : null}
      {g.unhappy.length ? <>
        <h3 className="wkl-h3">{`نزلاء غير راضين (${g.unhappy.length})`}</h3>
        <table>
          <thead><tr><th>التاريخ</th>{multi ? <th>الفندق</th> : null}<th>الغرفة</th><th className="n">الدرجة</th><th>تعليق النزيل</th><th>الإجراء</th></tr></thead>
          <tbody>
            {g.unhappy.slice(0, 12).map((x: Any, i: number) => (
              <tr key={i}><td className="num">{h.fDate(x.date)}</td>{multi ? <td>{h.hName(x.hotel)}</td> : null}<td className="num">{x.room || ''}</td><td className="n">{String(x.score || '—')}</td><td>{String(x.comments || '').slice(0, 110)}</td><td>{x.action || ''}</td></tr>
            ))}
          </tbody>
        </table>
        {g.unhappy.length > 12 ? <p className="note">{`و${g.unhappy.length - 12} آخرون في ملف Excel.`}</p> : null}
      </> : null}
    </>
  );
}

/* operations, training and compliance: tiles and the per-hotel table (`main`), what needs follow-up (`follow`), or both */
export function OpsBody({ d, prevTxt, part = 'all' }: { d: Any; prevTxt: string; part?: 'all' | 'main' | 'follow' | 'follow-list' }) {
  const h = H();
  const c = d.cur, p = d.prev, f = (v: Any, u = '') => (v == null ? '—' : v + u);
  const dv = (k: string, good = 1) => (c[k] == null || p[k] == null || c[k] === p[k] ? '' : (
    <small style={{ color: (c[k] > p[k] ? 1 : -1) * good > 0 ? '#1E8150' : '#B53A31' }}>{`${c[k] > p[k] ? '▲' : '▼'} ${Math.abs(Math.round((c[k] - p[k]) * 10) / 10)} عن ${prevTxt}`}</small>
  ));
  const tile = (v: ReactNode, l: string, sub: ReactNode) => <div className="mr-tile"><b className="num">{v}</b><span>{l}</span>{sub ? <small>{sub}</small> : null}</div>;
  const hs = d.hs.filter((x: Any) => Object.entries(x.v).some(([, v]) => typeof v === 'number' && v > 0));
  const lateStyle = { color: '#B53A31', fontWeight: 700 };
  const has = d.cmpBad.length || d.cmpSoon.length || d.xcLateL.length || d.woLateL.length;
  const list = has ? (
    <ul className="mr-list">
      {d.cmpBad.slice(0, 5).map(({ x, s }: Any, i: number) => <li key={`b${i}`}><span>{(x.title || '') + (x.hotel ? ' · ' + h.hName(x.hotel) : '')}</span><b style={{ color: '#B53A31' }}>{s.label}</b></li>)}
      {d.cmpSoon.slice(0, 4).map(({ x, s }: Any, i: number) => <li key={`s${i}`}><span>{(x.title || '') + (x.hotel ? ' · ' + h.hName(x.hotel) : '')}</span><b style={{ color: '#B8650F' }}>{s.label}</b></li>)}
      {d.xcLateL.map((x: Any, i: number) => <li key={`x${i}`}><span>{`شكوى ${x.authority || 'جهة رسمية'} رقم ${x.no || ''} · ${h.hName(x.hotel)}`}</span><b style={{ color: '#B53A31' }}>تجاوزت مهلة الرد</b></li>)}
      {d.woLateL.map((x: Any, i: number) => <li key={`w${i}`}><span>{`أمر صيانة${x.no ? ' رقم ' + x.no : ''}: ${String(x.issue || x.title || '').slice(0, 60)}${x.location ? ' · ' + x.location : ''} · ${h.hName(x.hotel)}`}</span><b style={{ color: '#B53A31' }}>متأخر</b></li>)}
    </ul>
  ) : null;
  // «follow-list»: the list alone, for a page that already has the heading «يحتاج متابعة»
  if (part === 'follow-list') return list;
  const follow = has ? <><h3 className="wkl-h3">يحتاج متابعة</h3>{list}</> : null;
  if (part === 'follow') return follow;
  const bad = (n: number, t: string) => <span className="ops-bad">{`${n} ${t}`}</span>;
  return (
    <>
      <div className="mr-tiles">
        {tile(f(c.auPct, '%'), 'متوسط نتائج الجولات', <>{`${c.au} جولة `}{dv('auPct')}</>)}
        {tile(f(c.sop, '%'), 'الالتزام بالـSOP', `${c.sopN} تدقيق · الهدف ${h.SOP_TARGET}%`)}
        {tile(`${c.wf}`, 'ملاحظات جولات الملاحظات', `${c.wfOpen} ما زالت مفتوحة`)}
        {tile(f(c.ccSat, '%'), 'رضا مكالمات المجاملة', <>{`${c.ccAns} رد من ${c.cc} مكالمة `}{dv('ccSat')}</>)}
        {tile(f(c.nps), 'NPS صوت النزيل', `${c.sv} استبيان`)}
        {tile(`${c.xcDone}/${c.xc}`, 'الشكاوى الخارجية (رُدّ/وارد)', c.xcLate ? bad(c.xcLate, 'متأخرة حالياً') : 'لا يوجد متأخر')}
        {tile(`${c.inc}`, 'الحوادث', c.incHigh ? bad(c.incHigh, 'عالية الخطورة') : '')}
        {(h.S.workorders || []).length ? tile(`${c.woDone}/${c.wo}`, 'أوامر الصيانة (مكتمل/جديد)', c.woLate ? bad(c.woLate, 'متأخرة حالياً') : '') : null}
        {tile(`${c.rcaClosed}/${c.rca}`, 'تحليل السبب الجذري (مغلق/جديد)', '')}
        {tile(`${c.tr}`, 'جلسات التدريب', `${c.trAtt} حضور${c.trEng != null ? ` · تفاعل ${c.trEng}%` : ''}`)}
        {tile(c.tp ? `${c.tpDone}/${c.tp}` : '—', 'تنفيذ جدول التدريب', `${c.trr} تقرير SOP من الأقسام`)}
        {tile(`${d.cmpBad.length}`, 'تراخيص وفحوص منتهية', d.cmpSoon.length ? `${d.cmpSoon.length} تنتهي خلال 30 يوماً` : '')}
      </div>
      {hs.length > 1 ? <>
        <h3 className="wkl-h3">حسب الفندق</h3>
        <table className="wkl-tbl mr-tbl ops-tbl">
          <thead><tr><th>الفندق</th><th>الجولات</th><th>SOP</th><th>ملاحظات مفتوحة</th><th>رضا المكالمات</th><th>NPS</th><th>خارجية متأخرة</th><th>حوادث</th><th>صيانة متأخرة</th><th>تدريب (جلسات/جدول)</th></tr></thead>
          <tbody>
            {hs.map(({ h: ht, v }: Any) => (
              <tr key={ht.id}>
                <td className="tx"><b>{ht.name}</b></td><td className="num">{f(v.auPct, '%')}<br /><small>{v.au}</small></td><td className="num">{f(v.sop, '%')}</td><td className="num">{v.wfOpen}</td>
                <td className="num">{f(v.ccSat, '%')}</td><td className="num">{f(v.nps)}</td>
                <td className="num" style={v.xcLate ? lateStyle : undefined}>{v.xcLate}</td><td className="num">{v.inc}</td>
                <td className="num" style={v.woLate ? lateStyle : undefined}>{v.woLate}</td><td className="num">{`${v.tr} / ${v.tp ? `${v.tpDone}/${v.tp}` : '—'}`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </> : null}
      {part === 'main' ? null : follow}
    </>
  );
}

export function PfPeriodTable({ from, to, label }: { from: string; to: string; label: string }) {
  const h = H();
  const hs = h.hotels(), cc = (v: number | null) => (v == null || v === 0 ? '' : v > 0 ? 'okc' : 'badc'), fc = (v: number | null) => (v == null ? '—' : (v > 0 ? '+' : '') + v);
  const R = hs.flatMap((ht: Any) => h.PLATFORMS.map((pf: string) => { const r = h.pfPeriod(ht.id, pf, from, to); return r ? { h: ht, ...r } : null; }).filter(Boolean));
  if (!R.length) return <p className="note">{`لا توجد قراءات للمنصات في ${label}. تُدخل من «التقييمات ← المؤشرات اليومية للمنصات».`}</p>;
  return (
    <table>
      <thead><tr>{hs.length > 1 ? <th>الفندق</th> : null}<th>المنصة</th><th className="n">{`التقييم في آخر ${label}`}</th><th className="n">النسبة</th><th className="n">{`التغيّر خلال ${label}`}</th><th className="n">تقييمات جديدة</th></tr></thead>
      <tbody>
        {R.map((r: Any, i: number) => (
          <tr key={i}>
            {hs.length > 1 ? <td>{r.h.name}</td> : null}
            <td><b>{r.pf}</b></td>
            <td className="n"><b className="num">{r.cur ?? '—'}</b> <small>{`من ${r.sc}`}</small></td>
            <td className="n">{`${r.pct ?? '—'}%`}</td>
            <td className={`n ${cc(r.ch)}`}>{fc(r.ch)}</td>
            <td className="n">{r.newRev ?? '—'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
