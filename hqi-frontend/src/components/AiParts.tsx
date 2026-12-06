import { Fragment, useState, type ReactNode } from 'react';
import { hqi, type AiRun } from '../bridge/hqi';
import { Act } from './Act';
import { Details } from './Details';
import { AiBox } from './MiscCards';
import { Icon } from './Icon';
import { gloss } from './gloss';

/**
 * AI quality center parts shared by several pages: one AI result (`AiOut`, legacy aicOut), its approve/reject
 * buttons (legacy aicRecBtns), the command center shown in «مؤشرات الأداء» (legacy aicRender('cmd')) and the AI
 * settings shown in «الإعدادات» (legacy aicRender('cfg')). Running, approving, saving and tests run the legacy
 * actions; the figures come from the legacy calculators (aicFacts…).
 */

/** One AI result: summary, findings and the recommendations waiting for approval. Legacy aicOut(). */
export function AiOut({ r }: { r: AiRun }) {
  const h = hqi();
  const lines = String(r.summary ?? '').split('\n');
  return gloss(
    <div className="aic-out">
      <div className="aic-out-h">
        <b>{r.agentName || ''}</b>
        <small className="note">{`${r.scope || ''} · ${r.from || ''} → ${r.to || ''} · ${h.fDateY(String(r.at || '').slice(0, 10))}`}</small>
      </div>
      {r.question ? <p className="aic-q"><Icon name="note" />{` ${r.question}`}</p> : null}
      <p>{lines.map((l, i) => <span key={i} style={{ display: 'contents' }}>{i ? <br /> : null}{l}</span>)}</p>
      {r.findings?.length ? <ul className="aic-ul">{r.findings.map((x, i) => <li key={i}>{x}</li>)}</ul> : null}
      {r.recommendations?.length ? (
        <>
          <h4 className="aic-h4">توصيات تحتاج اعتمادك</h4>
          {r.recommendations.map((x, i) => (
            <div className={`aic-rec ${x.st ?? ''}`} key={i}>
              <div>
                <b>{x.title}</b>
                <small>{[x.hotel, x.dept, x.priority, x.days ? `خلال ${x.days} يوم` : ''].filter(Boolean).join(' · ')}</small>
                {x.why ? <small className="note">{x.why}</small> : null}
              </div>
              <span className="row-btns">
                {x.st === 'pending' ? <RecButtons id={r.id} i={i} /> : (
                  <span className={`pill ${x.st === 'ok' ? 'ok' : 'neu'}`}>
                    {x.st === 'ok' ? `معتمدة${x.as === 'trn' ? ' ← تدريب' : x.as === 'sop' ? ' ← تحديث SOP' : ''}` : 'مرفوضة'}
                  </span>
                )}
              </span>
            </div>
          ))}
        </>
      ) : null}
    </div>,
  );
}

/** Legacy aicRecBtns(): approve as corrective action / training / SOP update, or reject. */
export function RecButtons({ id, i }: { id: string; i: number }) {
  const n = String(i);
  return (
    <>
      <Act className="btn sm pri" act="aic-ok" id={id} data={{ i: n }} icon="check" label="اعتماد ← إجراء تصحيحي" />
      {hqi().can('training') ? <Act className="btn sm" act="aic-ok" id={id} data={{ as: 'trn', i: n }} icon="today" label="← تدريب" /> : null}
      <Act className="btn sm" act="aic-ok" id={id} data={{ as: 'sop', i: n }} icon="book" label="← تحديث SOP" />
      <Act className="btn sm" act="aic-no" id={id} data={{ i: n }} label="رفض" />
    </>
  );
}


type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any -- results of legacy calculators
const gated = (act: string) => hqi().ROLE !== 'admin' && !hqi().canAct(act);

const OffNote = () => (hqi().aiOn() ? null : (
  <div className="alert warn"><Icon name="alert" /><div><b>الذكاء الاصطناعي موقوف</b>لوحة الأرقام والتنبيهات تعمل كالمعتاد. التشغيل من تبويب «الإعدادات».</div></div>
));

