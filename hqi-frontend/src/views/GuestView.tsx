import { hqi, useLegacyTick, type Survey } from '../bridge/hqi';
import { Act } from '../components/Act';
import { QrCodes } from '../components/MiscCards';
import { Icon } from '../components/Icon';
import { KvRow, ListDetail, type LdItem } from '../components/ListDetail';
import { PageHeader } from '../components/PageHeader';
import { gloss } from '../components/gloss';

const TABS: ['nps' | 'codes', string, string][] = [['nps', 'الاستبيانات و NPS', 'chart'], ['codes', 'رموز QR للطباعة', 'download']];
const LANG_NOTE: Record<string, string> = { en: ' · بالإنجليزي', tr: ' · بالتركي', ur: ' · بالأردو' };
const QUESTIONS: [keyof Survey, string][] = [['overall', 'الرضا العام'], ['clean', 'النظافة'], ['staff', 'الموظفون'], ['food', 'الطعام'], ['value', 'القيمة مقابل السعر']];

/**
 * صوت النزيل — replaces legacy V.guest: post-stay surveys and NPS. The printable QR codes tab is `QrCodes`
 * (components/MiscCards.tsx; the codes are drawn by legacy paintQrs). Tabs, the booking-source cards and report exports run the legacy actions.
 * (The original's QR-reports tab can no longer be opened — the page switches it to the surveys — so it is not here.)
 */
export function GuestView() {
  useLegacyTick();
  const h = hqi();
  const GV = h.GV;
  if (GV.tab === 'qr') GV.tab = 'nps';
  const canTab = h.canAct('gv-tab');
  return gloss(
    <>
      <PageHeader title="صوت النزيل" sub="استبيان ما بعد الإقامة ومؤشر التوصية NPS وتعليقات النزلاء" />
      <div className="acc-tabs" role="tablist">
        {TABS.map(([k, t, ic]) => (
          <button role="tab" key={k} aria-selected={GV.tab === k} data-act="gv-tab" data-t={k} hidden={!canTab}><Icon name={ic} />{t}</button>
        ))}
      </div>
      {!h.loaded ? <div className="card empty">جارٍ تحميل البيانات…</div>
        : GV.tab === 'codes' ? <QrCodes />
        : <Surveys />}
    </>,
  );
}

const npsCls = (v: number | null) => v == null ? '' : v >= 50 ? 'ok' : v >= 0 ? 'warn' : 'bad';
const signedNps = (v: number | null) => v == null ? '—' : `${v > 0 ? '+' : ''}${v}`;
const avg = (l: Survey[], k: keyof Survey) => {
  const v = l.map((s) => Number(s[k])).filter((x) => x > 0);
  return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null;
};

