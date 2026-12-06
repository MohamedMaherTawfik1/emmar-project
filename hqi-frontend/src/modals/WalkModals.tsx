import { useState } from 'react';
import { hqi } from '../bridge/hqi';
import { Icon } from '../components/Icon';
import { Mix } from '../components/Mix';
import { DelBtn } from './ComplaintModals';

/*
 * Dialogs of «جولات الملاحظات», «مكالمات المجاملة» and the guests' files (legacy walkForm, walkNewForm, walkSendForm,
 * walkAiForm, ccForm, cwForm, cwManForm, bookingFile, ihImportForm, ihEditForm), with the same markup and ids. The
 * legacy function that opens each one wires it right after: picking and shrinking photos and videos, the segmented
 * choices, the booking lookup, AI reading of files, and saving. «ملفات النزلاء» is React through and through.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const Opts = ({ list }: { list: (string | [string, string])[] }) => (
  <>{list.map((v) => { const [k, l] = Array.isArray(v) ? v : [v, v]; return <option value={k} key={k}>{l}</option>; })}</>
);
const hotelOpts = () => hqi().hotels().map((x) => [x.id, x.name] as [string, string]);
const Hint = ({ t, s, cls }: { t: string; s: string; cls?: string }) => <span>{`${t} `}<small className={cls}>{s}</small></span>;
const offscreen = { position: 'absolute', opacity: 0, width: 1, height: 1, pointerEvents: 'none' } as const;

/** the «AI report» shortcuts shown to the quality manager (legacy airLinks) */
export function AirLinks({ ks }: { ks: string[] }) {
  const h = hqi() as Any;
  if (h.ROLE !== 'quality') return null;
  return <div className="air-links"><Icon name="focus" /><span>النسخة التحليلية بالأرقام مع ملخص الذكاء الاصطناعي:</span>{ks.map((k) => <button type="button" className="btn sm" data-act="air-open" data-k={k} key={k}>{h.AI_REPORTS.find((r: Any) => r[0] === k)[1]}</button>)}</div>;
}

/* ---------- walks ---------- */
export function WalkForm({ c, v, past }: { c: Any; v: Any; past: string[] }) {
  const h = hqi() as Any;
  return (
    <>
      <h3><Icon name="camera" />{c ? 'تعديل الملاحظة' : 'ملاحظة جديدة'}</h3>
      <form id="wfF" className="fgrid">
        <div className="fld full"><span>الصور</span><div className="wk-shots" id="wf_th">{(c?.photos || []).map((p: string) => <span className="thumb" key={p}><img src={h.photoSrc(p)} alt="" /><button type="button" className="thx" data-old={p} aria-label="حذف الصورة">×</button></span>)}</div>
          <label className="btn wk-cam"><Icon name="camera" />تصوير أو إرفاق صورة<input type="file" id="wf_f" accept="image/*" multiple style={offscreen} /></label></div>
        <div className="fld full"><span>{`فيديو (اختياري، حتى ${h.VID.maxSec} ثانية)`}</span><div className="wk-shots" id="wf_vt">{(c?.videos || []).map((x: Any, k: number) => <span className="thumb wk-vid" key={k}><img src={h.photoSrc(x.poster)} alt="" /><i>▶</i><button type="button" className="thx" data-oldv={k} aria-label="حذف الفيديو">×</button></span>)}</div>
          <label className="btn wk-cam"><Icon name="camera" />تصوير أو إرفاق فيديو<input type="file" id="wf_v" accept="video/*" style={offscreen} /></label><small className="note" id="wf_vs">يُصغَّر الفيديو على جوالك قبل الرفع مع الحفاظ على وضوحه.</small></div>
        <label className="fld full">الملاحظة<input id="wf_d" list="wf_dl" maxLength={200} defaultValue={v.desc} placeholder="مثال: إصلاح قفل صندوق بكرة خرطوم الحريق" required /><datalist id="wf_dl">{past.map((x) => <option value={x} key={x} />)}</datalist></label>
        <label className="fld">رقم الغرفة<input id="wf_r" inputMode="numeric" maxLength={8} defaultValue={v.room} placeholder="اختياري" /></label>
        <label className="fld">الموقع بالنسبة للغرفة<select id="wf_p" defaultValue={v.pos}><Opts list={h.WALK_POS} /></select></label>
        <label className="fld full">المكان أو تفاصيل إضافية<input id="wf_pl" maxLength={120} defaultValue={v.place} placeholder="مثال: الدور 15 – مقابل مصعد الخدمة" /></label>
        <label className="fld">المنطقة<select id="wf_a" defaultValue={v.area}><Opts list={h.WALK_AREAS} /></select></label>
        <label className="fld">النوع<select id="wf_t" defaultValue={v.ftype}><Opts list={h.WALK_TYPES} /></select></label>
        <label className="fld">القسم المسؤول<select id="wf_dp" defaultValue={v.dept}><Opts list={h.DEPTS} /></select></label>
        <label className="fld">مدة الإغلاق<select id="wf_dk" defaultValue={v.dueK || '1d'}><Opts list={h.DUE_OPTS} /></select></label>
        <label className="fld" id="wf_duW">الموعد المستهدف<input type="date" id="wf_du" defaultValue={v.due} /></label>
        <p className="note full" id="wf_s" style={{ margin: 0 }} />
        <div className="mfoot full">{c ? null : <button className="btn pri" type="submit" data-more="1">حفظ وإضافة أخرى</button>}<button className={`btn ${c ? 'pri' : ''}`} type="submit">حفظ</button><button className="btn" type="button" data-act="x">إلغاء</button>
          {c ? <>{' '}<button className="btn danger" type="button" data-act="wf-del" data-id={c.id}><Icon name="trash" />حذف</button></> : null}</div>
      </form>
    </>
  );
}

