import { Fragment, useLayoutEffect } from 'react';
import { hqi, type Complaint } from '../bridge/hqi';
import { Act } from './Act';
import { Details } from './Details';
import { Icon } from './Icon';
import { KvRow } from './ListDetail';
import { Mix } from './Mix';
import { gloss } from './gloss';

/**
 * Cards of «الشكاوى», «مؤشرات الأداء», «تجربة النزيل» and «الإجراءات التصحيحية» (were legacy guestNoCard, foCard,
 * cTallyHtml, slaListHtml, pfBreakHtml, qrCodesHtml and aiBox). Same markup and classes.
 */

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any -- results of legacy calculators
const gated = (act: string) => hqi().ROLE !== 'admin' && !hqi().canAct(act);

/* ---------- النزيل قال «لم يُحل» بعد الإقفال ---------- */
export function GuestReopened() {
  const h = hqi() as Any;
  if (!(h.can('fo') || h.ROLE === 'quality' || h.ROLE === 'admin' || h.can('complaints')) || h.ROLE === 'fodesk') return null;
  const since = new Date(Date.now() - 30 * 864e5).toISOString();
  const L: Any[] = h.S.complaints.filter((c: Any) => (Number(c.guestNo) || 0) > 0 && (c.guestNoAt || '') >= since && (!h.F.c?.hotel || c.hotel === h.F.c.hotel));
  if (!L.length) return null;
  const open = L.filter((c) => c.status !== 'مغلقة');
  const by: Record<string, number> = {};
  L.forEach((c) => (c.guestNoLog || []).forEach((g: Any) => { if ((g.at || '') >= since) by[g.by || '—'] = (by[g.by || '—'] || 0) + 1; }));
  return gloss(
    <section className="card" style={{ borderColor: 'var(--bad)' }}>
      <h2><Icon name="alert" />النزيل قال «لم يُحل» بعد الإقفال<span className="meta num">{`${L.length} · آخر 30 يوماً`}</span></h2>
      {open.length ? open.map((c) => (
        <button className="arow" data-act="edit-c" data-id={c.id} key={c.id} hidden={gated('edit-c')}>
          <span><b><Mix parts={[`${h.hName(c.hotel)} · غرفة `, <span className="num">{c.room || ''}</span>, ` · ${c.category || ''}`]} /></b></span>
          <span className="pill bad">{`أُعيد فتحها${(c.guestNo || 0) > 1 ? ` · ${c.guestNo} مرات` : ''}`}</span>
          <small>{`قفلها: ${c.guestNoBy || '—'} · ${(c.description || '').slice(0, 80)}`}</small>
        </button>
      )) : <p className="note" style={{ margin: '0 0 8px' }}>كلها أُقفلت من جديد.</p>}
      <p className="note" style={{ margin: '8px 0 0' }}>
        <b>حسب الموظف الذي أقفلها:</b>
        <Mix parts={[' ', ...Object.entries(by).sort((a, b) => b[1] - a[1]).flatMap(([k, n], i) => [i ? ' · ' : '', `${k} `, <b className="num">{n}</b>])]} />
      </p>
    </section>,
  );
}

