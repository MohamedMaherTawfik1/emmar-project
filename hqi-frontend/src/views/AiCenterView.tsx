import type { ReactNode } from 'react';
import { hqi, useLegacyTick } from '../bridge/hqi';
import { Act } from '../components/Act';
import { Icon } from '../components/Icon';
import { PageHeader } from '../components/PageHeader';
import { AiOut } from '../components/AiParts';
import { gloss } from '../components/gloss';

/*
 * مركز الذكاء الاصطناعي للجودة — replaces legacy V.aic (its «المساعدون الذكيون» and «التجربة» tabs: the only two
 * the page opens; aicRender()'s other tabs serve other pages and stay in src/core/ai.ts).
 * Running an agent, approving or rejecting a recommendation and the pilot settings run the legacy actions.
 * Text that the original writes as one run is kept as one string, for the English UI's translator.
 */

const TABS: [string, string][] = [['agents', 'المساعدون الذكيون'], ['pilot', 'التجربة']];

export function AiCenterView() {
  useLegacyTick();
  const h = hqi();
  const AIC = h.AIC;
  if (!['agents', 'pilot'].includes(AIC.tab)) AIC.tab = 'agents';
  const set = (k: 'hotel' | 'days', v: string) => {
    if (k === 'days') AIC.days = Number(v); else AIC.hotel = v;
    h.updateView();
  };
  const canTab = h.canAct('aic-tab');

  return gloss(
    <>
      <PageHeader title="مركز الذكاء الاصطناعي للجودة" sub="AI QUALITY CENTER — المساعدون الذكيون الثمانية وتجربة التشغيل" />
      <Band />
      <div className="aic-tabs" role="tablist">
        {TABS.map(([k, l]) => (
          // switching tabs is the legacy «aic-tab» action (other pages open «التجربة» the same way)
          <button role="tab" key={k} className={AIC.tab === k ? 'on' : ''} aria-selected={AIC.tab === k} data-act="aic-tab" data-k={k} hidden={!canTab}>
            {l}
          </button>
        ))}
        <span className="aic-flt">
          <select aria-label="الفندق" value={AIC.hotel} onChange={(e) => set('hotel', e.target.value)}>
            <option value="">كل الفنادق</option>
            {h.hotels().map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
          <select aria-label="الفترة" value={String(AIC.days)} onChange={(e) => set('days', e.target.value)}>
            <option value="7">آخر 7 أيام</option>
            <option value="30">آخر 30 يوماً</option>
            <option value="90">آخر 90 يوماً</option>
          </select>
        </span>
      </div>
      {!h.loaded ? <div className="card empty">جارٍ تحميل البيانات…</div> : AIC.tab === 'pilot' ? <PilotTab /> : <AgentsTab />}
    </>,
  );
}

function Band() {
  const h = hqi();
  const p = h.aiPilot();
  const agents = h.AI_AGENTS.filter((a) => h.agentOn(a[0])).length;
  return gloss(
    <div className="aic-band">
      <span className="aic-band-ic"><Icon name="focus" /></span>
      <div>
        <b>{h.aiOn() ? 'الذكاء الاصطناعي يعمل' : 'الذكاء الاصطناعي موقوف'}</b>
        <small>{`${p ? `تجربة على ${p.hotels.map(h.hName).join('، ')}` : 'كل الفنادق'} · ${agents} من 8 مساعدين${h.aiCfg().auto?.onEvent ? ' · التحليل التلقائي مفعّل' : ''}`}</small>
      </div>
      <Act className="btn sm" act="ai-chat" icon="note" label="اسألي الذكاء الاصطناعي" />
    </div>,
  );
}

function OffNote() {
  if (hqi().aiOn()) return null;
  return gloss(
    <div className="alert warn">
      <Icon name="alert" />
      <div><b>الذكاء الاصطناعي موقوف</b>لوحة الأرقام والتنبيهات تعمل كالمعتاد. التشغيل من تبويب «الإعدادات».</div>
    </div>,
  );
}

/* ---------- the eight agents ---------- */
function AgentsTab() {
  const h = hqi();
  const AIC = h.AIC;
  const log = h.aicLog();
  return gloss(
    <>
      <OffNote />
      <div className="aic-agents">
        {h.AI_AGENTS.map(([k, name, en, ic, tasks]) => {
          const on = h.agentOn(k);
          const last = AIC.out[k] || log.find((x) => x.agent === k && !x.question);
          const busy = AIC.busy === k;
          return (
            <section className={`card aic-agent ${on ? '' : 'off'}`} key={k}>
              <div className="aic-ag-h">
                <span className="ic"><Icon name={ic} /></span>
                <div><b>{name}</b><small dir="ltr">{en}</small></div>
                <span className={`pill ${on ? 'ok' : 'neu'}`}>{on ? 'يعمل' : 'موقوف'}</span>
              </div>
              <ul className="aic-ul">{tasks.map((t) => <li key={t}>{t}</li>)}</ul>
              <div className="row-btns">
                <Act className="btn sm pri" act="aic-run" data={{ k }} icon="focus" label={busy ? 'جارٍ التحليل…' : 'تشغيل التحليل'} disabled={!on || busy} />
                {k === 'trn' && on ? <Act className="btn sm" act="aic-quiz" icon="training" label="إعداد اختبار تقييم" /> : null}
                {k === 'risk' ? <Act className="btn sm" act="aic-go" data={{ v: 'comp' }} icon="flag" label="سجل الامتثال" /> : null}
              </div>
              {last ? (
                <details className="aic-det" open={!!AIC.out[k]}>
                  <summary>{`آخر نتيجة · ${h.fDateY(String(last.at || '').slice(0, 10))}`}</summary>
                  <AiOut r={last} />
                </details>
              ) : null}
            </section>
          );
        })}
      </div>
    </>,
  );
}

/* ---------- pilot: one hotel first, measure accuracy, then roll out ---------- */
function PilotTab() {
  const h = hqi();
  const P = h.pilotStats();
  const cfg = h.aiCfg();
  const fbTotal = P.fb.ok + P.fb.bad;
  const pct = ([a, b]: [number, number]): ReactNode =>
    b ? <>{`${Math.round((a / b) * 100)}% `}<small className="note">{`(${a} من ${b})`}</small></> : '—';
  const steps: [string, boolean][] = [
    ['اختيار فندق التجربة', !!P.p],
    ['تفعيل التحليل التلقائي والمهام المجدولة', !!cfg.auto?.onEvent && !!(cfg.auto?.daily || cfg.auto?.weekly)],
    ['أسبوعان من التشغيل', !!P.p && P.days >= 14],
    ['التحقق من دقة النتائج (30 تقييماً على الأقل)', fbTotal >= 30],
    ['مراجعة الصلاحيات والأمان', !!cfg.secReviewAt],
    ['معالجة الملاحظات', !!cfg.notesDoneAt],
    ['التعميم على كل الفنادق', !!cfg.rolledOutAt],
  ];
  const pilotHotel = P.p?.hotels?.[0] || '';
  const accuracy = fbTotal ? P.fb.ok / fbTotal : null;

  return gloss(
    <>
      <section className="card">
        <h2>
          <Icon name="flag" />تجربة الذكاء الاصطناعي
          {P.p ? <span className="meta">{`${P.p.hotels.map(h.hName).join('، ')} · من ${h.fDateY(P.since)} · اليوم ${P.days} من 14`}</span> : null}
        </h2>
        {P.p ? null : (
          <div className="alert warn"><Icon name="alert" /><div><b>لم يُحدد فندق التجربة</b>التحليل التلقائي والتقارير المجدولة تعمل الآن على كل الفنادق.</div></div>
        )}
        {/* «pl-save» reads #pl_h and #pl_s; keyed on the saved values so a save elsewhere refreshes them */}
        <div className="fgrid" key={`${pilotHotel}|${P.p?.since || ''}`}>
          <label className="fld">فندق التجربة
            <select id="pl_h" defaultValue={pilotHotel}>
              <option value="">— كل الفنادق (بدون تجربة) —</option>
              {h.hotels().map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </label>
          <label className="fld">بداية التجربة<input type="date" id="pl_s" defaultValue={P.p?.since || h.today()} /></label>
        </div>
        <div className="mfoot" style={{ justifyContent: 'flex-start' }}>
          <Act className="btn pri" act="pl-save" icon="check" label="حفظ التجربة" />
          {P.p ? <Act className="btn gold" act="pl-roll" icon="repeat" label="تعميم على كل الفنادق" /> : null}
        </div>
        <p className="note">أثناء التجربة: التحليل التلقائي للشكاوى والملاحظات وأدلة الإغلاق والجولات، والتقارير المجدولة، والتذكيرات، تعمل لفندق التجربة فقط. لوحة الأرقام والتقارير اليدوية تبقى لكل الفنادق.</p>
      </section>
      <section className="kpis aic-k">
        <div className="card kpi">
          <span className="v num">{P.n.complaints + P.n.findings + P.n.closures + P.n.audits}</span><span className="l">تحليل تلقائي</span>
          <small className="note">{`${P.n.complaints} شكوى · ${P.n.findings} ملاحظة · ${P.n.closures} إغلاق · ${P.n.audits} جولة`}</small>
        </div>
        <div className={`card kpi ${accuracy == null ? '' : accuracy >= 0.8 ? 'ok' : 'warn'}`}>
          <span className="v num">{accuracy == null ? '—' : `${Math.round(accuracy * 100)}%`}</span><span className="l">دقة حسب تقييمك</span>
          <small className="note">{`${P.fb.ok} صحيح · ${P.fb.bad} خطأ`}</small>
        </div>
        <div className="card kpi"><span className="v num">{P.sched}</span><span className="l">تقارير مجدولة أُرسلت</span></div>
        <div className="card kpi">
          <span className="v num">{`${P.recs.ok}/${P.recs.ok + P.recs.no + P.recs.pending}`}</span><span className="l">توصيات معتمدة</span>
          <small className="note">{`${P.recs.no} مرفوضة · ${P.recs.pending} بانتظارك`}</small>
        </div>
      </section>
      <section className="card">
        <h2><Icon name="check" />التحقق من الدقة</h2>
        <div className="tbl-wrap">
          <table className="sla-t">
            <thead><tr><th>المقياس</th><th>التطابق</th><th>طريقة القياس</th></tr></thead>
            <tbody>
              <tr><td>نوع الشكوى</td><td className="num">{pct(P.cat)}</td><td>النوع المقترح = النوع المحفوظ في الشكوى</td></tr>
              <tr><td>القسم المسؤول</td><td className="num">{pct(P.dept)}</td><td>القسم المقترح = القسم المحفوظ</td></tr>
              <tr><td>قرار الإغلاق</td><td className="num">{pct(P.close)}</td><td>اقتراح «قبول/إعادة فحص» = ما قررتِه فعلاً</td></tr>
              <tr><td>تقييمك للاقتراحات</td><td className="num">{fbTotal ? pct([P.fb.ok, fbTotal]) : '—'}</td><td>زر 👍 / 👎 في كل صندوق اقتراح</td></tr>
            </tbody>
          </table>
        </div>
        <p className="note">الهدف قبل التعميم: 80% فأكثر في الدقة، و30 تقييماً على الأقل.</p>
      </section>
      <section className="card">
        <h2><Icon name="list" />خطوات المرحلة الرابعة</h2>
        {steps.map(([t, ok], i) => (
          <div className={`aic-rec ${ok ? 'ok' : ''}`} key={t}>
            <div><b>{`${i + 1}. ${t}`}</b></div>
            <span className="row-btns">
              {ok ? <span className="pill ok">تم</span>
                : i === 4 ? <Act className="btn sm" act="pl-step" data={{ k: 'secReviewAt' }} label="تمت المراجعة" />
                : i === 5 ? <Act className="btn sm" act="pl-step" data={{ k: 'notesDoneAt' }} label="تمت المعالجة" />
                : <span className="pill neu">لم يكتمل</span>}
            </span>
          </div>
        ))}
        <details className="aic-det">
          <summary>نتيجة مراجعة الصلاحيات والأمان</summary>
          <ul className="aic-ul">
            <li>مركز الذكاء الاصطناعي وسجل عملياته وإعداداته: لمدير الجودة (والسجل لمسؤول النظام)، مطبّق على الخادم.</li>
            <li>الذكاء الاصطناعي يضيف اقتراحاً فقط (حقل منفصل)، ولا يحذف ولا يعدّل الشكوى أو نتيجة الجولة أو حالة الإجراء، ولا يغلق شيئاً.</li>
            <li>التوصية تتحول لإجراء تصحيحي فقط بعد اعتمادك وحفظ النموذج.</li>
            <li>يُرسل للذكاء الاصطناعي أرقام مجمّعة، ونص الشكوى أو الملاحظة بعد حذف الجوالات والإيميلات، وصور الملاحظة عند تحليلها. لا تُرسل أسماء النزلاء أو جوالاتهم من السجلات.</li>
            <li>التقارير المعتمدة تظهر لكل مدير بحسب فنادقه فقط (مطبّق على الخادم).</li>
            <li>زر الإيقاف في الإعدادات يوقف كل عمليات الذكاء الاصطناعي، وتبقى المنصة تعمل.</li>
          </ul>
        </details>
      </section>
    </>,
  );
}
