import { useLayoutEffect, useRef } from 'react';
import { hqi, useLegacyTick } from '../bridge/hqi';
import { Act } from '../components/Act';
import { Icon } from '../components/Icon';
import { LegacyHtml } from '../components/LegacyHtml';
import { PageHeader } from '../components/PageHeader';
import { gloss } from '../components/gloss';
import { airPaper, mineHtml } from '../reports/more';
import { mrPapers } from '../reports/monthly';
import { weeklyHtml } from '../reports/weekly';

/**
 * التقارير — replaces legacy V.reports: the report hub, the weekly / monthly switch, period and hotel pickers, and
 * the smart-report builder. The A4 pages are the React documents of src/reports (weeklyHtml, mrPapers, mineHtml):
 * print, PDF, Word and e-mail export read exactly those pages, and their summary and recommendations can be edited
 * in place. Tabs, tiles and exports run the legacy actions.
 */
export function ReportsView() {
  useLegacyTick();
  const h = hqi();
  const REP = h.REP;
  const mine = h.MINE();
  const today = h.today();
  const thisMonth = today.slice(0, 7);
  const months = h.loaded ? h.kpiMonths() : [thisMonth];

  // period defaults, as the original sets them when the page opens
  if (REP.mine !== mine) REP.month = months.includes(thisMonth) && mine ? thisMonth : null;
  if (!REP.month || !months.includes(REP.month)) REP.month = months.includes(h.shiftMonth(thisMonth, -1)) ? h.shiftMonth(thisMonth, -1) : months[0];
  const thisWeek = h.weekSun(h.NOW);
  if (!REP.week || REP.mine !== mine) { REP.week = h.ymd(h.addDays(thisWeek, mine ? 0 : -7)); REP.mine = mine; }
  const weeks = Array.from({ length: 10 }, (_, i) => h.ymd(h.addDays(thisWeek, -7 * i)));
  const smart = REP.tab === 'smart';
  const canTab = h.canAct('rep-tab');
  const set = (k: 'week' | 'month', v: string) => { REP[k] = v; h.updateView(); };

  return gloss(
    <>
      <PageHeader
        title="التقارير"
        sub={mine ? 'تقرير نشاطك: الشكاوى والتقييمات والجولات التي سجّلتها' : 'التقرير الأسبوعي والتقرير الشهري، يُولَّدان تلقائياً من بيانات التطبيق'}
      >
        {h.viewAllowed('pubrep') ? <a className="btn" href="#pubrep"><Icon name="check" />التقارير المعتمدة</a> : null}
      </PageHeader>
      {!mine && h.can('reports') ? <ReportHub /> : null}
      {h.DEMO ? null : h.winAll() ? (
        <div className="muted" style={{ fontSize: 12, margin: '4px 0 10px' }}>{'محمّلة كل السجلات في هذه الجلسة · '}<a href="#" data-act="win-recent">الرجوع لآخر 6 أشهر</a></div>
      ) : (
        <div className="muted" style={{ fontSize: 12, margin: '4px 0 10px' }}>{'التقارير تعرض آخر 6 أشهر · '}<a href="#" data-act="win-all">تحميل كل السجلات</a>{' (لتقارير أقدم)'}</div>
      )}
      <section className="card rep-bar" hidden={smart}>
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={REP.tab === 'weekly'} data-act="rep-tab" data-t="weekly" hidden={!canTab}>التقرير الأسبوعي</button>
          <button role="tab" aria-selected={REP.tab === 'monthly'} data-act="rep-tab" data-t="monthly" hidden={!canTab}>التقرير الشهري</button>
        </div>
        {smart ? null : (
          <div className="exp-grp" role="group" aria-label="تصدير التقرير المعروض">
            <Act className="pri" act="exp-print" icon="report" label="طباعة" />
            <Act className="" act="exp-pdf" label="PDF" />
            <Act className="" act="exp-doc" label="Word" />
            {mine ? null : <Act className="" act="rep-xlsx" label="Excel" />}
            {h.OTPCFG.mail ? <Act className="" act="rep-email" icon="mail" label="إرسال" /> : null}
            {!mine && h.can('reports') ? <Act className="" act="mr-open" icon="mail" label="للرئيس" title="إرسال التقرير الأسبوعي أو الشهري للرئيس، والإرسال التلقائي" /> : null}
          </div>
        )}
        {REP.tab === 'weekly' ? (
          <label className="fld">الأسبوع
            <select value={REP.week} onChange={(e) => set('week', e.target.value)}>
              {weeks.map((w, i) => <option key={w} value={w}>{i === 0 ? 'الأسبوع الحالي (حتى اليوم)' : `${h.fDate(w)} إلى ${h.fDate(h.ymd(h.addDays(h.parseD(w), 6)))}`}</option>)}
            </select>
          </label>
        ) : (
          <label className="fld">الشهر
            <select value={REP.month || ''} onChange={(e) => set('month', e.target.value)}>
              {months.map((x) => <option key={x} value={x}>{`${h.monthName(x)}${x === thisMonth ? ' (حتى اليوم)' : ''}`}</option>)}
            </select>
          </label>
        )}
        {mine ? null : <HotelPick />}
        <p className="note" style={{ margin: 0, flexBasis: '100%' }}>يمكنك تعديل الملخص ونقاط المتابعة والتوصيات بالنقر عليها قبل التصدير. الطباعة وملف PDF بمقاس A4.</p>
      </section>
      {smart ? (h.ROLE === 'quality' ? <SmartReport /> : null) : h.loaded ? null : <div className="card empty">جارٍ تحميل البيانات…</div>}
      <Papers />
    </>,
  );
}

