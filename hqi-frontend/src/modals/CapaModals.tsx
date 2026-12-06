import { hqi, type Capa, type Rca } from '../bridge/hqi';
import { Icon } from '../components/Icon';
import { DelBtn } from './ComplaintModals';

/*
 * Dialogs of corrective actions and root cause analysis (legacy capaForm, rcaForm, rcaDeptForm, deptReplyForm) and the
 * round report «إرسال للقسم المعني» (sendToDept), with the same markup and ids. The legacy function that opens each one
 * wires it right after: linking a complaint or note, the earlier history, AI writing, photos waiting for the save,
 * creating the corrective action, and saving.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const Opts = ({ list }: { list: (string | [string, string])[] }) => (
  <>{list.map((v) => { const [k, l] = Array.isArray(v) ? v : [v, v]; return <option value={k} key={k}>{l}</option>; })}</>
);
const hotelOpts = () => hqi().hotels().map((x) => [x.id, x.name] as [string, string]);

/* ---------- a corrective action ---------- */
export function CapaForm({ a }: { a: Capa & Any }) {
  const h = hqi() as Any;
  return (
    <>
      <h3>{a.id ? `تعديل إجراء تصحيحي رقم ${a.no}` : 'إجراء تصحيحي جديد'}</h3>
      <form id="frm" className="fgrid">
        <label className="fld">الرقم<input type="number" id="m_no" required defaultValue={a.no} /></label>
        <label className="fld">الفندق<select id="m_h" defaultValue={a.hotel}><Opts list={hotelOpts()} /></select></label>
        <label className="fld">القسم<input id="m_dep" required defaultValue={a.dept ?? ''} /></label>
        <label className="fld">المصدر<select id="m_src" defaultValue={a.source}><Opts list={['جولة', 'شكوى', 'تقييم']} /></select></label>
        <label className="fld full">الملاحظة<textarea id="m_obs" required defaultValue={a.observation ?? ''} /></label>
        <label className="fld">المسؤول<input id="m_own" required defaultValue={a.owner ?? ''} /></label>
        <label className="fld">الموعد<input type="date" id="m_due" required defaultValue={a.due} /></label>
        <label className="fld">الحالة<select id="m_st" defaultValue={a.status}><Opts list={['مفتوحة', 'مغلقة', 'متأخرة']} /></select></label>
        <label className="fld">تاريخ الإغلاق<input type="date" id="m_cl" defaultValue={h.capaCloseDay(a)} /></label>
        {/* «قبل / بعد» photos: drawn and redrawn by legacy (capaPhotosHtml, paintCapaPhotos, bindCapaPhotos) while uploads run */}
        {a.id ? <div className="full" id="cpPh" dangerouslySetInnerHTML={{ __html: h.capaPhotosHtml(a) }} />
          : <p className="note full" style={{ margin: 0 }}><Icon name="camera" />{' تُضاف «صور بعد» بعد حفظ الإجراء.'}</p>}
        <div className="mfoot full"><button className="btn pri" type="submit">حفظ</button><button className="btn" type="button" data-act="x">إلغاء</button><DelBtn col="capa" id={a.id} /></div>
      </form>
    </>
  );
}

/* ---------- root cause analysis ---------- */

/** what the analysis can link to: complaints, newest first, or notes (corrective actions) by number */
export function rcaLinkOpts(t: string): [string, string][] {
  const h = hqi();
  if (t === 'شكوى') return [...h.S.complaints].sort((a, b) => b.datetime.localeCompare(a.datetime)).map((c) => [c.id, `${h.fDate(c.datetime)} · ${h.hName(c.hotel)} · غرفة ${c.room} · ${c.category}`]);
  if (t === 'ملاحظة') return [...h.S.capa].sort((a, b) => (Number(b.no) || 0) - (Number(a.no) || 0)).map((a) => [a.id, `رقم ${a.no} · ${h.hName(a.hotel)} · ${(a.observation || '').slice(0, 48)}`]);
  return [];
}

const Thumbs = ({ id, ids }: { id: string; ids?: string[] }) => (
  <div className="thumbs" id={id}>{(ids || []).map((p) => <button type="button" className="thumb" data-act="ph-view" data-pid={p} key={p}><img src={hqi().photoSrc(p)} alt="" /></button>)}</div>
);

