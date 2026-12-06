import { hqi, type Complaint } from '../bridge/hqi';
import { AiBox } from '../components/MiscCards';
import { Icon } from '../components/Icon';

/*
 * Dialogs of complaints and outside-authority complaints (legacy complaintForm, closeComplaint, xcForm, xcFwdForm,
 * xcCfgForm) and the two e-mail dialogs (emailModal, mailModal), with the same markup and ids. The legacy function
 * that opens each one wires it right after: the segmented choices, the room's last check, the booking file, the
 * deadline sums, the checks and saving.
 */

const Opts = ({ list }: { list: (string | [string, string])[] }) => (
  <>{list.map((v) => { const [k, l] = Array.isArray(v) ? v : [v, v]; return <option value={k} key={k}>{l}</option>; })}</>
);
const hotelOpts = () => hqi().hotels().map((x) => [x.id, x.name] as [string, string]);

/** the record's delete button, for whoever manages records (legacy delBtn) */
export function DelBtn({ col, id }: { col: string; id?: string }) {
  const h = hqi();
  if (!id || !(h.ROLE === 'admin' || h.ROLE === 'quality')) return null;
  return <button className="btn danger" type="button" data-act="rec-del" data-col={col} data-id={id} style={{ marginInlineStart: 'auto' }}><Icon name="trash" />حذف السجل</button>;
}

/** legacy segBtns: one choice of a few, its state kept by the legacy form code (aria-checked) */
export function Seg({ name, list, val, cls = '' }: { name: string; list: (string | number | [string, string])[]; val: string | number; cls?: string }) {
  return (
    <div className={`cseg ${cls}`} role="radiogroup" data-seg={name}>
      {list.map((v) => { const [k, l] = Array.isArray(v) ? v : [v, v]; return <button type="button" role="radio" aria-checked={String(k) === String(val)} data-v={String(k)} key={String(k)}>{l}</button>; })}
    </div>
  );
}

const Req = ({ t }: { t: string }) => <span>{`${t} `}<b className="req">*</b></span>;
const Hint = ({ t, s }: { t: string; s: string }) => <span>{`${t} `}<small>{s}</small></span>;

