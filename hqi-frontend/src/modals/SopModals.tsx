import { useEffect, useState } from 'react';
import { hqi } from '../bridge/hqi';
import { Icon } from '../components/Icon';
import { DelBtn } from './ComplaintModals';

/*
 * Dialogs of SOP training reports, the SOP audit plan, documents, compliance and risk, incidents, lost and found, and
 * the file importers (legacy soprForm, sopForm, docForm, aiDocForm, cmpForm, ciForm, kiForm, incForm, lfForm), with the
 * same markup and ids. The legacy function that opens each one wires it right after. In the SOP training report the
 * trainings and their three photos are React (legacy drew them with paint()); the importers' previews (#ci_r, #ki_r)
 * are still drawn by legacy once a file is read.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const Opts = ({ list }: { list: (string | [string, string])[] }) => (
  <>{list.map((v) => { const [k, l] = Array.isArray(v) ? v : [v, v]; return <option value={k} key={k}>{l}</option>; })}</>
);
const hotelOpts = () => hqi().hotels().map((x) => [x.id, x.name] as [string, string]);
const withDept = (d: string) => (hqi().DEPTS.includes(d) ? hqi().DEPTS : [...hqi().DEPTS, d]);

/* ---------- SOP training report ---------- */
const rowKeys = new WeakMap<object, number>();
let rowN = 0;
const rowKey = (r: object) => { if (!rowKeys.has(r)) rowKeys.set(r, ++rowN); return rowKeys.get(r)!; };
type SrItem = { title: string; trainer: string; job: string; ph: Record<string, string> };
/** `st.items` and `st.fresh` (new photos, by key) are the legacy arrays the save reads; legacy calls st.paint() after
 *  filling the first training from the plan */
export function SoprForm({ r, mine, d0, openP, canDel, st }: { r: Any; mine: boolean; d0: string; openP: Any[]; canDel: boolean; st: { items: SrItem[]; fresh: Record<string, string>; paint?: () => void } }) {
  const h = hqi() as Any;
  const [tick, paint] = useState(0); // every redraw draws the trainings afresh from st.items, as legacy paint() did
  st.paint = () => paint((n) => n + 1);
  const items = st.items;
  return (
    <>
      <h3><Icon name="book" />{r.id ? 'تعديل تقرير تدريب SOP' : 'تقرير تدريب SOP'}</h3><p className="note" style={{ marginTop: 0 }}>أدخلي عنوان التدريب والمدرب والصور الثلاث، ثم «حفظ وتنزيل»: ينحفظ في ملف القسم وعند مدير التدريب، وينزل PowerPoint بتصميم الشركة.</p>
      <form id="frm"><div className="fgrid">
        {openP.length ? <label className="fld full">التدريب من خطة القسم<select id="sr_pl" defaultValue={openP.some((x) => x.id === r.planId) ? r.planId : ''}><option value="">— تقرير بدون ربط بالخطة —</option>
          {openP.map((x) => <option value={x.id} key={x.id}>{`${h.fDate(x.date)} · ${x.dept} · ${h.tpTitle(x)}${h.tpState(x)[0] === 'bad' ? ' (متأخر)' : ''}`}</option>)}</select></label> : null}
        <label className="fld">القسم{mine ? <input defaultValue={d0} disabled /> : <select id="sr_d" defaultValue={r.dept}><Opts list={withDept(r.dept)} /></select>}</label>
        <label className="fld">الفندق<select id="sr_h" defaultValue={r.hotel}><Opts list={hotelOpts()} /></select></label><label className="fld">تاريخ التقرير<input type="date" id="sr_dt" required defaultValue={r.date} /></label></div>
        <div id="sr_it">{items.map((x, i) => <SrItemBox key={`${rowKey(x)}:${tick}`} x={x} i={i} n={items.length} st={st} redraw={() => paint((k) => k + 1)} />)}</div>
        <button type="button" className="btn sm" id="sr_add" onClick={() => { const l = items[items.length - 1]; items.push({ title: '', trainer: l?.trainer || '', job: l?.job || '', ph: {} }); paint((k) => k + 1); }}><Icon name="plus" />تدريب آخر في نفس التقرير</button>
        <p className="auth-err" id="sr_e" />
        <div className="mfoot"><button className="btn pri" type="submit" data-dl="1"><Icon name="download" />حفظ وتنزيل</button><button className="btn" type="submit">حفظ</button><button className="btn" type="button" data-act="x">إلغاء</button>
          {canDel ? <>{' '}<button className="btn danger" type="button" id="sr_rm"><Icon name="trash" />حذف</button></> : null}</div>
      </form>
    </>
  );
}

