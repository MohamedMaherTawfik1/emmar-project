import { hqi } from '../bridge/hqi';
import { Icon } from '../components/Icon';
import { DelBtn } from './ComplaintModals';

/*
 * Dialogs of «التقييمات» (legacy reviewForm, aiRevForm, rvLinksForm, rwForm), with the same markup and ids. The legacy
 * function that opens each one wires it right after: the score-to-stars sync, the follow-up section, the booking
 * lookup, «منذ» dates, reading the guest's reply picture with AI, and saving. In «إدخال التقييمات بالذكاء الاصطناعي»
 * the pictures (#ai_th) and the extracted reviews (#ai_r) are still drawn by legacy while it works.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const Opts = ({ list }: { list: (string | [string, string])[] }) => (
  <>{list.map((v) => { const [k, l] = Array.isArray(v) ? v : [v, v]; return <option value={k} key={k}>{l}</option>; })}</>
);
const hotelOpts = () => hqi().hotels().map((x) => [x.id, x.name] as [string, string]);
const starOpts = [5, 4, 3, 2, 1].map((n) => [String(n), `${n} نجوم`] as [string, string]);
const Hint = ({ t, s }: { t: string; s: string }) => <span>{`${t} `}<small>{s}</small></span>;

export function ReviewForm({ r }: { r: Any }) {
  const h = hqi() as Any;
  const contacted = r.contacted || (r.id && h.isNeg(r) && r.replied);
  return (
    <>
      <h3>{r.id ? 'تعديل تقييم' : 'تقييم جديد'}</h3>
      <form id="frm" className="fgrid">
        <label className="fld">المنصة<select id="m_pf" defaultValue={r.platform}><Opts list={h.PLATFORMS} /></select></label>
        <label className="fld">الفندق<select id="m_h" defaultValue={r.hotel}><Opts list={hotelOpts()} /></select></label>
        <label className="fld">التاريخ<input type="date" id="m_d" required defaultValue={r.date} /></label>
        <label className="fld"><Hint t="أو منذ" s="(كما يظهر في قوقل)" /><span style={{ display: 'flex', gap: 6 }}><input type="number" id="m_ago" min="0" max="999" inputMode="numeric" placeholder="مثال: 5" style={{ flex: 1, minWidth: 0 }} />
          <select id="m_agu" aria-label="الوحدة" style={{ width: 'auto', flex: '0 0 auto' }} defaultValue="h"><Opts list={[['h', 'ساعات'], ['d', 'أيام'], ['w', 'أسابيع'], ['m', 'أشهر']]} /></select></span></label>
        <label className="fld">درجة تقييم النزيل<span style={{ display: 'flex', gap: 6 }}><input type="number" id="m_sc" min="0" step="0.1" inputMode="decimal" defaultValue={r.score ?? ''} placeholder="مثال: 8.6" style={{ flex: 1, minWidth: 0 }} />
          <select id="m_sm" aria-label="من" style={{ width: 'auto', flex: '0 0 92px' }} defaultValue={String(r.scoreMax || h.defScale(r.platform))}><Opts list={[['10', 'من 10'], ['5', 'من 5']]} /></select></span></label>
        <label className="fld">عدد النجوم<select id="m_s" defaultValue={String(r.stars)}><Opts list={starOpts} /></select></label>
        <label className="fld">رقم الحجز<input id="m_bk" dir="ltr" maxLength={40} defaultValue={r.bookingNo || ''} placeholder="مثال: 4813329027" /></label>
        <label className="fld">اسم صاحب الحجز<input id="m_gn" maxLength={80} defaultValue={r.guest || ''} /></label>
        <label className="fld">رقم الغرفة<input id="m_rm" dir="ltr" maxLength={10} defaultValue={r.room || ''} /></label>
        <p className="note full" id="m_bkh" style={{ margin: '-4px 0 0' }} />
        <label className="fld full">التقييم<textarea id="m_n" required placeholder="ما كتبه النزيل في المنصة" defaultValue={r.note} /></label>
        {/* shown for three stars or fewer, by the legacy syncFu() */}
        <fieldset className="full rv-fu" id="m_fu"><legend>التواصل مع النزيل (تقييم سيئ)</legend><div className="fgrid">
          <label className="fld">تم التواصل<select id="m_ct" defaultValue={contacted ? 'yes' : 'no'}><Opts list={[['no', 'لا'], ['yes', 'نعم']]} /></select></label>
          <label className="fld">المسؤول عن التواصل<input id="m_resp" defaultValue={r.responder || ''} /></label>
          <label className="fld">تاريخ التواصل<input type="date" id="m_cd" defaultValue={r.contactOn || ''} /></label>
          <label className="fld">نتيجة المتابعة<select id="m_fr" defaultValue={r.fuResult || ''}><Opts list={[['', '—'], ...h.RV_FU.map((x: string) => [x, x] as [string, string])]} /></select></label>
          <label className="fld" id="m_nsW">التقييم الجديد<select id="m_ns" defaultValue={String(r.newStars || '')}><Opts list={[['', '—'], ...starOpts]} /></select></label>
          <label className="fld full">ملاحظة المتابعة<input id="m_fn" defaultValue={r.fuNote || ''} placeholder="مثال: اعتذرنا وقدّمنا ترقية في الزيارة القادمة" /></label>
          <div className="fld full rv-proof"><Hint t="صورة رد النزيل" s="(لقطة من المحادثة أو من رده على المنصة: يقرأها الذكاء الاصطناعي ويعبّي المتابعة، وتُحفظ كمرجع)" />
            <div className="thumbs" id="m_fpv">{(r.fuPhotos || []).map((id: string) => <button type="button" className="thumb" data-act="ph-view" data-pid={id} key={id}><img src={h.photoSrc(id)} alt="رد النزيل" /></button>)}</div>
            <label className="btn sm" style={{ width: 'fit-content' }}><Icon name="camera" />إرفاق صورة الرد<input type="file" id="m_fi" accept="image/*" multiple hidden /></label><p className="note" id="m_fis" style={{ margin: '4px 0 0' }} /></div>
        </div></fieldset>
        <div className="mfoot full"><button className="btn pri" type="submit">حفظ</button>{r.id ? null : <button className="btn" type="submit" data-more="1">حفظ وإضافة تقييم آخر</button>}<button className="btn" type="button" data-act="x">إلغاء</button><DelBtn col="reviews" id={r.id} /></div>
      </form>
    </>
  );
}

