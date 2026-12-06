import { hqi } from '../bridge/hqi';
import { Icon } from '../components/Icon';
import { MoreNav, Prefs } from '../shell/Rail';

/*
 * System dialogs: unsent offline changes at logout, the «المزيد» sheet on phones, the first-run setup wizard, the
 * checklist editor, page export, the audit report preview, recreating a sign-in, a guest survey, finishing a round with
 * unanswered items, playing a video, and the AI log (legacy safeLogout, moreSheet, setupWizard, renderEditor,
 * exportMenu, auditPreview, recreateGuide, gv-open, run-finish, vidPlay, aiLogModal), with the same markup and ids.
 *
 * Islands kept as legacy HTML: the report pages of the preview (built by the legacy report code), #vidBox (the video, filled once it
 * loads) and #aiLogM (the log, drawn by aicRender).
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const Opts = ({ list }: { list: (string | [string, string])[] }) => (
  <>{list.map((x) => { const [k, l] = Array.isArray(x) ? x : [x, x]; return <option value={k} key={k}>{l}</option>; })}</>
);

export function PendingWrites() {
  return (
    <>
      <h3><Icon name="alert" />لم تُرفع كل التغييرات بعد</h3>
      <p>هناك بيانات سُجّلت بدون إنترنت ولم تصل للخادم بعد. اتصلي بالإنترنت وانتظري قليلاً ثم سجّلي الخروج، حتى لا تضيع.</p>
      <div className="mfoot"><button className="btn pri" data-act="x">حسناً</button></div>
    </>
  );
}

/** «المزيد» on a phone: the pages left out of the bottom bar, then the theme and language buttons */
export function MoreSheet() {
  return (
    <>
      <h3>المزيد</h3>
      <nav className="sheet"><MoreNav /></nav>
      <div className="auth-prefs" id="prefsMore" style={{ justifyContent: 'flex-start', marginTop: 12 }}><Prefs /></div>
    </>
  );
}

export function SetupWizard() {
  const h = hqi() as Any, B = h.BRAND || {};
  return (
    <>
      <h3><Icon name="focus" />مرحباً بك — إعداد المنصة</h3>
      <p className="note" style={{ marginTop: 0 }}>دقيقة واحدة لتجهيز المنصة لشركتك. يمكن تعديل كل شيء لاحقاً من «الحساب والإعدادات».</p>
      <form id="wzF" className="fgrid" noValidate>
        <label className="fld">اسم الشركة<input id="wzCo" required maxLength={80} placeholder="مثال: مجموعة فنادق الواحة" defaultValue={B.name || ''} /></label>
        <label className="fld">اسم المنصة<input id="wzApp" maxLength={40} placeholder="مثال: الجودة" defaultValue={B.app || ''} /></label>
        <label className="fld full">مسمّاك الوظيفي (يظهر في توقيع التقارير)<input id="wzTitle" maxLength={60} placeholder="مثال: مدير الجودة" defaultValue={B.title || ''} /></label>
        <label className="fld full">الفنادق (فندق في كل سطر)<textarea id="wzH" rows={4} placeholder={'فندق الواحة\nفندق الواحة بلازا'} required /></label>
        <label className="fld full">الأقسام (قسم في كل سطر)<textarea id="wzD" rows={6} defaultValue={(h.DEPTS || []).join('\n')} /></label>
        <p className="note full" id="wzS" style={{ margin: 0 }} />
        <div className="mfoot full"><button className="btn pri" type="submit"><Icon name="check" />ابدئي استخدام المنصة</button><button className="btn" type="button" id="wzSkip">لاحقاً</button></div>
      </form>
    </>
  );
}