/* ---------- a complaint ---------- */
export function ComplaintForm({ c, isNew }: { c: Complaint & Record<string, any>; isNew: boolean }) { // eslint-disable-line @typescript-eslint/no-explicit-any
  const h = hqi();
  const [d0, t0 = ''] = String(c.datetime || '').split('T');
  const types = [...new Set([...h.REQ_TYPES.map((r) => r[0]), ...(c.category && !h.REQ_TYPES.some((r) => r[0] === c.category) ? [c.category] : [])])];
  const st = c.status === 'مغلقة' ? 'مغلقة' : 'مفتوحة';
  const depts = [...new Set([...h.DEPTS, ...(c.dept && !h.DEPTS.includes(c.dept) ? [c.dept] : [])])];
  const closedAt = (() => { if (!c.closedAt || h.cCloseEst(c)) return ''; const d = new Date(c.closedAt); return isNaN(+d) ? '' : `${h.ymd(d)}T${h.pad(d.getHours())}:${h.pad(d.getMinutes())}`; })();
  const cs = isNew ? null : h.cState(c);
  return (
    <>
      <div className="cform-h"><h3>{isNew ? 'تسجيل شكوى' : 'تعديل الشكوى'}</h3>{cs ? <span className={`pill ${cs.cls}`}>{cs.label}</span> : null}</div>
      {c.ai ? <>
        <AiBox x={c} kind="complaint" />
        {c.ai.category || c.ai.dept ? <div className="mfoot" style={{ justifyContent: 'flex-start', margin: '-4px 0 8px' }}><button type="button" className="btn sm" id="m_aiap"><Icon name="check" />تطبيق النوع والقسم المقترحين</button></div> : null}
      </> : null}
      <form id="frm" className="cform" noValidate>
        <fieldset><legend>الوقت والمكان</legend><div className="fgrid">
          <label className="fld">التاريخ<input type="date" id="m_d" required defaultValue={d0} /></label>
          <label className="fld">الوقت<input type="time" id="m_t" required defaultValue={t0.slice(0, 5)} /></label>
          <div className="fld full"><span>الشفت</span><Seg name="shift" list={h.SHIFTS} val={c.shift || h.shiftOf(t0)} /></div>
          <label className="fld">الفندق<select id="m_h" defaultValue={c.hotel}><Opts list={hotelOpts()} /></select></label>
          <label className="fld"><Req t="رقم الغرفة" /><input id="m_room" inputMode="numeric" maxLength={10} required defaultValue={c.room || ''} /></label>
          <p className="note rc-last" id="m_lc" />
          <label className="fld"><Hint t="رقم البلاغ" s="اختياري، من نظام الفندق" /><input id="m_tk" maxLength={30} dir="ltr" defaultValue={c.ticketNo || ''} /></label>
          <label className="fld"><Hint t="رقم الحجز" s="اختياري، يربط الشكوى بملف الحجز" /><input id="m_cbk" maxLength={40} dir="ltr" defaultValue={c.bookingNo || ''} /></label><small className="note" id="m_cbkh" style={{ gridColumn: '1/-1', marginTop: -6 }} />
        </div></fieldset>
        <fieldset><legend>الطلب</legend><div className="fgrid">
          <label className="fld"><Req t="نوع الطلب" /><select id="m_type" defaultValue={c.category || ''}><option value="">اختر نوع الطلب</option><Opts list={types} /></select></label>
          <label className="fld"><Req t="القسم المسؤول" /><select id="m_dept" defaultValue={c.dept || ''}><option value="">اختر القسم</option><Opts list={depts} /></select></label>
          <label className="fld">مدة الاستجابة المتفق عليها<span className="inp-suf"><input type="number" min="5" step="5" id="m_sla" defaultValue={c.sla || 60} /><i>دقيقة</i></span></label>
          <label className="fld full"><Req t="وصف المشكلة" /><textarea id="m_desc" required placeholder="ماذا قال الضيف؟ وما الذي لاحظته؟" defaultValue={c.description || ''} /></label>
        </div></fieldset>
        <fieldset><legend>المعالجة</legend><div className="fgrid">
          <label className="fld full">الإجراء المتخذ<textarea id="m_act" placeholder="ما الذي تم لحل المشكلة؟" defaultValue={c.action || ''} /></label>
          <div className="fld"><span>الحالة</span><Seg name="status" list={[['مفتوحة', 'مفتوحة'], ['مغلقة', 'مغلقة']]} val={st} /></div>
          <div className="fld"><span>رضا الضيف</span><Seg name="sat" list={h.GUEST_SAT} val={c.guestSat || 'غير مسجل'} /></div>
          <div className="fld"><span>الدرجة (1–5)</span><Seg name="score" list={[1, 2, 3, 4, 5]} val={c.score || ''} cls="score" /></div>
          <label className="fld"><Hint t="وقت الإغلاق" s="إذا انقفلت قبل الإدخال" /><input type="datetime-local" id="m_ca" defaultValue={closedAt} /></label>
          <label className="fld">الموظف المستلم<input id="m_rcv" maxLength={60} defaultValue={c.receivedBy || h.ME.name || ''} /></label>
        </div></fieldset>
        <fieldset><legend>استعادة رضا النزيل</legend><div className="fgrid">
          <label className="pchk"><input type="checkbox" id="rc_ap" defaultChecked={!!c.rcApology} /><span>قُدّم اعتذار للنزيل</span></label>
          <label className="pchk"><input type="checkbox" id="rc_call" defaultChecked={!!c.rcCall} /><span>تم اتصال/زيارة متابعة بعد الحل</span></label>
          <label className="fld">التعويض<select id="rc_comp" defaultValue={c.rcComp || ''}>{['', ...h.RC_COMP].map((x) => <option value={x} key={x}>{x || 'بدون تعويض'}</option>)}</select></label>
          <label className="fld">تفاصيل التعويض<input id="rc_note" maxLength={120} defaultValue={c.rcNote || ''} placeholder="مثال: ترقية لجناح لليلة واحدة" /></label>
          <div className="fld full"><span>رضا النزيل بعد الحل</span><Seg name="rcsat" list={[['', 'لم يُسأل'], ['راضٍ', 'راضٍ'], ['غير راضٍ', 'غير راضٍ']]} val={c.rcSat || ''} /></div>
        </div></fieldset>
        <p className="auth-err" id="cfErr" role="alert" />
        <div className="mfoot cform-f"><button className="btn pri" type="submit"><Icon name="check" />{isNew ? 'تسجيل الشكوى' : 'حفظ التعديلات'}</button><button className="btn" type="button" data-act="x">إلغاء</button><DelBtn col="complaints" id={c.id} /></div>
      </form>
    </>
  );
}