export function RcaForm({ r, isNew }: { r: Rca & Any; isNew: boolean }) {
  const h = hqi() as Any;
  const whys = [0, 1, 2, 3, 4].map((i) => (r.whys || [])[i] || '');
  return (
    <>
      <h3>{isNew ? 'تحليل سبب جذري جديد' : 'تعديل تحليل السبب الجذري'}</h3>
      <form id="frm">
        <div className="fgrid">
          <label className="fld">يرتبط بـ<select id="x_t" defaultValue={r.sourceType}><Opts list={['شكوى', 'ملاحظة', 'أخرى']} /></select></label>
          {/* legacy rewrites this label's first text and the options when «يرتبط بـ» changes */}
          <label className="fld" id="x_lw" hidden={r.sourceType === 'أخرى'}>{r.sourceType === 'ملاحظة' ? 'الملاحظة (إجراء تصحيحي)' : 'الشكوى'}<select id="x_l" defaultValue={r.sourceId}><option value="">اختاري…</option><Opts list={rcaLinkOpts(r.sourceType)} /></select></label>
          <label className="fld">الفندق<select id="x_h" defaultValue={r.hotel}><Opts list={hotelOpts()} /></select></label>
          <label className="fld">تاريخ التحليل<input type="date" id="x_d" defaultValue={r.date} required /></label>
          <label className="fld full">المشكلة<textarea id="x_p" required defaultValue={r.problem} /></label>
          <label className="fld">{'القسم المعني '}<small className="note">(يكتب مشاركته من «ملاحظات قسمي» ويصله إيميل)</small><select id="x_dp" defaultValue={h.rcaDept(r)}><option value="">— بدون —</option><Opts list={h.DEPTS} /></select></label>
        </div>
        {r.auto ? <div className="alert warn" style={{ marginTop: 10 }}><Icon name="alert" /><div><b>فُتح تلقائياً</b>{r.autoWhy || 'تكررت الشكوى على نفس الغرفة'}</div></div> : null}
        <RcaDeptBox r={r} />
        {h.ROLE === 'quality' ? <div className="rca-ai"><button type="button" className="btn gold" id="x_ai"><Icon name="focus" />اكتب التحليل بالذكاء الاصطناعي</button><span className="note" id="x_ais">يقرأ تفاصيل الشكوى والشكاوى والتحليلات السابقة على نفس الغرفة والنوع، ويقترح الأسباب والإجراء التصحيحي والوقائي. راجعي النص قبل الحفظ.</span></div> : null}
        <div id="x_hist" />
        <div className="lbl" style={{ marginTop: 16 }}>لماذا؟ خمس مرات · كل إجابة تصبح سؤال الخطوة التالية</div>
        <div className="whys">{whys.map((w, i) => <label key={i}><span className="k num">{i + 1}</span><span className="fld">{h.WHY_Q[i]}<textarea id={`x_w${i}`} rows={2} defaultValue={w} /></span></label>)}</div>
        <div className="fgrid" style={{ marginTop: 14 }}>
          <label className="fld full">السبب الحقيقي<textarea id="x_r" defaultValue={r.root} /></label>
          <label className="fld full">الإجراء التصحيحي (الحل)<textarea id="x_s" defaultValue={r.solution} /></label>
          <label className="fld full">الإجراء الوقائي (حتى لا يتكرر)<textarea id="x_pv" defaultValue={r.prevention || ''} /></label>
          <div className="fld full rca-ph"><span>صور قبل تنفيذ الإجراء</span><Thumbs id="x_phb" ids={r.photosBefore} /><label className="btn sm"><Icon name="camera" />إضافة صور قبل<input type="file" id="x_fb" accept="image/*" multiple hidden /></label></div>
          <div className="fld full rca-ph"><span>صور بعد تنفيذ الإجراء</span><Thumbs id="x_pha" ids={r.photosAfter} /><label className="btn sm"><Icon name="camera" />إضافة صور بعد<input type="file" id="x_fa" accept="image/*" multiple hidden /></label></div>
          <label className="fld">المسؤول<input id="x_o" required defaultValue={r.owner} /></label>
          <label className="fld">موعد المتابعة<input type="date" id="x_f" required defaultValue={r.followUp} /></label>
          <label className="fld">الحالة<select id="x_st" defaultValue={r.status}><Opts list={['مفتوح', 'مغلق']} /></select></label>
          {r.capaId ? null : <label className="chk full" id="x_cw" hidden={r.sourceType === 'ملاحظة'}><input type="checkbox" id="x_c" defaultChecked={isNew} />أنشئي إجراءً تصحيحياً بالحل في سجل الإجراءات التصحيحية</label>}
        </div>
        {isNew ? null : <RcaFollowBox r={r} />}
        <div className="mfoot"><button className="btn pri" type="submit">حفظ التحليل</button><button className="btn" type="button" data-act="x">إلغاء</button>
          {isNew ? null : <>{' '}<button className="btn danger" type="button" data-act="rca-del" data-id={r.id}><Icon name="trash" />حذف</button></>}</div>
      </form>
    </>
  );
}

