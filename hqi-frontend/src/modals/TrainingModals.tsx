import { useRef, useState } from 'react';
import { hqi } from '../bridge/hqi';
import { Icon } from '../components/Icon';

/*
 * Dialogs of «التدريب» (legacy trainingForm, tpForm, trnStageForm, trnCfgForm, trnCertView), with the same markup and ids.
 *
 * The training session's trainees table, the managers' e-mails and the «قبل / بعد» measure are React now (legacy drew
 * them by hand with paint(), paintMg() and refresh()). The rows still live in legacy `TRF.rows`, which the legacy
 * submit handler saves, and the managers' e-mails are read from the [data-mg] fields, as before.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const Opts = ({ list }: { list: (string | [string, string])[] }) => (
  <>{list.map((v) => { const [k, l] = Array.isArray(v) ? v : [v, v]; return <option value={k} key={k}>{l}</option>; })}</>
);
const hotelOpts = () => hqi().hotels().map((x) => [x.id, x.name] as [string, string]);
const withDept = (d: string) => (hqi().DEPTS.includes(d) ? hqi().DEPTS : [...hqi().DEPTS, d]);

/* ---------- a training session ---------- */
export function TrainingForm({ t, isNew, sopNames }: { t: Any; isNew: boolean; sopNames: string[] }) {
  const h = hqi() as Any;
  // the fields the people table and the measure follow; the inputs stay uncontrolled for the legacy submit
  const [dept, setDept] = useState<string>(t.dept);
  const [hotel, setHotel] = useState<string>(t.hotel);
  const before = useRef<HTMLInputElement>(null);
  const [ba, setBa] = useState<{ b: string; a: string }>({ b: String(t.before ?? ''), a: String(t.after ?? '') });
  const im = h.improvement({ before: ba.b, after: ba.a });
  const la = h.lastSopAudit(hotel, dept);
  return (
    <>
      <h3>{isNew ? 'جلسة تدريب جديدة' : 'تعديل جلسة التدريب'}</h3>
      <form id="frm" className="fgrid">
        <label className="fld full">الدورة / الـSOP<input id="t_s" required list="sopl" defaultValue={t.sop} placeholder="مثال: التواصل الفعّال، أو RPFO02 تسجيل الضيوف" /><datalist id="sopl">{sopNames.map((n) => <option value={n} key={n} />)}</datalist></label>
        <label className="fld">التاريخ<input type="date" id="t_d" required defaultValue={t.date} /></label>
        <label className="fld">الفندق<select id="t_h" defaultValue={t.hotel} onChange={(e) => setHotel(e.target.value)}><Opts list={hotelOpts()} /></select></label>
        <label className="fld">القسم<select id="t_dp" defaultValue={t.dept} onChange={(e) => setDept(e.target.value)}><Opts list={withDept(t.dept)} /></select></label>
        <label className="fld">اسم المدرب<input id="t_tr" maxLength={60} defaultValue={t.trainer || ''} /></label>
        <label className="fld">طريقة التدريب<select id="t_me" defaultValue={t.method || 'نظري'}><Opts list={h.TRN_METHODS} /></select></label>
        <label className="fld">المدة (دقيقة)<input type="number" min="5" step="5" id="t_m" required defaultValue={t.duration} /></label>
        <TrnPeople dept={dept} hotel={hotel} isNew={isNew} />
        <details className="full"><summary className="note" style={{ cursor: 'pointer' }}>قياس أثر التدريب على الالتزام بالـSOP (اختياري)</summary><div className="fgrid" style={{ marginTop: 8 }}>
          <label className="fld">الالتزام قبل التدريب (%)<input ref={before} type="number" min="0" max="100" step="0.1" id="t_b" defaultValue={t.before} onInput={(e) => { const b = e.currentTarget.value; setBa((x) => ({ ...x, b })); }} /></label>
          <label className="fld">الالتزام بعد التدريب (%)<input type="number" min="0" max="100" step="0.1" id="t_af" defaultValue={t.after} onInput={(e) => { const a = e.currentTarget.value; setBa((x) => ({ ...x, a })); }} /></label>
          <div className="full" id="t_hint">{la ? <>
            <span className="note">{`آخر تدقيق SOP لهذا القسم في هذا الفندق (${h.fDate(la.date)}): `}<b className="num">{h.fPct(la.pct)}</b></span>{' '}
            <button className="btn sm" type="button" id="t_use" onClick={() => { before.current!.value = String(la.pct); setBa((x) => ({ ...x, b: String(la.pct) })); }}>استخدامها كنسبة «قبل»</button>
          </> : null}</div>
          <div className="prev full" id="t_prev">{im ? <>{'التحسن: '}<span className={`imp num ${im.cls}`}>{`${h.signed(im.pts)} نقطة`}</span></> : null}</div>
        </div></details>
        <p className="auth-err full" id="t_err" />
        <div className="mfoot full"><button className="btn pri" type="submit">حفظ الجلسة</button><button className="btn" type="button" data-act="x">إلغاء</button>
          {isNew ? null : <>{' '}<button className="btn danger" type="button" data-act="tr-del" data-id={t.id}><Icon name="trash" />حذف</button></>}</div>
      </form>
    </>
  );
}

