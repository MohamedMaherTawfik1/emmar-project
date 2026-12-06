import { useState } from 'react';
import { hqi } from '../bridge/hqi';
import { Icon } from '../components/Icon';
import { DelBtn, Seg } from './ComplaintModals';
import { RepHotels } from './MessageModals';
import { AirLinks } from './WalkModals';

/*
 * Dialogs of work orders, scheduled rounds, the personal day plan, my tasks, the management reports, publishing a
 * report, and suppliers (legacy woForm, schedForm, planForm, mtForm, gwForm, rdForm, mrForm, pubForm, supForm,
 * supEval), with the same markup and ids. The legacy function that opens each one wires it right after. In «تخصيص
 * جدولي» the day's periods are React (adding and removing a period); the save reads them from the page as before.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const Opts = ({ list }: { list: (string | [string, string])[] }) => (
  <>{list.map((v) => { const [k, l] = Array.isArray(v) ? v : [v, v]; return <option value={k} key={k}>{l}</option>; })}</>
);
const hotelOpts = () => hqi().hotels().map((x) => [x.id, x.name] as [string, string]);

/* ---------- work orders ---------- */
export function WoForm({ w, isNew }: { w: Any; isNew: boolean }) {
  const h = hqi() as Any;
  return (
    <>
      <h3>{isNew ? 'أمر صيانة جديد' : `أمر صيانة رقم ${w.no}`}</h3>
      <form id="frm" className="fgrid">
        <label className="fld">الفندق<select id="w_h" defaultValue={w.hotel}><Opts list={hotelOpts()} /></select></label>
        <label className="fld">الموقع (غرفة، طابق، مرفق)<input id="w_l" required defaultValue={w.location} /></label>
        <label className="fld full">وصف العطل<textarea id="w_i" required defaultValue={w.issue} /></label>
        <label className="fld">النوع<select id="w_c" defaultValue={w.category}><Opts list={h.WO_CATS} /></select></label>
        <label className="fld">الأولوية<select id="w_p" defaultValue={w.priority}><Opts list={Object.keys(h.WO_PRI).map((k) => [k, `${k} (خلال ${h.WO_PRI[k]} ساعة)`] as [string, string])} /></select></label>
        <label className="fld">المسند إليه (فني أو فريق)<input id="w_a" defaultValue={w.assignee} placeholder="مثال: فني التكييف" /></label>
        <label className="fld">الحالة<select id="w_s" defaultValue={w.status}><Opts list={h.WO_ST} /></select></label>
        <label className="fld full">ملاحظات الإنجاز<input id="w_n" defaultValue={w.doneNote || ''} /></label>
        {/* «قبل / بعد» photos: drawn and redrawn by legacy (phStrip, bindPhStrips) */}
        {isNew ? <p className="note full" style={{ margin: 0 }}>تُضاف صور قبل/بعد بعد الحفظ.</p> : <div className="full cph" id="woPh" />}
        <div className="mfoot full"><button className="btn pri" type="submit">حفظ</button><button className="btn" type="button" data-act="x">إغلاق</button>{!isNew ? <DelBtn col="workorders" id={w.id} /> : null}</div>
      </form>
    </>
  );
}