function SrItemBox({ x, i, n, st, redraw }: { x: SrItem; i: number; n: number; st: { items: SrItem[]; fresh: Record<string, string> }; redraw: () => void }) {
  const h = hqi() as Any;
  return (
    <fieldset className="sr-it"><legend>{`التدريب ${i + 1}`}{n > 1 ? <>{' '}<button type="button" className="btn sm ghost" data-srx={i} aria-label="حذف" onClick={() => { st.items.splice(i, 1); redraw(); }}><Icon name="x" /></button></> : null}</legend>
      <div className="fgrid">
        <label className="fld full">عنوان التدريب<input data-sf="title" data-i={i} required maxLength={120} defaultValue={x.title || ''} placeholder="مثال: التعامل مع شكاوى الضيوف (RPHFB 29)" onInput={(e) => { x.title = e.currentTarget.value; }} /></label>
        <label className="fld">المدرب<input data-sf="trainer" data-i={i} maxLength={60} defaultValue={x.trainer || ''} onInput={(e) => { x.trainer = e.currentTarget.value; }} /></label>
        <label className="fld">المسمى الوظيفي للمدرب<input data-sf="job" data-i={i} maxLength={60} defaultValue={x.job || ''} placeholder="مثال: مساعد مدير مطعم" onInput={(e) => { x.job = e.currentTarget.value; }} /></label></div>
      <div className="sr-ph">{h.SOPR_PH.map(([k, l]: [string, string]) => (
        <label className={`sr-slot ${x.ph[k] ? 'has' : ''}`} key={k}>{x.ph[k] ? <SrImg v={x.ph[k]} fresh={st.fresh} /> : <Icon name="camera" />}<span>{l}</span>
          <input type="file" accept="image/*" data-sp={k} data-i={i} onChange={async (e) => {
            const f = e.target.files?.[0]; if (!f) return;
            try { const data = await h.photoUrl(f), key = `new_${Math.random().toString(36).slice(2)}`; st.fresh[key] = data; x.ph[k] = key; redraw(); } catch { h.toast('تعذّر قراءة الصورة'); }
          }} /></label>
      ))}</div>
    </fieldset>
  );
}

/** a saved photo is loaded when it is not in memory yet */
function SrImg({ v, fresh }: { v: string; fresh: Record<string, string> }) {
  const h = hqi() as Any;
  const known = fresh[v] || (h.PHOTOS[v] && h.PHOTOS[v] !== h.PIXEL ? h.PHOTOS[v] : '');
  const [src, setSrc] = useState<string>(known || h.PIXEL);
  useEffect(() => { if (!known) void h.loadPhotoData(v).then((d: string) => setSrc(d)); }, [v, known, h]);
  return <img data-srimg={v} src={src} alt="" />;
}

/* ---------- SOP audit plan ---------- */
export function SopForm({ r, isNew }: { r: Any; isNew: boolean }) {
  const h = hqi() as Any;
  return (
    <>
      <h3>{isNew ? 'إضافة إجراء لخطة التدقيق' : 'تعديل خطة التدقيق'}</h3>
      <form id="frm" className="fgrid">
        <label className="fld">الفندق<select id="sp_h" defaultValue={r.hotel}><Opts list={hotelOpts()} /></select></label>
        <label className="fld">الإيقاع<select id="sp_e" defaultValue={r.every}><Opts list={h.SOP_EVERY} /></select></label>
        <label className="fld full">قائمة الـSOP<select id="sp_c" defaultValue={r.cl}><Opts list={h.sopCls().map((c: Any) => [c.id, c.title] as [string, string])} /></select></label>
        {/* the jobs follow the chosen list: legacy rewrites these options when the list changes */}
        <label className="fld full">الوظيفة<select id="sp_r" defaultValue={h.sopRoles(r.cl).includes(r.role) ? r.role : ''}><option value="">كل الوظائف في القائمة</option><Opts list={h.sopRoles(r.cl)} /></select></label>
        <div className="mfoot full">{isNew ? null : <button type="button" className="btn danger" id="sp_del"><Icon name="trash" />حذف من الخطة</button>}<button className="btn pri">حفظ</button></div>
      </form>
    </>
  );
}