export function CloseComplaint({ c }: { c: Complaint }) {
  const h = hqi();
  return (
    <>
      <h3>{`إغلاق شكوى · ${h.hName(c.hotel)} · غرفة ${c.room}`}</h3><p className="note" style={{ marginTop: 0 }}>{c.description}</p>
      <form id="frm">
        <label className="fld">الإجراء المتخذ<textarea id="m_act" required defaultValue={c.action} /></label>
        <div className="mfoot"><button className="btn pri" type="submit"><Icon name="check" />إغلاق الشكوى</button><button className="btn" type="button" data-act="x">إلغاء</button></div>
      </form>
    </>
  );
}

/* ---------- outside-authority complaints ---------- */
type Xc = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

/** a section of the form, open, with its «filled/total» count written by the legacy paint() */
const Sec = ({ k, t, children }: { k: string; t: string; children: React.ReactNode }) => (
  <details className="xc-sec" open data-sec={k}><summary><b>{t}</b><span className="xc-cnt num" data-cnt={k} /></summary><div className="fgrid">{children}</div></details>
);

export function XcForm({ x, isNew }: { x: Xc; isNew: boolean }) {
  const h = hqi();
  return (
    <>
      <h3><Icon name="flag" />{isNew ? 'شكوى خارجية جديدة' : `شكوى خارجية ${x.no || ''}`}</h3>
      <form id="xcF" noValidate>
        <Sec k="a" t="بيانات الشكوى">
          <label className="fld">رقم الشكوى *<input id="x_no" dir="ltr" required defaultValue={x.no || ''} placeholder="C-000000" /></label>
          <label className="fld">تاريخ الاستلام *<input type="date" id="x_d" required defaultValue={x.recvDate || ''} /></label><label className="fld">وقت الاستلام<input type="time" id="x_t" defaultValue={x.recvTime || ''} /></label>
          <label className="fld">المنشأة<select id="x_h" defaultValue={x.hotel}><Opts list={hotelOpts()} /></select></label>
          <label className="fld">الجهة *<select id="x_a" defaultValue={x.authority}><Opts list={h.XC_AUTH} /></select></label><label className="fld" id="x_aoW">اسم الجهة<input id="x_ao" defaultValue={x.authorityOther || ''} placeholder="مثال: هيئة حقوق الإنسان" /></label>
        </Sec>
        <Sec k="b" t="الشاكي والحجز">
          <label className="fld">اسم الشاكي *<input id="x_c" required defaultValue={x.complainant || ''} /></label><label className="fld">الجنسية<input id="x_n" defaultValue={x.nationality || ''} /></label>
          <label className="fld">رقم الحجز الفندقي<input id="x_b" dir="ltr" defaultValue={x.bookingNo || ''} /></label><label className="fld">مصدر الحجز<select id="x_bs" defaultValue={x.bookingSource || ''}><option value="">— اختر —</option><Opts list={h.XC_SRC} /></select></label>
          <label className="fld">رقم الغرفة<input id="x_r" inputMode="numeric" defaultValue={x.room || ''} /></label>
        </Sec>
        <Sec k="c" t="الشكوى">
          <label className="fld full">موضوع الشكوى *<input id="x_s" required defaultValue={x.subject || ''} /></label><label className="fld full">ملخص الشكوى<textarea id="x_sm" rows={3} defaultValue={x.summary || ''} /></label>
        </Sec>
        <Sec k="d" t="المهلة والرد">
          <label className="fld">مدة الرد المطلوبة (ساعات)<input type="number" min="1" step="1" id="x_hr" defaultValue={x.hours || ''} placeholder="مثال: 48" /></label>
          <label className="fld">آخر موعد للرد<input id="x_dl" readOnly className="xc-calc" placeholder="يُحسب من التاريخ والوقت والمدة" /></label><label className="fld">القسم / الموظف المسؤول<input id="x_o" defaultValue={x.owner || ''} /></label>
          <label className="fld full">الرد المرسل للجهة<textarea id="x_rp" rows={3} defaultValue={x.reply || ''} /></label>
          <label className="fld">تاريخ ووقت الرد<input type="datetime-local" id="x_ra" defaultValue={(x.replyAt || '').slice(0, 16)} /></label><label className="fld">هل تم الرد خلال المهلة؟<input id="x_ot" readOnly className="xc-calc" placeholder="يُحسب بعد إدخال وقت الرد" /></label>
          <div className="fld"><span>الحالة</span><div className="seg xc-st" role="group">{h.XC_ST.map((t) => <button type="button" data-st={t} aria-pressed={x.status === t} key={t}>{t}</button>)}</div></div>
          <label className="fld full">ملاحظات<textarea id="x_nt" rows={2} defaultValue={x.notes || ''} /></label>
        </Sec>
        <p className="note" id="x_e" style={{ margin: '8px 0 0' }} />
        <div className="mfoot"><button className="btn pri" type="submit">حفظ</button><button className="btn" type="button" data-act="x">إلغاء</button><DelBtn col="extcomplaints" id={x.id} /></div>
      </form>
    </>
  );
}

