import { memo, useLayoutEffect, useRef, type ReactNode } from 'react';
import { hqi, type Capa, type RunAudit, type RunItem } from '../bridge/hqi';
import { Icon } from '../components/Icon';
import { gloss } from '../components/gloss';

/*
 * An open round of «الجولات الميدانية» (legacy buildRun/updRun and updSummary), with the same markup and ids.
 *
 * Answers, notes, readings, the responsible department, the closing time, photos, videos and «بعد» media all go
 * through the legacy functions (`data-act="ans"`, saveFields, setItemDept, setItemDue, uploadPhoto, uploadVideo,
 * capaAddPhotos, capaAddVideo), which also create, move and cancel the corrective actions. The note, reading and
 * the two selects are left to the user while they work in them, as legacy did: their values are written from the
 * saved item only when the field isn't focused and has no unsaved typing (`RUN.dirty`), and the legacy save code
 * reads them from the page (#nt-i, #mv-i, #dp-i, #du-i).
 */

const gated = (act: string) => hqi().ROLE !== 'admin' && !hqi().canAct(act);
const hiddenInput = { position: 'absolute', opacity: 0, width: 1, height: 1, pointerEvents: 'none' } as const;
const waitThumb = (text: ReactNode, small = false) => (
  <div className="thumb" style={{ display: 'grid', placeItems: 'center', fontSize: small ? 11 : 12, color: 'var(--muted)', ...(small ? { textAlign: 'center' as const } : {}) }}>{text}</div>
);

export function RoundRun() {
  const h = hqi();
  const RUN = h.RUN;
  if (RUN.view === 'summary') return <SummaryPage />;
  const a = h.curAudit();
  RUN.built = !!a;
  return (
    <>
      <div id="runWrap">{a ? <RunItems a={a} /> : gloss(<div className="card empty">جارٍ تجهيز الجولة…</div>)}</div>
      <div id="body" />
    </>
  );
}

/* ---------- answering ---------- */
const timers: Record<number, ReturnType<typeof setTimeout>> = {};
/** legacy later(): the note or reading is saved 0.7 s after the last keystroke */
function later(a: RunAudit, i: number) {
  const h = hqi();
  if (!h.runCan(a)) return;
  h.RUN.dirty[i] = true;
  clearTimeout(timers[i]);
  timers[i] = setTimeout(() => void h.saveFields(i), 700);
}