export function WalkNewForm() {
  const h = hqi() as Any;
  return (
    <>
      <h3><Icon name="rounds" />جولة جديدة</h3>
      <form id="wnF" className="fgrid">
        <label className="fld">الفندق<select id="wn_h" defaultValue={h.F.r?.hotel || h.hotels()[0]?.id}><Opts list={hotelOpts()} /></select></label>
        <label className="fld">التاريخ<input type="date" id="wn_d" defaultValue={h.today()} /></label>
        <label className="fld full">عنوان الجولة<input id="wn_t" maxLength={120} placeholder="مثال: برج B – الأدوار والغرف" required /></label>
        <div className="mfoot full"><button className="btn pri" type="submit">بدء الجولة</button><button className="btn" type="button" data-act="x">إلغاء</button></div>
      </form>
    </>
  );
}

export function WalkSendForm({ depts, sent, em }: { depts: [string, number][]; sent: Any; em: Record<string, string> }) {
  const h = hqi() as Any;
  return (
    <>
      <h3><Icon name="mail" />إرسال للأقسام</h3><p className="note" style={{ marginTop: 0 }}>يصل كل قسم إيميل فيه ملاحظاته فقط (PDF) ورابط خاص يرد منه على كل ملاحظة: «تم» مع صورة بعد الإصلاح، أو «جاري» مع الموعد المتوقع. الرابط لا يحتاج تسجيل دخول ويعمل 45 يوماً.</p>
      <div className="wk-send">{depts.map(([d, n], i) => (
        <div className="wk-sr" key={d}><label className="pchk"><input type="checkbox" data-sd={i} defaultChecked /><span><b>{d}</b>{' · '}<span className="num">{n}</span>{' ملاحظة'}{sent?.[d] ? <>{' '}<small className="note">{`(أُرسل ${h.fDate(sent[d].at.slice(0, 10))})`}</small></> : null}</span></label>
          <input data-se={i} dir="ltr" placeholder="email@hotel.com" defaultValue={em[d] || ''} /><button className="btn sm ghost" type="button" data-act="walk-link" data-d={d} title="نسخ رابط القسم"><Icon name="copy" />الرابط</button></div>
      ))}</div>
      <p className="note" id="ws_s" style={{ margin: '8px 0 0' }} />
      <div className="mfoot"><button className="btn pri" data-act="walk-send-go"><Icon name="mail" />إرسال</button><button className="btn" data-act="x">إغلاق</button></div>
    </>
  );
}