/* ---------- documents ---------- */
export function DocForm({ d, isNew }: { d: Any; isNew: boolean }) {
  const h = hqi() as Any;
  const ed = h.can('docs'), dis = !ed;
  return (
    <>
      <h3>{isNew ? 'وثيقة جديدة' : d.title}</h3>
      <form id="frm" className="fgrid">
        <label className="fld">الرمز<input id="d_c" dir="ltr" defaultValue={d.code} placeholder="SOP-FO-001" disabled={dis} /></label>
        <label className="fld">العنوان<input id="d_t" required defaultValue={d.title} disabled={dis} /></label>
        <label className="fld">القسم<select id="d_d" defaultValue={d.dept} disabled={dis}><Opts list={h.DEPTS} /></select></label>
        <label className="fld">الفندق<select id="d_h" defaultValue={d.hotel} disabled={dis}><option value="">كل الفنادق</option><Opts list={hotelOpts()} /></select></label>
        <label className="fld">رقم الإصدار<input id="d_v" required defaultValue={d.version} disabled={dis} /></label>
        <label className="fld">الحالة<select id="d_s" defaultValue={d.status} disabled={dis}><Opts list={h.DOC_ST} /></select></label>
        <label className="fld">تاريخ السريان<input type="date" id="d_e" defaultValue={d.effective} disabled={dis} /></label>
        <label className="fld">المراجعة القادمة<input type="date" id="d_r" defaultValue={d.review} disabled={dis} /></label>
        {ed ? <>
          <label className="fld full">الملف (PDF أو صورة، حتى 700 ك.ب){d.fileName ? <>{' '}<small className="note">{`الحالي: ${d.fileName}`}</small></> : null}<input type="file" id="d_f" accept="application/pdf,image/*" /></label>
          <label className="fld full">أو رابط الملف (Google Drive / SharePoint)<input id="d_u" dir="ltr" defaultValue={d.url || ''} placeholder="https://" /></label>
          {!isNew ? <label className="fld full">ملاحظة التغيير (عند رفع إصدار جديد)<input id="d_n" placeholder="مثال: تحديث خطوات تسجيل الدخول" /></label> : null}
        </> : null}
        {(d.history || []).length ? <div className="full"><b>سجل الإصدارات</b>{d.history.slice().reverse().map((x: Any, i: number) => <div className="note" key={i}>{'الإصدار '}<span className="num">{x.version}</span>{` · ${h.fDate(x.effective || x.at)} · ${x.byName || ''}${x.note ? ` · ${x.note}` : ''}`}</div>)}</div> : null}
        <div className="mfoot full">{ed ? <button className="btn pri" type="submit">حفظ</button> : null}<button className="btn" type="button" data-act="x">إغلاق</button>{ed && !isNew ? <button className="btn danger" type="button" data-act="doc-del" data-id={d.id}><Icon name="trash" />حذف</button> : null}</div>
      </form>
    </>
  );
}

export function AiDocForm() {
  return (
    <>
      <h3><Icon name="focus" />قراءة ملف بالذكاء الاصطناعي</h3>
      <p className="note" style={{ marginTop: 0 }}>{'ارفعي ملف Excel أو Word أو PowerPoint أو PDF أو صورة. يقرأه الذكاء الاصطناعي ويحدد نوع محتواه، ثم يفتح لك القسم المناسب بالبيانات جاهزة لتراجعيها قبل الحفظ:\n    شكاوى النزلاء، أو تقييمات المنصات، أو مكالمات المجاملة، أو قائمة وصول ومغادرة النزلاء لجدولة رسائل الواتساب.'}</p>
      <label className="fld">الملف<input type="file" id="ad_f" accept=".xlsx,.xls,.csv,.docx,.pptx,.pdf,image/*" /></label>
      <p className="note" id="ad_s" style={{ margin: '8px 0 0' }} /><div className="mfoot"><button className="btn" data-act="x">إغلاق</button></div>
    </>
  );
}