/* the checklist editor: legacy redraws it (renderEditor → a fresh dialog) after each change, as before */
const KINDS: [string, string][] = [['dept', 'قائمة قسم'], ['sop', 'تدقيق SOP (المجموعات = الوظائف)'], ['room', 'فحص غرف'], ['special', 'قائمة خاصة']];
const SCALES: [string, string][] = [['', 'مطابق / غير مطابق / لا ينطبق'], ['yn', 'نعم / لا / لا يوجد'], ['sop', 'مطبق / غير مطبق / لا ينطبق'], ['cd', 'نظيف / غير نظيف / يعمل / لا يعمل / متوفر / غير متوفر (أكثر من خيار)'], ['cond', 'جيد / غير نظيف / مكسور / ناقص / يلزم دهان أو تغيير أو إصلاح']];
export function Editor({ ED }: { ED: Any }) {
  const h = hqi() as Any;
  const items: Any[] = ED.items;
  const groups = [...new Set(items.map((i) => i.g || ''))] as string[];
  return (
    <>
      <h3>{ED.isNew ? 'قائمة تحقق جديدة' : 'تعديل قائمة التحقق'}</h3>
      <div className="fgrid">
        <label className="fld">اسم القائمة<input id="ed_t" defaultValue={ED.title} /></label>
        <label className="fld">القسم (للإجراء التصحيحي)<input id="ed_d" defaultValue={ED.dept} /></label>
        <label className="fld">المسؤول الافتراضي عن الإجراءات<input id="ed_o" defaultValue={ED.owner} /></label>
        <label className="fld">النوع<select id="ed_k" defaultValue={ED.kind}><Opts list={KINDS} /></select></label>
        <label className="fld">خيارات الإجابة<select id="ed_sc" defaultValue={ED.scale}><Opts list={SCALES} /></select></label>
        <label className="fld full">تظهر في<select id="ed_h" defaultValue={ED.hotel}><option value="">كل الفنادق</option><Opts list={h.hotels().map((x: Any) => [x.id, x.name])} /></select></label>
        <label className="pchk full"><input type="checkbox" id="ed_rs" defaultChecked={!!ED.restricted} /><span>للإدارة فقط: يظهر لمدير الجودة ومدير الفندق، ولا يظهر للموظفين</span></label>
        {ED.isNew ? null : <label className="pchk full"><input type="checkbox" id="ed_ar" defaultChecked={!!ED.archived} /><span>أرشفة النموذج (يختفي من الجولات دون حذف، ويمكن إرجاعه)</span></label>}
      </div>
      <div className="lbl" style={{ marginTop: 16 }}>البنود</div>
      <div className="edlist">
        {groups.map((g) => (
          <EdGroup key={`g:${g}`} g={g} idxs={items.map((it, k) => ((it.g || '') === g ? k : -1)).filter((k) => k >= 0)} items={items} />
        ))}
      </div>
      <div className="mfoot"><button className="btn" type="button" data-act="ed-addg"><Icon name="plus" />مجموعة جديدة</button></div>
      <p className="note">التعديل يسري على الجولات الجديدة فقط، والجولات السابقة تحتفظ ببنودها كما كانت.</p>
      <div className="mfoot">
        <button className="btn pri" data-act="ed-save">حفظ القائمة</button><button className="btn" data-act="x">إلغاء</button>
        {ED.isNew ? null : <>{' '}<button className="btn danger" data-act="ed-rm"><Icon name="trash" />{ED.rmArm ? 'تأكيد حذف القائمة' : 'حذف القائمة'}</button></>}
      </div>
    </>
  );
}
function EdGroup({ g, idxs, items }: { g: string; idxs: number[]; items: Any[] }) {
  return (
    <>
      {g ? <div className="edrow g"><input data-g={g} defaultValue={g} aria-label="عنوان المجموعة" /><button className="x" type="button" data-act="ed-delg" data-g={g} aria-label="حذف المجموعة"><Icon name="trash" /></button></div> : null}
      {idxs.map((k) => (
        <div className="edrow" key={k}>
          <input data-ei={k} defaultValue={items[k].t} placeholder="نص البند" />
          <button className={`crit-t ${items[k].c ? 'on' : ''}`} type="button" data-act="ed-crit" data-k={k} aria-pressed={!!items[k].c} title="بند حرج: عدم مطابقته يجعل الجولة راسبة">حرج</button>
          <button className="x" type="button" data-act="ed-del" data-k={k} aria-label="حذف البند"><Icon name="x" /></button>
        </div>
      ))}
      <div><button className="tbtn" type="button" data-act="ed-add" data-g={g}><Icon name="plus" />بند{g ? ` في «${g}»` : ''}</button></div>
    </>
  );
}

export function ExportMenu() {
  return (
    <>
      <h3><Icon name="download" />تصدير الصفحة</h3>
      <p className="note" style={{ marginTop: 0 }}>تُصدَّر الصفحة كما تظهر الآن، مع شعار الشركة والتاريخ، ودون الأزرار وخانات البحث.</p>
      <div className="exp-grid">
        <button className="exp-btn" data-act="exp-pdf"><Icon name="report" /><b>PDF</b><small>للطباعة والإرسال</small></button>{' '}
        <button className="exp-btn" data-act="exp-doc"><Icon name="edit" /><b>Word</b><small>قابل للتعديل</small></button>{' '}
        <button className="exp-btn" data-act="exp-print"><Icon name="report" /><b>طباعة</b><small>مباشرة من المتصفح</small></button>
      </div>
    </>
  );
}

export function AuditPreview({ html }: { html: string }) {
  return (
    <>
      <h3><Icon name="report" />معاينة التقرير قبل التنزيل</h3>
      <p className="note" style={{ marginTop: 0 }}>راجعي التقرير هنا بدون تنزيل. إذا لقيتي غلط اضغطي «تعديل الإجابات»، وبعد التعديل افتحي المعاينة مرة ثانية. نزّليه مرة وحدة لما يكون صحيح.</p>
      <div className="mfoot" style={{ justifyContent: 'flex-start', margin: '0 0 10px' }}>
        <button className="btn pri" data-act="aud-pdf"><Icon name="download" />تنزيل PDF</button><button className="btn" data-act="prev-edit"><Icon name="edit" />تعديل الإجابات</button><button className="btn" data-act="x">إغلاق</button>
      </div>
      <div className="papers prev-papers" dangerouslySetInnerHTML={{ __html: html }} />
    </>
  );
}