function RunItems({ a }: { a: RunAudit }) {
  const h = hqi();
  const RUN = h.RUN;
  const m = h.itemMap(), c = h.calc(a, Object.values(m));
  const deptOpts = [...new Set([...(a.dept ? [a.dept] : []), ...h.DEPTS])];
  const can = h.runCan(a);
  const ref = useRef<HTMLDivElement>(null);
  // the fields the user may be working in: written from the saved item only when free (legacy updRun)
  useLayoutEffect(() => {
    const root = ref.current?.parentElement;
    if (!root) return;
    const $ = (s: string) => root.querySelector<HTMLInputElement & HTMLSelectElement & HTMLTextAreaElement>(s);
    const act = document.activeElement;
    a.items.forEach((_, i) => {
      const it = m[i] || ({} as RunItem), r = it.result || '';
      const ta = $(`#nt-${i}`);
      if (!ta) return;
      if (act !== ta && !RUN.dirty[i]) ta.value = it.note || '';
      ta.hidden = !(ta.value || RUN.open[i] || r === 'غير مطابق');
      $(`#nb-${i}`)?.classList.toggle('has', !!ta.value);
      const mv = $(`#mv-${i}`); if (mv && act !== mv && !RUN.dirty[i]) mv.value = it.value || '';
      const dp = $(`#dp-${i}`); if (dp && act !== dp) { dp.value = it.dept || a.dept || h.DEPTS[1]; dp.disabled = !can; }
      const du = $(`#du-${i}`); if (du && act !== du) { du.value = it.dueK || '7d'; du.disabled = !can; }
    });
  });
  const ansGated = gated('ans');
  let lastG: string | undefined;
  return gloss(
    <>
      <div className="top" ref={ref}><button className="btn" data-act="run-back" hidden={gated('run-back')}><Icon name="back" />كل الجولات</button></div>
      <div className="runhead"><div className="card">
        <span className={`big num pct ${h.gradeCls(c.pct)}`} id="rPct">{h.fPct(c.pct)}</span>
        <span className="t">{`${a.title} · ${h.hName(a.hotel)}${a.room ? ` · غرفة ${a.room}` : ''}${a.bookingNo ? ` · حجز ${a.bookingNo}` : ''}`}</span>
        <span className={`pill ${c.cf ? 'bad' : a.status === 'مكتملة' ? 'ok' : 'warn'}`} id="rStat">{c.cf ? `راسبة: ${c.cf} بند حرج غير مطابق` : a.status === 'مكتملة' ? 'مكتملة' : 'جارية'}</span>
        <span className="s num" id="rCnt">{`${c.answered} من ${c.total} · ${c.p} مطابق · ${c.f} غير مطابق · ${c.n} لا ينطبق`}</span>
        <div className="prog"><i id="rProg" style={{ width: `${c.total ? c.answered / c.total * 100 : 0}%` }} /></div>
      </div></div>
      <div className="items">{a.items.map((src, i) => {
        const grp = src.g && src.g !== lastG ? <div className="grp" key={`g${i}`}>{src.g}</div> : null;
        lastG = src.g;
        const it = m[i] || ({} as RunItem), r = it.result || '';
        const lab = r || it.label ? h.resLabel(it, a) : '', labs = lab.split(h.LSEP);
        const sc = h.scaleOf(a, src);
        const cp = it.capaId ? h.find<Capa>('capa', it.capaId) : undefined;
        return [grp,
          <article className={`ai${r ? ` res-${h.resCls(r)}` : ''}`} id={`ai-${i}`} key={i}>
            <div className="ai-q"><span className="ai-n num">{i + 1}</span><div><div className="ai-t">{src.c ? <span className="crit-b">حرج</span> : null}{src.t}</div>{src.h ? <div className="ai-h">{src.h}</div> : null}</div></div>
            <Meas m={src.m} i={i} onEdit={() => later(a, i)} />
            <div className={`seg ans${sc.length > 3 ? ' many' : ''}${sc.length === 6 ? ' six' : sc.length === 7 ? ' seven' : ''}`} role="group" aria-label={`نتيجة البند ${i + 1}`}>
              {sc.map(([l, rr, cl, ic]) => {
                const on = !!lab && labs.includes(l);
                return (
                  <button type="button" className={on ? `${cl} on` : cl} data-act="ans" data-i={i} data-r={rr} data-l={l} aria-pressed={on} hidden={ansGated} key={l}
                    title={l === 'لا ينطبق' ? 'غير مطلوب أصلاً حسب تصنيف الفندق — لا يُحتسب' : l === 'غير متوفر' ? 'مطلوب حسب تصنيف الفندق لكنه غير متوفر — يُحتسب غير مطابق' : undefined}>
                    <Icon name={ic} />{l}
                  </button>
                );
              })}
            </div>
            <div className="ai-tools">
              <label className="dsel" title="القسم المسؤول"><Icon name="user" /><span>القسم المسؤول</span>
                <select id={`dp-${i}`} data-di={i} aria-label={`القسم المسؤول عن البند ${i + 1}`} defaultValue={it.dept || a.dept || h.DEPTS[1]} onChange={(e) => void h.setItemDept(i, e.target.value)}>
                  {deptOpts.map((d) => <option value={d} key={d}>{d}</option>)}
                </select></label>
              <label className="dsel" title="مدة الإغلاق"><Icon name="late" /><span>مدة الإغلاق</span>
                <select id={`du-${i}`} data-dui={i} aria-label={`مدة إغلاق البند ${i + 1}`} defaultValue={it.dueK || '7d'} onChange={(e) => void h.setItemDue(i, e.target.value)}>
                  {h.DUE_OPTS.filter((x) => x[0] !== 'date').map(([k, t]) => <option value={k} key={k}>{t}</option>)}
                </select></label>
              <button className="tbtn" data-act="ai-note" data-i={i} id={`nb-${i}`} hidden={gated('ai-note')}><Icon name="note" />ملاحظة</button>
              <label className="tbtn" id={`pl-${i}`} hidden={!can}><Icon name="camera" />صورة
                <input type="file" accept="image/*" capture="environment" data-pi={i} style={hiddenInput} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void h.uploadPhoto(i, f); }} /></label>
              <label className="tbtn" id={`vl-${i}`} hidden={!can}><Icon name="camera" />فيديو
                <input type="file" accept="video/*" data-vi={i} style={hiddenInput} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void h.uploadVideo(i, f); }} /></label>
              <label className="tbtn" id={`al-${i}`} hidden={!(r === 'غير مطابق' && cp && cp.status !== 'مغلقة' && h.canAfter(a))} title="بعد إصلاح الملاحظة: تُرفق بالإجراء التصحيحي ويُغلق"><Icon name="camera" />صورة بعد
                <input type="file" accept="image/*" capture="environment" multiple data-afi={i} style={hiddenInput} onChange={(e) => afterPhotos(i, e.target)} /></label>
              <label className="tbtn" id={`avl-${i}`} hidden={!(r === 'غير مطابق' && cp && h.canAfter(a))} title="فيديو بعد الإصلاح: يُرفق بالإجراء التصحيحي ويُغلق"><Icon name="camera" />فيديو بعد
                <input type="file" accept="video/*" data-afv={i} style={hiddenInput} onChange={(e) => afterVideo(i, e.target)} /></label>
              <span id={`cs-${i}`}>{it.capaId ? <a className="capa-chip" href="#capa"><Icon name="capa" /><span>{`إجراء تصحيحي رقم ${cp?.no ?? '…'}${cp?.status === 'مغلقة' ? ' · مغلق' : ''}`}</span></a> : null}</span>
            </div>
            {/* hidden, value and the note button's mark are set from the saved item in the layout effect above */}
            <textarea id={`nt-${i}`} data-ni={i} placeholder="اكتبي الملاحظة كما رأيتها…" defaultValue={it.note || ''} onChange={() => later(a, i)} />
            <div className="thumbs" id={`ph-${i}`}><Thumbs a={a} i={i} it={it} r={r} cp={cp} /></div>
          </article>];
      })}</div>
      <div className="runbar"><button className="btn" data-act="run-next" hidden={gated('run-next')}><Icon name="next" />البند التالي</button><button className="btn gold" data-act="run-finish" hidden={gated('run-finish')}><Icon name="check" />إنهاء الجولة</button></div>
    </>,
  );
}