/** a stable key for a row object, so a row keeps its fields when another one is removed */
const rowKeys = new WeakMap<object, number>();
let rowN = 0;
const rowKey = (r: object) => { if (!rowKeys.has(r)) rowKeys.set(r, ++rowN); return rowKeys.get(r)!; };

/* the trainees, their engagement, teamwork, quiz and certificate; and the training agreement */
function TrnPeople({ dept, hotel, isNew }: { dept: string; hotel: string; isNew: boolean }) {
  const h = hqi() as Any;
  const TRF = h.TRF as { rows: Any[]; up: Record<number, boolean>; sid: string };
  const [, paint] = useState(0);
  const redraw = () => paint((x) => x + 1);
  const paste = useRef<HTMLTextAreaElement>(null);
  const mg = useRef<Record<string, string>>({}); // managers' e-mails typed so far, kept while the departments change
  const E: string[] = h.trnEng();
  const rows = TRF.rows;
  const ds = [...new Set(rows.filter((r) => r.n).map((r) => r.d || dept))] as string[];
  const add = (n: string) => ({ n, d: '', e: '4', tm: 'متعاون', q: '' });
  const set = (i: number, k: string, v: string, again: boolean) => { rows[i][k] = v.trim(); if (again) redraw(); };
  const upload = async (i: number, inp: HTMLInputElement) => {
    const f = inp.files?.[0], r = rows[i]; inp.value = ''; if (!f || !r) return;
    const pdf = /pdf/i.test(f.type) || /\.pdf$/i.test(f.name);
    if (pdf && f.size > 700 * 1024) { h.toast('ملف PDF كبير (الحد 700 كيلوبايت): صوّري الشهادة أو صغّري الملف'); return; }
    TRF.up[i] = true; redraw();
    try {
      const data = pdf ? await new Promise<string>((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result)); fr.onerror = no; fr.readAsDataURL(f); }) : await h.photoUrl(f);
      const pid = h.newId('ph'); h.PHOTOS[pid] = data;
      await h.save('photos', pid, { data, hotel, refId: TRF.sid, kind: 'cert', name: String(f.name || '').slice(0, 80), person: String(r.n || '').slice(0, 60), createdAt: new Date().toISOString() });
      r.cert = pid; r.certType = pdf ? 'pdf' : 'img'; h.toast('أُرفقت الشهادة');
    } catch { h.toast('تعذّر رفع الشهادة'); } finally { delete TRF.up[i]; redraw(); }
  };
  return (
    <>
      <fieldset className="full trn-pp"><legend>المتدربون ودرجة تفاعلهم</legend>
        <div id="t_pp">{rows.length ? (
          <div className="tbl-wrap"><table className="sla-t trn-pt"><thead><tr><th>المتدرب</th><th>القسم</th><th>درجة التفاعل</th><th>العمل الجماعي</th><th>الاختبار %</th><th>الشهادة</th><th /></tr></thead>
            <tbody>{rows.map((r, i) => (
              <tr key={rowKey(r)}>
                <td><input data-tp="n" data-i={i} defaultValue={r.n || ''} maxLength={60} onChange={(e) => set(i, 'n', e.target.value, true)} /></td>
                <td><select data-tp="d" data-i={i} defaultValue={r.d || ''} onChange={(e) => set(i, 'd', e.target.value, true)}><Opts list={['', ...h.DEPTS].map((d: string) => [d, d || 'قسم الجلسة'] as [string, string])} /></select></td>
                <td><select data-tp="e" data-i={i} defaultValue={String(r.e || '')} onChange={(e) => set(i, 'e', e.target.value, false)}><Opts list={[['', '—'], ...E.map((l, k) => [String(k + 1), l] as [string, string]).reverse()]} /></select></td>
                <td><select data-tp="tm" data-i={i} defaultValue={r.tm || ''} onChange={(e) => set(i, 'tm', e.target.value, false)}><Opts list={[['', '—'], ...h.TRN_TEAM.map((x: string) => [x, x] as [string, string])]} /></select></td>
                <td><input data-tp="q" data-i={i} type="number" min="0" max="100" defaultValue={r.q ?? ''} style={{ width: 70 }} onChange={(e) => set(i, 'q', e.target.value, false)} /></td>
                <td><div className="trn-cert"><select data-tp="c" data-i={i} defaultValue={r.c || ''} onChange={(e) => set(i, 'c', e.target.value, true)}><Opts list={[['', '—'], ['yes', 'يستحق'], ['no', 'لا يستحق']]} /></select>
                  {r.c === 'yes' ? (TRF.up[i] ? <small>جارٍ الرفع…</small> : r.cert ? <>
                    <button type="button" className="btn sm ghost" data-act="tr-cert" data-pid={r.cert}><Icon name="note" />عرض</button>
                    <label className="add">تغيير<input type="file" accept="image/*,application/pdf" data-tcf={i} onChange={(e) => void upload(i, e.target)} /></label>
                  </> : <label className="add"><Icon name="plus" />إرفاق الشهادة<input type="file" accept="image/*,application/pdf" data-tcf={i} onChange={(e) => void upload(i, e.target)} /></label>) : null}
                  {r.certNo ? <small>{'رقم '}<b className="num" dir="ltr">{r.certNo}</b></small> : null}</div></td>
                <td><button type="button" className="btn sm ghost" data-tpx={i} aria-label="حذف" onClick={() => { rows.splice(i, 1); redraw(); }}><Icon name="x" /></button></td>
              </tr>
            ))}</tbody></table></div>
        ) : <p className="note" style={{ margin: '0 0 8px' }}>لا يوجد متدربون بعد.</p>}</div>
        <div className="trn-add"><textarea ref={paste} id="t_paste" rows={2} placeholder="الصقي أسماء المتدربين هنا (اسم في كل سطر)، أو انسخي عمود الأسماء من Excel" />
          <button className="btn sm" type="button" id="t_padd" onClick={() => {
            const L = paste.current!.value.split(/\n+/).map((x) => x.replace(/^\s*\d+[\s.\-)]*/, '').split('\t')[0].trim()).filter(Boolean);
            L.forEach((n) => { if (!rows.some((r) => h.trnNorm(r.n) === h.trnNorm(n))) rows.push(add(n)); });
            paste.current!.value = ''; redraw();
          }}><Icon name="plus" />إضافة الأسماء</button>
          <button className="btn sm ghost" type="button" id="t_p1" onClick={() => { rows.push(add('')); redraw(); setTimeout(() => document.querySelector<HTMLInputElement>(`[data-tp="n"][data-i="${rows.length - 1}"]`)?.focus(), 30); }}><Icon name="plus" />متدرب</button>
        </div>
      </fieldset>
      <fieldset className="full trn-ag-f"><legend>اتفاقية التدريب</legend>
        <label className="pchk"><input type="checkbox" id="t_agr" defaultChecked={isNew} /><span>{'بعد الحفظ: إرسال اتفاقية التدريب لكل متدرب إلى '}<b>مديره المباشر</b>{' بالإيميل (ملف PDF لكل قسم)'}</span></label>
        <div id="t_mg" className="fgrid">{ds.length
          ? ds.map((d) => <label className="fld" key={d}>{`إيميل مدير ${d}`}<input data-mg={d} dir="ltr" defaultValue={mg.current[d] ?? h.trnMgr(d)} placeholder="manager@hotel.com" onChange={(e) => { mg.current[d] = e.target.value; }} /></label>)
          : <p className="note full" style={{ margin: 0 }}>أضيفي المتدربين أولاً.</p>}</div>
      </fieldset>
    </>
  );
}