/** Report tiles (legacy repHub): the quality manager also gets the smart AI reports. */
function ReportHub() {
  const h = hqi();
  const quality = h.ROLE === 'quality';
  const groups = h.REP_HUB.map(([g, ic, list]) => {
    const tiles = list.map(([a, tic, t, d, per, ai]) => {
      const isSmart = !/-open$/.test(a);
      if (isSmart && !quality) return null;
      const act = isSmart ? 'air-open' : a;
      return (
        <button type="button" key={a} className={`rep-tile ${isSmart && h.REP.tab === 'smart' && h.AIR.k === a ? 'on' : ''}`} data-act={act} data-k={isSmart ? a : undefined} hidden={!h.canAct(act)}>
          <span className="rep-tile-ic"><Icon name={tic} /></span>
          <span className="rep-tile-t"><b>{t}</b><small>{d}</small></span>
          <span className="rep-tile-m">
            <span className="rep-tile-p">{per}</span>
            {quality && (isSmart || ai) ? <span className="rep-tile-ai"><Icon name="focus" />{isSmart ? 'ذكي' : '+ تحليل ذكي'}</span> : null}
          </span>
        </button>
      );
    }).filter(Boolean);
    return tiles.length ? <div className="rep-g" key={g}><h3 className="rep-g-h"><Icon name={ic} />{g}</h3><div className="rep-hub">{tiles}</div></div> : null;
  });
  return <section className="rep-groups">{groups}</section>;
}

/** Which hotels the report covers (legacy repHPick; toggling is the legacy «rep-h» action). */
function HotelPick() {
  const h = hqi();
  if (h.hotels().length < 2) return null;
  const sel = h.repHs();
  const can = h.canAct('rep-h');
  return (
    <div className="fld rep-hp" style={{ flexBasis: '100%' }}>
      <span>الفنادق</span>
      <div className="seg ksel" role="group" aria-label="فنادق التقرير">
        {['', ...h.hotels().map((x) => x.id)].map((id) => (
          <button type="button" key={id || 'all'} data-act="rep-h" data-h={id} aria-pressed={id ? sel.includes(id) : !sel.length} hidden={!can}>{id ? h.hName(id) : 'كل الفنادق'}</button>
        ))}
      </div>
    </div>
  );
}

/**
 * The A4 pages, drawn by the legacy report generators. React only hands over the HTML: while someone is typing in
 * an editable part the pages are left alone (as in the original), and typed edits are kept in REP.edits.
 */