/* ---------- scheduled rounds ---------- */
export function SchedForm({ s, isNew }: { s: Any; isNew: boolean }) {
  const h = hqi() as Any;
  const cls = h.S.checklists.filter((c: Any) => !c.archived && (h.can('sop') || c.kind !== 'sop') && (h.can('rounds') || c.kind === 'sop')).sort((a: Any, b: Any) => (a.order || 99) - (b.order || 99));
  const mem = h.can('users') ? h.RAW.members.filter((m: Any) => !m.removed && m.active !== false && (m.role === 'admin' || (h.roleDefs()[m.role] && h.permsOf(m.role).includes('rounds')))) : [];
  const x = isNew ? null : h.schState(s);
  return (
    <>
      <h3>{isNew ? 'جدولة جولة' : 'جولة مجدولة'}</h3>{x ? <p><span className={`pill ${x.cls}`}>{x.label}</span></p> : null}
      <form id="frm" className="fgrid">
        <label className="fld">التاريخ<input type="date" id="s_d" required defaultValue={s.date} /></label>
        <label className="fld">الفندق<select id="s_h" defaultValue={s.hotel}><Opts list={hotelOpts()} /></select></label>
        <label className="fld full">قائمة التحقق<select id="s_c" required defaultValue={s.checklistId}><Opts list={cls.map((c: Any) => [c.id, `${c.title}${c.hotel ? ` · ${h.hName(c.hotel)}` : ''}`] as [string, string])} /></select></label>
        <label className="fld">القسم المستهدف<select id="s_dp" defaultValue={s.dept || ''}><Opts list={[['', 'حسب قائمة التحقق'], ...h.DEPTS.map((d: string) => [d, d] as [string, string])]} /></select></label>
        <label className="fld">المسؤول عن الجولة{mem.length
          ? <select id="s_a" defaultValue={s.assignee}><option value="">أي شخص</option><Opts list={mem.map((m: Any) => [m.id, m.name || m.email] as [string, string])} /></select>
          : <input id="s_an" defaultValue={s.assigneeName} placeholder="اسم المسؤول" />}</label>
        <label className="fld">تكرار<select id="s_r" disabled={!isNew} defaultValue="0"><option value="0">مرة واحدة</option><option value="7">أسبوعياً لمدة شهر</option><option value="14">كل أسبوعين لمدة شهرين</option><option value="30">شهرياً لمدة 3 أشهر</option></select></label>
        <label className="fld full">ملاحظات<input id="s_n" defaultValue={s.notes || ''} /></label>
        <div className="mfoot full">
          {!isNew && !s.auditId ? <button className="btn gold" type="button" data-act="sch-start" data-id={s.id}><Icon name="rounds" />ابدأ الجولة الآن</button> : null}
          {s.auditId ? <button className="btn gold" type="button" data-act="open-audit" data-id={s.auditId}><Icon name="rounds" />فتح الجولة</button> : null}{' '}
          <button className="btn pri" type="submit">حفظ</button><button className="btn" type="button" data-act="x">إغلاق</button>{!isNew ? <button className="btn danger" type="button" data-act="sch-del" data-id={s.id}><Icon name="trash" />حذف</button> : null}
        </div>
      </form>
    </>
  );
}

/* ---------- my day plan ---------- */
type Block = { s?: string; e?: string; title?: string; brk?: boolean };
const blockKeys = new WeakMap<object, number>();
let blockN = 0;
const blockKey = (b: object) => { if (!blockKeys.has(b)) blockKeys.set(b, ++blockN); return blockKeys.get(b)!; };