/* the department's input on the analysis (legacy rcaDeptBox) */
function RcaDeptBox({ r }: { r: Rca & Any }) {
  const h = hqi() as Any;
  const d = h.rcaDept(r), x = r.deptInput;
  if (!d) return null;
  if (!x) return r.status === 'مغلق' ? null : <div className="alert" style={{ marginTop: 10 }}><Icon name="reply" /><div><b>{`بانتظار مشاركة قسم «${d}»`}</b>يكتبها رئيس القسم من صفحة «ملاحظات قسمي».</div></div>;
  return (
    <div className="rca-dept"><div className="lab"><Icon name="reply" />{`مشاركة قسم «${d}»${x.byName ? ` · ${x.byName}` : ''}${x.at ? ` · ${h.fDate(String(x.at).slice(0, 10))}` : ''}`}</div>
      {([['what', 'ما حدث فعلياً'], ['causes', 'الأسباب من واقع العمل'], ['proposal', 'الحل المقترح من القسم']] as const).map(([k, t]) => (x[k] ? <div key={k}><b>{`${t}:`}</b>{` ${x[k]}`}</div> : null))}</div>
  );
}

/* turning the result into work: training for the department, or a task to update the SOP (legacy rcaFollowBox) */
function RcaFollowBox({ r }: { r: Rca & Any }) {
  const h = hqi() as Any;
  const T = h.trnFrom('rcaId', r.id), U = h.sopUpdates('rcaId', r.id), canT = h.can('training'), canU = h.can('capa') || h.can('rca');
  if (!canT && !canU && !T.length && !U.length) return null;
  return (
    <div className="rca-follow" style={{ marginTop: 14, padding: 12, border: '1px solid var(--line)', borderRadius: 12, background: 'var(--surface-2)' }}><b><Icon name="flag" />تحويل النتيجة إلى عمل</b>
      <p className="note" style={{ margin: '4px 0 8px' }}>من السبب الحقيقي والحل: جدولة تدريب للقسم المعني، أو مهمة تحديث إجراء التشغيل (SOP) بمسؤول وموعد ومتابعة حتى الإغلاق.</p>
      {T.map((t: Any) => <div className="note" key={t.id}><Icon name="today" />{' تدريب: '}<b>{t.topic}</b>{` · ${t.dept || ''} · ${h.fDate(t.date)} · `}<span className={`pill ${h.tpIsDone(t) ? 'ok' : 'neu'}`}>{h.tpIsDone(t) ? 'منفذ' : t.draft ? 'مسودة' : 'مجدول'}</span></div>)}
      {U.map((a: Any) => <div className="note" key={a.id}><Icon name="book" />{' تحديث SOP: إجراء رقم '}<b className="num">{a.no}</b>{` · ${a.owner || ''} · حتى ${h.fDate(a.due)} · `}<span className={`pill ${h.aState(a).cls || 'neu'}`}>{h.aState(a).label || a.status}</span></div>)}
      <div className="row-btns" style={{ marginTop: 8 }}>
        {canT ? <button type="button" className="btn sm" data-act="rca-trn" data-id={r.id}><Icon name="today" />جدولة تدريب للقسم</button> : null}
        {canU ? <button type="button" className="btn sm" data-act="rca-sop" data-id={r.id}><Icon name="book" />مهمة تحديث SOP</button> : null}
      </div>
    </div>
  );
}