/* ---------- a planned training ---------- */
export function TpForm({ x, sopNames }: { x: Any; sopNames: string[] }) {
  return (
    <>
      <h3><Icon name="today" />{x.id ? 'تعديل التدريب المجدول' : 'جدولة تدريب'}</h3>
      <form id="frm" className="fgrid">
        <label className="fld full">موضوع التدريب<input id="tp_t" required maxLength={100} list="tpl" defaultValue={x.topic} placeholder="مثال: التعامل مع شكاوى النزلاء" /><datalist id="tpl">{sopNames.map((n) => <option value={n} key={n} />)}</datalist></label>
        <label className="fld">رقم المرجع / SOP (اختياري)<input id="tp_ref" maxLength={30} defaultValue={x.ref || ''} placeholder="مثال: RPHFB 01" /></label>
        <label className="fld">طريقة التدريب<select id="tp_me" defaultValue={x.method || 'نظري'}><Opts list={[...new Set(['نظري', 'عملي', 'نظري وعملي', ...(x.method ? [x.method] : [])])]} /></select></label>
        <label className="fld">القسم المستهدف<select id="tp_d" defaultValue={x.dept}><Opts list={withDept(x.dept)} /></select></label>
        <label className="fld">الفندق<select id="tp_h" defaultValue={x.hotel}><Opts list={hotelOpts()} /></select></label>
        <label className="fld">التاريخ<input type="date" id="tp_dt" required defaultValue={x.date} /></label>
        <label className="fld">الوقت<input type="time" id="tp_tm" required defaultValue={x.time || ''} /></label>
        <label className="fld">المدرب<input id="tp_tr" maxLength={60} defaultValue={x.trainer || ''} /></label>
        <label className="fld">المدة (دقيقة)<input type="number" min="10" step="5" id="tp_du" defaultValue={x.duration || 60} /></label>
        <label className="fld">المكان (اختياري)<input id="tp_pl" maxLength={60} defaultValue={x.place || ''} placeholder="مثال: قاعة التدريب" /></label>
        {x.id ? <label className="fld">الحالة<select id="tp_st" defaultValue={x.status === 'ملغاة' ? 'ملغاة' : 'مجدولة'}><Opts list={['مجدولة', 'ملغاة']} /></select></label> : null}
        <label className="fld full">ملاحظات للقسم (اختياري)<input id="tp_n" maxLength={200} defaultValue={x.note || ''} /></label>
        {x.id ? null : <label className="pchk full"><input type="checkbox" id="tp_rep" /><span>تكرار أسبوعياً حتى نهاية الشهر</span></label>}
        <div className="mfoot full"><button className="btn pri" type="submit">حفظ</button><button className="btn" type="button" data-act="x">إلغاء</button>{x.id ? <button className="btn danger" type="button" id="tp_rm"><Icon name="trash" />حذف</button> : null}</div>
      </form>
    </>
  );
}