/* ---------- لوحة القيادة الذكية (AI command center board) ---------- */
export function AiCommand() {
  const h = hqi() as Any;
  const F = h.aicFacts();
  const g = F.group;
  const off = !h.aiOn();
  const log: AiRun[] = h.aicLog();
  const last = log.find((x) => x.agent === 'exec' && !x.question && (x.at || '').slice(0, 10) === h.today());
  const pend = log.flatMap((r) => (r.recommendations || []).map((x, i) => ({ r, x, i }))).filter((o) => o.x.st === 'pending').slice(0, 8);
  const tile = (v: ReactNode, l: string, cls = '', sub = '') => (
    <div className={`card kpi ${cls}`}><span className="v num">{v ?? '—'}</span><span className="l">{l}</span>{sub ? <small className="note">{sub}</small> : null}</div>
  );
  const AIC = h.AIC;
  const inHotel = (x: Any) => !AIC.hotel || x.hotel === AIC.hotel;
  const cl: Any[] = h.S.capa.filter((x: Any) => x.aiClose && x.status !== 'مغلقة' && inHotel(x));
  const au = log.filter((x: Any) => x.auto && inHotel(x)).slice(0, 10);
  const ad: Any[] = h.S.audits.filter((x: Any) => x.ai && inHotel(x)).sort((a: Any, b: Any) => (b.finishedAt || '').localeCompare(a.finishedAt || '')).slice(0, 4);
  const ap = log.flatMap((r) => (r.recommendations || []).filter((x) => x.st === 'ok').map((x) => ({ r, x }))).slice(0, 10);
  const cfg = h.aiCfg();
  const pilot = h.aiPilot();
  return gloss(
    <>
      <OffNote />
      {pilot ? (
        <div className="alert ok" style={{ marginBottom: 12 }}>
          <Icon name="flag" />
          <div>
            <b>{`تجربة الذكاء الاصطناعي: ${pilot.hotels.map(h.hName).join('، ')}`}</b>التحليل التلقائي والتقارير المجدولة لفندق التجربة فقط · <a role="button" data-act="aic-pilot" hidden={gated('aic-pilot')}>متابعة التجربة</a>
          </div>
        </div>
      ) : null}
      <section className="kpis aic-k">
        {tile(F.groupScore != null ? F.groupScore : '—', 'متوسط درجة الجودة للمجموعة', h.scoreCls(F.groupScore), g.prevScore != null && g.score != null ? `الفترة السابقة ${g.prevScore}` : '')}
        {tile(g.openFindings, 'ملاحظات مفتوحة', g.openFindings ? 'warn' : 'ok')}
        {tile(g.critical, 'ملاحظات حرجة', g.critical ? 'bad' : 'ok')}
        {tile(g.overdueCapa, 'إجراءات تصحيحية متأخرة', g.overdueCapa ? 'bad' : 'ok')}
      </section>
      <section className="card">
        <h2><Icon name="chart" />درجة الجودة لكل فندق<span className="meta">{`${F.period.from} → ${F.period.to}`}</span></h2>
        <div className="tbl-wrap">
          <table className="sla-t aic-rank">
            <thead><tr><th>#</th><th>الفندق</th><th>الدرجة</th><th>الجولات</th><th>الشكاوى ضمن SLA</th><th>الإجراءات في موعدها</th><th>رضا النزلاء</th><th>متأخر</th><th>حرجة</th></tr></thead>
            <tbody>
              {F.hotels.map((x: Any, i: number) => (
                <tr key={x.id || x.name}>
                  <td className="num">{i + 1}</td>
                  <td><b>{x.name}</b></td>
                  <td>
                    <span className={`aic-sc ${h.scoreCls(x.score)}`}>
                      <b className="num">{x.score ?? '—'}</b>
                      {x.score != null && x.prevScore != null && x.score !== x.prevScore
                        ? <small className={x.score > x.prevScore ? 'ok-t' : 'bad-t'}>{`${x.score > x.prevScore ? '▲' : '▼'}${Math.abs(x.score - x.prevScore)}`}</small> : null}
                    </span>
                    <i className="aic-bar"><b style={{ width: `${x.score || 0}%` }} className={h.scoreCls(x.score)} /></i>
                  </td>
                  {['audits', 'sla', 'capa', 'guest'].map((k) => <td className="num" key={k}>{x.parts[k] != null ? x.parts[k] + '%' : '—'}</td>)}
                  <td className={`num ${x.overdueCapa ? 'bad-t' : ''}`}>{x.overdueCapa}</td>
                  <td className={`num ${x.critical ? 'bad-t' : ''}`}>{x.critical}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="note">{`${F.formula} الأرقام تُحسب من السجلات مباشرة، والذكاء الاصطناعي لا يغيّرها.`}</p>
      </section>
      <section className="card">
        <h2>
          <Icon name="focus" />التحليل التلقائي
          <span className="meta">{h.aiAutoOn() ? `يعمل${h.AIQ.runs ? ` · ${h.AIQ.runs} تحليل في هذه الجلسة` : ''}` : cfg.auto?.onEvent ? 'يعمل من حساب مدير الجودة' : 'موقوف — فعّليه من الإعدادات'}</span>
        </h2>
        {cl.length ? <>
          <h4 className="aic-h4">{`أدلة إغلاق بانتظار قرارك (${cl.length})`}</h4>
          {cl.slice(0, 8).map((x) => (
            <div className={`aic-rec ${x.aiClose.verdict === 'accept' ? 'ok' : ''}`} key={x.id}>
              <div>
                <b>{`رقم ${x.no} · ${h.hName(x.hotel)} · ${x.dept || ''}`}</b>
                <small>{(x.observation || '').slice(0, 110)}</small>
                <small className="note">{x.aiClose.reason || ''}</small>
              </div>
              <span className="row-btns">
                <span className={`pill ${x.aiClose.verdict === 'accept' ? 'ok' : 'warn'}`}>{x.aiClose.verdict === 'accept' ? 'مقترح: قبول' : 'مقترح: إعادة فحص'}</span>
                <button className="btn sm" data-act="aic-go" data-v="capa" hidden={gated('aic-go')}>فتح</button>
              </span>
            </div>
          ))}
        </> : null}
        {ad.length ? <>
          <h4 className="aic-h4">آخر الجولات المحللة</h4>
          {ad.map((x) => (
            <Details className="aic-det" open={false} key={x.id}>
              <summary>{`${h.hName(x.hotel)} · ${x.title}${x.room ? ` · غرفة ${x.room}` : ''} · ${h.fPct(x.pct)}`}</summary>
              <AiBox x={x} kind="audit" />
            </Details>
          ))}
        </> : null}
        {au.length ? <>
          <h4 className="aic-h4">آخر العمليات التلقائية</h4>
          <ul className="mr-list">
            {au.map((x) => (
              <li key={x.id}>
                <span>{`${x.question || ''} · ${x.scope || ''}`}<small className="note" style={{ display: 'block' }}>{(x.summary || '').slice(0, 140)}</small></span>
                <b className="num">{String(x.at || '').slice(5, 16).replace('T', ' ')}</b>
              </li>
            ))}
          </ul>
        </> : <p className="note">{cfg.auto?.onEvent ? 'لا توجد تحليلات تلقائية بعد. تبدأ مع أول شكوى أو ملاحظة أو جولة جديدة.' : 'عند تفعيل «عند تسجيل شكوى أو ملاحظة» من الإعدادات: كل شكوى وملاحظة وجولة جديدة تُحلَّل تلقائياً، وتُراجَع صور الإغلاق.'}</p>}
      </section>
      <section className="card">
        <h2>
          <Icon name="note" />الملخص التنفيذي اليومي
          <span style={{ marginInlineStart: 'auto' }}><Act className="btn sm pri" act="aic-sum" icon="focus" label={last ? 'تحديث الملخص' : 'إعداد ملخص اليوم'} disabled={off} /></span>
        </h2>
        {last ? <AiOut r={last} /> : <p className="note">{off ? 'الذكاء الاصطناعي موقوف.' : 'اضغطي «إعداد ملخص اليوم» ليكتب مدير التقارير الذكي ملخصاً من أرقام اللوحة.'}</p>}
      </section>
      {ap.length ? (
        <section className="card">
          <h2><Icon name="capa" />متابعة خطط التحسين المعتمدة<span className="meta num">{ap.length}</span></h2>
          {ap.map(({ r, x }, k) => {
            const l: Any[] = h.S.capa.filter((a: Any) => a.aiRef === r.id);
            const done = l.length && l.every((a) => a.status === 'مغلقة');
            const late = l.some((a) => h.aState(a).k === 'overdue');
            return (
              <div className={`aic-rec ${done ? 'ok' : ''}`} key={k}>
                <div><b>{x.title}</b><small>{[x.hotel, x.dept, (x as Any).decidedAt ? 'اعتُمدت ' + h.fDateY(String((x as Any).decidedAt).slice(0, 10)) : ''].filter(Boolean).join(' · ')}</small></div>
                <span className={`pill ${done ? 'ok' : late ? 'bad' : l.length ? 'warn' : 'neu'}`}>{done ? 'مُنفّذة' : late ? 'متأخرة' : l.length ? `قيد التنفيذ · إجراء ${l.map((a) => a.no).join('، ')}` : 'لم يُحفظ إجراء'}</span>
              </div>
            );
          })}
        </section>
      ) : null}
      <section className="card">
        <h2><Icon name="check" />توصيات تحتاج اعتماد<span className="meta num">{pend.length}</span></h2>
        {pend.length ? pend.map(({ r, x, i }) => (
          <div className="aic-rec pending" key={`${r.id}-${i}`}>
            <div>
              <b>{x.title}</b>
              <small>{[r.agentName, x.hotel, x.dept, x.priority].filter(Boolean).join(' · ')}</small>
              {x.why ? <small className="note">{x.why}</small> : null}
            </div>
            <span className="row-btns"><RecButtons id={r.id} i={i} /></span>
          </div>
        )) : <p className="note">لا توجد توصيات بانتظار الاعتماد. شغّلي أي مساعد من «المساعدون الذكيون».</p>}
      </section>
    </>,
  );
}

/* ---------- AI settings (account → «الذكاء الاصطناعي»); the legacy «aic-save» action reads these fields ---------- */
export function AiSettings() {
  const h = hqi() as Any;
  const c = h.aiCfg(), au = c.auto || {};
  const ev: [string, string][] = [['onEvent', 'عند تسجيل شكوى أو ملاحظة أو إنهاء جولة: يقترح التصنيف والقسم والخطورة والإجراء، ويحلّل صور الملاحظة، ويراجع صور «بعد الإصلاح» ويقترح قبول الإغلاق أو إعادة الفحص']];
  const sch: [string, string][] = [['daily', 'نهاية كل يوم: التقرير اليومي للجودة'], ['weekly', 'نهاية كل أسبوع (الجمعة): مقارنة الفنادق'], ['monthly', 'آخر يوم في الشهر: تقرير الجودة الشهري'], ['remind', 'كل صباح: تذكير بالإجراءات التصحيحية التي تستحق اليوم أو غداً']];
  const tests: [string, string][] = [['daily', 'تجربة التقرير اليومي'], ['weekly', 'تجربة المقارنة الأسبوعية'], ['monthly', 'تجربة التقرير الشهري'], ['remind', 'تجربة التذكير']];
  const auChk = ([k, l]: [string, string]) => <label className="pchk" key={k}><input type="checkbox" className="aiAu" value={k} defaultChecked={!!au[k]} /><span>{l}</span></label>;
  return gloss(
    <>
      <section className="card">
        <h2><Icon name="lock" />تشغيل وإيقاف</h2>
        <label className="pchk"><input type="checkbox" id="aiOn" defaultChecked={h.aiOn()} /><span><b>تشغيل مركز الذكاء الاصطناعي</b> — عند الإيقاف تبقى لوحة الأرقام والتنبيهات وكل صفحات المنصة تعمل.</span></label>
        <div className="rl-perms" style={{ marginTop: 10 }}>
          {h.AI_AGENTS.map(([k, n]: [string, string]) => <label className="rl-p" key={k}><input type="checkbox" className="aiAg" value={k} defaultChecked={(c.agents || {})[k] !== false} /><span>{n}</span></label>)}
        </div>
      </section>
      <section className="card">
        <h2><Icon name="repeat" />المهام التلقائية</h2>
        <h4 className="aic-h4">عند الأحداث (من حساب مدير الجودة)</h4>
        {ev.map(auChk)}
        <h4 className="aic-h4">مجدولة (من خدمة الرسائل، تُرسل بالإيميل وتُحفظ في السجل)</h4>
        {sch.map(auChk)}
        <div className="fgrid" style={{ marginTop: 8 }}>
          <label className="fld">ساعة التقارير (بتوقيت السعودية)
            <select id="aiHr" defaultValue={String(Number(c.hour) || 21)}>
              {[18, 19, 20, 21, 22, 23].map((x) => <option key={x} value={x}>{`${x - 12}:00 مساءً`}</option>)}
            </select>
          </label>
          <label className="fld full">تُرسل التقارير إلى (إيميل في كل سطر، فارغ = مستلمو الملخص اليومي)
            <textarea id="aiTo" rows={2} className="mail" dir="ltr" defaultValue={(c.to || []).join('\n')} />
          </label>
        </div>
        <div className="row-btns" style={{ marginTop: 8 }}>
          {tests.map(([k, l]) => <Act className="btn sm" act="aic-test" icon="mail" label={l} data={{ k }} key={k} />)}
        </div>
        {/* the test result is written here by the legacy «aic-test» action */}
        <p className="note" id="aiTs" data-legacy-island="" />
        <p className="note">المهام المجدولة تحتاج «كود خدمة الرسائل» الأحدث ومفتاح Gemini (أو Claude) في خدمة الرسائل، والتذكير يُرسل لمستلمي التصعيد ومديري الفندق.</p>
      </section>
      <section className="card">
        <h2><Icon name="lock" />الخصوصية والصلاحيات</h2>
        <ul className="aic-ul">
          <li>يُرسل للذكاء الاصطناعي أرقام مجمّعة فقط: لا أسماء نزلاء ولا جوالات ولا نصوص الشكاوى.</li>
          <li>صلاحياته: قراءة الأرقام وتحليلها وكتابة التقارير واقتراح الإجراءات. لا يحذف ولا يعدّل نتائج الجولات ولا يغلق الملاحظات.</li>
          <li>كل توصية تتحول لإجراء تصحيحي فقط بعد اعتمادك وحفظ النموذج.</li>
          <li>كل عملية محفوظة في «سجل العمليات».</li>
        </ul>
      </section>
      <div className="mfoot"><Act className="btn pri" act="aic-save" label="حفظ الإعدادات" /></div>
    </>,
  );
}

/* ---------- تحسين العمليات: risk-based inspection plan and work priority ---------- */
export function Optimise() {
  const h = hqi() as Any;
  const OPT = h.OPT;
  const [, bump] = useState(0);
  // the number fields apply on «change» (leaving the field or Enter), as the original did, so typing «12» is not clamped at «1»
  const numRef = (k: 'aud' | 'per', min: number, max: number) => (el: HTMLInputElement | null) => {
    if (!el || (el as Any)._b) return;
    (el as Any)._b = 1;
    el.addEventListener('change', () => { const n = Number(el.value); OPT[k] = Math.min(max, Math.max(min, isNaN(n) ? min : n)); h.optSave(); bump((x) => x + 1); });
  };
  const setSel = (k: 'hotel' | 'days', v: string) => { OPT[k] = k === 'hotel' ? v : Math.min(90, Math.max(30, Number(v) || 30)); h.optSave(); bump((x) => x + 1); };
  return gloss(
    <>
      <section className="card opt-ctl">
        <div className="filters">
          <label className="fld">الفندق
            <select id="oH" value={OPT.hotel} onChange={(e) => setSel('hotel', e.target.value)}>
              <option value="">كل الفنادق</option>
              {h.hotels().map((x: Any) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </label>
          <label className="fld">الفترة
            <select id="oD" value={String(OPT.days)} onChange={(e) => setSel('days', e.target.value)}>
              {[[30, 'آخر 30 يوماً'], [60, 'آخر 60 يوماً'], [90, 'آخر 90 يوماً']].map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          </label>
          <label className="fld">عدد المدققين<input id="oU" type="number" min={0} max={20} inputMode="numeric" defaultValue={OPT.aud} ref={numRef('aud', 0, 20)} /></label>
          <label className="fld">فحوصات للمدقق يومياً<input id="oP" type="number" min={1} max={40} inputMode="numeric" defaultValue={OPT.per} ref={numRef('per', 1, 40)} /></label>
        </div>
      </section>
      <div id="optB">{h.loaded ? <OptPlan /> : null}</div>
    </>,
  );
}

function OptPlan() {
  const h = hqi() as Any;
  const OPT = h.OPT;
  const d = h.optData();
  h.setOptLast(d); // the Excel export reads the plan shown
  const chips = (why: string[]) => why.map((w, i) => <Fragment key={i}>{i ? ' ' : null}<span className="ochip">{w}</span></Fragment>);
  const roomHead = <thead><tr><th>#</th><th>الفندق</th><th>الغرفة</th><th>النقاط</th><th>السبب</th><th>آخر فحص</th></tr></thead>;
  const roomRow = (x: Any, i: number) => (
    <tr key={i}>
      <td className="num">{i + 1}</td><td>{h.hName(x.h)}</td><td className="num"><b>{x.r}</b></td><td className="num">{x.score}</td>
      <td>{chips(x.why)}</td><td className="num">{x.aud ? `${h.fDateY(x.aud.d)} · ${x.aud.pct}%` : '—'}</td>
    </tr>
  );
  return gloss(
    <>
      <section className="card">
        <h2><Icon name="rounds" />خطة الفحص الأسبوعية حسب الخطورة<span className="meta"><Act className="btn sm" act="opt-xlsx" icon="download" label="Excel" /></span></h2>
        <p className="note">
          {'السعة: '}<b className="num">{OPT.aud}</b>{' مدقق × '}<b className="num">{OPT.per}</b>{' فحص × 5 أيام = '}<b className="num">{d.cap}</b>{' فحص. الغرف المرشحة '}<b className="num">{d.rooms.length}</b>{'، ورُتبت بالنقاط: تكرار نفس المشكلة، والشكاوى المفتوحة، وأوامر الصيانة، وآخر فحص ضعيف أو قديم.'}
        </p>
        {d.plan.length ? <>
          <div className="tbl-wrap"><table className="tbl">{roomHead}<tbody>{d.plan.slice(0, 15).map(roomRow)}</tbody></table></div>
          {d.plan.length > 15 ? (
            <Details className="opt-more" open={false}>
              <summary>{`عرض باقي الخطة (${d.plan.length - 15} غرفة)`}</summary>
              <div className="tbl-wrap"><table className="tbl">{roomHead}<tbody>{d.plan.slice(15).map((x: Any, i: number) => roomRow(x, i + 15))}</tbody></table></div>
            </Details>
          ) : null}
          {d.rooms.length > d.plan.length ? <p className="note">{`باقي ${d.rooms.length - d.plan.length} غرفة خارج سعة هذا الأسبوع.`}</p> : null}
        </> : <p className="note">لا توجد غرف عليها شكاوى في الفترة، أو عدد المدققين صفر.</p>}
      </section>
      <section className="card">
        <h2><Icon name="capa" />أولوية العمل الآن</h2>
        <p className="note">{`أوامر الصيانة والإجراءات التصحيحية والشكاوى المفتوحة (${d.items.length})، مرتبة بالنقاط: الخطورة، والتأخير، ووجود النزيل في الغرفة، وتكرار المشكلة في نفس الغرفة. ابدأوا من الأعلى.`}</p>
        {d.items.length ? (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>#</th><th>النوع</th><th>الفندق</th><th>الموضوع</th><th>الحالة</th><th>النقاط</th><th>السبب</th></tr></thead>
              <tbody>
                {d.items.slice(0, 20).map((x: Any, i: number) => (
                  <tr key={i}>
                    <td className="num">{i + 1}</td><td>{x.type}</td><td>{h.hName(x.hotel)}</td>
                    <td>{String(x.what).slice(0, 90)}{x.where ? <div className="note">{x.where}</div> : null}</td>
                    <td><span className={`pill ${x.cls}`}>{x.st}</span></td><td className="num"><b>{x.sc}</b></td><td>{chips(x.why)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="note">لا يوجد عمل مفتوح ✓</p>}
      </section>
    </>,
  );
}