/** Claude's wording for the walk's notes, ticked by default; «تحديد الكل» is React */
export function WalkAiForm({ items, sug }: { items: Any[]; sug: Record<string, string> }) {
  const [, paint] = useState(0);
  return (
    <>
      <h3><Icon name="edit" />الصياغة الاحترافية</h3><p className="note" style={{ marginTop: 0 }}>راجع الصياغة المقترحة من Claude، وعدّل أي نص قبل الاعتماد. النص الأصلي يبقى محفوظاً، والتحليل والتكرار يعتمدان عليه.</p>
      <div className="tbl-wrap ci-wrap"><table className="ci-t"><thead><tr><th><input type="checkbox" id="ai_all" defaultChecked aria-label="تحديد الكل" onChange={(e) => { document.querySelectorAll<HTMLInputElement>('[data-aion]').forEach((x) => { x.checked = e.target.checked; }); paint((n) => n + 1); }} /></th><th>م</th><th style={{ minWidth: 220 }}>النص الحالي</th><th style={{ minWidth: 280 }}>الصياغة المقترحة</th></tr></thead><tbody>
        {items.map((c) => (sug[c.id] ? <tr key={c.id}><td><input type="checkbox" data-aion={c.id} defaultChecked /></td><td className="num">{c.wn || ''}</td><td className="note">{c.desc || c.observation || ''}</td><td><textarea data-aitx={c.id} rows={2} defaultValue={sug[c.id]} /></td></tr> : null))}
      </tbody></table></div>
      <div className="mfoot"><button className="btn pri" data-act="walk-ai-save"><Icon name="check" />اعتماد المحدد</button><button className="btn" data-act="x">إلغاء</button></div>
    </>
  );
}

/* ---------- courtesy calls ---------- */
const CcSeg = ({ k, arr, v }: { k: string; arr: (string | number)[]; v: Any }) => (
  <div className="seg cc-seg" data-cc={k} role="group">{arr.map((t) => <button type="button" data-v={String(t)} aria-pressed={String(v) === String(t)} key={String(t)}>{t}</button>)}</div>
);

