import { memo, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { usePart } from '../shell/store';
import { hqi, type Doc } from '../bridge/hqi';
import { Btn } from './Btn';
import { Icon } from './Icon';
import { Mix } from './Mix';
import { gloss } from './gloss';

/*
 * The settings forms (legacy accStaticFill, listsHtml, notifyHtml, svcHtml), with the same markup and the same ids.
 *
 * Their inputs are uncontrolled on purpose: the legacy save handlers read the form from the page (document-level
 * `submit` listeners for #lsF and #ntF, and `data-act` buttons for the rest), so saving, testing, importing,
 * purging and the password change keep one implementation. A form is drawn once and React leaves it alone while
 * it is open — the legacy handlers write their status lines (#oS, #mS, #ntS, #impS, #pgS…) and button states into
 * it — and draws it afresh when the saved values change and the user isn't typing in it, as the legacy page did.
 */

const setting = (id: string) => ((hqi().RAW.settings || []).find((x) => x.id === id) || {}) as Doc & Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const gatedAct = (act: string) => hqi().ROLE !== 'admin' && !hqi().canAct(act);

/** keeps a form as drawn while the user works in it; returns a key that changes when it should be drawn again */
function useFormKey(formId: string, snap: string, extra = 0) {
  const keep = useRef(snap);
  if (!document.activeElement?.closest?.(`#${formId}`)) keep.current = snap;
  return `${keep.current}#${extra}`;
}

/* ---------- the fixed forms of «حسابي», «الدخول والرسائل», «هوية الموقع», «البيانات» ---------- */

/** drawn once per visit to the section, like legacy shell(); legacy accStaticBind wires the password and logo handlers */
export const StaticForms = memo(function StaticForms({ tab }: { tab: string }) {
  useLayoutEffect(() => { hqi().accStaticBind(tab); }, [tab]);
  const body = tab === 'me' ? (hqi().NOACCESS ? null : <MeSecurity />) : tab === 'otp' ? <OtpForms /> : tab === 'brand' ? <BrandForm /> : tab === 'data' ? <DataForms /> : null;
  return <div id="accStatic">{body}</div>;
});

function MeSecurity() {
  const h = hqi();
  const pwOpen = !!h.MEMBER?.mustChange;
  return gloss(
    <section className="card set-list"><h2><Icon name="lock" />الأمان والتفضيلات</h2>
      <div className="set-row"><div><b>كلمة المرور</b></div><button className="btn sm" type="button" data-act="pw-toggle" hidden={pwOpen || gatedAct('pw-toggle')}><Icon name="edit" />تغيير</button></div>
      <div className="set-pw" id="pwBox" hidden={!pwOpen}><form id="pwF" className="fgrid">
        {h.OTP_LOGIN ? <p className="note full" style={{ margin: 0 }}>دخلت برمز الجوال، فلا تحتاج كلمة المرور الحالية.</p>
          : <label className="fld full">كلمة المرور الحالية<input type="password" id="pwC" required autoComplete="current-password" dir="ltr" /></label>}
        <label className="fld">كلمة المرور الجديدة<input type="password" id="pwN" required autoComplete="new-password" dir="ltr" /></label>
        <label className="fld">تأكيد كلمة المرور الجديدة<input type="password" id="pwN2" required autoComplete="new-password" dir="ltr" /></label>
        <ul className="pw-rules full" id="pwRules" aria-live="polite">{h.PW_RULES.map(([t], i) => <li data-i={i} key={i}>{t}</li>)}</ul>
        <div className="mfoot full"><button className="btn pri" type="submit">حفظ كلمة المرور</button><button className="btn" type="button" data-act="pw-toggle" hidden={gatedAct('pw-toggle')}>إلغاء</button></div>
      </form></div>
      <div id="mePrefs"><MePrefs /></div><InstallRow />
    </section>,
  );
}

/* language and theme (legacy mePrefsRows) */
function MePrefs() {
  usePart('prefs'); // redrawn with the theme and language buttons (legacy renderPrefs)
  const h = hqi();
  const d = h.isDark();
  const seg = (act: string, on: boolean, a: string, b: string, ia: string, ib: string) => (
    <div className="seg" role="group">{([[a, ia, !on], [b, ib, on]] as const).map(([t, ic, cur]) => (
      cur ? <button type="button" aria-pressed="true" key={t}><Icon name={ic} />{t}</button>
        : <button type="button" data-act={act} aria-pressed="false" key={t}><Icon name={ic} />{t}</button>
    ))}</div>
  );
  return gloss(
    <>
      <div className="set-row"><div><b>اللغة</b></div><div className="seg" role="group" data-notr="">
        {h.LANG === 'ar' ? <button type="button" aria-pressed="true">العربية</button> : <button type="button" data-act="lang" aria-pressed="false">العربية</button>}
        {h.LANG === 'en' ? <button type="button" aria-pressed="true">English</button> : <button type="button" data-act="lang" aria-pressed="false">English</button>}
      </div></div>
      <div className="set-row"><div><b>المظهر</b></div>{seg('theme', d, h.trText('فاتح'), h.trText('داكن'), 'sun', 'moon')}</div>
    </>,
  );
}

/* installing the phone app (legacy meInstallRow) */
function InstallRow() {
  const h = hqi();
  if (h.isStandalone()) return gloss(<div className="set-row"><div><b>تطبيق الجوال</b></div><span className="pill ok"><Icon name="check" />مثبّت</span></div>);
  const ios = h.isIOS(), evt = !!h.INSTALL_EVT;
  return gloss(
    <div className="set-row"><div><b>تطبيق الجوال</b>{ios ? <small>Safari ← زر المشاركة ⬆︎ ← «إضافة إلى الشاشة الرئيسية»</small> : null}</div>
      {ios ? null : <>
        <button className="btn sm pri" data-act="app-install" data-install="" hidden={!evt || gatedAct('app-install')}><Icon name="download" />تثبيت</button>
        {evt ? null : <span className="note" style={{ fontSize: 12.5 }}>من قائمة المتصفح ⋮ ← «تثبيت التطبيق»</span>}
      </>}
    </div>,
  );
}

const LtrB = ({ t }: { t: string }) => <b dir="ltr">{t}</b>;

function OtpForms() {
  const h = hqi();
  const p = setting('public');
  const mem = h.RAW.members.filter((x) => !x.removed), withPh = mem.filter((x) => x.phone).length;
  return gloss(
    <>
      <section className="card"><h2><Icon name="mail" />الرسائل والتحقق (Authentica)</h2>
        <p className="note" style={{ marginTop: 0 }}>بعد ربط خدمة الرسائل: يدخل الموظف برمز يصله على واتساب أو SMS بدل كلمة المرور، وتعمل أدوات مسؤول النظام (تعيين كلمة مرور أي موظف وحذف الحسابات).</p>
        <div className="fgrid"><label className="fld full">رابط خدمة الرسائل (من Cloudflare)<input id="oU" dir="ltr" defaultValue={p.otpUrl || ''} placeholder="https://emaar-otp.xxxx.workers.dev" /></label>
          <label className="pchk full"><input type="checkbox" id="oOn" defaultChecked={!!p.otpOn} /><span>إظهار «الدخول برمز يصل على جوالك» في شاشة الدخول</span></label></div>
        <div className="mfoot" style={{ justifyContent: 'flex-start' }}><Btn act="otp-save" className="btn pri"><Icon name="check" />حفظ</Btn><Btn act="otp-test" className="btn"><Icon name="repeat" />اختبار الاتصال</Btn></div>
        <p className="note" id="oS" />
        <div className={`alert ${withPh ? 'ok' : 'warn'}`}><Icon name="user" /><div><b>{`${withPh} من ${mem.length} موظف لهم رقم جوال`}</b>أضيفي رقم الجوال لكل موظف من «المستخدمون ← تعديل» ليستطيع الدخول بالرمز.</div></div>
      </section>
      <section className="card"><h2><Icon name="mail" />الإرسال بالإيميل (من Gmail المنصة)</h2>
        <p className="note" style={{ marginTop: 0 }}>بعد التفعيل: إرسال تقارير الجولات والتقارير الأسبوعية والشهرية مع ملف PDF، وإرسال بيانات الدخول، إلى <b>أي بريد</b> حتى لو لم يكن مسجّلاً، والدخول برمز يصل على إيميل الموظف.</p>
        <label className="pchk"><input type="checkbox" id="mOn" defaultChecked={!!p.mailOn} /><span>تفعيل الإرسال بالإيميل وإظهار «الدخول برمز يصل على إيميلك» في شاشة الدخول</span></label>
        <div className="mfoot" style={{ justifyContent: 'flex-start' }}><Btn act="mail-save" className="btn pri"><Icon name="check" />حفظ</Btn></div>
        <div className="fgrid" style={{ marginTop: 6 }}><label className="fld">رسالة تجريبية إلى<input id="mT" dir="ltr" type="email" placeholder="name@example.com" defaultValue={h.ME.email || ''} /></label>
          <div style={{ alignSelf: 'end' }}><Btn act="mail-test" className="btn"><Icon name="mail" />إرسال رسالة تجريبية</Btn></div></div>
        <p className="note" id="mS" />
        <details className="set-steps-in"><summary>خطوات الإعداد (للمرجع)</summary><ol className="steps">
          <li><b>Gmail المنصة:</b> سجّلي الدخول بحساب Gmail الخاص بالمنصة، وافتحي <LtrB t="script.google.com" /> ← New project ← الصقي محتوى الملف <LtrB t="Code.gs" /> ← احفظي.</li>
          <li><b>السر:</b> اختاري الدالة <LtrB t="setup" /> ← Run ← وافقي على الصلاحيات ← انسخي «السر» من Execution log.</li>
          <li><b>النشر:</b> Deploy ← New deployment ← Web app ← Execute as: <b>Me</b> ، Who has access: <b>Anyone</b> ← Deploy ← انسخي رابط Web app.</li>
          <li><b>Cloudflare:</b> Worker <LtrB t="emaar-otp" /> ← حدّثي الكود بالملف الجديد ← Settings ← Variables and Secrets ← أضيفي <LtrB t="MAIL_HOOK_URL" /> (Text = رابط Web app) و <LtrB t="MAIL_HOOK_SECRET" /> (Secret = السر).</li>
          <li>فعّلي الخيار أعلاه ← حفظ ← رسالة تجريبية. الحد المجاني نحو 100 مستلم يومياً.</li>
        </ol></details>
      </section>
      <details className="card set-steps"><summary><Icon name="book" />خطوات إعداد خدمة الرسائل (مرة واحدة، للمرجع)</summary><ol className="steps">
        <li><b>مفتاح Authentica:</b> من لوحة Authentica ← API ← انسخي المفتاح (API Key). لا ترسليه لأحد.</li>
        <li><b>ملف حساب الخدمة من Firebase:</b> Firebase ← ⚙️ Project settings ← Service accounts ← <b>Generate new private key</b> ← يُنزَّل ملف JSON.</li>
        <li><b>Cloudflare (مجاني بدون بطاقة):</b> سجّلي في dash.cloudflare.com ← Workers &amp; Pages ← Create ← Hello World ← سمّيه <LtrB t="emaar-otp" /> ← Deploy ← Edit code ← الصقي محتوى الملف <LtrB t="worker.js" /> ← Deploy.</li>
        <li><b>الأسرار:</b> في نفس الـ Worker ← Settings ← Variables and Secrets ← Add: <LtrB t="AUTHENTICA_KEY" /> (المفتاح) و <LtrB t="FIREBASE_SA" /> (محتوى ملف JSON كاملاً) — نوعهما Secret. واختيارياً <LtrB t="OTP_CHANNEL" /> = whatsapp أو sms.</li>
        <li><b>الرابط:</b> انسخي رابط الـ Worker (ينتهي بـ workers.dev) وضعيه أعلاه ← حفظ ← اختبار الاتصال.</li>
      </ol></details>
    </>,
  );
}

function BrandForm() {
  const h = hqi();
  return gloss(
    <>
      <section className="card"><h2><Icon name="focus" />هوية الموقع</h2>
        <div className="brand-edit"><div className="brand-prev"><img className="logo" id="brLogo" src={h.brandLogo()} alt="" style={{ width: 110, height: 110, borderRadius: 20 }} /></div>
          <div className="fgrid" style={{ flex: 1, minWidth: 240 }}>
            <label className="fld full">اسم الشركة<input id="brName" maxLength={80} defaultValue={h.brandName()} /></label>
            <label className="fld">اسم المنصة<input id="brApp" maxLength={40} defaultValue={h.appName()} placeholder="مثال: الجودة" /></label>
            <label className="fld">المسمى الوظيفي في التوقيع<input id="brTitle" maxLength={60} defaultValue={h.signTitle()} placeholder="مثال: مدير الجودة" /></label>
            <label className="fld">خلفية الموقع<select id="brBg" defaultValue={h.BRAND.bg || ''}>{h.BG_OPTS.map(([k, t]) => <option value={k} key={k}>{t}</option>)}</select></label>
            <div className="fld full">شعار الشركة (صورة PNG أو JPG)<input type="file" id="brFile" accept="image/*" /></div>
            <div className="mfoot full"><Btn act="brand-save" className="btn pri"><Icon name="check" />حفظ الهوية</Btn><Btn act="brand-reset" className="btn">استعادة الشعار الافتراضي</Btn></div>
          </div></div>
        <p className="note" style={{ margin: '10px 0 0' }}>الاسم والشعار يظهران في القائمة وشاشة الدخول وكل التقارير المصدّرة، ولكل المستخدمين.</p>
      </section>
      <DemoCard />
    </>,
  );
}

/* the demo link (legacy demoCard); legacy demoStats() fills #dmStats */
function DemoCard() {
  const h = hqi();
  const p = setting('public'), c = h.demoCfg(p), open = h.demoOpen(p), link = location.origin + location.pathname + '?demo';
  return gloss(
    <section className="card" style={{ marginTop: 16 }}><h2><Icon name="lock" />النسخة التجريبية<span className={`pill ${open ? 'ok' : 'bad'}`} style={{ marginInlineStart: 8 }}>{open ? `مفتوحة حتى ${h.fDate(c.until)}` : 'مقفلة'}</span></h2>
      <p style={{ marginTop: 0 }}>رابط يعرض المنصة ببيانات وهمية لفندقين، بدون تسجيل دخول، ولا يصل لبياناتكم الحقيقية. أرسليه لمن تريدين أن يجرّب المنصة.</p>
      <div className="fgrid"><label className="fld full">الرابط<input id="dmLink" readOnly dir="ltr" defaultValue={link} /></label>
        <label className="fld">مدة الفتح<select id="dmDays" defaultValue="10">{([[3, '3 أيام'], [7, 'أسبوع'], [10, '10 أيام'], [30, 'شهر']] as const).map(([d, t]) => <option value={d} key={d}>{t}</option>)}</select></label>
        <div className="mfoot full">
          <Btn act="demo-copy" className="btn sm"><Icon name="copy" />نسخ الرابط</Btn>
          <Btn act="demo-open" className="btn sm pri"><Icon name="check" />{open ? 'تمديد الفتح' : 'فتح الرابط'}</Btn>
          {open ? <Btn act="demo-close" className="btn sm danger"><Icon name="lock" />قفل الآن</Btn> : null}
        </div></div>
      <p className="note" style={{ margin: '8px 0 0' }}>عند القفل أو انتهاء المدة تظهر لمن يفتح الرابط رسالة «النسخة التجريبية غير متاحة حالياً».</p>
      <div id="dmStats" className="note" style={{ marginTop: 10 }} />
    </section>,
  );
}

function DataForms() {
  const g = (k: string, t: string, d: string, on: boolean) => (
    <label className="chk"><input type="checkbox" data-pg={k} defaultChecked={on} /><span><b>{t}</b><br /><small className="note">{d}</small></span></label>
  );
  return gloss(
    <>
      <div className="grid2">
        <section className="card"><h2><Icon name="download" />نسخة احتياطية</h2>
          <p style={{ marginTop: 0 }}>نزّلي نسخة كاملة من كل بيانات الموقع في ملف واحد. احتفظي بها شهرياً، ويمكن استرجاعها من «استيراد البيانات».</p>
          <Btn act="backup" className="btn pri"><Icon name="download" />تنزيل نسخة احتياطية</Btn></section>
        <section className="card"><h2><Icon name="list" />استيراد البيانات</h2>
          <p style={{ marginTop: 0 }}>استرجعي نسخة احتياطية أو انقلي بيانات من ملف نسخة احتياطية (<b dir="ltr">.json</b>).</p>
          <div className="filters"><label className="fld">ملف البيانات<input type="file" id="impF" accept=".json,.gz,application/json,application/gzip" /></label><Btn act="imp-run" className="btn"><Icon name="plus" />استيراد</Btn></div>
          <p className="note" id="impS" style={{ margin: '10px 0 0' }}>الاستيراد آمن للتكرار: السجل الموجود بالرقم نفسه يُستبدل ولا يتكرر. حسابات المستخدمين لا تُنقل، وتُضاف من تبويب «المستخدمون».</p></section>
      </div>
      <section className="card"><h2><Icon name="trash" />مسح البيانات والبدء من جديد</h2>
        <p style={{ marginTop: 0 }}>اختاري ما تريدين مسحه. حسابات المستخدمين والصلاحيات لا تُمسح أبداً.</p>
        <div style={{ display: 'grid', gap: 12, margin: '12px 0' }}>
          {g('records', 'السجلات', 'الشكاوى، التقييمات، الإجراءات التصحيحية، الجولات ونتائجها وصورها، تحليلات السبب الجذري، التدريب', true)}
          {g('day', 'جدول «يومي»', 'المهام المنجزة، أولويات الغد، إغلاق الأيام', true)}
          {g('hotels', 'الفنادق', 'تحتاجين بعدها إضافة فنادقكم من تبويب «الفنادق»', false)}
          {g('checklists', 'قوائم التحقق وتدقيق SOP', 'الجاهزة: الأقسام، فحص الغرف، قائمة السلطان، وقوائم SOP الخمس من ملفكم', false)}
        </div>
        <label className="fld" style={{ maxWidth: 320 }}>للتأكيد اكتبي كلمة <b>مسح</b><input id="pgC" autoComplete="off" /></label>
        <div className="mfoot"><Btn act="purge-run" className="btn danger"><Icon name="trash" />مسح نهائي</Btn></div>
        <p className="note" id="pgS" style={{ margin: '10px 0 0' }}>المسح نهائي ولا يمكن التراجع عنه. نزّلي نسخة احتياطية قبله.</p>
      </section>
    </>,
  );
}

/* ---------- القوائم والأهداف (legacy listsHtml) ---------- */
export function ListsForm() {
  const h = hqi();
  const [n, setN] = useState(0);
  // «نوع جديد» and «استعادة القوائم الافتراضية» ask for a fresh form (legacy listsRedraw), synchronously so the
  // legacy handler can focus the new row right after
  useLayoutEffect(() => {
    h.ACC.listsRedraw = () => flushSync(() => setN((x) => x + 1));
    return () => { h.ACC.listsRedraw = undefined; };
  }, [h]);
  const snap = JSON.stringify([h.DEPTS, h.REQ_TYPES, setting('lists').staff, h.kpiStart(), h.KPIS.map((k) => k.target)]);
  return <ListsBody key={useFormKey('lsF', snap, n)} />;
}

const ListsBody = memo(function ListsBody() {
  const h = hqi();
  const DEPTS = h.DEPTS, REQ = h.REQ_TYPES;
  const rmGated = gatedAct('ls-rm');
  return gloss(
    <form id="lsF" className="stack" noValidate>
      <section className="card"><h2><Icon name="user" />الأقسام</h2><p className="note" style={{ marginTop: 0 }}>قسم في كل سطر. تظهر في الشكاوى والجولات والإجراءات التصحيحية.</p>
        <textarea id="lsDepts" rows={7} className="mail" style={{ minHeight: 150 }} defaultValue={DEPTS.join('\n')} /></section>
      <section className="card"><h2><Icon name="complaints" />أنواع الطلبات والشكاوى<span className="meta num">{REQ.length}</span></h2>
        <p className="note" style={{ marginTop: 0 }}>لكل نوع: القسم المسؤول، ومدة الحل المستهدفة (SLA) بالدقائق. اختيار النوع في نموذج الشكوى يعبّئ القسم والمدة تلقائياً.</p>
        <div className="ls-list" id="lsTypes">{REQ.map(([nm, d, sla], i) => (
          <div className="ls-row" key={i}><input data-ln={i} defaultValue={nm} placeholder="نوع الطلب" aria-label="نوع الطلب" />
            <select data-ld={i} aria-label="القسم المسؤول" defaultValue={d}>{DEPTS.map((x) => <option key={x}>{x}</option>)}{DEPTS.includes(d) ? null : <option>{d}</option>}</select>
            <label className="ls-sla"><input data-ls={i} type="number" min="5" max="10080" defaultValue={sla} aria-label="مدة الحل بالدقائق" /><span>دقيقة</span></label>
            <button className="btn sm ghost" type="button" data-act="ls-rm" data-i={i} aria-label="حذف" hidden={rmGated}><Icon name="trash" /></button></div>
        ))}</div>
        <div className="mfoot" style={{ justifyContent: 'flex-start' }}><button className="btn sm" type="button" data-act="ls-add" hidden={gatedAct('ls-add')}><Icon name="plus" />نوع جديد</button></div></section>
      <section className="card"><h2><Icon name="flag" />أسماء موظفي الخدمة</h2><p className="note" style={{ marginTop: 0 }}>اسم في كل سطر. يرصد الموقع ذكرهم في التقييمات الإيجابية ويعرضهم في «تقدير الموظفين».</p>
        <textarea id="lsStaff" rows={5} className="mail" style={{ minHeight: 110 }} placeholder={'سارة\nمحمد العتيبي'} defaultValue={(setting('lists').staff || []).join('\n')} /></section>
      <section className="card"><h2><Icon name="chart" />أهداف مؤشرات الأداء</h2><div className="fgrid">
        <label className="fld">بداية احتساب المؤشرات<input type="month" id="ls_ks" defaultValue={h.kpiStart()} /><small className="note">الأشهر قبلها لا تظهر ولا يُقارن بها (بيانات تجريبية)</small></label>
        {h.KPIS.filter((k) => k.kind === 'rate').map((k) => (
          <label className="fld" key={k.id}>{k.title}<span style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="number" min="1" max="100" data-kt={k.id} defaultValue={k.target} style={{ maxWidth: 110 }} /><span>%</span></span></label>
        ))}
      </div></section>
      <div className="mfoot" style={{ justifyContent: 'flex-start' }}><button className="btn pri" type="submit"><Icon name="check" />حفظ القوائم والأهداف</button><button className="btn" type="button" data-act="ls-reset" hidden={gatedAct('ls-reset')}>استعادة القوائم الافتراضية</button></div>
    </form>,
  );
});

/* ---------- التنبيهات والرسائل التلقائية (legacy notifyHtml) ---------- */
export function NotifyForm() {
  const h = hqi();
  const snap = JSON.stringify([setting('notify'), h.OTPCFG.mail, h.ME.email]);
  return <NotifyBody key={useFormKey('ntF', snap)} />;
}

const NotifyBody = memo(function NotifyBody() {
  const h = hqi();
  const n = setting('notify');
  const list = (v?: string[]) => (v || []).join('\n');
  const me = h.ME.email ? [h.ME.email] : [];
  const daily = n.deptMailMode === 'daily';
  const testBtn = (k: string, label: string) => (
    <button className="btn sm" type="button" data-act="nt-test-k" data-k={k} style={{ marginTop: 8 }} hidden={gatedAct('nt-test-k')}><Icon name="mail" />{label}</button>
  );
  const pb = n.photoBk;
  return gloss(
    <form id="ntF" className="stack" noValidate>
      {h.OTPCFG.mail ? null : <div className="alert warn"><Icon name="alert" /><div><b>الإرسال بالإيميل غير مفعّل</b>فعّليه أولاً من «الدخول والرسائل»، ثم ارجعي هنا.</div></div>}
      <section className="card"><h2><Icon name="today" />الملخص اليومي</h2>
        <label className="pchk"><input type="checkbox" id="nt_d" defaultChecked={!!n.digestOn} /><span>إرسال ملخص كل صباح: الشكاوى والإجراءات المتأخرة، الجولات بانتظار المراجعة، والتحقق من الفعالية — لكل فندق</span></label>
        <div className="fgrid" style={{ marginTop: 8 }}><label className="fld">الساعة (بتوقيت السعودية)<select id="nt_h" defaultValue={String(Number(n.digestHour) || 7)}>{[5, 6, 7, 8, 9, 10, 11].map((x) => <option value={x} key={x}>{`${x}:00 صباحاً`}</option>)}</select></label>
          <label className="fld full">يُرسل إلى (إيميل في كل سطر)<textarea id="nt_dt" rows={3} className="mail" style={{ minHeight: 80 }} dir="ltr" defaultValue={list(n.digestTo || me)} /></label></div>
        {n.lastDigest ? <p className="note" style={{ margin: '6px 0 0' }}>{`آخر ملخص أُرسل: ${h.fDateY(n.lastDigest)}`}</p> : null}</section>
      <section className="card"><h2><Icon name="reviews" />التقرير اليومي للتقييمات</h2>
        <label className="pchk"><input type="checkbox" id="nt_rv" defaultChecked={!!n.reviewDailyOn} /><span>إرسال تقرير كل صباح للإدارة عن يوم أمس، لكل فندق لحاله: مؤشر رضا النزلاء، والمؤشرات، والمنصات (التقييم وإجمالي التقييمات والجديدة)، والتقييمات الإيجابية والسلبية وماذا تم العمل معها، وأسباب السلبية</span></label>
        <div className="fgrid" style={{ marginTop: 8 }}><label className="fld">الساعة (بتوقيت السعودية)<select id="nt_rh" defaultValue={String(Number(n.reviewDailyHour) || 8)}>{[6, 7, 8, 9, 10, 11, 12].map((x) => <option value={x} key={x}>{`${x}:00 ${x < 12 ? 'صباحاً' : 'ظهراً'}`}</option>)}</select></label>
          <label className="fld full">يُرسل إلى (إيميل في كل سطر: الرئيس ومديرو الفنادق)<textarea id="nt_rt" rows={3} className="mail" style={{ minHeight: 80 }} dir="ltr" defaultValue={list(n.reviewDailyTo || me)} /></label>
          <label className="pchk full"><input type="checkbox" id="nt_rr" defaultChecked={n.reviewDailyRoles !== false} /><span>يصل أيضاً لحسابات <b>علاقات النزلاء</b> و<b>مساعد مدير المكاتب الأمامية</b> على إيميلاتهم، كل واحد بتقرير فندقه فقط</span></label></div>
        {n.lastReviewDaily ? <p className="note" style={{ margin: '6px 0 0' }}>{`آخر تقرير أُرسل: ${h.fDateY(n.lastReviewDaily)}`}</p> : null}
        <button className="btn sm" type="button" data-act="nt-test-rv" style={{ marginTop: 8 }} hidden={gatedAct('nt-test-rv')}><Icon name="mail" />إرسال تقرير التقييمات الآن (تجربة)</button></section>
      <section className="card"><h2><Icon name="mail" />إيميل الأقسام بالملاحظات</h2>
        <label className="pchk"><input type="checkbox" id="nt_dm" defaultChecked={n.deptMailOn !== false} /><span>لما تنرسل ملاحظات أو إجراءات تصحيحية لقسم، يوصل القسم <b>إيميل واحد</b> يجمعها، مع رابط «ملاحظات قسمي». يوصل لحسابات القسم في نفس الفندق، وإيميل القسم المحفوظ في «إرسال للأقسام». <b>العاجل</b> (حرج أو عالي الخطورة، أو موعده خلال 4 ساعات) يوصل فوراً.</span></label>
        <div className="fgrid" style={{ marginTop: 8 }}><label className="fld">وقت الإرسال<select id="nt_dmm" defaultValue={daily ? 'daily' : 'batch'}><option value="batch">بعد انتهاء الجولة (15 دقيقة بدون ملاحظة جديدة، وبحد أقصى 45 دقيقة)</option><option value="daily">مرة واحدة يومياً</option></select></label>
          {/* shown and hidden by the legacy change listener on #nt_dmm */}
          <label className="fld" id="nt_dmhw" hidden={!daily}>الساعة (للإرسال اليومي)<select id="nt_dmh" defaultValue={String(Number(n.deptMailHour) || 13)}>{Array.from({ length: 24 }, (_, x) => <option value={String(x)} key={x}>{`${h.pad(x)}:00`}</option>)}</select></label></div></section>
      <section className="card"><h2><Icon name="alert" />تذكير بالإدخالات الناقصة</h2>
        <label className="pchk"><input type="checkbox" id="nt_g" defaultChecked={!!n.gapOn} /><span>كل صباح (مع ساعة الملخص اليومي): لكل فندق لم يُسجِّل أمس قراءات المنصات أو الشكاوى أو مكالمات المجاملة، يُرسل تذكير لمدير الفندق ومدير التشغيل ومدير قطاع الغرف وللإيميلات التالية</span></label>
        <label className="fld full" style={{ marginTop: 8 }}>إيميلات الجودة (إيميل في كل سطر، فارغ = مستلمو الملخص اليومي)<textarea id="nt_gt" rows={2} className="mail" dir="ltr" defaultValue={list(n.gapTo || [])} /></label>
        {testBtn('gaps', 'إرسال التذكير الآن (تجربة)')}</section>
      <section className="card"><h2><Icon name="download" />النسخة الاحتياطية الأسبوعية</h2>
        <label className="pchk"><input type="checkbox" id="nt_b" defaultChecked={!!n.backupOn} /><span>نسخة احتياطية كاملة من البيانات تُرسل بالإيميل كل أسبوع (الساعة 6 صباحاً)، بنفس صيغة «تنزيل نسخة احتياطية» وتُسترجع من «استيراد». الصور لا تُضمَّن لكبر حجمها.</span></label>
        <div className="fgrid" style={{ marginTop: 8 }}><label className="fld">اليوم<select id="nt_bd" defaultValue={String(n.backupDay ?? 6)}>{([[6, 'السبت'], [0, 'الأحد'], [1, 'الاثنين'], [2, 'الثلاثاء'], [3, 'الأربعاء'], [4, 'الخميس'], [5, 'الجمعة']] as const).map(([v, l]) => <option value={v} key={v}>{l}</option>)}</select></label>
          <label className="fld full">تُرسل إلى (إيميل في كل سطر)<textarea id="nt_bt" rows={2} className="mail" dir="ltr" defaultValue={list(n.backupTo || me)} /></label></div>
        <label className="pchk" style={{ marginTop: 6 }}><input type="checkbox" id="nt_bdr" defaultChecked={n.backupDrive !== false} /><span>حفظ النسخة في Google Drive (مجلد «HQI - النسخ الاحتياطية» في حساب Gmail المرسِل، وتبقى آخر 26 نسخة) ويصل بالإيميل رابطها بدل المرفق</span></label>
        <label className="pchk" style={{ marginTop: 6 }}><input type="checkbox" id="nt_bph" defaultChecked={n.backupPhotos !== false} /><span>
          {`تضمين الصور: تُحفظ في Drive في ملفات «hqi-photos» منفصلة (أول مرة كل الصور على عدة أجزاء خلال ساعات، وبعدها الصور الجديدة فقط كل أسبوع)${pb ? ' · حُفظت ' : ''}`}
          {pb ? <><b className="num">{Number(pb.n) || 0}</b>{' صورة في '}<b className="num">{Number(pb.files) || 0}</b>{pb.pending ? ' ملف · ' : ' ملف'}{pb.pending ? <b>جارٍ الإكمال</b> : null}</> : null}
        </span></label>
        {n.lastBackup ? <p className="note" style={{ margin: '6px 0 0' }}>{`آخر نسخة أُرسلت: ${h.fDateY(n.lastBackup)}`}</p> : null}
        {testBtn('backup', 'إرسال نسخة الآن')}</section>
      <section className="card"><h2><Icon name="alert" />التصعيد التلقائي</h2>
        <label className="pchk"><input type="checkbox" id="nt_e" defaultChecked={!!n.escalateOn} /><span>إرسال إيميل فوري عندما تتجاوز شكوى مدة الحل (SLA) أو يتأخر إجراء تصحيحي عن موعده — مرة واحدة لكل بند</span></label>
        <label className="pchk" style={{ marginTop: 6 }}><input type="checkbox" id="nt_m" defaultChecked={n.escalateManagers !== false} /><span>إرساله أيضاً لمدير الفندق المعني (حسابات «مدير فندق»)</span></label>
        <label className="fld" style={{ marginTop: 8 }}>ويُرسل أيضاً إلى (إيميل في كل سطر)<textarea id="nt_et" rows={3} className="mail" style={{ minHeight: 80 }} dir="ltr" defaultValue={list(n.escalateTo || me)} /></label></section>
      <div className="mfoot" style={{ justifyContent: 'flex-start' }}><button className="btn pri" type="submit"><Icon name="check" />حفظ التنبيهات</button><button className="btn" type="button" data-act="nt-test" hidden={gatedAct('nt-test')}><Icon name="mail" />إرسال الملخص الآن (تجربة)</button></div>
      <p className="note" id="ntS" />
      <details className="card set-steps"><summary><Icon name="book" />تشغيل الإرسال التلقائي في Cloudflare (مرة واحدة)</summary><ol className="steps">
        <li>افتحي dash.cloudflare.com ← Workers &amp; Pages ← <LtrB t="emaar-otp" /> ← <b>Settings</b>.</li>
        <li>في قسم <b>Trigger Events</b> (أو Triggers) اضغطي <b>+ Add</b> ← <b>Cron Triggers</b>.</li>
        <li>اختاري <b>Hourly</b> أو اكتبي <LtrB t="0 * * * *" /> ← <b>Add</b>. هكذا تفحص الخدمة كل ساعة، وترسل الملخص في الساعة التي اخترتِها.</li>
      </ol></details>
    </form>,
  );
});

/* ---------- الخدمات والاستهلاك (legacy svcHtml, filesCard, dbCard) ---------- */

/** a status line that legacy also writes to directly while it works (scan, move, copy progress) */
const Prog = ({ id, text }: { id: string; text: string }) => <span className="note" id={id} dangerouslySetInnerHTML={{ __html: hqi().esc(hqi().trText(text)) }} />;

export function SvcPart() {
  const h = hqi();
  const U = h.USAGE;
  useLayoutEffect(() => { if (!U.loaded) void h.loadUsage(); if (U.worker === undefined) void h.checkWorker(); });
  const u = h.usageEst(), cls = u.pct >= 90 ? 'bad' : u.pct >= 70 ? 'warn' : 'ok', has = !!U.totals;
  const mem = h.RAW.members.filter((m) => !m.removed), users = mem.length, withPh = mem.filter((m) => m.phone).length;
  const w = U.worker;
  const wTxt = w === 'ok' ? <span className="pill ok">يعمل</span> : w === 'bad' ? <span className="pill bad">لا يستجيب</span> : w === 'off' ? <span className="pill neu">غير مربوط</span> : <span className="pill neu">جارٍ الفحص…</span>;
  const link = (href: string, t: string) => <a className="btn sm" href={href} target="_blank" rel="noopener"><Icon name="next" />{t}</a>;
  const row = (t: string, s: string, end: JSX.Element) => <div className="svc-row"><div><b>{t}</b><small>{s}</small></div>{end}</div>;
  return gloss(
    <>
      <section className="card"><h2><Icon name="kpi" />التخزين في Firebase<span className="meta">الخطة المجانية (Spark)</span></h2>
        {has ? <>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}><span className={`pct num ${cls}`} style={{ fontSize: 34 }}>{`${Math.round(u.pct * 10) / 10}%`}</span><span className="mut">نحو <b className="num">{h.fMB(u.est)}</b> من <b className="num">1024 ميجا</b></span></div>
          <div className="meter" style={{ margin: '8px 0' }}><i className={cls} style={{ width: `${Math.min(100, Math.max(1, u.pct))}%` }} /></div>
          <p className="note">الصور: <b className="num">{u.photos}</b>{' صورة · '}<span className="num">{h.fMB(u.ph)}</span>{' — البيانات (شكاوى، جولات، تقييمات…): '}<span className="num">{h.fMB(u.dt * 2.5)}</span>. الرقم تقديري على الجانب الآمن؛ الرقم الرسمي في لوحة Firebase.</p>
          {u.pct >= 70
            ? <div className={`alert ${cls}`}><Icon name="alert" /><div><b>اقتربتِ من الحد المجاني</b>{`${u.pct >= 90 ? 'يلزم الترقية أو نقل الصور القديمة قريباً.' : 'لا شيء عاجل، لكن خططي للترقية أو أرشفة الصور القديمة.'} كلّميني وأجهّز لك الحل.`}</div></div>
            : <div className="alert ok"><Icon name="check" /><div><b>الاستهلاك ضمن الحد المجاني</b>سيظهر لك تنبيه تلقائي عند الدخول إذا تجاوز 70%.</div></div>}
        </> : <div className="alert warn"><Icon name="alert" /><div><b>لم يُحسب حجم الصور بعد</b>{`${U.denied ? 'حدّثي قواعد الحماية أولاً (انسخيها من ملف التحديث والصقيها في Firebase ← Firestore ← Rules)، ثم ' : ''}اضغطي «حساب الاستهلاك الآن» مرة واحدة، وبعدها يتحدّث تلقائياً مع كل صورة.`}</div></div>}
        <div className="mfoot" style={{ justifyContent: 'flex-start' }}>
          <Btn act="svc-scan" className={`btn ${has ? '' : 'pri'}`} disabled={U.scanning}><Icon name="repeat" />{U.scanning ? 'جارٍ الحساب…' : has ? 'إعادة الحساب' : 'حساب الاستهلاك الآن'}</Btn>
          <Prog id="svcProg" text={u.at ? `آخر حساب كامل: ${h.fDateY(u.at.slice(0, 10))}` : ''} />
        </div>
      </section>
      <FilesCard />
      <DbCard />
      <section className="card"><h2><Icon name="list" />كل الخدمات التي تشغّل المنصة</h2><div className="svc">
        {row('الموقع · Cloudflare Pages', 'hqi-app.pages.dev · يتحدّث تلقائياً من GitHub · الزيارات بلا حد في الخطة المجانية · الرابط القديم emaar-quality.pages.dev يحوّل إليه', link('https://dash.cloudflare.com/?to=/:account/pages/view/hospiq', 'فتح اللوحة'))}
        {row('قاعدة البيانات والحسابات · Firebase', `${users} مستخدم · حدود يومية مجانية: 50 ألف قراءة، 20 ألف كتابة`, link('https://console.firebase.google.com/project/emaar-quality/firestore/databases/-default-/usage', 'الاستهلاك اليومي'))}
        {row('خدمة رسائل الدخول · Cloudflare Worker (emaar-otp)', 'حتى 100 ألف طلب يومياً مجاناً', <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>{wTxt}{link('https://dash.cloudflare.com/?to=/:account/workers/services/view/emaar-otp/production', 'فتح')}</div>)}
        {row('رسائل SMS · Authentica', `كل رمز دخول يخصم رسالة من الرصيد · ${withPh} من ${users} موظف لهم رقم جوال`, link('https://portal.authentica.sa/', 'الرصيد'))}
        {row('الذكاء الاصطناعي · Gemini (Firebase AI Logic)', 'إدخال التقييمات وتحليل المشاعر', link('https://console.firebase.google.com/project/emaar-quality/ailogic', 'فتح'))}
        {row('الكود والنسخ الاحتياطية · GitHub', 'alshareefloomy-design/emaar-quality (خاص)', link('https://github.com/alshareefloomy-design/emaar-quality', 'فتح'))}
        {row('الرابط القديم · Firebase Hosting', 'emaar-quality.web.app يحوّل تلقائياً للرابط الجديد', link('https://console.firebase.google.com/project/emaar-quality/hosting', 'فتح'))}
      </div></section>
    </>,
  );
}