/* ---------- one employee's progress on a development path ---------- */
export function TrnStageForm({ pid, title, name, sub, st }: { pid: string; title: string; name: string; sub: string; st: Any[] }) {
  const h = hqi() as Any;
  return (
    <>
      <h3><Icon name="flag" />{`${title}: ${name}`}</h3><p className="note" style={{ marginTop: 0 }}>{sub}</p>
      <form id="frm"><div className="tbl-wrap"><table className="sla-t trn-stf"><thead><tr><th>المرحلة</th><th>تاريخ الإنجاز</th><th>الملاحظات</th></tr></thead><tbody>
        {st.map((x) => (
          <tr key={x.i}><td><b>{`${h.pad(x.i + 1)} ${x.t}`}</b><small className="note" style={{ display: 'block' }}>{'خلال '}<span className="num">{x.d}</span>{' يوماً'}</small></td>
            <td>{x.auto ? <><span className="pill ok"><Icon name="check" />{h.fDate(x.date)}</span><small className="note" style={{ display: 'block' }}>من جلسة تدريب</small></> : <input type="date" data-sd={x.i} defaultValue={x.date} />}</td>
            <td><textarea data-sn={x.i} rows={2} maxLength={500} placeholder="ملاحظات المرحلة (التقدم، نقاط القوة، ما يحتاج متابعة)" defaultValue={x.note} /></td></tr>
        ))}</tbody></table></div>
        <div className="mfoot"><button className="btn pri" type="submit">حفظ</button><button className="btn" type="button" data-act="x">إلغاء</button>
          {pid !== 'new' ? <>{' '}<button className="btn danger" type="button" id="st_rm"><Icon name="trash" />إزالة من المسار</button></> : null}</div>
      </form>
    </>
  );
}