export function CcForm({ x, isNew }: { x: Any; isNew: boolean }) {
  const h = hqi() as Any;
  return (
    <>
      <h3><Icon name="phone" />{isNew ? 'مكالمة مجاملة جديدة' : `مكالمة غرفة ${x.room || ''}`}</h3>
      <form id="ccF2" noValidate>
        <fieldset><legend>النزيل والحجز</legend><div className="fgrid">
          <label className="fld"><span>{'رقم الغرفة '}<b className="req">*</b></span><input id="k_r" inputMode="numeric" maxLength={10} defaultValue={x.room || ''} /></label>
          <label className="fld">اسم النزيل<input id="k_g" maxLength={80} defaultValue={x.guest || ''} /></label>
          <label className="fld"><span>{'رقم الحجز (RES ID) '}<small className="note" id="k_idh" /></span><input id="k_id" dir="ltr" maxLength={30} defaultValue={x.resId || ''} /></label>
          <label className="fld">تاريخ المغادرة<input type="date" id="k_dp" defaultValue={x.depart || ''} /></label>
          <label className="fld">مصدر الحجز<select id="k_s" defaultValue={x.source || ''}><option value="">— اختر —</option><Opts list={h.CC_SRC} /></select></label>
          <label className="fld">الفندق<select id="k_h" defaultValue={x.hotel}><Opts list={hotelOpts()} /></select><span id="k_hn" dangerouslySetInnerHTML={{ __html: h.hNums(x.hotel) }} /></label>
          <label className="fld">تاريخ الاتصال<input type="date" id="k_d" defaultValue={x.date || h.today()} /></label><label className="fld">وقت الاتصال<input type="time" id="k_t" defaultValue={x.time || ''} /></label>
        </div></fieldset>
        <fieldset><legend>المكالمة</legend><div className="fgrid">
          <label className="pchk full"><input type="checkbox" id="k_na" defaultChecked={!!x.noAnswer} /><span>{`لا يوجد رد (تُسجَّل «${h.CC_NOANS}»)`}</span></label>
          <div className="fld full cc-ans"><span>تعليقات الإنترنت</span><CcSeg k="online" arr={h.CC_ON} v={x.online || ''} /></div>
          <label className="fld full cc-ans">تعليق النزيل / Comments<textarea id="k_c" rows={2} maxLength={600} placeholder="مثال: All good thanks · أحتاج مناشف" defaultValue={x.comments || ''} /></label>
        </div></fieldset>
        <fieldset className="cc-ans"><legend>إذا طلب النزيل شيئاً</legend><div className="fgrid">
          <div className="fld full"><span>القسم الذي استلم الطلب</span><CcSeg k="reqDept" arr={h.CC_DEPT} v={x.reqDept || ''} /></div>
          <label className="fld">اسم الموظف المستلم<input id="k_st" maxLength={60} defaultValue={x.staff || ''} /></label>
          <label className="fld">الإجراء المتخذ<input id="k_a" maxLength={200} defaultValue={x.action || ''} placeholder="مثال: Send request through QMS" /></label>
          <label className="fld">وقت المتابعة<input type="time" id="k_ft" defaultValue={x.fuTime || ''} /></label>
          <label className="fld">ملاحظات المتابعة<input id="k_fn" maxLength={200} defaultValue={x.fuNotes || ''} placeholder="مثال: Done" /></label>
          <div className="fld"><span>هل الضيف راضي؟</span><CcSeg k="sat" arr={['راضٍ', 'غير راضٍ']} v={x.sat || ''} /></div>
          <div className="fld"><span>درجة الرضا (1-5)</span><CcSeg k="score" arr={[1, 2, 3, 4, 5]} v={x.score || ''} /></div>
        </div></fieldset>
        <label className="fld full">ملاحظات إضافية<input id="k_n" maxLength={300} defaultValue={x.notes || ''} /></label>
        <p className="note" id="k_e" style={{ margin: '8px 0 0' }} />
        <div className="mfoot"><button className="btn pri" type="submit">حفظ</button>{isNew ? <button className="btn gold" type="submit" data-next="1">حفظ وإضافة التالي</button> : null}<button className="btn" type="button" data-act="x">إلغاء</button><DelBtn col="courtesy" id={x.id} /></div>
      </form>
    </>
  );
}

export function CwForm() {
  const h = hqi() as Any;
  const sat = h.cwSat(h.NOW), last = h.ymd(h.addDays(sat, -7)), weeks = Array.from({ length: 12 }, (_, i) => h.addDays(sat, -7 * i)), b = h.bossCfg(), hs = h.hotels();
  return (
    <>
      <h3><Icon name="report" />التقرير الأسبوعي لشكاوى النزلاء</h3><AirLinks ks={['weekly', 'complaints']} />
      <p className="note" style={{ marginTop: 0 }}>لوحة متابعة (PowerPoint) بنفس شكل تقريركم، وحصر البلاغات حسب القسم (PDF)، وخطة العمل التصحيحية لكل قسم (Excel). الأسبوع من السبت إلى الجمعة.</p>
      <div className="fgrid"><label className="fld">الأسبوع<select id="cw_w" defaultValue={last}>{weeks.map((w: Date, i: number) => <option value={h.ymd(w)} key={i}>{i === 0 ? 'الأسبوع الحالي (حتى اليوم)' : `${h.cwDay(h.ymd(w))} – ${h.cwDay(h.ymd(h.addDays(w, 6)))}`}</option>)}</select></label>
        <label className="fld">الفندق<select id="cw_h" defaultValue={hs.length === 1 ? hs[0].id : ''}>{hs.length > 1 ? <option value="">كل الفنادق</option> : null}<Opts list={hotelOpts()} /></select></label>
        <label className="fld full">إيميل الرئيس<input id="cw_be" dir="ltr" defaultValue={b.email || ''} placeholder="name@company.com" /></label></div>
      <p className="note" id="cw_s" style={{ margin: '8px 0 0' }} />
      <div className="mfoot"><button className="btn pri" data-act="cw-pptx"><Icon name="download" />لوحة المتابعة PowerPoint</button><button className="btn" data-act="cw-pdf"><Icon name="download" />حصر البلاغات PDF</button><button className="btn" data-act="cw-man"><Icon name="edit" />أرقام أسبوع سابق يدوياً</button><button className="btn" data-act="cw-plan"><Icon name="download" />خطة العمل Excel</button><button className="btn gold" data-act="cw-send"><Icon name="mail" />إرسال للرئيس</button>
        {h.canPub() ? <button className="btn gold" type="button" data-act="pub-from" data-k="cw"><Icon name="check" />اعتماد ونشر للمدراء</button> : null}<button className="btn" data-act="x">إغلاق</button></div>
    </>
  );
}

