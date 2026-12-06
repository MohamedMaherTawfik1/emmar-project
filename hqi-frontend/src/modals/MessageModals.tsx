import { hqi } from '../bridge/hqi';
import { Icon } from '../components/Icon';

/*
 * Dialogs of guest messages, the platforms' daily readings and the guest-voice report (legacy msgForm, msgTplForm,
 * msgAll, mgForm, snapForm, gvrForm), with the same markup and ids. The legacy function that opens each one wires it
 * right after: in «رسائل جديدة للنزلاء» it fills the languages and greetings and shows the fields the chosen text
 * needs (paint()), the counts and the preview; in the arrival-file dialog it draws the guests table (#mg_r) once the
 * file is read; in the daily readings it reads screenshots with AI.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const Opts = ({ list }: { list: (string | [string, string])[] }) => (
  <>{list.map((v) => { const [k, l] = Array.isArray(v) ? v : [v, v]; return <option value={k} key={k}>{l}</option>; })}</>
);
const hotelOpts = () => hqi().hotels().map((x) => [x.id, x.name] as [string, string]);
const Hint = ({ t, s }: { t: string; s: string }) => <span>{`${t} `}<small>{s}</small></span>;
const ls = (k: string, d: string) => { try { return localStorage.getItem(k) || d; } catch { return d; } };

/* ---------- messages to guests ---------- */
export function MsgForm({ j, isNew, sDate, sTime }: { j: Any; isNew: boolean; sDate: string; sTime: string }) {
  const h = hqi() as Any;
  const ts = h.msgTpls(), d0 = h.today(), mode = j.mode || ls('qa-msg-mode', 'manual');
  return (
    <>
      <h3><Icon name="phone" />{isNew ? 'رسائل جديدة للنزلاء' : 'تعديل الرسائل'}</h3>
      <form id="msgF" noValidate><div className="fgrid">
        {/* #g_hn is both the hotel's numbers here and the hotel-name field below, as in legacy: the numbers are rewritten by legacy */}
        <label className="fld">الفندق<select id="g_h" defaultValue={j.hotel}><Opts list={hotelOpts()} /></select><span id="g_hn" dangerouslySetInnerHTML={{ __html: h.hNums(j.hotel || h.hotels()[0]?.id) }} /></label>
        <label className="fld">نوع الرسالة<select id="g_t" defaultValue={j.tpl}><Opts list={ts.map((t: Any) => [t.id, t.name] as [string, string])} /></select></label>
        <label className="fld">لغة الرسالة<select id="g_l" /></label>
        <label className="fld">تاريخ الحجز<input type="date" id="g_b" defaultValue={j.bookDate || d0} /></label>
        <label className="fld">يوم الإرسال<input type="date" id="g_d" defaultValue={sDate} /></label>
        <label className="fld">ساعة الإرسال<input type="time" id="g_tm" defaultValue={sTime} /></label>
        <label className="fld full"><Hint t="أرقام النزلاء" s={`(رقم في كل سطر، حتى ${h.MSG_MAX} رقم، سعودي أو دولي)`} /><textarea id="g_n" rows={6} dir="ltr" placeholder={'0551234567\n+44 7700 900123\n00201001234567'} defaultValue={(j.numbers || []).map((x: Any) => h.msgFmtN(x.n)).join('\n')} /></label>
        <label className="fld full"><span>طريقة الإرسال</span><select id="g_md" defaultValue={mode === 'auto' ? 'auto' : 'manual'}><option value="manual">يدوي من جوال الموظف بضغطة لكل نزيل (مجاني)</option><option value="auto">تلقائي عبر YCloud في الوقت المحدد (مدفوع لكل رسالة)</option></select></label>
        <label className="fld" id="g_sw" hidden>اسم الموظف في الرسالة<input id="g_s" maxLength={60} defaultValue={j.sender || h.MEMBER?.name || h.ME.name || ''} /></label>
        <label className="fld" id="g_tw" hidden>المسمى الوظيفي<input id="g_ti" maxLength={60} defaultValue={j.senderTitle || ls('qa-msg-title', '')} placeholder="مثال: إدارة المكاتب الأمامية" /></label>
        <label className="fld full" id="g_hw" hidden>اسم الفندق في الرسالة<input id="g_hn" maxLength={80} defaultValue={j.hotelName || ''} /></label>
        <div className="fld full" id="g_ew" hidden><Hint t="للنص الإنجليزي" s="(اختياري: إن تُركت فارغة يُستخدم الاسم العربي)" /><div className="fgrid" style={{ marginTop: 4 }}>
          <input id="g_sE" maxLength={60} dir="ltr" placeholder="Name, e.g. Rahaf" defaultValue={j.senderEn || ''} /><input id="g_tiE" maxLength={60} dir="ltr" placeholder="Title, e.g. Front Office Manager" defaultValue={j.senderTitleEn || ''} /><input id="g_hnE" maxLength={80} dir="ltr" placeholder="Hotel, e.g. Grand Hotel" defaultValue={j.hotelNameEn || ''} /></div></div>
        <label className="fld" id="g_gw" hidden>التحية<select id="g_gr" /></label>
        <label className="fld full" id="g_pw" hidden><Hint t="منصة التقييم" s="(للأرقام بدون منصة. ويمكن كتابة المنصة جنب الرقم، مثل: 0551234567 booking، وتُقسَّم الرسائل حسب المنصة تلقائياً)" />
          <select id="g_pf" defaultValue={j.pf || 'Booking.com'}>{h.MSG_PF.map(([n]: [string]) => <option key={n}>{n}</option>)}</select></label>
        <p className="note full" id="g_c" style={{ margin: 0 }} />
        <details className="msg-prev full"><summary>معاينة نص الرسالة</summary><pre id="g_p" /></details></div>
        <p className="note" id="g_e" style={{ margin: '8px 0 0' }} />
        <div className="mfoot"><button className="btn pri" type="submit"><Icon name="check" />جدولة الإرسال</button><button className="btn" type="button" data-act="x">إلغاء</button></div>
      </form>
    </>
  );
}