/* ---------- training settings ---------- */
/** `rows` is the legacy array the save reads: the new-employee path's stages, edited here in place */
export function TrnCfgForm({ rows }: { rows: { t: string; d: number }[] }) {
  const h = hqi() as Any;
  const c = h.trnCfg(), E: string[] = h.trnEng(), M = { ...(c.mgr || {}) };
  const [, paint] = useState(0);
  return (
    <>
      <h3><Icon name="edit" />إعدادات التدريب</h3><p className="note" style={{ marginTop: 0 }}>يعدّلها مدير التدريب، وتطبّق على كل جلسات التدريب.</p>
      <fieldset><legend>درجة التفاعل (من الأعلى للأقل)</legend><div className="fgrid">{E.slice().reverse().map((l, i) => <label className="fld" key={i}>{`الدرجة ${5 - i}`}<input data-ce={4 - i} maxLength={20} defaultValue={l} /></label>)}</div></fieldset>
      <fieldset><legend>مراحل مسار الموظف الجديد</legend>
        <div id="cf_p">{rows.map((p, i) => (
          <div className="fgrid" style={{ alignItems: 'end' }} key={rowKey(p)}>
            <label className="fld">{`المرحلة ${i + 1}`}<input data-cp="t" data-i={i} defaultValue={p.t} onChange={(e) => { p.t = e.target.value.trim(); }} /></label>
            <label className="fld">خلال (يوم من التعيين)<input data-cp="d" data-i={i} type="number" min="1" defaultValue={p.d} onChange={(e) => { p.d = Number(e.target.value) || 30; }} /></label>
            <button className="btn sm ghost" type="button" data-cpx={i} onClick={() => { rows.splice(i, 1); paint((x) => x + 1); }}><Icon name="x" /></button>
          </div>
        ))}</div>
        <button className="btn sm" type="button" id="cf_padd" onClick={() => { rows.push({ t: '', d: 30 }); paint((x) => x + 1); }}><Icon name="plus" />مرحلة</button></fieldset>
      <fieldset><legend>إيميل المدير المباشر لكل قسم (لاتفاقية التدريب)</legend><div className="fgrid">{h.DEPTS.map((d: string) => <label className="fld" key={d}>{d}<input data-cm={d} dir="ltr" defaultValue={M[d] || ''} placeholder="manager@hotel.com" /></label>)}</div></fieldset>
      <div className="mfoot"><button className="btn pri" id="cf_go">حفظ</button><button className="btn" data-act="x">إلغاء</button></div>
    </>
  );
}

/* ---------- a certificate ---------- */
export function TrnCert({ url, pdf, d }: { url: string; pdf: boolean; d: string }) {
  return (
    <>
      <h3><Icon name="check" />الشهادة</h3><div className="cert-view">{pdf ? <iframe src={url} title="الشهادة" /> : <img src={d} alt="الشهادة" />}</div>
      <div className="mfoot"><a className="btn pri" href={url} download={`certificate.${pdf ? 'pdf' : 'jpg'}`}><Icon name="download" />تحميل</a><button className="btn" type="button" data-act="x">إغلاق</button></div>
    </>
  );
}