export function AiRevForm({ hid }: { hid?: string }) {
  const h = hqi() as Any;
  const hs = h.hotels();
  return (
    <>
      <h3><Icon name="reviews" />إدخال التقييمات بالذكاء الاصطناعي</h3>
      <div className="fgrid"><label className="fld">الفندق<select id="ai_h" defaultValue={hid || hs[0]?.id}><Opts list={hotelOpts()} /></select></label>
        <label className="fld">المنصة<select id="ai_p" defaultValue=""><option value="">تحديد تلقائي</option><Opts list={h.PLATFORMS} /></select></label>
        <label className="fld full">الصقي نص التقييمات من صفحة المنصة، أو الصقي صورة شاشة هنا (Ctrl + V)<textarea id="ai_t" rows={6} placeholder="انسخي التقييمات من Google أو Booking أو Agoda أو Tripadvisor والصقيها هنا" /></label>
        <div className="fld full">أو أرفقي صور شاشة<input type="file" id="ai_f" accept="image/*" multiple /><div className="thumbs" id="ai_th" style={{ marginTop: 6 }} /></div></div>
      <div className="mfoot"><button className="btn pri" data-act="ai-run"><Icon name="focus" />استخراج التقييمات</button><button className="btn" data-act="x">إلغاء</button></div>
      <p className="note" id="ai_s" style={{ margin: '8px 0 0' }}>يقرأ الذكاء الاصطناعي التقييمات ويحدد النجوم والتاريخ والبند. تراجعين النتيجة قبل الحفظ، والتقييمات المكررة لا تُحفظ مرتين.</p>
      <div id="ai_r" />
    </>
  );
}