export function MsgTplForm() {
  const h = hqi() as Any;
  const ts = h.msgTpls(), B = ({ t }: { t: string }) => <b>{t}</b>;
  return (
    <>
      <h3><Icon name="edit" />نصوص الرسائل</h3>
      <p className="note" style={{ marginTop: 0 }}>{'للإرسال التلقائي: كل رسالة تُسجَّل في YCloud (Manage Template) كقالب بنفس «اسم القالب»، وتُضاف له كل لغة بنصها (Add language). بعد موافقة Meta تُرسل لحالها باللغة التي يختارها الموظف. '}<B t="أجزاء تتعبّى عند الجدولة:" />{' اكتبي في النص '}<B t="{الاسم}" />{' و'}<B t="{المسمى}" />{' و'}<B t="{الفندق}" />{' و'}<B t="{المنصة}" />{' و'}<B t="{رابط_التقييم}" />{' و'}<B t="{التحية}" />{' في أماكنها (لا تبدئي النص بها: Meta لا تقبل قالباً يبدأ بمتغير). وفي قالب Meta تُكتب نفس الأماكن '}<span dir="ltr">{'{{1}} {{2}} {{3}}'}</span>{' بترتيب ظهورها في النص.'}</p>
      {['admin', 'quality'].includes(h.ROLE) ? (
        <details className="xc-sec" open><summary><b><Icon name="mail" />القوالب في YCloud</b></summary><p className="note" style={{ margin: '6px 0' }}>ينشئ الموقع القوالب في حساب YCloud بنفس الأسماء والنصوص المحفوظة هنا (كل لغة لها نسخة)، وتُرسل لمراجعة Meta. القوالب الموجودة لا تتكرر.</p>
          <div className="mfoot" style={{ justifyContent: 'flex-start', margin: 0 }}><button className="btn pri sm" type="button" id="mtYcC"><Icon name="mail" />إنشاء القوالب في YCloud</button><button className="btn sm" type="button" id="mtYcL"><Icon name="refresh" />تحديث الحالة</button></div><div id="mtYc" /></details>
      ) : null}
      <form id="mtF">{ts.map((t: Any) => (
        <details className="xc-sec" key={t.id}><summary><b>{t.name}</b><span className="xc-cnt" dir="ltr">{t.waName}</span></summary><div className="fgrid">
          <label className="fld">اسم الرسالة<input data-mt={t.id} data-k="name" defaultValue={t.name} /></label>
          <label className="fld">اسم القالب في Meta<input data-mt={t.id} data-k="waName" dir="ltr" defaultValue={t.waName} /></label>
          {h.MSG_LANGS.map(([l, n]: [string, string]) => [
            <label className="fld full" key={`f${l}`}><span>{`النص · ${n} `}<small className="note num" dir="ltr">{`(${l}) · `}<span data-mlen={`${t.id}_${l}`}>{(t.texts[l] || '').length}</span>/1024</small></span>
              <textarea data-mt={t.id} data-k={l} rows={7} dir={l === 'ar' ? undefined : 'ltr'} placeholder={l === 'ar' ? '' : 'اتركيه فارغاً إذا لا تحتاجين هذه اللغة'} defaultValue={t.texts[l] || ''} /></label>,
            <div className="full" key={`c${l}`}><button className="btn sm" type="button" data-act="msg-copy" data-id={t.id} data-l={l}><Icon name="note" />{`نسخ النص ${n}`}</button></div>,
          ])}
        </div></details>
      ))}
        <div className="mfoot"><button className="btn pri" type="submit">حفظ</button><button className="btn" type="button" data-act="x">إغلاق</button></div>
      </form>
    </>
  );
}