/* ---------- importing the departments' plan files ---------- */
type PlanGroup = { name: string; err?: string; raw?: string; dept?: string; period?: string; items: { date: string; topic: string; ref: string; time: string; duration?: number }[] };
/** `st.G` holds what legacy read from the files; legacy calls `st.paint()` after reading them, and saves from `st.G` */
export function TpImport({ st, hotel }: { st: { G: PlanGroup[]; paint?: () => void }; hotel: string }) {
  const h = hqi() as Any;
  const [, paint] = useState(0);
  st.paint = () => paint((x) => x + 1);
  const G = st.G;
  return (
    <>
      <h3><Icon name="list" />استيراد خطة تدريب الأقسام من Excel</h3><p className="note" style={{ marginTop: 0 }}>اختاري ملف خطة قسم أو أكثر (نموذج «خطة التدريب الشهرية لمعايير التشغيل»). يُقرأ القسم من سطر «إدارة :»، وكل صف يصير تدريباً في الجدول بتاريخه ووقته. بعد الاستيراد تقدرين تعدّلين أي تاريخ أو موضوع، أو تضيفين تدريباً.</p>
      <form id="frm"><div className="fgrid"><label className="fld full">ملفات الخطة<input type="file" id="tpi_f" accept=".xlsx,.xls,.csv" multiple required /></label>
        <label className="fld">الفندق<select id="tpi_h" defaultValue={hotel}><Opts list={hotelOpts()} /></select></label>
        <label className="pchk"><input type="checkbox" id="tpi_r" /><span>استبدال الخطة السابقة لنفس القسم والشهر (التدريبات اللي ما لها تقرير)</span></label></div>
        <div id="tpi_p">{G.map((g, i) => (g.err ? <p className="auth-err" key={i}>{`${g.name}: ${g.err}`}</p> : (
          <fieldset className="sr-it" key={i}><legend>{g.name}</legend><div className="fgrid">
            <label className="fld">القسم{g.raw && g.dept !== g.raw ? <>{' '}<small className="mut">{`(في الملف: ${g.raw})`}</small></> : null}
              <select id={`tpi_d${i}`} data-dsel="1" defaultValue={g.dept} onChange={(e) => { if (e.target.value !== '__new') g.dept = e.target.value; }}><Opts list={[...new Set([...h.DEPTS, ...(g.dept ? [g.dept] : [])])] as string[]} /></select>
              {g.dept && !h.DEPTS.includes(g.dept) ? <small className="bad-t">قسم غير موجود في قائمة الأقسام: اختاري قسماً، أو «＋ قسم جديد»</small> : null}</label>
            <div className="fld"><span>المحتوى</span><b><span className="num">{g.items.length}</span>{' تدريب · من '}<span className="num">{h.fDate(g.items[0].date)}</span>{' إلى '}<span className="num">{h.fDate(g.items[g.items.length - 1].date)}</span></b><small className="mut">{g.period || ''}</small></div></div>
            <div className="tbl-wrap"><table className="sla-t"><thead><tr><th>التاريخ</th><th>الموضوع</th><th>المرجع</th><th>الوقت</th><th>المدة</th></tr></thead><tbody>
              {g.items.slice(0, 4).map((x, k) => <tr key={k}><td className="num">{h.fDate(x.date)}</td><td>{x.topic}</td><td className="num">{x.ref}</td><td className="num">{x.time}</td><td className="num">{x.duration || ''}</td></tr>)}
              {g.items.length > 4 ? <tr><td colSpan={5} className="mut">{`… و${g.items.length - 4} تدريب آخر`}</td></tr> : null}
            </tbody></table></div>
          </fieldset>
        )))}</div><p className="auth-err" id="tpi_e" />
        <div className="mfoot"><button className="btn pri" type="submit" id="tpi_s" disabled={!G.some((g) => !g.err)}>حفظ في جدول التدريب</button><button className="btn" type="button" data-act="x">إلغاء</button></div>
      </form>
    </>
  );
}

/* ---------- sending the month's plan to the departments ---------- */
export function TpSend({ month, rows }: { month: string; rows: { d: string; n: number; drafts: number; to: string }[] }) {
  return (
    <>
      <h3><Icon name="mail" />{`إرسال خطة التدريب — ${month}`}</h3><p className="note" style={{ marginTop: 0 }}>بعد الإرسال تظهر الخطة للقسم في «تقارير SOP» و«لوحتي»، ويوصلهم تذكير قبل كل تدريب بيوم. ويوصلهم إيميل فيه جدول الشهر مرفق بملف Excel.</p>
      <form id="frm"><div className="stack">{rows.map((r, i) => (
        <fieldset className="sr-it" key={r.d}><legend>{`${r.d} `}<small className="mut">{'· '}<span className="num">{r.n}</span>{r.drafts ? ' تدريب · ' : ' تدريب'}{r.drafts ? <><span className="num">{r.drafts}</span>{' مسودة'}</> : null}</small></legend>
          <label className="fld full">إيميلات القسم (افصلي بفاصلة)<input id={`tps_e${i}`} maxLength={400} defaultValue={r.to} placeholder="مثال: fo.manager@hotel.com" /></label></fieldset>
      ))}</div>
        <label className="pchk"><input type="checkbox" id="tps_m" defaultChecked /><span>إرسال إيميل بجدول الشهر (Excel)</span></label>
        <p className="auth-err" id="tps_er" />
        <div className="mfoot"><button className="btn pri" type="submit"><Icon name="mail" />إرسال</button><button className="btn" type="button" data-act="x">إلغاء</button></div>
      </form>
    </>
  );
}