/** the numbers of a week that was not recorded in the platform; filled, counted and saved by legacy */
export function CwManForm({ hotelName, wk0, cs }: { hotelName: string; wk0: string; cs: string[] }) {
  return (
    <>
      <h3><Icon name="edit" />أرقام أسبوع سابق يدوياً</h3>
      <p className="note" style={{ marginTop: 0 }}>{`لأسبوع ما كانت شكاواه مسجلة في المنصة، عشان تطلع المقارنة في التقرير الأسبوعي. اكتبي الأرقام، أو ارفعي صورة أو PDF تقرير ذاك الأسبوع والذكاء الاصطناعي يعبّيها. · ${hotelName}`}</p>
      <form id="cwmF" className="fgrid">
        <label className="fld"><Hint t="بداية الأسبوع" s="(السبت)" /><input type="date" id="cm_w" defaultValue={wk0} required /></label>
        <div className="fld" id="cm_wl" style={{ alignSelf: 'end' }} />
        <div className="fld full cm-ai"><Hint t="صورة أو PDF تقرير الأسبوع" s="(اختياري)" /><div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}><input type="file" id="cm_f" accept="image/*,application/pdf" multiple /><button className="btn sm gold" type="button" id="cm_ai"><Icon name="focus" />قراءة بالذكاء الاصطناعي</button></div></div>
        <div id="cm_real" className="full" />
        <label className="fld">إجمالي البلاغات<input type="number" min="0" id="cm_n" required /></label>
        <label className="fld"><Hint t="عدد أيام الفترة" s="(كل الأيام، حتى التي بلا بلاغات)" /><input type="number" min="0" max="7" id="cm_d" /></label>
        <label className="fld">المفتوحة (لم تُعالَج)<input type="number" min="0" id="cm_o" /></label>
        <div className="fld"><span>نسبة المعالجة</span><b id="cm_pct" className="num" style={{ fontSize: 22, color: 'var(--ok)' }}>—</b></div>
        <div className="fld"><span>المتوسط اليومي</span><b id="cm_avg" className="num" style={{ fontSize: 22, color: 'var(--ok)' }}>—</b></div>
        <label className="fld">متوسط رضا الضيف (من 5)<input type="number" min="0" max="5" step="0.01" id="cm_s" /></label>
        <label className="fld">عدد البلاغات التي لها تقييم رضا<input type="number" min="0" id="cm_sn" /></label>
        <div className="fld full"><b>حسب التصنيف</b>{' '}<small className="note">(اختياري، للمقارنة حسب نوع المشكلة)</small></div>
        <div id="cm_cats" className="fgrid full" style={{ margin: 0 }}>{cs.map((c) => <label className="fld" key={c}>{c}<input type="number" min="0" data-cmc={c} /></label>)}</div>
        <div className="fld full"><button className="btn sm" type="button" id="cm_add"><Icon name="plus" />تصنيف آخر</button></div>
        <p className="note full" id="cm_e" style={{ margin: 0 }} />
        <div className="mfoot full"><button className="btn pri" type="submit">حفظ</button><button className="btn danger" type="button" id="cm_del" hidden>حذف أرقام هذا الأسبوع</button><button className="btn" type="button" id="cm_back">رجوع</button></div>
      </form>
    </>
  );
}