/** sending a batch from the staff phone, one number at a time (legacy msgAll) */
export function MsgAll({ id, done, left, k, total, n }: { id: string; done: number; left: number; k: number; total: number; n: string }) {
  const h = hqi() as Any;
  return (
    <>
      <h3><Icon name="phone" />إرسال الكل بالترتيب</h3>
      <div className="kpis" style={{ margin: '8px 0 14px' }}><div className="card kpi ok"><span className="v num">{done}</span><span className="l">أُرسلت</span></div><div className="card kpi"><span className="v num">{left}</span><span className="l">باقي</span></div></div>
      <p style={{ margin: '0 0 6px' }}>{'الرقم '}<b className="num">{k + 1}</b>{' من '}<span className="num">{total}</span>{': '}<b className="num" dir="ltr">{h.msgFmtN(n)}</b></p>
      <p className="note" style={{ margin: '0 0 12px' }}>اضغطي الزر، وأرسلي الرسالة في واتساب، ثم ارجعي هنا للرقم التالي.</p>
      <div className="mfoot"><button className="btn pri" data-act="msg-next" data-id={id} style={{ flex: 1, justifyContent: 'center' }}><Icon name="phone" />{`فتح واتساب للرقم ${k + 1}`}</button><button className="btn" data-act="msg-skip" data-id={id} data-n={n}>تخطّي</button><button className="btn" data-act="x">إيقاف</button></div>
    </>
  );
}

/** scheduling messages from an arrivals file (legacy mgForm); legacy draws the guests table in #mg_r */
export function MgForm({ hotel, fileHidden }: { hotel: string; fileHidden: boolean }) {
  const h = hqi() as Any;
  const ts = h.msgTpls().map((t: Any) => [t.id, t.name] as [string, string]);
  return (
    <>
      <h3><Icon name="focus" />جدولة رسائل النزلاء من ملف الوصول</h3><p className="note" style={{ marginTop: 0 }}>ارفعي جدول النزلاء (Excel أو PDF أو Word أو صورة) فيه الاسم والجوال وتاريخ ووقت الوصول والمغادرة. يقرأه الذكاء الاصطناعي، ويجدول لكل نزيل رسالة بعد وصوله ورسالة يوم مغادرته، وتقدرين تعدّلين وقت كل رسالة قبل الحفظ.</p>
      <div className="fgrid"><label className="fld">الفندق<select id="mg_h" defaultValue={hotel}><Opts list={hotelOpts()} /></select></label>
        <label className="fld">طريقة الإرسال<select id="mg_md" defaultValue={ls('qa-msg-mode', 'manual')}><Opts list={[['manual', 'يدوي من جوال الموظف (مجاني)'], ['auto', 'تلقائي عبر واتساب الرسمي']]} /></select></label>
        <label className="fld">رسالة بعد الوصول<select id="mg_t1" defaultValue="checkin"><option value="">بدون</option><Opts list={ts} /></select></label>
        <label className="fld">بعد الوصول بـ (ساعات)<input type="number" id="mg_h1" min="0" max="48" step="0.5" defaultValue="2" /></label>
        <label className="fld">رسالة يوم المغادرة<select id="mg_t2" defaultValue="checkout"><option value="">بدون</option><Opts list={ts} /></select></label>
        <label className="fld">ساعة رسالة المغادرة<input type="time" id="mg_h2" defaultValue="09:00" /></label>
        <label className="fld">اسم الموظف في الرسالة<input id="mg_s" maxLength={60} defaultValue={h.MEMBER?.name || h.ME.name || ''} /></label>
        <label className="fld">المسمى الوظيفي<input id="mg_ti" maxLength={60} defaultValue={ls('qa-msg-title', '')} /></label>
        <label className="fld full" hidden={fileHidden}>الملف<input type="file" id="mg_f" accept=".xlsx,.xls,.csv,.docx,.pptx,.pdf,image/*" /></label></div>
      <p className="note" id="mg_st" style={{ margin: '8px 0 0' }} /><div id="mg_r" />
      <div className="mfoot"><button className="btn pri" data-act="mg-save" id="mg_go" disabled>جدولة الرسائل</button><button className="btn" data-act="x">إغلاق</button></div>
    </>
  );
}