/* ---------- an AI quiz for a department ---------- */
/** the questions are written into #qz_o by legacy (quizHtml) once the AI answers */
export function QuizForm({ dept, topic, topics }: { dept: string; topic: string; topics: string }) {
  const h = hqi() as Any;
  return (
    <>
      <h3><Icon name="training" />إعداد اختبار تقييم بالذكاء الاصطناعي</h3><p className="note" style={{ marginTop: 0 }}>اختبار قصير للموظفين على موضوع الملاحظات المتكررة، مع الإجابات النموذجية. يُحمَّل Word للطباعة أو التعديل.</p>
      <div className="fgrid"><label className="fld">القسم<select id="qz_d" defaultValue={dept}><Opts list={h.DEPTS} /></select></label><label className="fld">عدد الأسئلة<select id="qz_n" defaultValue="10"><Opts list={['5', '10', '15']} /></select></label>
        <label className="fld full">الموضوع<input id="qz_t" maxLength={200} defaultValue={topic} placeholder="مثال: تجهيز الغرفة قبل التسليم" /></label></div>
      <p className="note">{`الملاحظات المتكررة لهذا القسم: ${topics}`}</p><p id="qz_s" className="note" /><div id="qz_o" />
      <div className="mfoot"><button className="btn pri" id="qz_go"><Icon name="focus" />إعداد الاختبار</button><button className="btn" id="qz_doc" hidden><Icon name="download" />Word</button><button className="btn" data-act="x">إغلاق</button></div>
    </>
  );
}

/* ---------- development paths ---------- */
export function DrForm({ x, mine, d0, paths }: { x: Any; mine: boolean; d0: string; paths: { id: string; t: string }[] }) {
  return (
    <>
      <h3><Icon name="repeat" />{x.id ? 'تعديل طلب مسار التطوير' : 'طلب مسار تطوير لموظف'}</h3>
      <form id="frm" className="fgrid">
        <label className="fld">اسم الموظف<input id="dr_e" required maxLength={60} defaultValue={x.emp} /></label><label className="fld">وظيفته الحالية<input id="dr_j" maxLength={60} defaultValue={x.job || ''} /></label>
        <label className="fld">الفندق<select id="dr_h" defaultValue={x.hotel}><Opts list={hotelOpts()} /></select></label>
        <label className="fld">القسم{mine ? <input defaultValue={d0} disabled /> : <select id="dr_d" defaultValue={d0}><Opts list={withDept(d0)} /></select>}</label>
        <label className="fld full">المسار<select id="dr_p" defaultValue={x.pathId || (paths[0]?.id || '')}><Opts list={[...paths.map((p) => [p.id, p.t] as [string, string]), ['', 'مسار آخر (اكتبيه)']]} /></select></label>
        <label className="fld full" id="dr_nw">اسم المسار المطلوب<input id="dr_n" maxLength={80} defaultValue={x.pathId ? '' : x.pathName || ''} placeholder="مثال: من موظف استقبال إلى مشرف استقبال" /></label>
        <label className="fld full">الهدف من المسار<input id="dr_g" maxLength={200} defaultValue={x.goal || ''} placeholder="مثال: تجهيزه لوظيفة مشرف خلال 6 أشهر" /></label>
        <label className="fld full">ملاحظات<textarea id="dr_o" rows={2} maxLength={500} defaultValue={x.note || ''} /></label>
        <p className="auth-err full" id="dr_x" />
        <div className="mfoot full"><button className="btn pri" type="submit">{x.id ? 'حفظ' : 'إرسال لمدير التدريب'}</button><button className="btn" type="button" data-act="x">إلغاء</button>{x.id ? <button className="btn danger" type="button" id="dr_rm"><Icon name="trash" />حذف</button> : null}</div>
      </form>
    </>
  );
}

export function DrReject({ emp }: { emp: string }) {
  return (
    <>
      <h3><Icon name="reply" />{`الرد على طلب ${emp}`}</h3>
      <form id="frm"><label className="fld">الرد<textarea id="dr_r" rows={3} required maxLength={500} placeholder="مثال: نؤجل المسار للربع القادم بعد تقييم الأداء" /></label>
        <div className="mfoot"><button className="btn pri" type="submit">إرسال الرد</button><button className="btn" type="button" data-act="x">إلغاء</button></div></form>
    </>
  );
}