/* ---------- compliance and risk ---------- */
/** the fields of the other types are hidden by the legacy sync() when the type changes */
export function CmpForm({ x }: { x: Any }) {
  const h = hqi() as Any;
  const n5 = ['1', '2', '3', '4', '5'];
  const t = x.type;
  const vis = (...ts: string[]) => !ts.includes(t);
  return (
    <>
      <h3>{`${x.id ? 'تعديل' : 'إضافة'} — الامتثال والمخاطر`}</h3>
      <form id="frm" className="fgrid">
        <label className="fld">النوع<select id="c_t" defaultValue={x.type}><Opts list={h.CMP_TYPES} /></select></label><label className="fld">الفندق<select id="c_h" defaultValue={x.hotel}><option value="">كل الفنادق / المجموعة</option><Opts list={hotelOpts()} /></select></label>
        <label className="fld full">العنوان<input id="c_ti" required maxLength={160} defaultValue={x.title || ''} placeholder="مثال: رخصة الدفاع المدني / فحص نظام الإطفاء / خطر انقطاع الكهرباء" /></label>
        <label className="fld">الرقم أو المرجع<input id="c_r" maxLength={60} defaultValue={x.ref || ''} /></label><label className="fld">الجهة<input id="c_a" maxLength={80} defaultValue={x.authority || ''} /></label>
        <label className="fld">المسؤول<input id="c_o" maxLength={80} defaultValue={x.owner || ''} /></label><label className="fld">القسم<select id="c_d" defaultValue={x.dept || ''}><option value="">—</option><Opts list={h.DEPTS} /></select></label>
        <label className="fld cm-x cm-licence cm-cert cm-contract" hidden={vis('licence', 'cert', 'contract')}>تاريخ الإصدار<input type="date" id="c_i" defaultValue={x.issue || ''} /></label><label className="fld cm-x cm-licence cm-cert cm-contract" hidden={vis('licence', 'cert', 'contract')}>تاريخ الانتهاء<input type="date" id="c_e" defaultValue={x.expiry || ''} /></label>
        <label className="fld cm-x cm-periodic" hidden={vis('periodic')}>الدورة (أيام)<input type="number" id="c_f" min="1" max="1825" defaultValue={x.freq || ''} placeholder="مثال: 90" /></label><label className="fld cm-x cm-periodic" hidden={vis('periodic')}>آخر فحص<input type="date" id="c_l" defaultValue={x.lastDone || ''} /></label>
        <label className="fld cm-x cm-risk" hidden={vis('risk')}>الاحتمال (1-5)<select id="c_lk" defaultValue={String(x.likelihood || 3)}><Opts list={n5} /></select></label><label className="fld cm-x cm-risk" hidden={vis('risk')}>الأثر (1-5)<select id="c_im" defaultValue={String(x.impact || 3)}><Opts list={n5} /></select></label>
        <label className="fld full cm-x cm-risk" hidden={vis('risk')}>إجراء التخفيف<input id="c_m" maxLength={300} defaultValue={x.mitigation || ''} /></label><label className="fld cm-x cm-risk" hidden={vis('risk')}>الحالة<select id="c_s" defaultValue={x.status || 'مفتوح'}><Opts list={['مفتوح', 'مغلق']} /></select></label>
        <label className="fld full"><span id="c_nl">{t === 'standard' ? 'نص المعيار أو المتطلب' : 'ملاحظات'}</span><textarea id="c_n" rows={3} maxLength={2000} defaultValue={x.note || ''} /></label>
        <div className="mfoot full"><button className="btn pri" type="submit">حفظ</button><button className="btn" type="button" data-act="x">إلغاء</button><DelBtn col="compliance" id={x.id} /></div>
      </form>
    </>
  );
}

/* ---------- importers ---------- */
export function CiForm({ hotel }: { hotel: string }) {
  return (
    <>
      <h3><Icon name="download" />استيراد شكاوى من ملف</h3>
      <p className="note" style={{ marginTop: 0 }}>ارفع ملف «متابعة مشاكل النزلاء» كما هو: Excel أو CSV، أو PDF أو صورة. تظهر لك الشكاوى قبل الحفظ، وتكمل أي خانة ناقصة.</p>
      <div className="fgrid"><label className="fld">الفندق<select id="ci_h" defaultValue={hotel}><Opts list={hotelOpts()} /></select></label>
        <label className="fld">الملف<input type="file" id="ci_f" accept=".xlsx,.xls,.csv,.pdf,.docx,.pptx,image/*" /></label></div>
      <p className="note" id="ci_s" style={{ margin: '8px 0 0' }} /><div id="ci_r" />
    </>
  );
}

export function KiForm({ hotel, date }: { hotel: string; date: string }) {
  return (
    <>
      <h3><Icon name="download" />استيراد مكالمات من ملف</h3>
      <p className="note" style={{ marginTop: 0 }}>ارفعي ملف «Courtesy calls» كما هو: Excel أو CSV، أو PDF أو صورة (يُقرأ بالذكاء الاصطناعي). تظهر لك المكالمات قبل الحفظ وتقدرين تعدّلينها.</p>
      <div className="fgrid"><label className="fld">الفندق<select id="ki_h" defaultValue={hotel}><Opts list={hotelOpts()} /></select></label>
        <label className="fld">تاريخ المكالمات<input type="date" id="ki_d" defaultValue={date} /></label>
        <label className="fld full">الملف<input type="file" id="ki_f" accept=".xlsx,.xls,.csv,.pdf,.docx,.pptx,image/*" /></label></div>
      <p className="note" id="ki_s" style={{ margin: '8px 0 0' }} /><div id="ki_r" />
    </>
  );
}