function Surveys() {
  const h = hqi();
  const GV = h.GV;
  const month = (s: Survey) => (s.at || '').slice(0, 7);
  const months = [...new Set(h.S.surveys.map(month).concat(h.today().slice(0, 7)))].sort().reverse();
  if (!GV.m || !months.includes(GV.m)) GV.m = months[0];
  const m = GV.m!;
  const inMonth = h.S.surveys.filter((s) => month(s) === m && h.srcMatch(GV.src, s));
  const prev = h.S.surveys.filter((s) => month(s) === h.shiftMonth(m, -1) && h.srcMatch(GV.src, s));
  const inMonthAll = h.S.surveys.filter((s) => month(s) === m);
  const nps = h.npsOf(inMonth);
  const pn = h.npsOf(prev);
  const canDel = h.canDelC();
  const canSrc = h.canAct('gv-src');
  const sel = GV.src ? GV.src.split(',') : [];

  const kpis: [string | number, string, string][] = [
    [signedNps(nps), 'مؤشر NPS للمجموعة', npsCls(nps)],
    [inMonth.length, 'استبيان مكتمل', ''],
    [avg(inMonth, 'overall') ?? '—', 'الرضا العام من 5', ''],
    [pn == null || nps == null ? '—' : `${nps - pn >= 0 ? '+' : ''}${nps - pn}`, 'التغير عن الشهر السابق', nps != null && pn != null ? (nps >= pn ? 'ok' : 'bad') : ''],
  ];

  const items: LdItem[] = inMonth.slice().sort((a, b) => (b.at || '').localeCompare(a.at || '')).map((sv) => {
    const n = Number(sv.nps);
    const cls = n >= 9 ? 'ok' : n >= 7 ? 'warn' : 'bad';
    const lbl = n >= 9 ? 'مروّج' : n >= 7 ? 'محايد' : 'منتقد';
    return {
      id: sv.id,
      late: n <= 6,
      lead: <span className={`ld-stars num ${cls === 'ok' ? 'ok' : cls === 'bad' ? 'bad' : ''}`}>{n}</span>,
      title: sv.comment || sv.guestName || 'بدون تعليق',
      sub: `${h.hName(sv.hotel)}${sv.room ? ' · غرفة ' + sv.room : ''} · ${sv.at ? h.fDate(sv.at.slice(0, 10)) : ''}`,
      badge: [cls, lbl],
      search: `${sv.comment} ${sv.guestName} ${sv.room}`,
      detail: () => <SurveyDetail sv={sv} n={n} cls={cls} lbl={lbl} />,
    };
  });
  const comments = inMonth.filter((s) => s.comment).sort((a, b) => (b.at || '').localeCompare(a.at || '')).slice(0, 40);

  return gloss(
    <>
      <section className="card">
        <div className="filters">
          <label className="fld">الشهر
            <select value={m} onChange={(e) => { GV.m = e.target.value; h.updateView(); }}>
              {months.map((x) => <option key={x} value={x}>{h.monthName(x)}</option>)}
            </select>
          </label>
          <SrcPick id="gvS" />
          <span className="gv-rep">
            <Act className="btn sm gold" act="gv-pdf" icon="report" label="تقرير صوت النزيل PDF" />
            <Act className="btn sm" act="gv-xlsx" icon="download" label="Excel" />
          </span>
        </div>
      </section>
      <section className="card">
        <h2><Icon name="user" />حسب مصدر الحجز</h2>
        <div className="gvh">
          {(() => {
            const cards = h.SV_SRC.map(([k, t]) => {
              const l = inMonthAll.filter((s) => (s.src || '') === k);
              if (!l.length) return null;
              const v = h.npsOf(l);
              return (
                <button type="button" key={k || 'none'} className={`gvh-c gvh-b${sel.includes(k || 'none') ? ' on' : ''}`} data-act="gv-src" data-s={k || 'none'} hidden={!canSrc}>
                  <div className="gvh-t"><b>{t}</b><span className="note num">{`${l.length} استبيان`}</span></div>
                  <div className={`gvh-n num ${npsCls(v)}`}><bdi dir="ltr">{signedNps(v)}</bdi><small>NPS</small></div>
                  <div className="gvh-s">
                    <span>الرضا العام <b className="num">{avg(l, 'overall') ?? '—'}</b></span>
                    <span className="ok">مروّجون <b className="num">{l.filter((s) => s.nps >= 9).length}</b></span>
                    <span className="bad">منتقدون <b className="num">{l.filter((s) => s.nps <= 6).length}</b></span>
                  </div>
                </button>
              );
            }).filter(Boolean);
            return cards.length ? cards : <div className="empty">لا توجد استبيانات في هذا الشهر.</div>;
          })()}
        </div>
        <p className="note" style={{ margin: '8px 0 0' }}>«غير محدد» للاستبيانات القديمة قبل إضافة سؤال «كيف حجزت إقامتك؟». اضغطي على أي بطاقة لعرض استبياناتها فقط.</p>
      </section>
      <section className="kpis">
        {kpis.map(([v, l, c]) => l === 'استبيان مكتمل' ? (
          <a className={`card kpi ${c}`} href="#" data-act="gv-list" key={l} hidden={!h.canAct('gv-list')}>
            <span className="ic"><Icon name="list" /></span><span className="v num">{v}</span><span className="l">{`${l} · عرض التفاصيل`}</span>
          </a>
        ) : (
          <div className={`card kpi ${c}`} key={l}><span className="ic"><Icon name="chart" /></span><span className="v num">{v}</span><span className="l">{l}</span></div>
        ))}
      </section>
      <section className="card">
        <h2><Icon name="chart" />حسب الفندق</h2>
        <div className="gvh">
          {h.hotels().map((x) => {
            const l = inMonth.filter((s) => s.hotel === x.id);
            const v = h.npsOf(l);
            return (
              <div className="gvh-c" key={x.id}>
                <div className="gvh-t"><b>{x.name}</b><span className="note num">{`${l.length} استبيان`}</span></div>
                <div className={`gvh-n num ${npsCls(v)}`}><bdi dir="ltr">{signedNps(v)}</bdi><small>NPS</small></div>
                <div className="gvh-s">
                  <span className="ok">مروّجون <b className="num">{l.filter((s) => s.nps >= 9).length}</b></span>
                  <span className="warn">محايدون <b className="num">{l.filter((s) => s.nps >= 7 && s.nps <= 8).length}</b></span>
                  <span className="bad">منتقدون <b className="num">{l.filter((s) => s.nps <= 6).length}</b></span>
                </div>
                <div className="ud-rows">
                  {([['overall', 'الرضا العام'], ['clean', 'النظافة'], ['staff', 'الموظفون'], ['food', 'الطعام'], ['value', 'القيمة']] as [keyof Survey, string][]).map(([k, t]) => (
                    <KvRow k={t} key={String(k)}><span className="num">{avg(l, k) ?? '—'}</span></KvRow>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <p className="note">NPS = نسبة المروّجين (9–10) − نسبة المنتقدين (0–6). فوق +50 ممتاز، من 0 إلى 50 جيد، وتحت 0 يحتاج تدخّلاً.</p>
      </section>
      <section className="card" id="gvList">
        <h2>
          <Icon name="list" />الاستبيانات بالتفصيل<span className="meta num">{inMonth.length}</span>
          {canDel && inMonth.length ? <span className="cs-tools"><Act className="btn sm danger" act="sv-del-all" icon="trash" label="حذف استبيانات الشهر المعروضة" /></span> : null}
        </h2>
        <ListDetail listKey="sv" items={items} empty="لا توجد استبيانات في هذا الشهر." />
      </section>
      <section className="card">
        <h2><Icon name="note" />تعليقات النزلاء<span className="meta num">{inMonth.filter((s) => s.comment).length}</span></h2>
        {comments.length ? comments.map((s) => (
          <div className="arow" style={{ cursor: 'default' }} key={s.id}>
            <span><b>{s.room ? `${h.hName(s.hotel)} · غرفة ` : h.hName(s.hotel)}{s.room ? <span className="num">{s.room}</span> : null}</b></span>
            <span className={`pill ${s.nps >= 9 ? 'ok' : s.nps <= 6 ? 'bad' : 'warn'} num`}>{`${s.nps}/10`}</span>
            <small>{s.comment}</small>
          </div>
        )) : <div className="empty">لا توجد تعليقات هذا الشهر.</div>}
      </section>
    </>,
  );
}

/** Booking-source multi-select (none ticked = every guest). Legacy srcPick(); its open state is kept by the legacy toggle listener. */
function SrcPick({ id }: { id: string }) {
  const h = hqi();
  const GV = h.GV;
  const sel = GV.src ? GV.src.split(',') : [];
  const toggle = (k: string, on: boolean) => {
    const next = on ? [...sel, k] : sel.filter((x) => x !== k);
    GV.src = h.SRC_KEYS.filter((x) => next.includes(x)).join(',');
    h.updateView();
  };
  return (
    <div className="fld src-fld">
      <span>مصدر الحجز</span>
      <details className="src-dd" data-id={id} open={h.SRC_OPEN.has(id)}>
        <summary>{sel.length ? h.srcName(GV.src) : 'كل المصادر'}</summary>
        <div className="src-pick" id={id}>
          {h.SRC_KEYS.map((k) => (
            <label className="src-opt" key={k}><input type="checkbox" value={k} checked={sel.includes(k)} onChange={(e) => toggle(k, e.target.checked)} /><span>{h.srcLbl(k)}</span></label>
          ))}
          <small className="note">بدون اختيار = كل النزلاء</small>
        </div>
      </details>
    </div>
  );
}

function SurveyDetail({ sv, n, cls, lbl }: { sv: Survey; n: number; cls: string; lbl: string }) {
  const h = hqi();
  const stars = (v: unknown) => Number(v) > 0 ? '★'.repeat(Number(v)) + '☆'.repeat(5 - Number(v)) : '—';
  return gloss(
    <>
      <div className="ld-head">
        <span className={`pill ${cls} num`}>{`${n}/10 · ${lbl}`}</span>
        <span className="note">{`${sv.at ? h.fLong(new Date(sv.at)) + ' · ' + h.fTime(sv.at) : ''}${LANG_NOTE[sv.lang || ''] || ''}`}</span>
      </div>
      {sv.comment ? <p className="ld-text">{`«${sv.comment}»`}</p> : null}
      <div className="ud-rows">
        <KvRow k="الفندق">{h.hName(sv.hotel)}</KvRow>
        <KvRow k="الغرفة">{sv.room || '—'}</KvRow>
        <KvRow k="النزيل">{sv.guestName || 'لم يكتب اسمه'}</KvRow>
        <KvRow k="مصدر الحجز">{h.svSrc(sv.src)}</KvRow>
        {sv.guestPhone ? <KvRow k="الجوال"><span dir="ltr">{sv.guestPhone}</span></KvRow> : null}
        {QUESTIONS.map(([k, t]) => <KvRow k={t} key={String(k)}><span className="gv-stars">{stars(sv[k])}</span></KvRow>)}
      </div>
      {h.canDelC() ? <div className="mfoot ld-acts"><Act className="btn sm danger" act="sv-del" id={sv.id} icon="trash" label="حذف الاستبيان" /></div> : null}
    </>,
  );
}