export function PlanForm({ days, blocks0 }: { days: Record<number, { field?: string; ana?: string }>; blocks0: Block[] }) {
  const h = hqi() as Any;
  const [blocks, setBlocks] = useState<Block[]>(() => blocks0.map((b) => ({ ...b })));
  const shown = (t?: string) => (t === '{field}' ? '{مهمة الميدان}' : t === '{ana}' ? '{مهمة المتابعة}' : t || '');
  return (
    <>
      <h3><Icon name="today" />تخصيص جدولي</h3><p className="note" style={{ marginTop: 0 }}>{'جدولك أنتِ فقط ولا يتغيّر لغيرك. اكتبي '}<b>{'{مهمة الميدان}'}</b>{' أو '}<b>{'{مهمة المتابعة}'}</b>{' في الفترة لتظهر فيها مهمة ذلك اليوم.'}</p>
      <form id="plF" noValidate><h4 style={{ margin: '6px 0' }}>مهام الأسبوع</h4>
        <div className="pl-grid"><span /><b>مهمة الميدان</b><b>مهمة المتابعة</b>
          {h.WEEKDAYS.map((w: string, d: number) => { const def = h.DAY_BASE[d] || {}, o = days[d] || {}; return [
            <b key={`w${d}`}>{w}</b>,
            <input data-df={d} defaultValue={o.field || ''} placeholder={def.field || 'جولات الفنادق المحددة لهذا اليوم'} key={`f${d}`} />,
            <input data-da={d} defaultValue={o.ana || ''} placeholder={def.ana || '—'} key={`a${d}`} />,
          ]; })}
        </div>
        <h4 style={{ margin: '14px 0 6px' }}>فترات اليوم</h4>
        <div className="pl-blocks" id="plB">{blocks.map((x, i) => (
          <div className="pl-b" key={blockKey(x)}><input type="time" data-bs={i} defaultValue={x.s || ''} aria-label="من" /><input type="time" data-be={i} defaultValue={x.e || ''} aria-label="إلى" />
            <input data-bt={i} defaultValue={shown(x.title)} placeholder="عنوان الفترة" aria-label="عنوان الفترة" />
            <label className="pchk" style={{ margin: 0 }}><input type="checkbox" data-bb={i} defaultChecked={!!x.brk} /><span>استراحة</span></label>
            <button type="button" className="btn sm ghost" data-plrm="" aria-label="حذف" onClick={() => setBlocks((l) => l.filter((y) => y !== x))}><Icon name="trash" /></button></div>
        ))}</div>
        <div className="mfoot" style={{ justifyContent: 'flex-start' }}><button type="button" className="btn sm" id="plAdd" onClick={() => setBlocks((l) => [...l, { s: '', e: '', title: '' }])}><Icon name="plus" />فترة جديدة</button></div>
        <div className="mfoot"><button className="btn pri" type="submit"><Icon name="check" />حفظ جدولي</button><button className="btn" type="button" id="plReset">الجدول الافتراضي</button><button className="btn" type="button" data-act="x">إلغاء</button></div>
      </form>
    </>
  );
}

/* ---------- my tasks ---------- */
/** the fields of the other frequencies are hidden by the legacy sync() */
export function MtForm({ t, isNew }: { t: Any; isNew: boolean }) {
  const h = hqi() as Any;
  const pages = Object.entries(h.VIEWS).filter(([k]) => h.viewAllowed(k) && k !== 'account').map(([k, v]: [string, Any]) => [k, v.title] as [string, string]);
  const f = t.freq;
  return (
    <>
      <h3>{isNew ? 'مهمة جديدة' : 'تعديل المهمة'}</h3>
      <form id="mtF" className="fgrid">
        <label className="fld full">المهمة<input id="t_t" required maxLength={120} defaultValue={t.title} placeholder="مثال: مراجعة الشكاوى المفتوحة" /></label>
        <label className="fld">التكرار<select id="t_f" defaultValue={t.freq}><Opts list={Object.entries(h.FREQ) as [string, string][]} /></select></label>
        <label className="fld" data-f="weekly" hidden={f !== 'weekly'}>اليوم<select id="t_wd" defaultValue={String(t.wd)}><Opts list={h.WEEKDAYS.map((w: string, i: number) => [String(i), w] as [string, string])} /></select></label>
        <label className="fld" data-f="monthly" hidden={f !== 'monthly'}>يوم الشهر<select id="t_md" defaultValue={String(t.md)}><Opts list={[...Array.from({ length: 28 }, (_, i) => [String(i + 1), String(i + 1)] as [string, string]), ['last', 'آخر يوم في الشهر']]} /></select></label>
        <label className="fld" data-f="yearly" hidden={f !== 'yearly'}>الشهر<select id="t_ym" defaultValue={String(t.ym)}><Opts list={h.MONTHS_AR.map((m: string, i: number) => [String(i + 1), m] as [string, string])} /></select></label>
        <label className="fld" data-f="yearly" hidden={f !== 'yearly'}>اليوم<input id="t_yd" type="number" min="1" max="31" defaultValue={t.yd} /></label>
        <label className="fld" data-f="once" hidden={f !== 'once'}>التاريخ<input id="t_dt" type="date" defaultValue={t.date || h.today()} /></label>
        <label className="fld">من الساعة (اختياري)<input id="t_tm" type="time" defaultValue={t.time || ''} /></label>
        <label className="fld">إلى الساعة (اختياري)<input id="t_te" type="time" defaultValue={t.end || ''} /></label>
        <label className="fld">رابط لصفحة (اختياري)<select id="t_go" defaultValue={t.go || ''}><option value="">بدون</option><Opts list={pages} /></select></label>
        <label className="fld full">ملاحظة أو المخرج المطلوب (اختياري)<input id="t_n" maxLength={160} defaultValue={t.note || ''} /></label>
        <div className="mfoot full"><button className="btn pri" type="submit">حفظ</button><button className="btn" type="button" data-act="x">إلغاء</button></div>
      </form>
    </>
  );
}