/* «صورة بعد» during the round: attached to the item's corrective action, which closes (no review needed) */
async function afterPhotos(i: number, t: HTMLInputElement) {
  const h = hqi();
  const files = [...(t.files || [])]; t.value = '';
  const it = h.itemMap()[i] || ({} as RunItem);
  if (!files.length || !it.capaId) return;
  h.RUN.afterUp = { ...(h.RUN.afterUp || {}), [`i${i}`]: true }; h.scheduleUpdate();
  try { await h.capaAddPhotos(it.capaId, files, { close: true }); } finally { if (h.RUN.afterUp) delete h.RUN.afterUp[`i${i}`]; h.scheduleUpdate(); }
}
async function afterVideo(i: number, t: HTMLInputElement) {
  const h = hqi();
  const file = t.files?.[0]; t.value = '';
  const it = h.itemMap()[i] || ({} as RunItem);
  if (!file || !it.capaId) return;
  await h.capaAddVideo(it.capaId, file, { close: true, key: `i${i}` });
}

/* the reading an item asks for (legacy measHtml) */
function Meas({ m, i, onEdit }: { m?: string; i: number; onEdit: () => void }) {
  const p = { id: `mv-${i}`, 'data-mi': i, onChange: onEdit };
  if (m === 'time') return <div className="meas"><input type="time" {...p} aria-label="الوقت الفعلي" /><span>الوقت الفعلي</span></div>;
  if (m === 'temp') return <div className="meas"><input type="number" step="0.1" inputMode="decimal" {...p} aria-label="درجة الحرارة" /><span>°م</span></div>;
  if (m === 'qty') return <div className="meas"><input type="text" inputMode="numeric" {...p} placeholder="120 / 118" aria-label="عدد الوجبات / عدد النزلاء" /><span>الوجبات / النزلاء</span></div>;
  if (m === 'rating') return <div className="meas"><select {...p} aria-label="تقييم الشركة"><option value="">التقييم</option>{[5, 4, 3, 2, 1].map((n) => <option value={`${n} من 5`} key={n}>{`${n} من 5`}</option>)}</select></div>;
  return null;
}