/* ---------- the platforms' daily readings ---------- */
export function SnapForm({ hid, date }: { hid: string; date: string }) {
  const h = hqi() as Any;
  const base = h.snapAt(hid, date), own = base && base.date === date;
  return (
    <>
      <h3><Icon name="chart" />المؤشرات اليومية للمنصات</h3><p className="note" style={{ marginTop: 0 }}>{`انسخي من كل منصة: التقييم العام، وعدد التقييمات الكلي، ودرجات الفئات. الموقع يحسب النسبة والتغيّر اليومي والأسبوعي وعدد التقييمات الجديدة.${base && !own ? ` الخانات معبّأة من آخر إدخال (${h.fDateY(base.date)})، عدّلي اللي تغيّر فقط.` : ''}`}</p>
      <div className="fgrid"><label className="fld">الفندق<select id="sn_h" defaultValue={hid}><Opts list={hotelOpts()} /></select></label><label className="fld">التاريخ<input type="date" id="sn_d" defaultValue={date} max={h.today()} /></label></div>
      <div className="sn-ai"><div className="sn-ai-h"><Icon name="focus" /><b>استخراج بالذكاء الاصطناعي</b><small>الصقي صور شاشة المنصات هنا (Ctrl + V)، أو أرفقي صوراً أو ملف PDF مثل تقرير التذبذب اليومي: تُقرأ منه كل الأيام مرة واحدة.</small></div>
        <div className="sn-ai-r"><label className="btn sm"><Icon name="camera" />إرفاق صور أو PDF<input type="file" id="sn_f" accept="image/*,application/pdf,.pdf" multiple style={{ position: 'absolute', opacity: 0, width: 1, height: 1, pointerEvents: 'none' }} /></label>
          <div className="thumbs" id="sn_th" /><button type="button" className="btn sm pri" data-act="sn-ai" id="sn_go" disabled><Icon name="focus" />استخراج الأرقام</button></div>
        <p className="note" id="sn_as" style={{ margin: 0 }} /><div id="sn_days" /></div>
      <div className="sn-grid">{h.PLATFORMS.map((pf: string) => { const sc = h.defScale(pf), b = base?.pf?.[pf] || {}; return (
        <fieldset className="sn-pf" key={pf}><legend>{`${pf} `}<small className="num">{`من ${sc}`}</small></legend><div className="sn-row">
          <label className="fld">التقييم العام<input type="number" step="0.1" min="0" max={sc} inputMode="decimal" data-sn={pf} data-k="score" defaultValue={b.score ?? ''} /></label>
          <label className="fld">عدد التقييمات الكلي<input type="number" step="1" min="0" inputMode="numeric" data-sn={pf} data-k="count" defaultValue={b.count ?? ''} /></label>
          {h.PF_CATS[pf].map((c: string) => <label className="fld" key={c}>{c}<input type="number" step="0.1" min="0" max={sc} inputMode="decimal" data-sn={pf} data-c={c} defaultValue={b.cats?.[c] ?? ''} /></label>)}
        </div></fieldset>
      ); })}</div>
      <p className="note" id="sn_s" style={{ margin: '8px 0 0' }} />
      {own ? <p className="note sn-own"><Icon name="user" />{' هذا اليوم أدخله '}<b>{base.byName || '—'}</b>{base.at ? <>{' · '}<span className="num">{`${h.fDateY(base.at.slice(0, 10))} ${h.fTime(base.at)}`}</span></> : null}</p>
        : base ? <p className="note sn-own">{`لا يوجد إدخال لهذا اليوم. الخانات معبّأة من ${h.fDateY(base.date)} للتسهيل، ولا يُحفظ شيء إلا إذا ضغطتِ «حفظ».`}</p> : null}
      <div className="mfoot"><button className="btn pri" data-act="sn-save">حفظ</button><button className="btn" data-act="x">إلغاء</button>{own ? <button className="btn danger" data-act="sn-del" data-id={base.id}><Icon name="trash" />حذف إدخال هذا اليوم</button> : null}</div>
    </>
  );
}