function Papers() {
  const h = hqi();
  const tick = useLegacyTick();
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !h.loaded) return;
    const REP = h.REP;
    if (REP.tab === 'smart') { el.innerHTML = ''; return; }
    if (document.activeElement?.closest?.('#papers [contenteditable]')) return;
    let html: string;
    if (h.MINE()) {
      const week = REP.week || '';
      const r = REP.tab === 'weekly' ? [week, h.ymd(h.addDays(h.parseD(week), 6))] : [`${REP.month}-01`, `${REP.month}-31`];
      html = mineHtml(r[0], r[1], REP.tab === 'weekly' ? `الأسبوع من ${h.fDateY(r[0])} إلى ${h.fDateY(r[1])}` : `شهر ${h.monthName(REP.month || '')}`);
    } else {
      html = REP.tab === 'monthly'
        ? mrPapers(REP.month || '')
        : h.withRepHotels(() => weeklyHtml(h.weeklyData(REP.week || '')));
    }
    if (el.innerHTML !== html) el.innerHTML = html;
  }, [tick, h]);
  return (
    <div
      className="papers" id="papers" ref={ref} data-legacy-island=""
      onInput={(e) => { const k = (e.target as HTMLElement).closest<HTMLElement>('[data-ek]'); if (k?.dataset.ek) hqi().REP.edits[k.dataset.ek] = k.textContent || ''; }}
    />
  );
}

/* ---------- smart reports (legacy airTab): period, hotel and AI summary; build, then export or publish ---------- */
function SmartReport() {
  const tick = useLegacyTick();
  const h = hqi() as any; // eslint-disable-line @typescript-eslint/no-explicit-any -- legacy AIR state
  const AIR = h.AIR;
  if (!AIR.to) { AIR.to = h.today(); AIR.from = h.ymd(h.addDays(h.NOW, -29)); }
  const M = AIR.model;
  const td = h.today();
  return gloss(
    <>
      <section className="card air-card" id="airCard">
        <h2>
          <Icon name="focus" />{h.AI_REPORTS.find((r: [string, string]) => r[0] === AIR.k)?.[1] || 'تقرير'}<span className="meta">تحليلي · من سجلات المنصة</span>
          <Act className="btn sm ghost" act="air-close" icon="x" label="إغلاق" style="margin-inline-start:auto" />
        </h2>
        {/* the legacy «air-build» action reads these fields; keyed by report so a new report starts from its own values */}
        <div className="fgrid" key={AIR.k}>
          <label className="fld">من<input type="date" id="ar_f" defaultValue={AIR.from} max={td} /></label>
          <label className="fld">إلى<input type="date" id="ar_t" defaultValue={AIR.to} max={td} /></label>
          <label className="fld">الفندق
            <select id="ar_h" defaultValue={AIR.hotel}>
              <option value="">كل الفنادق</option>
              {h.hotels().map((x: { id: string; name: string }) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </label>
          <label className="pchk" style={{ alignSelf: 'end' }}>
            <input type="checkbox" id="ar_ai" defaultChecked={AIR.ai && h.aiOn()} disabled={!h.aiOn()} /><span>إضافة ملخص تنفيذي وتوصيات من الذكاء الاصطناعي</span>
          </label>
        </div>
        <div className="mfoot" style={{ justifyContent: 'flex-start' }}>
          <Act className="btn pri" act="air-build" icon="report" label="إعداد التقرير" />
          {M ? <>
            <Act className="btn" act="air-pdf" icon="download" label="PDF" />
            <Act className="btn" act="air-xlsx" icon="download" label="Excel" />
            <Act className="btn" act="air-doc" icon="download" label="Word" />
            {h.canPub() ? <Act className="btn gold" act="air-pub" icon="check" label="اعتماد ونشر للمدراء" /> : null}
          </> : null}
        </div>
        {/* build progress is written here by the legacy action; the legacy page cleared it on every update, so does this */}
        <p className="note" id="ar_s" data-legacy-island="" key={tick} />
      </section>
      {M ? <LegacyHtml className="air-prev" html={airPaper(M)} /> : <p className="note">اختاري التقرير والفترة ثم «إعداد التقرير». كل الأرقام من سجلات المنصة مباشرة، مع ذكر الفترة ومصدر البيانات في التقرير.</p>}
    </>,
  );
}