/* an item's photos and videos, uploads in progress, and its «بعد» media */
function Thumbs({ a, i, it, r, cp }: { a: RunAudit; i: number; it: RunItem; r: string; cp?: Capa }) {
  const h = hqi();
  const RUN = h.RUN, can = h.runCan(a);
  const rm = (data: Record<string, string>, t: string) => (can
    ? <button type="button" className="thx" data-act="ai-ph-del" data-i={i} {...Object.fromEntries(Object.entries(data).map(([k, v]) => [`data-${k}`, v]))} aria-label={`حذف ${t}`} hidden={gated('ai-ph-del')}>×</button> : null);
  const fail = r === 'غير مطابق' && cp;
  const cpx = cp as (Capa & { afterVideos?: { poster: string }[] }) | undefined;
  return (
    <>
      {(it.photos || []).map((id) => (
        <span className="thw" key={id}><button className="thumb" data-act="ph-view" data-pid={id} aria-label="عرض الصورة" hidden={gated('ph-view')}><img src={h.photoSrc(id)} alt={`صورة البند ${i + 1}`} loading="lazy" /></button>{rm({ pid: id }, 'الصورة')}</span>
      ))}
      {(it.videos || []).map((v, k) => (
        <span className="thw" key={`v${k}`}><button className="thumb wk-vid" data-act="vid-play" data-col="auditItems" data-id={it.id || `${a.id}_${i}`} data-i={k} aria-label="تشغيل الفيديو" hidden={gated('vid-play')}><img src={h.photoSrc(v.poster)} alt="" loading="lazy" /><i>▶</i></button>{rm({ v: String(k) }, 'الفيديو')}</span>
      ))}
      {RUN.vprog?.[i] != null ? waitThumb(<>فيديو<br />{RUN.vprog[i]}</>, true) : null}
      {RUN.uploading[i] ? waitThumb('جارٍ الرفع…') : null}
      {fail ? (cp.afterPhotos || []).map((id) => (
        <span className="wr-af thw" key={`a${id}`}><button className="thumb" data-act="ph-view" data-pid={id} aria-label="عرض صورة بعد" hidden={gated('ph-view')}><img src={h.photoSrc(id)} alt="" loading="lazy" /></button><i>بعد</i>
          {can ? <button type="button" className="thx" data-act="ai-af-del" data-id={cp.id} data-pid={id} aria-label="حذف صورة بعد" hidden={gated('ai-af-del')}>×</button> : null}</span>
      )) : null}
      {fail ? (cpx!.afterVideos || []).map((v, k) => (
        <span className="wr-af thw" key={`av${k}`}><button className="thumb wk-vid" data-act="vid-play" data-col="capa" data-f="afterVideos" data-id={cp.id} data-i={k} aria-label="تشغيل فيديو بعد" hidden={gated('vid-play')}><img src={h.photoSrc(v.poster)} alt="" loading="lazy" /><i>▶</i></button><i>بعد</i></span>
      )) : null}
      {RUN.afterUp?.[`i${i}`] ? waitThumb('جارٍ رفع صورة بعد…') : null}
      {RUN.avprog?.[`i${i}`] != null ? waitThumb(<>فيديو بعد<br />{RUN.avprog[`i${i}`]}</>, true) : null}
    </>
  );
}

/* ---------- the finished round's report ---------- */

/** drawn once and left alone (its report text can be edited before copying), and drawn again when legacy asks
 *  for it by clearing `RUN.sumBuilt` (a «بعد» photo or video added, the report marked as seen) */
function SummaryPage() {
  const h = hqi();
  const RUN = h.RUN;
  const n = useRef(0);
  const a = h.curAudit();
  const ready = !!a && RUN.loaded;
  if (!ready) RUN.sumBuilt = false;
  else if (!RUN.sumBuilt) { n.current++; RUN.sumBuilt = true; }
  return (
    <>
      <div id="runWrap">{ready ? <Summary key={n.current} /> : gloss(<div className="card empty">جارٍ تحميل الجولة…</div>)}</div>
      <div id="body" />
    </>
  );
}