/* ---------- the guest-voice report ---------- */

/** which hotels a report covers (legacy repHPick); toggled by the legacy «rep-h» action */
export function RepHotels() {
  const h = hqi() as Any;
  if (h.hotels().length < 2) return null;
  const sel = h.repHs();
  return (
    <div className="fld rep-hp" style={{ flexBasis: '100%' }}><span>الفنادق</span><div className="seg ksel" role="group" aria-label="فنادق التقرير">
      {['', ...h.hotels().map((x: Any) => x.id)].map((id: string) => <button type="button" key={id || 'all'} data-act="rep-h" data-h={id} aria-pressed={id ? sel.includes(id) : !sel.length}>{id ? h.hName(id) : 'كل الفنادق'}</button>)}
    </div></div>
  );
}
export function GvrForm() {
  const h = hqi() as Any;
  const ms = [...new Set(h.S.surveys.map((s: Any) => (s.at || '').slice(0, 7)).filter(Boolean).concat(h.today().slice(0, 7)))].sort().reverse() as string[];
  const b = h.bossCfg(), GV = h.GV;
  const src = GV.src ? String(GV.src).split(',') : [];
  return (
    <>
      <h3><Icon name="note" />تقرير صوت النزيل</h3><p className="note" style={{ marginTop: 0 }}>استبيانات النزلاء بعد الإقامة للشهر المختار: مؤشر التوصية NPS، والرضا عن كل جانب، والمقارنة بالشهر السابق، وحسب مصدر الحجز والفندق، وتعليقات النزلاء.</p>
      <div className="fgrid">
        <RepHotels />
        <label className="fld">الشهر<select id="gr_m" defaultValue={GV.m || ms[0]}>{ms.map((m) => <option value={m} key={m}>{h.monthName(m)}</option>)}</select></label>
        {/* booking source (legacy srcPick), read from the ticked boxes by the report actions */}
        <div className="fld src-fld"><span>مصدر الحجز</span><details className="src-dd" data-id="gr_s" open={h.SRC_OPEN.has('gr_s')}><summary>{src.length ? h.srcName(GV.src) : 'كل المصادر'}</summary>
          <div className="src-pick" id="gr_s">{h.SRC_KEYS.map((k: string) => <label className="src-opt" key={k}><input type="checkbox" value={k} defaultChecked={src.includes(k)} /><span>{h.srcLbl(k)}</span></label>)}<small className="note">بدون اختيار = كل النزلاء</small></div></details></div>
        <label className="fld full">إيميل الرئيس<input id="gr_be" dir="ltr" defaultValue={b.email || ''} placeholder="name@company.com" /></label>
      </div>
      <p className="note" id="gr_st" style={{ margin: '8px 0 0' }} />
      <div className="mfoot"><button className="btn pri" data-act="gvr-pdf"><Icon name="download" />تنزيل PDF</button><button className="btn" data-act="gvr-xlsx"><Icon name="download" />Excel</button><button className="btn gold" data-act="gvr-send"><Icon name="mail" />إرسال للرئيس</button>
        {h.canPub() ? <button className="btn gold" type="button" data-act="pub-from" data-k="gv"><Icon name="check" />اعتماد ونشر للمدراء</button> : null}<button className="btn" data-act="x">إغلاق</button></div>
    </>
  );
}