export function XcFwdForm({ x, pick, to }: { x: Xc; pick: string; to: string }) {
  return (
    <>
      <h3><Icon name="reply" />{`تحويل الشكوى ${x.no || ''} للفندق`}</h3>
      <form id="xfF" className="fgrid">
        <label className="fld full">الفندق<select id="xf_h" defaultValue={pick}><option value="">— اختاري —</option><Opts list={hotelOpts()} /></select></label>
        <label className="fld full"><Hint t="إلى" s="(إيميل الفندق المسجّل، ويمكن تعديله لهذه المرة)" /><input id="xf_to" dir="ltr" defaultValue={to} placeholder="gm@hotel.com" /></label>
        <label className="fld full">ملاحظة للفندق (اختياري)<textarea id="xf_n" rows={2} placeholder="مثال: نرجو التواصل مع النزيل اليوم" /></label>
        <p className="note full">{`${x.mail?.gid ? 'يُرسَل الإيميل الأصلي بمرفقاته مع ملخص الشكوى والمهلة.' : 'يُرسَل ملخص الشكوى والمهلة.'} ردّ الفندق على الإيميل نفسه يُسجَّل هنا تلقائياً.`}</p><p className="note full" id="xf_e" />
        <div className="mfoot full"><button className="btn pri" type="submit"><Icon name="reply" />تحويل</button><button className="btn" type="button" data-act="x">إلغاء</button></div>
      </form>
    </>
  );
}