/* ---------- a guest's file, by booking number, name or room (legacy bookingFile + its paint()) ---------- */
export function BookingFile({ no }: { no?: string }) {
  const h = hqi() as Any;
  const many = h.hotels().length > 1;
  const [v0, setV] = useState(no || '');
  const [fh, setFh] = useState('');
  const [fd, setFd] = useState('');
  const v = v0.trim();
  const L: Any[] = h.bkRecords(v);
  let body: React.ReactNode;
  if (v.length < 4 || !L.length) {
    const q = v.toLowerCase();
    const A: Any[] = h.bkAll().filter((e: Any) => (!fh || e.hotel === fh) && (!fd || (e.from <= fd && fd <= (e.to || e.from))) && (!q || e.no.toLowerCase().includes(q) || String(e.guest).toLowerCase().includes(q) || String(e.room) === v));
    body = !A.length ? <p className="note">{v ? 'لا توجد ملفات مطابقة.' : 'لا توجد حجوزات مسجّلة بعد. أي سجل فيه رقم حجز (قائمة النزلاء، مكالمة، رسالة، شكوى، تقييم) يظهر هنا.'}</p> : <>
      <p className="note" style={{ margin: '6px 0' }}>{`${v ? 'نتائج البحث' : 'كل ملفات النزلاء'} `}<span className="num">{`(${A.length})`}</span>{' — اضغطي على أي حجز لفتح ملفه الشامل.'}</p>
      <div className="alist bf-list" style={{ maxHeight: '52vh', overflow: 'auto' }}>{A.slice(0, 200).map((e) => (
        <button type="button" className="arow" data-bfno={e.no} key={e.no} onClick={() => setV(e.no)}>
          <span className="bf-li"><b>{e.guest || 'نزيل'}</b><span className="bf-no num" dir="ltr">{e.no}</span><small>{[e.hotel ? h.hName(e.hotel) : '', e.room ? `غرفة ${e.room}` : '', e.t ? h.fDateY(e.t) : ''].filter(Boolean).join(' · ')}</small></span>
          <span className="note"><Mix parts={Object.entries(e.n).flatMap(([k, n], i) => [i ? ' · ' : '', `${k} `, <b className="num" key={k}>{String(n)}</b>])} /></span>
        </button>
      ))}</div>
    </>;
  } else {
    const g = L.find((x) => x.guest)?.guest || '', rm = L.find((x) => x.room)?.room || '', ho = L.find((x) => x.hotel)?.hotel;
    const ks: [string, number][] = [['شكوى', L.filter((x) => x.kind === 'شكوى').length], ['تقييم', L.filter((x) => /^تقييم/.test(x.kind)).length], ['مكالمة', L.filter((x) => x.kind === 'مكالمة مجاملة').length], ['جهة رسمية', L.filter((x) => /^شكوى /.test(x.kind)).length]];
    body = <>
      <div className="bf-head"><div><b>{g || 'صاحب الحجز غير مسجّل'}</b><small>{[ho ? h.hName(ho) : '', rm ? `غرفة ${rm}` : ''].filter(Boolean).join(' · ')}</small></div>
        <div className="bf-k">{ks.filter((x) => x[1]).map(([l, n]) => <span className="chip" key={l}>{`${n} ${l}`}</span>)}</div></div>
      <ul className="bf-tl">{L.map((x, i) => (
        <li className={x.cls} key={i}><span className="num">{x.t.slice(0, 16)}</span><div><b>{x.kind}</b>{x.st ? <>{' '}<span className={`pill ${x.cls}`}>{x.st}</span></> : null}<p>{String(x.title).slice(0, 220)}</p>{x.sub ? <small className="note">{String(x.sub).slice(0, 200)}</small> : null}</div><button className="btn sm ghost" data-act="aic-go" data-v={x.go}>فتح القسم</button></li>
      ))}</ul>
    </>;
  }
  return (
    <>
      <h3><Icon name="list" />ملفات النزلاء (ملف الحجز)</h3>
      <div className="fgrid">
        {many ? <label className="fld">الفندق<select id="bf_h" value={fh} onChange={(e) => { setFh(e.target.value); setV(''); }}><option value="">كل الفنادق</option><Opts list={hotelOpts()} /></select></label> : null}
        <label className="fld">{'التاريخ '}<small>(نزلاء ذلك اليوم)</small><input type="date" id="bf_d" value={fd} onChange={(e) => { setFd(e.target.value); setV(''); }} /></label>
        <label className={`fld${many ? '' : ' full'}`}>بحث<input id="bf_n" maxLength={40} value={v0} onChange={(e) => setV(e.target.value)} placeholder="رقم الحجز أو اسم النزيل أو الغرفة" /></label>
      </div>
      <div id="bf_o">{body}</div>
      <div className="mfoot"><button className="btn" data-act="x">إغلاق</button></div>
    </>
  );
}