/** a department head's input on an analysis, from «ملاحظات قسمي»; saved by the legacy rca-dept-save action */
export function RcaDeptForm({ r }: { r: Rca & Any }) {
  const x = r.deptInput || {};
  return (
    <>
      <h3><Icon name="rca" />مشاركة القسم في تحليل السبب الجذري</h3><p className="note" style={{ marginTop: 0 }}><b>المشكلة:</b>{` ${r.problem || ''}`}</p>
      {r.autoWhy ? <p className="note">{r.autoWhy}</p> : null}
      <div className="fgrid">
        <label className="fld full">ما حدث فعلياً<textarea id="rd_w" rows={3} maxLength={800} placeholder="مثال: المكيف يفصل ليلاً بسبب تجمّد الملف" defaultValue={x.what || ''} /></label>
        <label className="fld full">الأسباب من واقع العمل<textarea id="rd_c" rows={3} maxLength={800} placeholder="مثال: الفلاتر لا تُنظف حسب الجدول لنقص الفنيين في الشفت الليلي" defaultValue={x.causes || ''} /></label>
        <label className="fld full">الحل المقترح من القسم<textarea id="rd_p" rows={3} maxLength={800} placeholder="مثال: جدول تنظيف أسبوعي للفلاتر وفحص الغرف المتكررة" defaultValue={x.proposal || ''} /></label>
      </div>
      <p className="note">تراجع إدارة الجودة مشاركتك وتكمل التحليل وتعتمد الحل مع مدير الفندق.</p><p className="note" id="rd_st" />
      <div className="mfoot"><button className="btn pri" data-act="rca-dept-save" data-id={r.id}><Icon name="check" />إرسال المشاركة</button><button className="btn" data-act="x">إلغاء</button></div>
    </>
  );
}

/** a department's reply to a note sent to it; saved by the legacy df-save action */
export function DeptReplyForm({ c }: { c: Capa & Any }) {
  const h = hqi();
  return (
    <>
      <h3><Icon name="reply" />الرد على الملاحظة</h3><p className="note" style={{ marginTop: 0 }}>{`${c.observationPro || c.desc || c.observation || ''}${c.loc ? ` — ${c.loc}` : ''}`}</p>
      <div className="fgrid">
        <label className="fld">الحالة<select id="dr_s" defaultValue={c.deptStatus || 'تم'}><Opts list={[['تم', 'تم الإصلاح / التنفيذ'], ['جاري', 'جاري العمل عليها']]} /></select></label>
        {/* shown only for «جاري», by the legacy change listener */}
        <label className="fld" id="dr_ew">موعد الإنجاز المتوقع<input type="date" id="dr_e" defaultValue={c.deptEta || ''} min={h.today()} /></label>
        <label className="fld full">ملاحظة<textarea id="dr_n" maxLength={300} rows={3} placeholder="مثال: تم تغيير الخلاط وفحص التسريب" defaultValue={c.deptNote || ''} /></label>
        <label className="fld full">صورة بعد الإصلاح (اختياري)<input type="file" id="dr_p" accept="image/*" capture="environment" /></label>
      </div>
      <p className="note" id="dr_st" />
      <div className="mfoot"><button className="btn pri" data-act="df-save" data-id={c.id}>إرسال الرد</button><button className="btn" data-act="x">إلغاء</button></div>
    </>
  );
}

/** the round report as a message to the department concerned (legacy sendToDept) */
export function SendToDept({ text }: { text: string }) {
  const mail = hqi().OTPCFG.mail;
  return (
    <>
      <h3>إرسال التقرير للقسم المعني</h3><p className="note" style={{ marginTop: 0 }}>أرسلي الرسالة للقسم عبر واتساب أو البريد. لإرفاق ملف التقرير نزّليه PDF وأرفقيه مع الرسالة.</p>
      <label className="fld">نص الرسالة (يمكن تعديله)<textarea className="mail" id="m_send" style={{ minHeight: 220 }} defaultValue={text} /></label>
      <div className="mfoot">
        {mail ? <button className="btn gold" data-act="aud-email"><Icon name="mail" />إرسال بالإيميل مع ملف PDF</button> : null}
        <button className={`btn ${mail ? '' : 'pri'}`} data-act="send-wa">واتساب</button>
        {mail ? null : <button className="btn" data-act="send-mail"><Icon name="mail" />بريد</button>}
        <button className="btn" data-act="send-copy"><Icon name="copy" />نسخ</button><button className="btn" data-act="aud-pdf"><Icon name="download" />تنزيل PDF</button><button className="btn" data-act="x">إغلاق</button>
      </div>
    </>
  );
}