/* ---------- management reports ---------- */
/** reviews and courtesy calls over a period; legacy fills the summary (#gw_s) and the quick-period buttons */
export function GwForm() {
  const h = hqi() as Any;
  const sat = h.cwSat(h.NOW), f0 = h.ymd(h.addDays(sat, -7)), t0 = h.ymd(h.addDays(sat, -1)), b = h.bossCfg(), hs = h.hotels(), max = h.ymd(h.addDays(sat, 6));
  return (
    <>
      <h3><Icon name="reviews" />تقرير التقييمات ومكالمات المجاملة</h3><AirLinks ks={['guest']} />
      <p className="note" style={{ marginTop: 0 }}>اختاري الفترة (أسبوع أو أكثر)، وتُقارن بنفس عدد الأيام قبلها مباشرة. لوحة متابعة PowerPoint بالأرقام والرسوم، وملخص PDF، وخطة عمل Excel بالحلول لكل قسم.</p>
      <div className="fgrid"><label className="fld">من<input type="date" id="gw_f" defaultValue={f0} max={max} /></label><label className="fld">إلى<input type="date" id="gw_t" defaultValue={t0} max={max} /></label>
        <label className="fld">مقارنة بـ: من<input type="date" id="gw_cf" defaultValue={h.ymd(h.addDays(sat, -14))} /></label><label className="fld">إلى<input type="date" id="gw_ct" defaultValue={h.ymd(h.addDays(sat, -8))} /></label>
        <div className="fld full"><span>اختيار سريع (الأسبوع من السبت إلى الجمعة)</span><div className="seg" role="group">{([['هذا الأسبوع', 0], ['الأسبوع الماضي', 1], ['آخر أسبوعين', 2], ['آخر 4 أسابيع', 4]] as const).map(([t, n]) => <button type="button" data-gwq={n} key={n}>{t}</button>)}</div></div>
        <label className="fld">الفندق<select id="gw_h" defaultValue={hs[0]?.id || ''}><Opts list={hotelOpts()} />{hs.length > 1 ? <option value="*">كل الفنادق — ملف مستقل لكل فندق</option> : null}</select></label>
        <label className="fld">إيميل الرئيس<input id="gw_be" dir="ltr" defaultValue={b.email || ''} placeholder="name@company.com" /></label></div>
      <p className="note" id="gw_s" style={{ margin: '8px 0 0' }} />
      <div className="mfoot"><button className="btn pri" data-act="gw-pptx"><Icon name="download" />لوحة المتابعة PowerPoint</button><button className="btn" data-act="gw-pdf"><Icon name="download" />ملخص PDF</button><button className="btn" data-act="gw-plan"><Icon name="download" />خطة العمل Excel</button>
        {h.OTPCFG.mail ? <button className="btn gold" data-act="gw-send"><Icon name="mail" />إرسال للرئيس</button> : null}{h.canPub() ? <button className="btn gold" type="button" data-act="pub-from" data-k="gw"><Icon name="check" />اعتماد ونشر للمدراء</button> : null}<button className="btn" data-act="x">إغلاق</button></div>
    </>
  );
}