/* ---------- incidents, lost and found ---------- */
export function IncForm({ x, isNew }: { x: Any; isNew: boolean }) {
  const h = hqi() as Any;
  return (
    <>
      <h3>{isNew ? 'حادثة جديدة' : 'تعديل الحادثة'}</h3>
      <form id="incF" className="fgrid" noValidate>
        <label className="fld">التاريخ والوقت<input type="datetime-local" id="i_dt" defaultValue={(x.datetime || '').slice(0, 16)} required /></label>
        <label className="fld">الفندق<select id="i_h" defaultValue={x.hotel}><Opts list={hotelOpts()} /></select></label>
        <label className="fld">النوع<select id="i_t" defaultValue={x.type}><Opts list={h.INC_TYPES} /></select></label>
        <label className="fld">الخطورة<select id="i_s" defaultValue={x.severity}><Opts list={h.INC_SEV.map((v: Any) => v[0])} /></select></label>
        <label className="fld">المكان<input id="i_l" maxLength={80} defaultValue={x.location || ''} placeholder="مثال: المسبح، غرفة 305" /></label>
        <label className="fld">الأشخاص المعنيون<input id="i_p" maxLength={120} defaultValue={x.people || ''} placeholder="الاسم / رقم الغرفة" /></label>
        <label className="fld full">وصف ما حدث<textarea id="i_d" required defaultValue={x.description || ''} /></label>
        <label className="fld full">الإجراءات المتخذة<textarea id="i_a" defaultValue={x.actions || ''} /></label>
        <label className="fld">الحالة<select id="i_st" defaultValue={x.status}><Opts list={h.INC_ST} /></select></label>
        <label className="pchk" style={{ alignSelf: 'end' }}><input type="checkbox" id="i_auth" defaultChecked={!!x.authorities} /><span>أُبلغت الجهات المختصة (دفاع مدني / شرطة / إسعاف)</span></label>
        <div className="mfoot full"><button className="btn pri" type="submit">حفظ</button><button className="btn" type="button" data-act="x">إلغاء</button><DelBtn col="incidents" id={x.id} /></div>
      </form>
    </>
  );
}

export function LfForm({ x, isNew }: { x: Any; isNew: boolean }) {
  const h = hqi() as Any;
  return (
    <>
      <h3>{isNew ? 'مفقود جديد' : 'تعديل المفقود'}</h3>
      <form id="lfF" className="fgrid" noValidate>
        <label className="fld">تاريخ العثور<input type="date" id="l_d" defaultValue={x.date || h.today()} required /></label>
        <label className="fld">الفندق<select id="l_h" defaultValue={x.hotel}><Opts list={hotelOpts()} /></select></label>
        <label className="fld">الغرض<input id="l_i" maxLength={60} defaultValue={x.item || ''} placeholder="مثال: ساعة يد" required /></label>
        <label className="fld">مكان العثور<input id="l_p" maxLength={60} defaultValue={x.place || ''} placeholder="مثال: غرفة 214، اللوبي" /></label>
        <label className="fld full">الوصف (اللون، العلامة، المحتويات)<input id="l_ds" maxLength={160} defaultValue={x.description || ''} /></label>
        <label className="fld">وجده<input id="l_f" maxLength={60} defaultValue={x.foundBy || ''} /></label>
        <label className="fld">مكان الحفظ<input id="l_s" maxLength={60} defaultValue={x.storedAt || ''} placeholder="مثال: خزنة المكتب الأمامي" /></label>
        <label className="fld">الحالة<select id="l_st" defaultValue={x.status}><Opts list={h.LF_ST} /></select></label>
        <label className="fld">صاحبه / المستلم وطريقة التواصل<input id="l_o" maxLength={100} defaultValue={x.owner || ''} /></label>
        <div className="mfoot full"><button className="btn pri" type="submit">حفظ</button><button className="btn" type="button" data-act="x">إلغاء</button><DelBtn col="lostfound" id={x.id} /></div>
      </form>
    </>
  );
}