export function XcCfgForm({ c }: { c: Xc }) {
  return (
    <>
      <h3><Icon name="mail" />استقبال شكاوى وزارة السياحة من البريد</h3>
      <form id="xsF" className="fgrid">
        <p className="note full">تصل إيميلات الوزارة إلى البريد المربوط، فيقرؤها الذكاء الاصطناعي ويحدد الفندق ويسجلها هنا. كل خطوة تُحفظ في «سجل الإجراءات» للشكوى.</p>
        <label className="fld full chk"><input type="checkbox" id="xs_a" defaultChecked={!!c.auto} />{' '}<span><b>تحويل تلقائي</b>{' لإيميل الفندق عندما يكون الفندق مؤكداً. '}<small>(إذا أُلغي: كل شكوى تنتظر مراجعتك في «بانتظار المراجعة»)</small></span></label>
        <label className="fld">أقل ثقة للتحويل التلقائي<select id="xs_c" defaultValue={String(c.minConf || '0.8')}><Opts list={[['0.7', '70%'], ['0.8', '80% (موصى به)'], ['0.9', '90%'], ['0.95', '95%']]} /></select></label>
        <label className="fld">مهلة الرد الافتراضية (ساعات)<input type="number" min="1" id="xs_h" defaultValue={c.hours || ''} placeholder="إذا لم تذكرها الوزارة، مثال: 48" /></label>
        <label className="fld full"><Hint t="إيميلات المراجعة" s="(تصلها الشكاوى التي لم تُحوَّل تلقائياً. فارغ = مدير الجودة ومسؤول النظام)" /><input id="xs_n" dir="ltr" defaultValue={(c.notifyTo || []).join(', ')} /></label>
        <label className="fld full"><Hint t="نسخة من كل تحويل (CC)" s="(اختياري)" /><input id="xs_cc" dir="ltr" defaultValue={(c.cc || []).join(', ')} /></label>
        <label className="fld full chk"><input type="checkbox" id="xs_al" defaultChecked={!c.alertsOff} />{' '}<span>تنبيه الفندق والجودة قبل انتهاء المهلة بـ6 ساعات وعند تجاوزها</span></label>
        <p className="note full" id="xs_e" />
        <div className="mfoot full"><button className="btn pri" type="submit">حفظ</button><button className="btn" type="button" data-act="x">إلغاء</button></div>
      </form>
    </>
  );
}

/* ---------- e-mail ---------- */
export function EmailForm({ title, to = '', subject, text, attach, attachLabel }: { title?: string; to?: string; subject?: string; text?: string; attach?: boolean; attachLabel?: string }) {
  return (
    <>
      <h3><Icon name="mail" />{title || 'إرسال بالإيميل'}</h3>
      <form id="emF" className="fgrid" noValidate>
        <label className="fld full">إلى (أي بريد، ويمكن أكثر من عنوان بينها فاصلة)<input id="em_to" dir="ltr" defaultValue={to} placeholder="name@example.com, other@example.com" required /></label>
        <label className="fld full">الموضوع<input id="em_s" defaultValue={subject || ''} maxLength={200} /></label>
        <label className="fld full">نص الرسالة<textarea className="mail" id="em_t" style={{ minHeight: 170 }} defaultValue={text || ''} /></label>
        {attach ? <label className="pchk full"><input type="checkbox" id="em_a" defaultChecked /><span>{attachLabel || 'إرفاق ملف التقرير PDF'}</span></label> : null}
        <p className="note full" id="em_st" style={{ margin: 0 }} />
        <div className="mfoot full"><button className="btn pri" type="submit"><Icon name="mail" />إرسال</button><button className="btn" type="button" data-act="x">إلغاء</button></div>
      </form>
    </>
  );
}

/** a text to copy and send by hand, and a button that records it was sent (legacy mailModal) */
export function MailCopy({ title, text, logLabel }: { title: string; text: string; logLabel: string }) {
  return (
    <>
      <h3>{title}</h3><label className="fld">نص البريد (يمكن تعديله قبل النسخ)<textarea className="mail" id="m_mail" defaultValue={text} /></label>
      <div className="mfoot"><button className="btn pri" data-act="copy-mail"><Icon name="copy" />نسخ النص</button><button className="btn gold" id="m_log"><Icon name="check" />{logLabel}</button><button className="btn" data-act="x">إغلاق</button></div>
    </>
  );
}