/* ---------- in-house guests ---------- */
/** importing the front office's guests list; legacy reads the file with AI and draws the rows in #ih_r */
export function IhImportForm({ hotel, sched }: { hotel: string; sched: boolean }) {
  return (
    <>
      <h3><Icon name="download" />استيراد قائمة النزلاء</h3><p className="note" style={{ marginTop: 0 }}>ارفعي قائمة النزلاء من الاستقبال (Excel أو PDF أو Word أو صورة) فيها الغرفة والاسم والجوال وموقع الحجز وتاريخ الوصول والمغادرة. يقرأها الذكاء الاصطناعي، وتظهر في مكالمات المجاملة ورسائل النزلاء بكم باقي لكل نزيل. النزيل الموجود من قبل (نفس الغرفة أو الجوال ونفس الوصول) يُحدَّث ولا يتكرر.</p>
      <div className="fgrid"><label className="fld">الفندق<select id="ih_h" defaultValue={hotel}><Opts list={hotelOpts()} /></select></label>
        <label className="fld full">الملف<input type="file" id="ih_f" accept=".xlsx,.xls,.csv,.docx,.pptx,.pdf,image/*" /></label></div>
      <p className="note" id="ih_st" style={{ margin: '8px 0 0' }} /><div id="ih_r" />
      <label className="pchk" style={{ marginTop: 8 }}><input type="checkbox" id="ih_sc" defaultChecked={sched} /><span>بعد الحفظ: جدولة رسائل الواتساب لهم حسب تواريخهم</span></label>
      <div className="mfoot"><button className="btn pri" data-act="ih-save" id="ih_go" disabled>حفظ قائمة النزلاء</button><button className="btn" data-act="x">إغلاق</button></div>
    </>
  );
}

export function IhEditForm({ x }: { x: Any }) {
  return (
    <>
      <h3><Icon name="edit" />تعديل بيانات النزيل</h3>
      <form id="ieF" className="fgrid">
        <label className="fld">الغرفة<input id="ie_r" defaultValue={x.room || ''} maxLength={10} /></label>
        <label className="fld">رقم الحجز (ID)<input id="ie_id" defaultValue={x.resId || ''} dir="ltr" maxLength={30} /></label>
        <label className="fld full">النزيل<input id="ie_g" defaultValue={x.guest || ''} maxLength={80} /></label>
        <label className="fld">الجوال<input id="ie_p" defaultValue={x.phone || (x.n ? `+${x.n}` : '')} dir="ltr" inputMode="tel" /></label>
        <label className="fld">الموقع<input id="ie_s" defaultValue={x.source || ''} maxLength={40} /></label>
        <label className="fld">الوصول<input type="date" id="ie_ad" defaultValue={x.ad || ''} /></label>
        <label className="fld">المغادرة<input type="date" id="ie_dd" defaultValue={x.dd || ''} /></label>
        <p className="note full" id="ie_st" style={{ margin: 0 }} />
        <div className="mfoot full"><button type="button" className="btn danger" data-act="ih-del" data-id={x.id}><Icon name="trash" />حذف</button><button className="btn pri">حفظ</button><button type="button" className="btn" data-act="x">إلغاء</button></div>
      </form>
    </>
  );
}