export function RvLinksForm() {
  const h = hqi() as Any;
  const L = h.reviewLinks();
  return (
    <>
      <h3><Icon name="reviews" />روابط التقييم على المنصات</h3><p className="note" style={{ marginTop: 0 }}>هذه الروابط تدخل في رمز «قيّمنا على المنصات». رابط Google من: ملف النشاط التجاري في Google ← «اطلب تقييمات» ← نسخ الرابط. رابط Tripadvisor من صفحة الفندق ← «Write a review». Booking وAgoda تفتح «حجوزاتي» تلقائياً إن تركتِها فارغة.</p>
      {h.hotels().map((x: Any) => { const v = L[x.id] || {}; return (
        <fieldset className="sn-pf" key={x.id}><legend>{x.name}</legend><div className="fgrid">
          <label className="fld full">رابط تقييم Google<input dir="ltr" data-rl={x.id} data-k="google" defaultValue={v.google || ''} placeholder="https://g.page/r/.../review" /></label>
          <label className="fld full">رابط تقييم Tripadvisor<input dir="ltr" data-rl={x.id} data-k="tripadvisor" defaultValue={v.tripadvisor || ''} placeholder="https://www.tripadvisor.com/UserReviewEdit-..." /></label>
          <label className="fld">Booking (اختياري)<input dir="ltr" data-rl={x.id} data-k="booking" defaultValue={v.booking || ''} placeholder={h.RV_DEF.booking} /></label>
          <label className="fld">Agoda (اختياري)<input dir="ltr" data-rl={x.id} data-k="agoda" defaultValue={v.agoda || ''} placeholder={h.RV_DEF.agoda} /></label>
        </div></fieldset>
      ); })}
      <p className="note" id="rl_s" style={{ margin: '8px 0 0' }} /><div className="mfoot"><button className="btn pri" data-act="rl-save">حفظ</button><button className="btn" data-act="x">إلغاء</button></div>
    </>
  );
}

export function RwForm({ w, hotel }: { w: string; hotel: string }) {
  const h = hqi() as Any;
  const ws: string[] = h.rvWeeks();
  return (
    <>
      <h3><Icon name="report" />تقرير التقييمات والأهداف الأسبوعي</h3><p className="note" style={{ marginTop: 0 }}>تقييمات الأسبوع المختار فقط (من السبت إلى الجمعة): لكل منصة التقييم وتغيّره خلال الأسبوع، والتقييمات المُدخلة ودرجاتها وأثرها، وتقدّم أهداف التقييم، والتقييمات السلبية والتواصل معها.</p>
      <div className="fgrid"><label className="fld">الأسبوع<select id="rw_w" defaultValue={w}>{ws.map((x, i) => <option value={x} key={x}>{h.wkLabel(x, i)}</option>)}</select></label>
        <label className="fld">الفندق<select id="rw_h" defaultValue={hotel || ''}><option value="">كل الفنادق</option><Opts list={hotelOpts()} /></select></label></div>
      <p className="note" id="rw_st" style={{ margin: '8px 0 0' }} />
      <div className="mfoot"><button className="btn pri" data-act="rw-pdf"><Icon name="download" />تنزيل PDF</button><button className="btn" data-act="rw-xlsx"><Icon name="download" />Excel</button><button className="btn" data-act="x">إغلاق</button></div>
    </>
  );
}

/* ---------- platforms ---------- */