/* ---------- front-office complaints sent to quality ---------- */
export function FrontOfficeCard() {
  const h = hqi() as Any;
  const L: Any[] = h.S.complaints.filter((c: Any) => c.fo && (!h.F.c?.hotel || c.hotel === h.F.c.hotel));
  if (h.can('fo')) {
    const wait = L.filter((c) => !c.foSentAt), cl = wait.filter((c) => c.status === 'مغلقة').length;
    if (!wait.length && !L.length) return null;
    return gloss(
      <section className="card">
        <h2><Icon name="mail" />إرسال شكاوى الاستقبال لإدارة الجودة<span className="meta num">{`${wait.length} لم تُرسل`}</span></h2>
        {wait.length ? <>
          <p className="note" style={{ marginTop: 0 }}>
            <Mix parts={[<b className="num">{wait.length}</b>, ' شكوى أدخلها الاستقبال ولم تُرسل بعد · ', <span className="ok-t"><span className="num">{cl}</span>{' مغلقة'}</span>,
              wait.length - cl ? ' · ' : '', wait.length - cl ? <span className="bad-t"><span className="num">{wait.length - cl}</span>{' مفتوحة'}</span> : null,
              '. بعد الإرسال تظهر كلها لإدارة الجودة، المغلقة مع مدة إقفالها.']} />
          </p>
          <div className="mfoot" style={{ justifyContent: 'flex-start' }}><Act className="btn pri" act="fo-send" icon="mail" label="إرسال شكاوى اليوم لإدارة الجودة" /></div>
        </> : <p className="note" style={{ margin: 0 }}>كل شكاوى الاستقبال أُرسلت لإدارة الجودة.</p>}
      </section>,
    );
  }
  if (h.foSees()) return null;
  // the quality team: the batches sent, by day and hotel
  const G: Record<string, { d: string; h: string; by: string; l: Any[] }> = {};
  L.filter((c) => c.foSentAt).forEach((c) => { const k = c.foSentAt.slice(0, 10) + '|' + c.hotel; (G[k] = G[k] || { d: c.foSentAt.slice(0, 10), h: c.hotel, by: c.foSentByName || '', l: [] }).l.push(c); });
  const rows = Object.values(G).sort((a, b) => b.d.localeCompare(a.d)).slice(0, 10);
  if (!rows.length) return null;
  const avg = (l: Any[]) => {
    const t = l.filter((c) => c.status === 'مغلقة' && c.closedAt).map((c) => +new Date(c.closedAt) - +h.parseD(c.datetime)).filter((x) => x >= 0);
    return t.length ? h.dur(t.reduce((a, x) => a + x, 0) / t.length) : '—';
  };
  const multi = h.hotels().length > 1;
  return gloss(
    <section className="card">
      <h2><Icon name="mail" />شكاوى الاستقبال المرسلة من مدير المكاتب الأمامية</h2>
      <div className="tbl-wrap">
        <table className="sla-t">
          <thead><tr><th>اليوم</th>{multi ? <th>الفندق</th> : null}<th className="n">الشكاوى</th><th className="n">مغلقة</th><th className="n">مفتوحة</th><th>متوسط مدة الإقفال</th><th>أرسلها</th></tr></thead>
          <tbody>
            {rows.map((g) => {
              const cl = g.l.filter((c) => c.status === 'مغلقة').length;
              return (
                <tr key={g.d + g.h}>
                  <td className="num">{h.fDateY(g.d)}</td>{multi ? <td>{h.hName(g.h)}</td> : null}
                  <td className="n num">{g.l.length}</td><td className="n num ok-t">{cl}</td><td className={`n num ${g.l.length - cl ? 'bad-t' : ''}`}>{g.l.length - cl}</td>
                  <td className="num">{avg(g.l)}</td><td>{g.by}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>,
  );
}

/* ---------- حصر بلاغات النزلاء حسب القسم ---------- */
export function ComplaintTally() {
  const h = hqi() as Any;
  const C: Complaint[] = h.cTallyBase();
  if (!C.length) return null;
  const f = h.F.c;
  const sh = (l: Any[], k: string) => l.filter((c) => (c.shift || h.shiftOf(c.datetime.slice(11, 16))) === k).length;
  const bad = (l: Any[]) => l.filter((c) => ['غير راضٍ', 'محايد'].includes(c.guestSat)).length;
  const op = (l: Any[]) => l.filter((c) => c.status !== 'مغلقة').length;
  const Row = ({ lbl, l, cls = '' }: { lbl: string; l: Any[]; cls?: string }) => (
    <tr className={cls}><td className="lbl">{gloss(lbl)}</td><td>{l.length}</td><td>{sh(l, 'صباحي')}</td><td>{sh(l, 'مسائي')}</td><td>{sh(l, 'ليلي')}</td><td>{op(l)}</td><td>{bad(l)}</td></tr>
  );
  const per = f.from || f.to ? `${f.from ? h.fDateY(f.from) : 'البداية'} – ${f.to ? h.fDateY(f.to) : 'اليوم'}` : 'كل الفترات';
  const depts: [string, number][] = h.countBy(C, (c: Any) => h.cDept(c));
  const openD = depts.map((x) => x[0]).filter((dp) => h.C_TAL.has(dp));
  return gloss(
    <section className="card ct-card">
      <h2><Icon name="chart" />حصر بلاغات النزلاء حسب القسم<span className="meta"><Mix parts={[`${per} · `, <span className="num">{C.length}</span>, ' بلاغ']} /></span></h2>
      <div className="ct-tiles">
        {depts.map(([dp, n]) => {
          const l = C.filter((c) => h.cDept(c) === dp), o = op(l), b = bad(l), on = h.C_TAL.has(dp);
          return (
            <button type="button" className={`ct-tile${on ? ' on' : ''}`} data-act="c-tal" data-d={dp} aria-expanded={on} key={dp} hidden={gated('c-tal')}>
              <b>{dp}</b><span className="ct-n num">{n}</span>
              <small>
                {o ? <span className="warn-t"><span className="num">{o}</span>{' مفتوحة'}</span> : <span className="ok-t">كلها مغلقة</span>}
                {b ? <>{' · '}<span className="bad-t"><span className="num">{b}</span>{' غير راضٍ/محايد'}</span></> : null}
              </small>
            </button>
          );
        })}
      </div>
      {openD.length ? (
        <div className="ct-open">
          {openD.map((dp) => {
            const l = C.filter((c) => h.cDept(c) === dp);
            return (
              <table className="cw-t ct-t" key={dp}>
                <thead><tr><th className="dh">{dp}</th><th>العدد</th><th>الشفت الصباحي</th><th>الشفت المسائي</th><th>الشفت الليلي</th><th>مفتوحة</th><th>غير راضٍ / محايد</th></tr></thead>
                <tbody>
                  {(h.countBy(l, (c: Any) => c.category || 'أخرى') as [string, number][]).map(([cat]) => <Row lbl={cat} l={l.filter((c) => (c.category || 'أخرى') === cat)} key={cat} />)}
                  <Row lbl="الإجمالي" l={l} cls="tot" />
                </tbody>
              </table>
            );
          })}
          <table className="cw-t ct-t"><tbody><Row lbl="إجمالي البلاغات" l={C} cls="grand" /></tbody></table>
        </div>
      ) : <p className="note" style={{ margin: '8px 0 0' }}>اضغطي على أي قسم ليفتح حصره حسب نوع الطلب والشفت.</p>}
    </section>,
  );
}

/* ---------- مؤشرات الأداء: the complaints behind the SLA figure ---------- */
export function SlaList({ m }: { m: string }) {
  const h = hqi() as Any;
  const r: Any[] = h.kSlaRows(null, m);
  if (!r.length) return null;
  const durT = (x: number | null) => (x == null ? '—' : x < 60 ? `${x} د` : x < 1440 ? `${Math.floor(x / 60)} س ${x % 60 ? (x % 60) + ' د' : ''}` : `${Math.round(x / 144) / 10} يوم`);
  const grp: [string, string, string][] = [['late', 'خارج SLA', 'bad'], ['ok', 'ضمن SLA', 'ok'], ['skip', 'غير محسوبة', 'neu']];
  return gloss(
    <Details className="sla-det" open={!!h.SLA_OPEN}>
      <summary>
        <Icon name="list" />{'الشكاوى المحسوبة: '}
        {grp.map(([k, t, cl], i) => <Fragment key={k}>{i ? ' ' : null}<span className={`pill ${cl}`}><span className="num">{r.filter((x) => x.k === k).length}</span>{` ${t}`}</span></Fragment>)}
      </summary>
      <div className="tbl-wrap">
        <table className="sla-t">
          <thead><tr><th>النتيجة</th><th>التاريخ</th><th>الفندق</th><th>الغرفة</th><th>النوع</th><th>مدة الإغلاق</th><th>SLA</th><th>المصدر</th><th /></tr></thead>
          <tbody>
            {grp.flatMap(([k, t, cl]) => r.filter((x) => x.k === k).map((x) => (
              <tr key={x.c.id}>
                <td>
                  <span className={`pill ${cl}`}>{k === 'skip' ? x.why : x.open ? 'مفتوحة ومتأخرة' : t}</span>
                  {k !== 'skip' && x.why ? <small className="note" style={{ display: 'block' }}>{x.why}</small> : null}
                </td>
                <td className="num">{`${h.fDate(x.c.datetime.slice(0, 10))} ${h.fTime(x.c.datetime)}`}</td>
                <td>{h.hName(x.c.hotel)}</td>
                <td className="num">{x.c.room || ''}</td>
                <td>{x.c.category || ''}</td>
                <td className="num">{durT(x.mins)}</td>
                <td className="num">{x.sla != null ? x.sla + ' د' : '—'}</td>
                <td>{x.c.source === 'import' ? 'مستوردة' : x.c.source === 'qr' ? 'QR' : 'مُدخلة'}</td>
                <td>
                  <div className="row-acts">
                    <button className="btn sm" data-act="edit-c" data-id={x.c.id} title="فتح الشكوى" aria-label="فتح الشكوى" hidden={gated('edit-c')}><Icon name="edit" /></button>
                    {h.canDelC() ? <button className="btn sm danger" data-act="sla-del" data-id={x.c.id} title="حذف الشكوى" aria-label="حذف الشكوى" hidden={gated('sla-del')}><Icon name="trash" /></button> : null}
                  </div>
                </td>
              </tr>
            )))}
          </tbody>
        </table>
      </div>
    </Details>,
  );
}

/* ---------- مؤشرات الأداء: each platform's last reading of the month ---------- */
export function PlatformBreakdown({ m }: { m: string }) {
  const h = hqi() as Any;
  const hs = h.hotels();
  if (!hs.some((x: Any) => h.snapsOf(x.id).some((s: Any) => h.inM(s.date, m)))) return null;
  const target = h.KPIS.find((k: Any) => k.id === 'pf')?.target || 85;
  return gloss(
    <Details className="sla-det" open>
      <summary><Icon name="list" />قراءة كل منصة (آخر قراءة في الشهر)</summary>
      <div className="tbl-wrap">
        <table className="sla-t">
          <thead><tr><th>الفندق</th>{h.PLATFORMS.map((p: string) => <th key={p}>{p}</th>)}</tr></thead>
          <tbody>
            {hs.map((ht: Any) => {
              const sn = h.snapsOf(ht.id).filter((x: Any) => h.inM(x.date, m));
              return (
                <tr key={ht.id}>
                  <td><b>{ht.name}</b></td>
                  {h.PLATFORMS.map((p: string) => {
                    const last = sn.filter((x: Any) => x.pf[p] && Number(x.pf[p].score) > 0).slice(-1)[0];
                    if (!last) return <td className="note" key={p}>لا قراءة</td>;
                    const sc = Number(last.pf[p].score), pc = h.pctS(sc, h.defScale(p));
                    return (
                      <td key={p}>
                        <b className={`num ${pc >= target ? 'ok-t' : 'bad-t'}`}>{`${pc}%`}</b>
                        <small className="note num" style={{ display: 'block' }}>{`${sc} من ${h.defScale(p)} · ${h.fDate(last.date)}`}</small>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="note" style={{ margin: '6px 0 0' }}>النسبة = متوسط المنصات التي لها قراءة فقط. المنصة المكتوب عندها «لا قراءة» لا تدخل في الحساب؛ أدخلي قراءتها من «التقييمات ← المؤشرات اليومية للمنصات ← إدخال اليوم».</p>
    </Details>,
  );
}

/* ---------- تجربة النزيل: QR codes to print ---------- */
export function QrCodes() {
  const h = hqi() as Any;
  // draws each code into its [data-qr] box once (paintQrs marks the box done)
  useLayoutEffect(() => { h.paintQrs(); });
  const kinds: [string, string, string][] = [['c', 'بلاغ أو طلب', 'Report an issue'], ['s', 'قيّم إقامتك', 'Rate your stay'], ['r', 'قيّمنا على المنصات', 'Review us online']];
  return gloss(
    <section className="card">
      <h2>
        <Icon name="download" />رموز QR للطباعة
        <Act className="btn sm pri" act="qr-print" icon="report" label="طباعة الكل" style="margin-inline-start:auto" />
        {h.can('checklists') ? <Act className="btn sm" act="rl-edit" icon="edit" label="روابط التقييم على المنصات" /> : null}
      </h2>
      <p className="note" style={{ marginTop: 0 }}>ضعي رمز «البلاغات» في الغرف والمصاعد والاستقبال، ورمز «الاستبيان» عند تسجيل الخروج أو في رسالة الوداع. النزيل يمسح الرمز بكاميرا جواله، والصفحة بأربع لغات (العربية والإنجليزية والتركية والأردو) ولا تحتاج تسجيل دخول.</p>
      <div className="qr-grid" id="qrGrid">
        {h.hotels().map((ht: Any) => kinds.map(([k, ar, en]) => (
          <div className="qr-card" key={ht.id + k}>
            <img className="lockup" src={h.lockupSrc()} alt="" />
            <b>{ht.name}</b>
            <div className="qr-t">{ar}<span>{en}</span></div>
            <div className="qr-img" data-qr={h.guestUrl(k, ht)} />
            <small dir="ltr">{k === 'c' ? 'Scan to report · امسح للإبلاغ' : k === 'r' ? 'Google · Booking · Agoda · Tripadvisor' : 'Scan to rate · امسح للتقييم'}</small>
            <a className="note" href={h.guestUrl(k, ht)} target="_blank" rel="noopener">فتح الصفحة</a>
          </div>
        )))}
      </div>
    </section>,
  );
}

/* ---------- the AI suggestion on a record (complaint, round, corrective action, closing evidence) ---------- */
export function AiBox({ x, kind }: { x: Any; kind: 'close' | 'finding' | 'complaint' | 'audit' }) {
  const h = hqi() as Any;
  const a = kind === 'close' ? x.aiClose : x.ai;
  if (!a) return null;
  const col = kind === 'complaint' ? 'complaints' : kind === 'audit' ? 'audits' : 'capa';
  const fbk = kind === 'close' ? 'aiClose' : 'ai';
  const fb = x.id && h.ROLE === 'quality' ? (
    <span className="ai-fb">
      <small className="note">{a.fb ? (a.fb === 'ok' ? 'قيّمتِه صحيحاً' : 'قيّمتِه خطأ') : 'هل الاقتراح صحيح؟'}</small>
      <button type="button" className={a.fb === 'ok' ? 'on' : ''} data-act="ai-fb" data-col={col} data-id={x.id} data-key={fbk} data-v="ok" aria-label="صحيح" hidden={gated('ai-fb')}>👍</button>
      <button type="button" className={a.fb === 'bad' ? 'on' : ''} data-act="ai-fb" data-col={col} data-id={x.id} data-key={fbk} data-v="bad" aria-label="خطأ" hidden={gated('ai-fb')}>👎</button>
    </span>
  ) : null;
  const head = (
    <div className="ai-box-h">
      <Icon name="focus" /><b>{kind === 'close' ? 'مراجعة الذكاء الاصطناعي لدليل الإغلاق' : 'اقتراح الذكاء الاصطناعي'}</b>
      <small className="note">{`للاسترشاد فقط · ${h.fDateY(String(a.at || '').slice(0, 10))}`}</small>
      {fb}
    </div>
  );
  if (kind === 'close') return gloss(
    <div className={`ai-box ${a.verdict === 'accept' ? 'ok' : 'warn'}`}>
      {head}
      <p>
        <span className={`pill ${a.verdict === 'accept' ? 'ok' : 'warn'}`}>{a.verdict === 'accept' ? 'مقترح: قبول الإغلاق' : 'مقترح: إعادة الفحص'}</span>
        {a.confidence ? <>{' '}<small className="note">{`الثقة: ${a.confidence}`}</small></> : null}
      </p>
      <p>{a.reason}</p>
      <small className="note">القرار لكِ: الإغلاق لا يتم إلا بزر «إغلاق».</small>
    </div>,
  );
  if (kind === 'audit') return gloss(
    <div className="ai-box">
      {head}
      <p>{a.summary}{a.severity ? <>{' '}<span className={`pill ${/حرجة|عالية/.test(a.severity) ? 'bad' : 'neu'}`}>{a.severity}</span></> : null}</p>
      {a.patterns?.length ? <ul className="aic-ul">{a.patterns.map((p: string, i: number) => <li key={i}>{p}</li>)}</ul> : null}
      {a.actions?.length ? (
        <ul className="aic-ul">
          {a.actions.map((p: Any, i: number) => <li key={i}><b>{p.t}</b>{' '}<small className="note">{[p.dept, p.days ? `خلال ${p.days} يوم` : ''].filter(Boolean).join(' · ')}</small></li>)}
        </ul>
      ) : null}
    </div>,
  );
  return gloss(
    <div className="ai-box">
      {head}
      <div className="ud-rows">
        {a.category ? <KvRow k="النوع المقترح">{a.category}</KvRow> : null}
        {a.dept ? <KvRow k="القسم المقترح">{a.dept}</KvRow> : null}
        {a.severity ? <KvRow k="الخطورة">{a.severity}</KvRow> : null}
        {a.standard ? <KvRow k="المعيار المرتبط">{a.standard}</KvRow> : null}
        {a.rootCause ? <KvRow k="السبب المحتمل">{a.rootCause}</KvRow> : null}
        {a.action ? <KvRow k="الإجراء المقترح">{a.action}</KvRow> : null}
        {a.prevent ? <KvRow k="الإجراء الوقائي">{a.prevent}</KvRow> : null}
        {a.days ? <KvRow k="مدة المعالجة">{`خلال ${a.days} يوم`}</KvRow> : null}
        {a.photo ? <KvRow k="ما في الصورة">{a.photo}</KvRow> : null}
      </div>
    </div>,
  );
}