const Summary = memo(function Summary() {
  const h = hqi();
  const RUN = h.RUN;
  const a = h.curAudit()!;
  const items = h.RUN.items, c = h.calc(a, items), fails = items.filter((i) => i.result === 'غير مطابق').sort((x, y) => x.idx - y.idx);
  // the quality manager opening a finished round's report = seen (it leaves «تقارير جولات جديدة»; nothing to approve)
  useLayoutEffect(() => {
    if (h.toReview().includes(a)) h.patch('audits', a.id, { reviewedAt: new Date().toISOString(), reviewedBy: h.ME.id || '', reviewedByName: h.ME.name || '' }).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const btn = (act: string, cls: string, ic: string, t: string) => <button className={cls} data-act={act} hidden={gated(act)}><Icon name={ic} />{t}</button>;
  const grade = c.cf ? 'bad' : h.gradeCls(c.pct);
  return gloss(
    <>
      <div className="top">{btn('run-back', 'btn', 'back', 'كل الجولات')}
        <div className="acts">
          {btn('aud-send', 'btn pri', 'mail', 'إرسال للقسم المعني')}{btn('aud-preview', 'btn pri', 'report', 'معاينة التقرير')}{btn('aud-pdf', 'btn', 'download', 'تقرير PDF')}
          {btn('aud-pdf-en', 'btn', 'globe', 'PDF بالإنجليزي')}{btn('aud-doc', 'btn', 'edit', 'تقرير Word')}{btn('aud-print', 'btn', 'report', 'طباعة')}{btn('run-edit', 'btn', 'edit', 'تعديل الإجابات')}
          {btn('audit-del', 'btn danger', 'trash', RUN.delArm ? 'تأكيد حذف الجولة' : 'حذف')}
        </div></div>
      {a.by && a.byName ? <p className="note" style={{ margin: '0 0 10px' }}>نفّذ الجولة: <b>{a.byName}</b>{a.reviewedAt ? ` · اطّلع عليه ${a.reviewedByName || 'فريق الجودة'} ${h.fDateY(a.reviewedAt.slice(0, 10))}` : null}</p> : null}
      <div className="grid2"><section className="card"><h2><Icon name="rounds" />{`${a.title} · ${h.hName(a.hotel)}${a.room ? ` · غرفة ${a.room}` : ''}`}<span className="meta">{h.fDateY(a.date || '')}</span></h2>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}><span className={`pct num ${grade}`} style={{ fontSize: 44 }}>{h.fPct(c.pct)}</span><span className={`pill ${grade}`}>{c.cf ? `راسبة: ${c.cf} بند حرج غير مطابق` : h.gradeLbl(c.pct)}</span></div>
        <p className="note" style={{ margin: '4px 0 0' }}>نسبة المطابقة = البنود المطابقة ÷ (المطابقة + غير المطابقة). بنود «لا ينطبق» لا تدخل في الحساب.</p>
        <div className="sumgrid"><div><b className="num" style={{ color: 'var(--ok)' }}>{c.p}</b>مطابق</div><div><b className="num" style={{ color: 'var(--bad)' }}>{c.f}</b>غير مطابق</div><div><b className="num" style={{ color: 'var(--muted)' }}>{c.n}</b>لا ينطبق</div></div>
        {c.answered < c.total ? <p className="note">{`${c.total - c.answered} بند بلا إجابة.`}</p> : null}
        <h2 style={{ marginTop: 8 }}><Icon name="alert" />البنود غير المطابقة</h2>
        {fails.length ? <div className="items">{fails.map((it) => {
          const cp = it.capaId ? h.find<Capa>('capa', it.capaId) : undefined;
          return (
            <div className="ai res-f" key={it.idx}>
              <div className="ai-q"><span className="ai-n num">{it.idx + 1}</span><div><div className="ai-t">{it.item}</div>
                {it.label && it.label !== 'غير مطابق' ? <div className="ai-h"><b style={{ color: 'var(--bad)' }}>{it.label}</b></div> : null}
                {it.value ? <div className="ai-h">{`القراءة: ${it.value}`}</div> : null}
                {it.note ? <div style={{ marginTop: 4 }}>{it.note}</div> : null}</div></div>
              {(it.photos || []).length || (it.videos || []).length ? <div className="thumbs">
                {(it.photos || []).map((id) => <button className="thumb" data-act="ph-view" data-pid={id} aria-label="عرض الصورة" hidden={gated('ph-view')} key={id}><img src={h.photoSrc(id)} alt="" loading="lazy" /></button>)}
                {(it.videos || []).map((v, k) => <button className="thumb wk-vid" data-act="vid-play" data-col="auditItems" data-id={it.id} data-i={k} aria-label="تشغيل الفيديو" hidden={gated('vid-play')} key={`v${k}`}><img src={h.photoSrc(v.poster)} alt="" loading="lazy" /><i>▶</i></button>)}
              </div> : null}
              {cp ? <div><a className="capa-chip" href="#capa"><Icon name="capa" /><span>{`إجراء تصحيحي رقم ${cp.no} · ${cp.owner} · حتى ${h.fDate(cp.due)}`}</span></a></div> : null}
              {cp ? <AfterBox a={a} cp={cp} /> : null}
            </div>
          );
        })}</div> : <p className="note">لا توجد بنود غير مطابقة في هذه الجولة.</p>}
      </section>
      <section className="card"><h2><Icon name="mail" />تقرير الجولة</h2><textarea className="mail" id="m_mail" aria-label="نص تقرير الجولة" defaultValue={h.reportText(a, items)} />
        <div className="mfoot">{btn('copy-mail', 'btn pri', 'copy', 'نسخ التقرير')}</div>
      </section></div>
    </>,
  );
});

/* «صور بعد» from the round report (legacy afterBox) */
function AfterBox({ a, cp }: { a: RunAudit; cp: Capa }) {
  const h = hqi();
  const RUN = h.RUN;
  const ph = cp.afterPhotos || [], av = (cp as Capa & { afterVideos?: { poster: string }[] }).afterVideos || [], up = RUN.afterUp?.[cp.id];
  if (!ph.length && !av.length && !h.canAfter(a)) return null;
  const onPhotos = async (inp: HTMLInputElement) => {
    const files = [...(inp.files || [])], id = cp.id; inp.value = ''; if (!files.length) return;
    RUN.afterUp = { ...(RUN.afterUp || {}), [id]: true }; RUN.sumBuilt = false; h.scheduleUpdate();
    try { await h.capaAddPhotos(id, files, { close: true }); } finally { if (RUN.afterUp) delete RUN.afterUp[id]; RUN.sumBuilt = false; h.scheduleUpdate(); }
  };
  const onVideo = async (inp: HTMLInputElement) => { const f = inp.files?.[0]; inp.value = ''; if (f) await h.capaAddVideo(cp.id, f, { close: true }); };
  const has = ph.length || av.length;
  return gloss(
    <div className="afterbox">
      <div className="lbl" style={{ margin: '8px 0 4px', color: has ? 'var(--ok)' : 'var(--warn)' }}><Icon name="camera" />
        {has ? <>{'بعد الإصلاح · '}<span className="num">{ph.length}</span>{av.length ? ' صور · ' : ' صور'}{av.length ? <><span className="num">{av.length}</span>{' فيديو'}</> : null}</> : 'بانتظار صور أو فيديو بعد الإصلاح'}</div>
      <div className="thumbs">
        {ph.map((id) => <button className="thumb" data-act="ph-view" data-pid={id} aria-label="عرض صورة بعد" hidden={gated('ph-view')} key={id}><img src={h.photoSrc(id)} alt="" loading="lazy" /></button>)}
        {av.map((v, k) => <button className="thumb wk-vid" data-act="vid-play" data-col="capa" data-f="afterVideos" data-id={cp.id} data-i={k} aria-label="تشغيل فيديو بعد" hidden={gated('vid-play')} key={`v${k}`}><img src={h.photoSrc(v.poster)} alt="" loading="lazy" /><i>▶</i></button>)}
        {up ? waitThumb('جارٍ الرفع…') : null}
        {RUN.avprog?.[cp.id] != null ? waitThumb(<>فيديو<br />{RUN.avprog[cp.id]}</>, true) : null}
      </div>
      {h.canAfter(a) && cp.status !== 'مغلقة' ? <label className="tbtn" style={{ marginTop: 8, display: 'inline-flex' }}><Icon name="camera" />إضافة صور بعد<input type="file" accept="image/*" multiple data-afp={cp.id} style={hiddenInput} onChange={(e) => void onPhotos(e.target)} /></label> : null}
      {h.canAfter(a) ? <label className="tbtn" style={{ marginTop: 8, display: 'inline-flex' }}><Icon name="camera" />إضافة فيديو بعد<input type="file" accept="video/*" data-afvp={cp.id} style={hiddenInput} onChange={(e) => void onVideo(e.target)} /></label> : null}
    </div>,
  );
}