export function RdForm() {
  const h = hqi() as Any;
  return (
    <>
      <h3><Icon name="reviews" />التقرير اليومي للتقييمات</h3><p className="note" style={{ marginTop: 0 }}>نفس أرقام التقرير اللي يوصل بالإيميل كل صباح. PowerPoint للتعديل، أو PDF جاهز للإرسال.</p>
      <div className="fgrid"><label className="fld">اليوم<input type="date" id="rd_d" defaultValue={h.ymd(h.addDays(h.NOW, -1))} max={h.today()} /></label>
        <label className="fld">الفندق<select id="rd_h" defaultValue=""><option value="">كل الفنادق (كل فندق لحاله)</option><Opts list={hotelOpts()} /></select></label></div>
      <p id="rd_s" className="note" /><div className="mfoot"><button className="btn pri" type="button" id="rd_pp"><Icon name="download" />PowerPoint للتعديل</button><button className="btn" type="button" id="rd_pd"><Icon name="download" />PDF</button>
        {h.canPub() ? <button className="btn gold" type="button" data-act="pub-from" data-k="rd"><Icon name="check" />اعتماد ونشر للمدراء</button> : null}<button className="btn" type="button" data-act="x">إلغاء</button></div>
    </>
  );
}

export function MrForm() {
  const h = hqi() as Any;
  const ms: string[] = h.kpiMonths(), prev = h.shiftMonth(h.today().slice(0, 7), -1), def = ms.includes(prev) ? prev : ms[0], b = h.bossCfg();
  const notify = (h.RAW.settings || []).find((x: Any) => x.id === 'notify') || {};
  return (
    <>
      <h3><Icon name="report" />التقرير الشهري للإدارة</h3><AirLinks ks={['monthly']} />
      <p className="note" style={{ marginTop: 0 }}>تقرير شامل للمنصة كلها لشهر كامل: الملخص التنفيذي مع المقارنة بالشهر السابق، مقارنة الفنادق، أداء الأقسام، وصفحة لكل قسم بما عنده، وأبرز ما تكرر والتوصيات.</p>
      <div className="fgrid"><RepHotels /><label className="fld">الشهر<select id="mr_m" defaultValue={def}>{ms.map((x) => <option value={x} key={x}>{`${h.monthName(x)}${x === h.today().slice(0, 7) ? ' (حتى اليوم)' : ''}`}</option>)}</select></label>
        <label className="fld">اسم الرئيس (للتحية في الإيميل)<input id="mr_bn" maxLength={80} defaultValue={b.name || ''} placeholder="مثال: الدكتور/ ..." /></label>
        <label className="fld full">إيميل الرئيس<input id="mr_be" dir="ltr" defaultValue={b.email || ''} placeholder="name@company.com" /></label>
        <label className="pchk full"><input type="checkbox" id="mr_auto" defaultChecked={!!notify.monthlyAuto} /><span>إرسال تلقائي كل شهر: أول ما تفتح المنصة بعد بداية الشهر يُرسَل تقرير الشهر السابق للرئيس</span></label>
        <label className="pchk full"><input type="checkbox" id="mr_wauto" defaultChecked={!!notify.weeklyAuto} /><span>إرسال تلقائي كل أسبوع: أول ما تفتح المنصة بعد نهاية الأسبوع يُرسَل التقرير الأسبوعي المفصل للرئيس</span></label></div>
      <p className="note" id="mr_s" style={{ margin: '8px 0 0' }} />
      <div className="mfoot"><button className="btn pri" data-act="mr-send"><Icon name="mail" />إرسال للرئيس</button><button className="btn" data-act="wk-send"><Icon name="mail" />إرسال الأسبوعي للرئيس</button><button className="btn" data-act="mr-pdf"><Icon name="download" />تنزيل PDF</button>
        {h.canPub() ? <button className="btn gold" type="button" data-act="pub-from" data-k="mr"><Icon name="check" />اعتماد ونشر للمدراء</button> : null}<button className="btn" data-act="x">إغلاق</button></div>
    </>
  );
}