/** why a platform's score (or one of its categories) moved in the chosen week (legacy pfWhy) */
export function PfWhy({ pf, cat }: { pf: string; cat?: string }) {
  const h = hqi() as Any;
  const hid = h.F.r.hotel || h.hotels()[0]?.id, wr = h.wkRange(h.PFW) || { from: h.PFW, to: h.today() };
  const kw: RegExp | null = cat ? (h.CAT_KW.find(([c]: [RegExp]) => c.test(cat)) || [])[1] : null;
  const list = (h.RAW.reviews || []).filter((r: Any) => r.hotel === hid && r.platform === pf && (r.date || '') >= wr.from && (r.date || '') <= wr.to);
  const hit = (r: Any) => !!kw && kw.test(`${r.item || ''} ${r.note || ''}`), rel = list.filter(hit), rest = list.filter((r: Any) => !hit(r));
  const Tbl = ({ l }: { l: Any[] }) => (
    <div className="tbl-wrap"><table className="sla-t"><thead><tr><th>التاريخ</th><th>التقييم</th><th>البند</th><th>الملاحظة</th></tr></thead><tbody>
      {l.sort((a, b) => (Number(a.stars) || 0) - (Number(b.stars) || 0)).map((r) => <tr key={r.id}><td className="num">{h.fDate(r.date)}</td><td className="num"><b className={h.isNeg(r) ? 'bad-t' : ''}>{h.scoreTxt(r)}</b></td><td>{r.item || '—'}</td><td>{r.note || '—'}</td></tr>)}
    </tbody></table></div>
  );
  // where the change comes from: the platform readings entered (the category or overall score) before the week and in it
  const val = (x: Any) => (cat ? x.pf?.[pf]?.cats?.[cat] : x.pf?.[pf]?.score), has = (x: Any) => val(x) != null && val(x) !== '' && Number(val(x)) > 0;
  const sn = h.snapsOf(hid).filter(has);
  const before = sn.filter((x: Any) => x.date < wr.from).slice(-1)[0], inW = sn.filter((x: Any) => x.date >= wr.from && x.date <= wr.to), seq: Any[] = (before ? [before] : []).concat(inW);
  const first = seq[0], last = seq[seq.length - 1], dv = first && last && first !== last ? Math.round((Number(val(last)) - Number(val(first))) * 100) / 100 : 0;
  const canR = h.can('reviews');
  return (
    <>
      <h3><Icon name="reviews" />{`${pf}${cat ? ` · ${cat}` : ''} — ${h.hName(hid)}`}</h3>
      {seq.length > 1 ? (
        <div className="pfw-basis"><b>{`سبب ${dv < 0 ? 'النزول' : dv > 0 ? 'الارتفاع' : 'الثبات'}:`}</b>{` ${cat ? `درجة «${cat}»` : 'التقييم العام'} كما أُدخلت في «المؤشرات اليومية للمنصات» كانت `}<b className="num">{String(val(first))}</b>{` يوم ${h.fDate(first.date)} وصارت `}<b className="num">{String(val(last))}</b>{` يوم ${h.fDate(last.date)}`}
          {dv ? <>{' ('}<bdi dir="ltr" className={`num ${dv < 0 ? 'bad-t' : 'ok-t'}`}>{`${dv > 0 ? '+' : ''}${dv}`}</bdi>{')'}</> : null}{'. هذا الرقم منقول من صفحة المنصة نفسها، وليس من سجل التقييمات.'}
          <div className="tbl-wrap"><table className="sla-t"><thead><tr><th>اليوم</th><th>{cat || 'التقييم العام'}</th><th>أدخله</th></tr></thead><tbody>
            {seq.map((x, i) => {
              const cls = i && Number(val(x)) < Number(val(seq[i - 1])) ? 'bad-t' : i && Number(val(x)) > Number(val(seq[i - 1])) ? 'ok-t' : '';
              return (
                <tr key={x.date}><td className="num">{h.fDate(x.date)}{x === before ? <>{' '}<small className="note">(قبل الأسبوع)</small></> : null}</td>
                  <td className="num"><button type="button" className={`pfw-why ${cls}`} style={{ fontWeight: 700 }} {...(canR ? { 'data-act': 'sn-day', 'data-d': x.date } : { disabled: true })} title="فتح إدخال هذا اليوم للتعديل">{String(val(x))}</button></td><td>{x.byName || '—'}</td></tr>
              );
            })}
          </tbody></table></div>
          <p className="note">إذا كان أحد الأرقام منقولاً خطأ، اضغطي عليه لفتح إدخال ذلك اليوم وتعديله. وإذا كان صحيحاً فالسبب تقييمات جديدة على المنصة؛ أضيفيها في سجل التقييمات لتظهر هنا.</p>
        </div>
      ) : null}
      <p className="note" style={{ marginTop: 0 }}>{`تقييمات ${pf} المُدخلة في سجل التقييمات من ${h.fDate(wr.from)} إلى ${h.fDate(wr.to)}، مرتبة من الأقل درجة.`}</p>
      {!list.length ? <div className="empty">{`لا توجد تقييمات ${pf} مُدخلة في سجل التقييمات لهذا الأسبوع.`}</div>
        : cat ? <>
          <h4>{`تقييمات تذكر «${cat}» `}<span className="num">{`(${rel.length})`}</span></h4>{rel.length ? <Tbl l={rel} /> : <p className="note">لا يوجد تقييم يذكر هذه الفئة في البند أو الملاحظة.</p>}
          {rest.length ? <><h4>{'باقي تقييمات الأسبوع '}<span className="num">{`(${rest.length})`}</span></h4><Tbl l={rest} /></> : null}
        </> : <Tbl l={list} />}
      <div className="mfoot"><button className="btn" data-act="x">إغلاق</button></div>
    </>
  );
}