/* the file store (legacy filesCard) */
function FilesCard() {
  const h = hqi();
  const U = h.USAGE, f = U.files, t = U.totals || {}, mv = U.mig;
  const st = f ? <span className="pill ok">مربوط</span> : U.worker === null ? <span className="pill neu">جارٍ الفحص…</span> : <span className="pill warn">غير مربوط بعد</span>;
  return gloss(
    <section className="card"><h2><Icon name="camera" />{'مخزن الصور والفيديو · Cloudflare R2 '}{st}</h2>
      {f ? <>
        <p className="note">الصور والفيديوهات الجديدة تُحفظ في المخزن، وقاعدة البيانات تحتفظ برابطها فقط، فتبقى سريعة وقليلة التكلفة. إذا تعذّر الوصول للمخزن تُحفظ الصورة في قاعدة البيانات مثل قبل، فلا يضيع شيء. النسخة الاحتياطية الأسبوعية تشمل صور المخزن.</p>
        {U.totals ? <p className="note">في المخزن: <b className="num">{t.fileCount || 0}</b>{' ملف · '}<span className="num">{h.fMB(t.fileBytes || 0)}</span>{' — ما زال في قاعدة البيانات: '}<b className="num">{t.photoCount || 0}</b>{' ملف · '}<span className="num">{h.fMB(t.photoBytes || 0)}</span> (حسب آخر حساب)</p> : null}
        <div className="mfoot" style={{ justifyContent: 'flex-start' }}>
          <Btn act="files-mig" className={`btn ${(t.photoCount || 0) ? 'pri' : ''}`} disabled={!!(mv && mv.run)}><Icon name="repeat" />{mv && mv.run ? 'جارٍ النقل…' : 'نقل الصور القديمة إلى المخزن'}</Btn>
          <Prog id="fmProg" text={mv ? mv.msg || '' : ''} />
        </div>
      </> : <p className="note">لم يُربط المخزن بخدمة الرسائل بعد، فالصور ما زالت تُحفظ في قاعدة البيانات (تعمل عادي). بعد ربط المخزن تنتقل الصور الجديدة إليه تلقائياً.</p>}
    </section>,
  );
}