export function RecreateGuide({ m, pass, url }: { m: Any; pass: string; url: string }) {
  return (
    <>
      <h3>{`تعيين كلمة مرور جديدة: ${m.name || m.email}`}</h3>
      <p className="note" style={{ marginTop: 0 }}>«أدوات المسؤول» غير مفعّلة، فنعيد إنشاء دخول الموظف بخطوتين. بياناته وصلاحياته وفندقه تبقى كما هي.</p>
      <ol className="steps">
        <li><b>افتحي Firebase واحذفي دخوله القديم:</b> اضغطي الزر، ابحثي عن <b dir="ltr">{m.email}</b>، ثم اضغطي ⋮ بجانبه ← <b>Delete account</b> ← Delete.
          <div style={{ marginTop: 8 }}><a className="btn sm" href={url} target="_blank" rel="noopener"><Icon name="lock" />فتح Firebase ← Users</a>{' '}<button className="btn sm" type="button" data-act="copy-email" data-v={m.email}><Icon name="copy" />نسخ البريد</button></div></li>
        <li><b>ارجعي هنا واضغطي:</b><div style={{ marginTop: 8 }}><button className="btn pri" type="button" data-act="mem-recreate" data-id={m.id} data-p={pass}><Icon name="check" />حذفته — أنشئ الدخول بكلمة المرور الجديدة</button></div></li>
      </ol>
      <p className="note" id="rcS" /><div className="mfoot"><button className="btn" data-act="x">إغلاق</button></div>
    </>
  );
}

const SV_LANG: Record<string, string> = { en: ' · بالإنجليزي', tr: ' · بالتركي', ur: ' · بالأردو' };
const SV_Q: [string, string][] = [['overall', 'الرضا العام'], ['clean', 'النظافة'], ['staff', 'الموظفون'], ['food', 'الطعام'], ['value', 'القيمة مقابل السعر']];
const SvRow = ({ t, children }: { t: string; children: React.ReactNode }) => (
  <div className="arow" style={{ cursor: 'default' }}><span><b>{t}</b></span><span className="num">{children}</span></div>
);
export function SurveyView({ sv }: { sv: Any }) {
  const h = hqi() as Any, n = Number(sv.nps);
  return (
    <>
      <h3><Icon name="list" />{`استبيان ${h.hName(sv.hotel)}`}{sv.room ? <>{' · غرفة '}<span className="num">{sv.room}</span></> : null}</h3>
      <p className="note" style={{ marginTop: 0 }}>{sv.at ? `${h.fLong(new Date(sv.at))} · ${h.fTime(sv.at)}` : ''}{SV_LANG[sv.lang] || ''}</p>
      <SvRow t="النزيل">{sv.guestName || 'لم يكتب اسمه'}</SvRow>
      {sv.guestPhone ? <SvRow t="الجوال"><span dir="ltr">{sv.guestPhone}</span></SvRow> : null}
      <SvRow t="احتمال التوصية بالفندق (0–10)"><b>{n}</b>{` · ${n >= 9 ? 'مروّج' : n >= 7 ? 'محايد' : 'منتقد'}`}</SvRow>
      {SV_Q.map(([k, t]) => { const v = Number(sv[k]); return <SvRow t={t} key={k}>{v > 0 ? '★'.repeat(v) + '☆'.repeat(5 - v) : '—'}</SvRow>; })}
      {sv.comment ? <><div className="lbl" style={{ marginTop: 12 }}>التعليق</div><p style={{ margin: '4px 0 0', lineHeight: 1.8 }}>{sv.comment}</p></> : null}
      <div className="mfoot"><button className="btn" data-act="x">إغلاق</button></div>
    </>
  );
}

export function FinishRound({ left }: { left: number }) {
  return (
    <>
      <h3>إنهاء الجولة؟</h3>
      <p>بقي <b className="num">{left}</b> بند بلا إجابة، ولن تدخل في نسبة المطابقة.</p>
      <div className="mfoot"><button className="btn gold" data-act="finish-yes">إنهاء الجولة</button><button className="btn" data-act="x">متابعة الجولة</button></div>
    </>
  );
}

export function VidPlay({ title, size }: { title: string; size: string }) {
  return (
    <>
      <h3><Icon name="camera" />{title}</h3>
      <div className="vid-box" id="vidBox"><p className="note">جارٍ تحميل الفيديو… <span className="num">{size}</span></p></div>
      <div className="mfoot"><button className="btn" data-act="x">إغلاق</button></div>
    </>
  );
}

export function AiLog() {
  return (
    <>
      <h3><Icon name="list" />سجل عمليات الذكاء الاصطناعي</h3>
      <div id="aiLogM" />
      <div className="mfoot"><button className="btn" data-act="x">إغلاق</button></div>
    </>
  );
}