export function DrAccept({ x, paths }: { x: Any; paths: { id: string; t: string; dept?: string }[] }) {
  const h = hqi() as Any;
  return (
    <>
      <h3><Icon name="check" />{`قبول طلب ${x.emp}`}</h3>
      <form id="frm" className="fgrid"><p className="note full" style={{ marginTop: 0 }}>المسار المطلوب: <b>{x.pathName || '—'}</b></p>
        <label className="fld full">إضافته إلى المسار<select id="dr_p" defaultValue={paths.some((p) => p.id === x.pathId) ? x.pathId : paths[0].id}><Opts list={paths.map((p) => [p.id, p.t + (p.dept ? ` · ${p.dept}` : '')] as [string, string])} /></select></label>
        <label className="fld">بداية المسار<input type="date" id="dr_s" defaultValue={h.today()} /></label><label className="fld full">ملاحظة للقسم (اختياري)<input id="dr_r" maxLength={300} /></label>
        <div className="mfoot full"><button className="btn pri" type="submit">قبول وإضافة للمسار</button><button className="btn" type="button" data-act="x">إلغاء</button></div></form>
    </>
  );
}

export function DpForm({ id, P }: { id?: string; P: { t: string; dept?: string; desc?: string; stages: { t: string; d: number }[] } }) {
  const h = hqi() as Any;
  return (
    <>
      <h3><Icon name="repeat" />{id ? 'تعديل مسار التطوير' : 'مسار تطوير جديد'}</h3>
      <form id="frm" className="fgrid">
        <label className="fld full">اسم المسار<input id="dp_t" required maxLength={80} defaultValue={P.t} placeholder="مثال: من موظف استقبال إلى مشرف استقبال" /></label>
        <label className="fld">القسم<select id="dp_d" defaultValue={P.dept || ''}><Opts list={[['', 'كل الأقسام'], ...h.DEPTS.map((d: string) => [d, d] as [string, string])]} /></select></label>
        <label className="fld full">وصف المسار (اختياري)<input id="dp_s" maxLength={200} defaultValue={P.desc || ''} /></label>
        <label className="fld full">المراحل (مرحلة في كل سطر: اسم المرحلة | المدة بالأيام)<textarea id="dp_st" rows={6} required placeholder={'مهارات القيادة | 30\nإدارة الوردية | 45\nالتعامل مع الشكاوى المعقدة | 30'} defaultValue={P.stages.map((x) => `${x.t} | ${x.d}`).join('\n')} /></label>
        <p className="auth-err full" id="dp_e" />
        <div className="mfoot full"><button className="btn pri" type="submit">حفظ</button><button className="btn" type="button" data-act="x">إلغاء</button>{id ? <button className="btn danger" type="button" id="dp_rm"><Icon name="trash" />حذف المسار</button> : null}</div>
      </form>
    </>
  );
}

export function DpAddForm({ P, L }: { P: { t: string; dept?: string }; L: { key: string; name: string; dept?: string; hotel: string }[] }) {
  const h = hqi() as Any;
  return (
    <>
      <h3><Icon name="plus" />{`إضافة موظفين: ${P.t}`}</h3>
      <form id="frm">
        {L.length ? <>
          <p className="note" style={{ marginTop: 0 }}>{`من سجل التدريب${P.dept ? ` (قسم ${P.dept})` : ''}:`}</p>
          <div className="dp-pick">{L.map((x) => <label className="pchk" key={x.key}><input type="checkbox" data-pk={x.key} /><span>{`${x.name} `}<small className="note">{`${x.dept || ''} · ${h.hName(x.hotel)}`}</small></span></label>)}</div>
        </> : null}
        <fieldset><legend>موظف غير موجود في سجل التدريب</legend><div className="fgrid"><label className="fld">الاسم<input id="dpa_n" maxLength={60} /></label><label className="fld">الفندق<select id="dpa_h" defaultValue={h.hotels()[0]?.id}><Opts list={hotelOpts()} /></select></label>
          <label className="fld">القسم<select id="dpa_d" defaultValue={P.dept || h.DEPTS[0]}><Opts list={h.DEPTS} /></select></label></div></fieldset>
        <label className="fld">بداية المسار<input type="date" id="dpa_s" defaultValue={h.today()} /></label>
        <div className="mfoot"><button className="btn pri" type="submit">إضافة</button><button className="btn" type="button" data-act="x">إلغاء</button></div>
      </form>
    </>
  );
}