/* the D1 alternative database (legacy dbCard) */
function DbCard() {
  const h = hqi();
  const U = h.USAGE, on = U.dbOn, main = U.dbMain, D = U.db || {}, here = !!h.DB?.d1, run = !!D.run;
  const st = !on ? (U.worker === null ? <span className="pill neu">جارٍ الفحص…</span> : <span className="pill warn">غير مربوطة بعد</span>)
    : main ? <span className="pill ok">القاعدة الرئيسية الآن</span> : <span className="pill neu">جاهزة · Firebase هي الرئيسية</span>;
  const cols = (D.cols || []).filter((x) => x.n - (x.d || 0) > 0).sort((a, b) => (b.n - (b.d || 0)) - (a.n - (a.d || 0)));
  const prog = <Prog id="dbProg" text={D.msg || ''} />;
  const pg = h.dbProgGet();
  return gloss(
    <section className="card"><h2><Icon name="list" />{'قاعدة البيانات البديلة · Cloudflare D1 '}{st}</h2>
      {!on ? <p className="note">لم تُربط بعد بخدمة الرسائل. للربط: Cloudflare ← D1 ← إنشاء قاعدة باسم hqi-db، ثم Workers ← emaar-otp ← Settings ← Bindings ← Add ← D1 database، الاسم <b>DB</b>. المنصة تعمل على Firebase كالعادة.</p>
        : main ? <>
          <p className="note">{'المنصة كلها تعمل على D1: الموقع، والرسائل والإيميلات المجدولة، وروابط الأقسام. تسجيل الدخول باقٍ في Firebase. '}{here ? null : <><b>هذا الجهاز ما زال على Firebase،</b> أعيدي فتح الصفحة.</>}</p>
          <p className="note">«الرجوع إلى Firebase» ينسخ إليها كل ما تغيّر منذ التحويل، ثم يعيد كل الأجهزة إليها.</p>
          <div className="mfoot" style={{ justifyContent: 'flex-start' }}>
            <Btn act="db-stat" className="btn" disabled={run}><Icon name="repeat" />الأعداد</Btn>
            <Btn act="db-back" className="btn" disabled={run}><Icon name="repeat" />{run ? 'جارٍ…' : 'الرجوع إلى Firebase'}</Btn>{prog}
          </div>
        </> : <>
          <p className="note">التحويل على خطوتين، في وقت هادئ: <b>١)</b> نسخ كل البيانات من Firebase إلى D1 (يمكن إعادته، وكل نسخة تبدأ من جديد). <b>٢)</b> تحويل المنصة: كل الأجهزة المفتوحة تنتقل وحدها خلال ثوانٍ، وخدمة الرسائل تقرأ وتكتب في D1. ما يُحفظ في Firebase بين النسخ والتحويل لا ينتقل، فحوّلي مباشرة بعد النسخ.</p>
          <div className="mfoot" style={{ justifyContent: 'flex-start' }}>
            <Btn act="db-copy" className={`btn ${D.copied ? '' : 'pri'}`} disabled={run}><Icon name="repeat" />{run ? 'جارٍ…' : pg ? `١) إكمال النسخ (${pg.done.length} من ${pg.cols?.length || '؟'} مجموعة)` : '١) نسخ البيانات من Firebase'}</Btn>
            <Btn act="db-go" className={`btn ${D.copied ? 'pri' : ''}`} disabled={run || !D.copied}><Icon name="next" />٢) تحويل المنصة إلى D1</Btn>
            <Btn act="db-stat" className="btn" disabled={run}>الأعداد</Btn>{prog}
          </div>
        </>}
      {on && cols.length ? <p className="note"><Mix parts={['في D1: ', ...cols.flatMap((x, i) => [i ? ' · ' : '', `${x.col} `, <b className="num" key={x.col}>{x.n - (x.d || 0)}</b>])]} /></p> : null}
    </section>,
  );
}