/** approving a report and publishing it to the managers (legacy pubForm) */
export function PubForm({ title, list }: { title: string; list: { hotel?: string; period: string }[] }) {
  const h = hqi() as Any;
  return (
    <>
      <h3><Icon name="check" />اعتماد التقرير ونشره</h3><p className="note" style={{ marginTop: 0 }}><b>{title}</b>{` — ${list.map((x) => (x.hotel ? h.hName(x.hotel) : 'كل الفنادق')).join('، ')} · ${list[0].period ?? ''}`}</p>
      <p className="note">بعد الاعتماد يظهر التقرير كما هو الآن في صفحة «التقارير المعتمدة» لمن تختارينه، كل مدير يرى تقارير فنادقه فقط. لا يتغير التقرير المنشور حتى لو تغيّرت البيانات بعدها.</p>
      <div className="fld"><span>يظهر لـ</span>{h.PUB_AUD.map(([k, l]: [string, string]) => <label className="pchk" key={k}><input type="checkbox" className="pub-aud" value={k} defaultChecked /><span>{l}</span></label>)}</div>
      <label className="fld full">{'ملاحظة مع التقرير '}<small>(اختياري)</small><textarea id="pub_n" rows={2} placeholder="مثال: نرجو التركيز على بند الصيانة هذا الأسبوع" /></label>
      <p className="note" id="pub_s" /><div className="mfoot"><button className="btn pri" id="pub_go"><Icon name="check" />اعتماد ونشر</button><button className="btn" data-act="x">إلغاء</button></div>
    </>
  );
}

/* ---------- suppliers ---------- */
export function SupForm({ x, isNew }: { x: Any; isNew: boolean }) {
  const h = hqi() as Any;
  return (
    <>
      <h3>{isNew ? 'مورد جديد' : 'تعديل المورد'}</h3>
      <form id="spF" className="fgrid" noValidate>
        <label className="fld">اسم المورد<input id="sp_n" maxLength={80} defaultValue={x.name || ''} required /></label>
        <label className="fld">الفئة<select id="sp_c" defaultValue={x.category}><Opts list={h.SUP_CATS} /></select></label>
        <label className="fld full">التواصل (الشخص، الجوال، الإيميل)<input id="sp_ct" maxLength={140} defaultValue={x.contact || ''} /></label>
        <div className="mfoot full"><button className="btn pri" type="submit">حفظ</button><button className="btn" type="button" data-act="x">إلغاء</button><DelBtn col="suppliers" id={x.id} /></div>
      </form>
    </>
  );
}

export function SupEval({ name }: { name: string }) {
  const h = hqi() as Any;
  return (
    <>
      <h3><Icon name="flag" />{`تقييم ${name}`}</h3>
      <form id="seF" className="fgrid" noValidate>
        <label className="fld">تاريخ التقييم<input type="date" id="se_d" defaultValue={h.today()} /></label><label className="fld">الفندق<select id="se_h" defaultValue=""><option value="">كل الفنادق</option><Opts list={hotelOpts()} /></select></label>
        {h.SUP_CRIT.map(([k, t]: [string, string]) => <div className="fld full" key={k}><span>{t}</span><Seg name={`c_${k}`} list={[1, 2, 3, 4, 5]} val="" cls="score" /></div>)}
        <label className="fld full">ملاحظات<textarea id="se_n" placeholder="مثال: تأخر التوريد مرتين هذا الشهر" /></label>
        <p className="note full" id="seS" style={{ margin: 0 }} />
        <div className="mfoot full"><button className="btn pri" type="submit">حفظ التقييم</button><button className="btn" type="button" data-act="x">إلغاء</button></div>
      </form>
    </>
  );
}