/** platform-booking rooms inspected in the last 30 days (legacy pfList) */
export function PfList() {
  const h = hqi() as Any;
  const since = h.ymd(h.addDays(h.NOW, -29));
  const L = h.S.audits.filter((a: Any) => a.pfRoom && a.status === 'مكتملة' && (a.date || '') >= since).sort((a: Any, b: Any) => (b.finishedAt || b.date || '').localeCompare(a.finishedAt || a.date || ''));
  return (
    <>
      <h3><Icon name="book" />غرف المنصات المفحوصة</h3><p className="note" style={{ marginTop: 0 }}>الغرف اللي انفحصت لحجوزات المنصات خلال آخر 30 يوماً. اضغطي على أي غرفة لعرض تقرير فحصها.</p>
      {L.length ? <div className="alist">{L.map((a: Any) => (
        <button className="arow" data-act="pf-open" data-id={a.id} key={a.id}>
          <span><b>{`${h.hName(a.hotel)} · غرفة `}<span className="num">{a.room || '—'}</span></b>{' '}<span className="chip">{a.pfRoom}{a.bookingNo ? <>{' · '}<span className="num" dir="ltr">{a.bookingNo}</span></> : null}</span></span>
          <span className={`pct num ${h.gradeCls(a.pct)}`}>{h.fPct(a.pct)}</span>
          <small>{a.critFail ? <><span className="pill bad">راسبة: بند حرج</span>{' · '}</> : null}{`${h.fDateY(a.date)}${a.byName ? ` · ${a.byName}` : ''}`}{a.fail ? <>{' · '}<span className="num">{a.fail}</span>{' غير مطابق'}</> : null}</small>
        </button>
      ))}</div> : <div className="empty">لا توجد غرف منصات مفحوصة في آخر 30 يوماً.</div>}
      <div className="mfoot">{L.length ? <button className="btn" data-act="pf-xlsx"><Icon name="download" />Excel</button> : null}<button className="btn" data-act="x">إغلاق</button></div>
    </>
  );
}

/** one inspection report; legacy fills #pfo_s and #pfo_b and wires the PDF button once the round is loaded */
export function PfOpen({ room, pfRoom }: { room: string; pfRoom: string }) {
  return (
    <>
      <h3><Icon name="book" />{`تقرير فحص غرفة ${room} · ${pfRoom}`}</h3><p className="note" id="pfo_s">جارٍ تجهيز التقرير…</p><div id="pfo_b" className="pfo-papers" />
      <div className="mfoot"><button className="btn pri" id="pfo_pdf" disabled><Icon name="download" />PDF</button><button className="btn" data-act="pf-list"><Icon name="back" />رجوع للقائمة</button><button className="btn" data-act="x">إغلاق</button></div>
    </>
  );
}

/** the rating goals of a hotel on each platform (legacy rgForm); changing the hotel reopens it, saved by rg-save */
export function RgForm({ hid }: { hid: string }) {
  const h = hqi() as Any;
  const G = h.ratingGoals()[hid] || {};
  const since = Object.values(G).map((g: Any) => g.since).filter(Boolean).sort()[0] || h.today();
  return (
    <>
      <h3><Icon name="flag" />أهداف التقييم</h3>
      <div className="fgrid"><label className="fld">الفندق<select id="rg_h" defaultValue={hid}><Opts list={hotelOpts()} /></select></label>
        <label className="fld"><Hint t="بداية الهدف" s="(التقييمات من هذا اليوم تُحسب)" /><input type="date" id="rg_since" max={h.today()} defaultValue={since} /></label></div>
      <p className="note" style={{ margin: '8px 0 0' }}><b>التقييم الحالي</b>{' و'}<b>عدد التقييمات</b>: كما تظهر على المنصة في يوم بداية الهدف (مثل «4.2 · 11,400 تقييم»). عدد التقييمات يحدد كم يتحرك التقييم مع كل تقييم جديد: كلما كثرت التقييمات احتاج الرفع تقييمات أكثر.</p>
      <div className="tbl-wrap" style={{ marginTop: 12 }}><table className="rg-f"><thead><tr><th>المنصة</th><th>التقييم الحالي</th><th>عدد التقييمات</th><th>الهدف</th></tr></thead><tbody>
        {h.PLATFORMS.map((pf: string) => { const g = G[pf] || {}, S = h.defScale(pf); return (
          <tr key={pf}><td><b>{pf}</b><small className="num">{`من ${S}`}</small></td>
            <td><input type="number" step="0.1" min="0" max={S} inputMode="decimal" data-rg={pf} data-k="cur" defaultValue={g.cur ?? ''} placeholder={S === 5 ? '4.2' : '8.4'} /></td>
            <td><input type="number" step="1" min="0" inputMode="numeric" data-rg={pf} data-k="n" defaultValue={g.n ?? ''} placeholder="350" /></td>
            <td><input type="number" step="0.1" min="0" max={S} inputMode="decimal" data-rg={pf} data-k="target" defaultValue={g.target ?? ''} placeholder={S === 5 ? '4.5' : '9.0'} /></td></tr>
        ); })}
      </tbody></table></div>
      <p className="note" id="rg_s" style={{ margin: '8px 0 0' }} />
      <div className="mfoot"><button className="btn pri" data-act="rg-save">حفظ</button><button className="btn" data-act="x">إلغاء</button></div>
    </>
  );
}
