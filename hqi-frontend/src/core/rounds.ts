/* eslint-disable @typescript-eslint/no-explicit-any */
/*
 * Field rounds and walks: running a round, its items and answers, photos and videos, the round reports, SOP follow-up, sending findings to departments and their reply page.
 *
 * Moved from the legacy app.legacy.js (tools/carve.cjs) and still loosely typed (tsconfig.core.json): parameters
 * are `any`, and `as any` marks the places that need a real type.
 */

import { rcaProb } from './rca';
import { npsOf } from './guestVoice';
import { KPIS, capaCloseDay, evalKpi, inM, shiftMonth } from './kpi';
import { addDays } from './tasks';
import { DEPTS } from './training';
import { LIBS, cwRoomN, doPrint, fitPapers, htmlToDocx, loadLib, nodesToPdf, papersToDocHtml, withBusy } from './reports';
import { SIGN, auditFileName, blobB64, defScale, pfAvg, pfEach, walkPdf, walkVidLinks } from './guests';
import { find } from './events';
import { cDept, closeModal, opt, otpCfgFrom, toast, worker } from './messaging';
import { can, formRestricted, isQualityLead, logAct, permsOf, roleDefs, roundFollowUps, toReview } from './accounts';
import { SVC_URL } from '../data/backend';
import { RAW, S } from '../data/collections';
import { state as ST } from '../data/session';
import { NO_TXT, aiErrMsg, aiGenerate } from './aiFiles';
import { AR_RE, I18N, dayDiff, fDate, fDateY, logoImg, newId, repLogo } from './base';
import { PLATFORMS, cState, dueCalc, dueTxt, hName, hotels, isNeg } from './domain';
import { $, GQ, esc, icon, parseD, today, ymd } from './format';
import { avLinkFor, fullRender, updateView } from './nav';
import { W, WALK_AREAS, WALK_TYPES, countBy, fState, lockupSrc, walkItems, walkLoc, walkOf } from './reviews';
import { PHOTOS, PIXEL, cfgOk, del, patch, phData, photoUrl, save, saveFile, scheduleUpdate, usageBump } from './session';
import { G } from './state';

// Answer choices per form, matching the original inspection forms. [label shown, stored result, css, icon]
// The stored result stays مطابق / غير مطابق / لا ينطبق so scores, CAPA and reports keep working; the exact choice is kept in `label`.
export const SCALES: Record<string, any> = {
  pf:[['مطابق','مطابق','p','check'], ['غير مطابق','غير مطابق','f','x'], ['لا ينطبق','لا ينطبق','n','minus']],
  yn:[['نعم','مطابق','p','check'], ['لا','غير مطابق','f','x'], ['غير متوفر','غير مطابق','f','minus'], ['لا ينطبق','لا ينطبق','n','minus']],
  sop:[['مطبق','مطابق','p','check'], ['غير مطبق','غير مطابق','f','x'], ['لا ينطبق','لا ينطبق','n','minus']],
  cd:[['نظيف','مطابق','p','check'], ['غير نظيف','غير مطابق','f','x'], ['غير متوفر','غير مطابق','f','minus'], ['لا ينطبق','لا ينطبق','n','minus']],
  work:[['يعمل','مطابق','p','check'], ['لا يعمل','غير مطابق','f','x'], ['غير متوفر','غير مطابق','f','minus'], ['لا ينطبق','لا ينطبق','n','minus']],
  // every choice on every item of a clean / not clean form, several together: one per group — cleanliness (c), working (w), availability (v); «غير متوفر» and «لا ينطبق» stand alone
  all:[['نظيف','مطابق','p','check','c'], ['غير نظيف','غير مطابق','f','x','c'], ['يعمل','مطابق','p','check','w'], ['لا يعمل','غير مطابق','f','x','w'], ['متوفر','مطابق','p','check','v'], ['غير متوفر','غير مطابق','f','minus'], ['لا ينطبق','لا ينطبق','n','minus']],
  cw:[['نظيف','مطابق','p','check','c'], ['غير نظيف','غير مطابق','f','x','c'], ['يعمل','مطابق','p','check','w'], ['لا يعمل','غير مطابق','f','x','w'], ['غير متوفر','غير مطابق','f','minus'], ['لا ينطبق','لا ينطبق','n','minus']],
  avail:[['متوفر','مطابق','p','check'], ['غير متوفر','غير مطابق','f','x'], ['لا ينطبق','لا ينطبق','n','minus']],
  cond:[['جيد','مطابق','p','check'], ['غير نظيف','غير مطابق','f','x'], ['مكسور','غير مطابق','f','x'], ['ناقص','غير مطابق','f','x'], ['يلزم دهان','غير مطابق','f','x'],
    ['يلزم تغيير','غير مطابق','f','x'], ['يلزم إصلاح','غير مطابق','f','x'], ['غير متوفر','غير مطابق','f','minus'], ['لا ينطبق','لا ينطبق','n','minus']]
};
// a clean / not clean form offers every choice on every item; an item can set its own scale with `sc`
export function scaleOf(a?: any, it?: any){
  if (it?.sc && SCALES[it.sc]) return SCALES[it.sc];
  if (a?.scale === 'cd') return SCALES.all;
  return SCALES[a?.scale] || (a?.kind === 'sop' ? SCALES.sop : SCALES.pf);
}
// labels saved before the rewording read as their new wording
export const LBL_OLD: Record<string, any> = { 'لا يوجد – نقص':'غير متوفر', 'لا يوجد':'لا ينطبق', 'متسخ':'غير نظيف', 'نظيف ويعمل':'نظيف · يعمل' };
export const LSEP = ' · ';
// a two-answer choice: toggles the clicked answer within its group and gives the result of the pair
export function pairAnswer(sc?: any, cur?: any, l?: any){
  const g = (sc.find((x?: any) => x[0] === l) || ([] as any[]))[4]; let set = cur ? cur.split(LSEP) : [];
  if (!g) set = set.length === 1 && set[0] === l ? [] : [l];
  else { const had = set.includes(l); set = set.filter((x?: any) => { const xg = (sc.find((y?: any) => y[0] === x) || ([] as any[]))[4]; return xg && xg !== g; }); if (!had) set.push(l);
    set.sort((x?: any, y?: any) => sc.findIndex((z?: any) => z[0] === x) - sc.findIndex((z?: any) => z[0] === y)); }
  const rs = set.map((x?: any) => (sc.find((y?: any) => y[0] === x) || ([] as any[]))[1]);
  // any bad answer fails the item; good answers alone pass it
  const r = !set.length ? '' : rs.includes('غير مطابق') ? 'غير مطابق' : rs[0];
  return { r, l:set.join(LSEP) };
}
export const resLabel = (it?: any, a?: any) => { const l = it?.label || (scaleOf(a, a?.items?.[it?.idx]).find((x?: any) => x[1] === it?.result) || ([] as any[]))[0] || it?.result || ''; return LBL_OLD[l] || l; };
export const resCls = (r?: any) => (({ 'مطابق':'p', 'غير مطابق':'f', 'لا ينطبق':'n' } as any))[r] || '';
export const gradeCls = (p?: any) => p == null ? 'neu' : p >= 90 ? 'ok' : p >= 75 ? 'warn' : 'bad';
export const gradeLbl = (p?: any) => p == null ? 'لا توجد بنود مقيّمة' : p >= 90 ? 'ممتاز' : p >= 75 ? 'مقبول' : 'يحتاج تحسين';
export const fPct = (p?: any) => p == null ? '—' : (Math.round(p*10)/10) + '%';
export const KIND_LBL: Record<string, any> = { dept:'قوائم الأقسام', sop:'تدقيق الإجراءات التشغيلية (SOP)‏', room:'فحص الغرف', special:'قوائم خاصة' };
// who works a round: the rounds permission, or for a SOP audit the SOP one (the training manager runs SOP audits like the quality manager)
export const runCan = (a?: any) => can('rounds') || (a?.kind === 'sop' && can('sop'));
export const freshRun = () => ({ id:null, unsub:null, items:[], loaded:false, open:{}, dirty:{}, uploading:{}, view:'run', built:false, sumBuilt:false, delArm:false });
export const curAudit = () => S.audits.find((x?: any) => x.id === G.RUN.id);
export const runItems = () => G.RUN.items;
export function itemMap(){ const m: Record<string, any> = {}; runItems().forEach((i?: any) => m[i.idx] = i); return m; }
export function calc(a?: any, items?: any){
  let p = 0, f = 0, n = 0, cf = 0;
  items.forEach((i?: any) => { if (i.result === 'مطابق') p++; else if (i.result === 'غير مطابق'){ f++; if (a.items?.[i.idx]?.c) cf++; } else if (i.result === 'لا ينطبق') n++; });
  return { p, f, n, cf, total:(a.items||[]).length, answered:p+f+n, pct:(p+f) ? Math.round(p/(p+f)*1000)/10 : null };
}
export function nextCapaNo(){ const n = Math.max(G.capaFloor, ...S.capa.map((x?: any) => Number(x.no)||0)) + 1; G.capaFloor = n; return n; }
export function attachAudit(id?: any){
  if (G.RUN.unsub) G.RUN.unsub();
  G.RUN = freshRun(); G.RUN.id = id;
  const a = curAudit(); G.RUN.view = a && a.status === 'مكتملة' ? 'summary' : 'run';
  try { localStorage.setItem('qa-open-audit', id); } catch {}
  if (ST.DB){
    let q = ST.DB.collection('auditItems').where('auditId','==',id); if (ST.MYHOTELS.length) q = q.where('hotel','in',ST.MYHOTELS.slice(0,30));
    G.RUN.unsub = q.onSnapshot((s?: any) => {
      G.RUN.items = s.docs.map((d?: any) => ({ id:d.id, ...d.data() })); G.RUN.loaded = true; scheduleUpdate();
    }, () => { G.RUN.loaded = true; scheduleUpdate(); });
  } else G.RUN.loaded = true;
}
export function openAudit(id?: any){ attachAudit(id); if (ST.cur !== 'rounds') location.hash = 'rounds'; else { fullRender(); scrollTo(0,0); } }
export function leaveAudit(){ if (G.RUN.unsub) G.RUN.unsub(); G.RUN = freshRun(); try { localStorage.removeItem('qa-open-audit'); } catch {} fullRender(); scrollTo(0,0); }
// [react] reopen the round left open on this device (shared with the React page)
export function roundsResume(){
  if (!G.RUN.id && ST.loaded){
    let sid = null; try { sid = localStorage.getItem('qa-open-audit'); } catch {}
    const a = sid && S.audits.find((x?: any) => x.id === sid);
    if (a && a.status !== 'مكتملة') attachAudit(sid);
  }
}
export function paintFollowUps(){
  const el = $('#folQ'); if (!el) return;
  const rows = isQualityLead() ? roundFollowUps() : []; el.hidden = !rows.length; if (!rows.length){ el.innerHTML = ''; return; }
  const by: Record<string, any> = {}; rows.forEach((r?: any) => (by[r.by] = by[r.by] || ([] as any[])).push(r));
  const people = Object.entries(by).sort((x?: any, y?: any) => y[1].filter((r?: any) => r.st.k === 'overdue').length - x[1].filter((r?: any) => r.st.k === 'overdue').length || y[1].length - x[1].length);
  el.innerHTML = `<h2>${icon('capa')}متابعة ملاحظات الجولات<span class="meta num">${rows.length} مفتوحة</span></h2>
    <p class="note" style="margin-top:0">الملاحظات التي لم تُقفل بعد، حسب الموظف الذي قام بالفحص.</p>` + people.map(([name, list]: any) => {
      const late = list.filter((r?: any) => r.st.k === 'overdue').length, wait = list.filter((r?: any) => r.noAfter).length;
      return `<details class="fol"><summary><b>${esc(name)}</b><span class="pill neu num">${list.length} مفتوحة</span>${late ? `<span class="pill bad num">${late} متأخرة</span>` : ''}${wait ? `<span class="pill warn">${icon('camera')}<span class="num">${wait}</span> بلا صور بعد</span>` : ''}</summary>
        ${list.sort((x?: any, y?: any) => (x.c.due || '').localeCompare(y.c.due || '')).map(({ c, st }: any) => `<button class="arow" data-act="edit-a" data-id="${c.id}"><span><b>رقم ${c.no} · ${esc(hName(c.hotel))}</b></span><span class="pill ${st.cls}">${esc(st.label)}</span><small>${esc(c.observation)} · ${esc(c.owner || '')}</small></button>`).join('')}</details>`; }).join('');
}
export function paintReviewQueue(){
  paintFollowUps();
  const el = $('#revQ'); if (!el) return;
  const q = toReview(); el.hidden = !q.length; if (!q.length){ el.innerHTML = ''; return; }
  el.innerHTML = `<h2>${icon('rounds')}تقارير جولات جديدة<span class="meta num">${q.length}</span></h2>` + q.slice(0, 8).map((a?: any) =>
    `<button class="arow" data-act="open-audit" data-id="${a.id}"><span><b>${esc(hName(a.hotel))} · ${esc(a.title)}${a.room ? ` · غرفة <span class="num">${esc(a.room)}</span>` : ''}</b>${a.pfRoom ? ` <span class="chip">${esc(a.pfRoom)}${a.bookingNo ? ` · <span class="num" dir="ltr">${esc(a.bookingNo)}</span>` : ''}</span>` : ''}</span><span class="pct num ${gradeCls(a.pct)}">${fPct(a.pct)}</span>
      <small>${esc(a.byName || '')} · ${esc(fDateY(a.date))}${a.fail ? ` · <span class="num">${a.fail}</span> غير مطابق` : ''}</small></button>`).join('') +
    (q.length > 8 ? `<p class="note" style="margin:8px 0 0">و${q.length - 8} تقارير أخرى في <a href="#rounds">الجولات الميدانية</a>.</p>` : '');
}
export async function auDeleteMany(){
  const list = G.AU_SHOWN.slice(); if (!list.length) return;
  const ids = new Set(list.map((a?: any) => a.id)), cps = S.capa.filter((c?: any) => ids.has(c.auditId));
  const typed = prompt(`سيُحذف ${list.length} ${list.length === 1 ? 'جولة' : 'جولات'} ميدانية مع إجاباتها${cps.length ? ` و${cps.length} إجراء تصحيحي نتج عنها` : ''} نهائياً.\nللتأكيد اكتبي: حذف`);
  if ((typed || '').trim() !== 'حذف'){ if (typed != null) toast('لم يُحذف شيء'); return; }
  try {
    const refs: any[] = [];
    for (const a of list){ let q = ST.DB.collection('auditItems').where('auditId', '==', a.id); if (ST.MYHOTELS.length) q = q.where('hotel', 'in', ST.MYHOTELS.slice(0, 30));
      (await q.get()).docs.forEach((d?: any) => refs.push(d.ref)); refs.push(ST.DB.collection('audits').doc(a.id)); }
    cps.forEach((c?: any) => refs.push(ST.DB.collection('capa').doc(c.id)));
    for (let i = 0; i < refs.length; i += 400){ const b = ST.DB.batch(); refs.slice(i, i + 400).forEach((r?: any) => b.delete(r)); await b.commit(); }
    logAct('delete', 'audits', 'delete', { n:list.length, capa:cps.length }); toast(`حُذفت ${list.length} جولة${cps.length ? ` و${cps.length} إجراء` : ''}`);
  } catch (e){ toast('تعذّر الحذف' + (e?.code ? ' (' + e.code + ')' : '')); }
}
export function startAudit(){
  const cl = find('checklists', G.PICK.cl); if (!cl) return;
  // the room is typed with its tower letter (A-1616), in capitals
  const room = (G.PICK.room||'').trim().toUpperCase();
  if ((cl.kind === 'room' || cl.needRoom) && !room){ toast('اكتبي رقم الغرفة أولاً'); $('#pickRoom')?.focus(); return; }
  const role = cl.kind === 'sop' ? G.PICK.role : '';
  const items = (cl.items||[]).filter((i?: any) => (i.t||'').trim() && (!role || i.g === role)).map((i?: any) => ({ t:i.t.trim(), g:i.g||'', m:i.m||'', h:i.h||'', ...(i.c ? { c:true } : {}) }));
  const id = newId('au');
  save('audits', id, { by:ST.ME.id || '', byName:ST.ME.name || '', date:today(), hotel:G.PICK.hotel, dept:cl.dept||cl.title, title:cl.title + (role ? ' · ' + role : ''), role, checklistId:cl.id, kind:cl.kind||'dept', scale:cl.scale||'', room, qcType: cl.kind === 'room' ? (G.PICK.qc || '') : '', complaintRef: cl.kind === 'room' ? (G.PICK.cmp || '').trim() : '', bookingNo: cl.kind === 'room' ? (G.PICK.bk || '').trim().slice(0, 30) : '', pfRoom: cl.kind === 'room' ? (G.PICK.pf || '') : '', owner:cl.owner||'',
    items, status:'جارية', pct:null, pass:0, fail:0, na:0, total:items.length, startedAt:new Date().toISOString() });
  G.PICK.room = ''; G.PICK.cmp = ''; G.PICK.bk = '';
  openAudit(id);
}
export function itemBody(a?: any, i?: any, it?: any, over?: any){
  const src = a.items[i];
  return { auditId:a.id, hotel:a.hotel, idx:i, item:src.t, group:src.g||'', result:it.result||'', note:($('#nt-'+i)?.value ?? it.note ?? '').trim(),
    value:($('#mv-'+i)?.value ?? it.value ?? '').trim(), dept:($('#dp-'+i)?.value ?? it.dept ?? a.dept ?? ''), dueK:($('#du-'+i)?.value ?? it.dueK ?? '7d'), photos:it.photos||[], videos:it.videos||[], capaId:it.capaId||'', label:it.label||'', updatedAt:new Date().toISOString(), ...over };
}
export function obsText(a?: any, src?: any, body?: any){
  const lb = body.label && !['غير مطابق','لا','غير مطبق'].includes(body.label) ? ` (${body.label})` : '';
  return `${a.room ? `غرفة ${a.room}: ` : ''}${src.t}${lb}${body.value ? ` (القراءة: ${body.value})` : ''}${body.note ? ` — ${body.note}` : ''}`;
}
export const deptOwner = (d?: any, a?: any) => (!d || d === a.dept) ? (a.owner || (d ? 'مدير ' + d : '')) : 'مدير ' + d;
export async function setItemDue(i?: any, k?: any){
  const a = curAudit(); if (!a || !runCan(a)) return;
  const it = itemMap()[i] || ({} as any);
  await save('auditItems', `${a.id}_${i}`, itemBody(a, i, it, { dueK:k }));
  if (it.capaId){ const cp = find('capa', it.capaId), dd = dueCalc(k, cp?.createdAt ? new Date(cp.createdAt) : new Date()); if (cp && cp.status !== 'مغلقة' && dd){ await patch('capa', it.capaId, dd); toast(`موعد الإجراء رقم ${cp.no}: ${dueTxt(dd)}`); } }
}
export async function setItemDept(i?: any, d?: any){
  const a = curAudit(); if (!a || !runCan(a)) return;
  const it = itemMap()[i] || ({} as any);
  await save('auditItems', `${a.id}_${i}`, itemBody(a, i, it, { dept:d }));
  if (it.capaId){ const cp = find('capa', it.capaId); if (cp && cp.status !== 'مغلقة'){ await patch('capa', it.capaId, { dept:d, owner:deptOwner(d, a) }); toast(`حُوِّل الإجراء رقم ${cp.no} إلى ${d}`); } }
}
export function answer(i?: any, r?: any, l?: any){
  const a = curAudit(); if (!a) return;
  const it = itemMap()[i] || ({} as any), src = a.items[i], key = `${a.id}_${i}`;
  const sc = scaleOf(a, src); l = l || (sc.find((x?: any) => x[1] === r) || [r])[0];
  let body;
  if (sc.some((x?: any) => x[4])){ const cur = it.result || it.label ? resLabel(it, a) : ''; ({ r, l } = pairAnswer(sc, cur, l)); body = itemBody(a, i, it, { result:r, label:l }); }
  else { if (it.result && resLabel(it, a) === l){ r = ''; l = ''; } body = itemBody(a, i, it, { result:r, label:r ? l : '' }); }
  if (r === 'غير مطابق' && it.capaId && it.result === 'غير مطابق'){ const cp = find('capa', it.capaId); if (cp && cp.auto && cp.status !== 'مغلقة') patch('capa', cp.id, { observation: obsText(a, src, body) }).catch(() => {}); }
  if (r === 'غير مطابق' && !body.capaId){
    const cid = newId('a'), no = nextCapaNo(); body.capaId = cid;
    save('capa', cid, { no, hotel:a.hotel, dept:body.dept || a.dept, observation:obsText(a, src, body), source:'جولة', owner:deptOwner(body.dept, a), ...dueCalc(body.dueK || '7d'), createdAt:new Date().toISOString(),
      status:'مفتوحة', closedAt:'', auto:true, auditId:a.id, auditItem:key, inspector:a.by || ST.ME.id || '', inspectorName:a.byName || ST.ME.name || '' }).catch(() => {});
    G.RUN.open[i] = true;
    toast(`أُنشئ الإجراء التصحيحي رقم ${no}`);
  } else if (r !== 'غير مطابق' && body.capaId){
    const cp = find('capa', body.capaId);
    if (!cp) body.capaId = '';
    else if (cp.auto && cp.status !== 'مغلقة'){ del('capa', body.capaId); body.capaId = ''; toast(`أُلغي الإجراء التصحيحي رقم ${cp.no}`); }
  }
  G.RUN.dirty[i] = false;
  save('auditItems', key, body).then(queueSummary).catch(() => {});
  if (r && r !== 'غير مطابق' && !sc.some((x?: any) => x[4])){
    const mm = itemMap(); mm[i] = body;
    const nx = a.items.findIndex((_?: any, k?: any) => k > i && !mm[k]?.result);
    if (nx >= 0) setTimeout(() => $('#ai-'+nx)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block:'start' }), 180);
  }
}
export async function saveFields(i?: any){
  const a = curAudit(); if (!a) return;
  const it = itemMap()[i] || ({} as any), body = itemBody(a, i, it, {});
  if (body.note === (it.note||'') && body.value === (it.value||'')){ G.RUN.dirty[i] = false; return; }
  try { await save('auditItems', `${a.id}_${i}`, body); } catch { return; }
  G.RUN.dirty[i] = false;
  const cp = body.capaId ? find('capa', body.capaId) : null;
  if (cp && cp.auto && cp.status !== 'مغلقة') patch('capa', cp.id, { observation: obsText(a, a.items[i], body) }).catch(() => {});
}
// «صور بعد» from the round report: the person who did the round (reception, housekeeping…) or anyone who manages corrective actions.
export const canAfter = (a?: any) => !!ST.ME.id && (a.by === ST.ME.id || can('capa'));
export function queueSummary(){
  clearTimeout(G.sumTimer);
  G.sumTimer = setTimeout(() => {
    const a = curAudit(); if (!a) return;
    const c = calc(a, runItems());
    if (a.pct === c.pct && a.pass === c.p && a.fail === c.f && a.na === c.n) return;
    patch('audits', a.id, { pct:c.pct, pass:c.p, fail:c.f, na:c.n, total:c.total, updatedAt:new Date().toISOString() }).catch(() => {});
  }, 900);
}
export async function finishAudit(){
  const a = curAudit(); if (!a) return;
  const c = calc(a, runItems());
  closeModal();
  await patch('audits', a.id, { status:'مكتملة', finishedAt:new Date().toISOString(), pct:c.pct, pass:c.p, fail:c.f, na:c.n, total:c.total, critFail:c.cf || 0 });
  try { localStorage.removeItem('qa-open-audit'); } catch {}
  G.RUN.view = 'summary'; fullRender(); scrollTo(0,0);
  toast('اكتملت الجولة');
}
export function reportText(a?: any, items?: any){
  const c = calc(a, items), fails = items.filter((i?: any) => i.result === 'غير مطابق').sort((x?: any,y?: any) => x.idx - y.idx);
  return `تقرير جولة ميدانية – ${hName(a.hotel)}
القائمة: ${a.title}${a.room ? ` – غرفة ${a.room}` : ''}
التاريخ: ${fDateY(a.date)}
نسبة المطابقة: ${fPct(c.pct)} (${c.p} مطابق، ${c.f} غير مطابق، ${c.n} لا ينطبق، من أصل ${c.total} بنداً)

البنود غير المطابقة:
${fails.length ? fails.map((it?: any, k?: any) => { const cp = it.capaId ? find('capa', it.capaId) : null;
  return `${k+1}. ${it.item}${it.label && !['غير مطابق','لا','غير مطبق'].includes(it.label) ? ` – ${it.label}` : ''}${it.value ? ` (القراءة: ${it.value})` : ''}${it.note ? `\n   الملاحظة: ${it.note}` : ''}${cp ? `\n   الإجراء التصحيحي رقم ${cp.no} – المسؤول: ${cp.owner} – الموعد: ${fDateY(cp.due)}` : ''}`; }).join('\n') : 'لا توجد بنود غير مطابقة.'}

مع التحية،
${SIGN()}`;
}
export function openEditor(id?: any){
  const c = id ? find('checklists', id) : null;
  G.ED = c ? { id:c.id, title:c.title||'', dept:c.dept||'', owner:c.owner||'', kind:c.kind||'dept', hotel:c.hotel||'', order:c.order||99, scale:c.scale||'', needRoom:!!c.needRoom, archived:!!c.archived, restricted:formRestricted(c), items:(c.items||[]).map((x?: any) => ({ ...x })), isNew:false, rmArm:false }
         : { id:newId('cl'), title:'', dept:'', owner:'', kind:'dept', hotel:'', order:99, scale:'', needRoom:false, items:[{ t:'', g:'' }], isNew:true, rmArm:false };
  renderEditor();
}
export function renderEditor(focusK?: any){
  window.__hqiModal.open('editor', { ED:G.ED }); // [react-modal] src/modals/SystemModals.tsx
  if (focusK != null) $(`[data-ei="${focusK}"]`)?.focus();
}
export function syncEditor(){
  if (!G.ED || !$('#ed_t')) return;
  G.ED.title = $('#ed_t').value; G.ED.dept = $('#ed_d').value; G.ED.owner = $('#ed_o').value; G.ED.kind = $('#ed_k').value; G.ED.hotel = $('#ed_h').value; G.ED.scale = $('#ed_sc')?.value ?? G.ED.scale; if ($('#ed_ar')) G.ED.archived = $('#ed_ar').checked; if ($('#ed_rs')) G.ED.restricted = $('#ed_rs').checked;
  document.querySelectorAll('[data-ei]').forEach((inp?: any) => { G.ED.items[+inp.dataset.ei].t = inp.value; });
  document.querySelectorAll('[data-g]').forEach((inp?: any) => {
    if (inp.tagName !== 'INPUT') return;
    const old = inp.dataset.g, nw = inp.value.trim() || old;
    if (nw !== old) G.ED.items.forEach((it?: any) => { if ((it.g||'') === old) it.g = nw; });
  });
}
export async function saveEditor(){
  syncEditor();
  if (!G.ED.title.trim()){ toast('اكتبي اسم القائمة'); $('#ed_t').focus(); return; }
  const items = G.ED.items.filter((i?: any) => (i.t||'').trim()).map((i?: any) => ({ t:i.t.trim(), g:i.g||'', m:i.m||'', h:i.h||'', ...(i.c ? { c:true } : {}) }));
  if (!items.length){ toast('أضيفي بنداً واحداً على الأقل'); return; }
  const id = G.ED.id;
  await save('checklists', id, { title:G.ED.title.trim(), dept:G.ED.dept.trim() || G.ED.title.trim(), owner:G.ED.owner.trim(), kind:G.ED.kind, hotel:G.ED.hotel, order:G.ED.order, scale:G.ED.scale||'', needRoom:!!G.ED.needRoom, archived:!!G.ED.archived, restricted:!!G.ED.restricted, items });
  closeModal(); G.ED = null; G.PICK.cl = id; toast('حُفظت القائمة');
}

/* ---------- field round report (logo, results, photos) ---------- */
export async function loadPhotoData(id?: any){
  if (PHOTOS[id] && PHOTOS[id] !== PIXEL) return PHOTOS[id];
  try { PHOTOS[id] = (await phData(id)) || PIXEL; } catch { PHOTOS[id] = PIXEL; }
  return PHOTOS[id];
}
export const FORM_INFO: Record<string, any> = {"f-mystery":{"en":"Mystery Guest Audit","desc":"تقييم سري لتجربة النزيل كاملة من الحجز حتى المغادرة، يُنفّذه زائر غير معروف للموظفين."},"f-hotel-audit":{"en":"Hotel Internal Audit","desc":"تدقيق شامل لأحد عشر قسمًا تشغيليًا: المدخل، المكتب الأمامي، الغرف، المطاعم، المطبخ، الصيانة، المالية، المغسلة والمستودعات."},"f-fb-kitchen":{"en":"Restaurant & Kitchen Inspection","desc":"فحص مستقل للمطعم والبوفيه والمطبخ: الخدمة والموظفين، البوفيه، المطبخ الساخن والبارد، الثلاجات والتخزين."},"f-room-check":{"en":"Room Inspection Report","desc":"فحص سريع للغرفة: نظيف أو متسخ لكل عنصر من المدخل حتى دورة المياه."},"f-room-detailed":{"en":"Detailed Room Inspection","desc":"فحص تفصيلي بحالة كل عنصر: جيد، غير نظيف، مكسور، ناقص، يلزم دهان، تغيير أو إصلاح."},"sop-maint":{"en":"Maintenance SOP Audit","desc":"قائمة تدقيق الإجراءات القياسية التشغيلية لإدارة الصيانة حسب الوظيفة (8 وظائف)."},"sop-hk":{"en":"Housekeeping SOP Audit","desc":"قائمة تدقيق الإجراءات القياسية التشغيلية لإدارة الإشراف الداخلي حسب الوظيفة (7 وظائف)."},"sop-fb":{"en":"Food & Beverage SOP Audit","desc":"قائمة تدقيق الإجراءات القياسية التشغيلية لإدارة الأغذية والمشروبات حسب الوظيفة (7 وظائف)."},"sop-kitchen":{"en":"Kitchen SOP Audit","desc":"قائمة تدقيق الإجراءات القياسية التشغيلية لإدارة المطبخ حسب الوظيفة (13 وظيفة)."},"sop-fo":{"en":"Front Office SOP Audit","desc":"قائمة تدقيق الإجراءات القياسية التشغيلية لإدارة المكاتب الأمامية حسب الوظيفة (3 وظائف)."}};
// rooms sold on the booking platforms: their finished inspections are gathered in the «غرف المنصات» folder
export const RM_PF: any[] = ['Booking', 'Agoda', 'Expedia', 'Airbnb', 'Google', 'أخرى'];
export const QC_TYPES: any[] = ['غرفة قبل التسليم','جولة مشرف','تفتيش مناطق عامة','تدقيق معايير','فحص بعد شكوى'];
export const verdictOf = (p?: any) => p == null ? { l:'—', c:'mut' } : p >= 90 ? { l:'ناجح', c:'ok' } : p >= 75 ? { l:'مقبول', c:'warn' } : { l:'ضعيف', c:'bad' };
export const n1 = (x?: any) => (Math.round(x * 10) / 10).toFixed(1);
export const pct2 = (p?: any) => p == null ? '—' : (Math.round(p * 100) / 100).toString();
 // non-breaking hyphen keeps 2026-11-09 in order inside Arabic text
export const hhmm = (iso?: any) => { if (!iso) return ''; const d = new Date(iso); return isNaN((d as any)) ? '' : String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
// Round report laid out like «فحص الممتلكات»: cover with verdict, description, action plan, results per section,
// every question with its answer and score, photos under the failed items, one block per corrective action with before/after, sign-off.
export async function auditPapers(a?: any){
  const items = runItems().slice().sort((x?: any, y?: any) => x.idx - y.idx), byIdx: Record<string, any> = {}; items.forEach((i?: any) => byIdx[i.idx] = i);
  const c = calc(a, items), fails = items.filter((i?: any) => i.result === 'غير مطابق');
  const caps = fails.map((f?: any) => ({ f, cp: f.capaId ? find('capa', f.capaId) : null }));
  await Promise.all([...new Set([...items.flatMap((i?: any) => [...(i.photos || ([] as any[])), ...(i.videos || ([] as any[])).map((v?: any) => v.poster)]), ...caps.flatMap((x?: any) => [...(x.cp?.afterPhotos || ([] as any[])), ...(x.cp?.afterVideos || ([] as any[])).map((v?: any) => v.poster)])])].map(loadPhotoData));
  const sc = scaleOf(a), naL = (sc.find((x?: any) => x[1] === 'لا ينطبق') || ['لا ينطبق'])[0], info = FORM_INFO[a.checklistId] || ({} as any);
  // the report's video links open the video on its own page, without signing in (one link per round); without the messaging service, the site after sign-in
  const avt = items.some((i?: any) => (i.videos || ([] as any[])).length) || caps.some((x?: any) => (x.cp?.afterVideos || ([] as any[])).length) ? await avLinkFor(a) : '';
  const avUrl = (vid?: any, q?: any) => location.origin + location.pathname + (avt ? `?avt=${avt}&vi=${encodeURIComponent(vid)}` : q);
  const scored = c.p + c.f, exact = scored ? c.p / scored * 100 : null, v = c.cf ? { l:'راسب', c:'bad' } : verdictOf(exact), form = a.title;
  const wd = new Date(a.date + 'T12:00:00').toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { weekday:'long' });
  // the time of the inspection itself: from the first answer to the end (a round opened ahead of time no longer shows when it was opened)
  const t0 = items.map((i?: any) => i.updatedAt || '').filter(Boolean).sort()[0] || a.startedAt || '', t1 = a.finishedAt || '';
  const aTime = t0 ? (t1 && hhmm(t1) !== hhmm(t0) && t1 > t0 ? `${hhmm(t0)} – ${hhmm(t1)}` : hhmm(t0)) : '';
  // sections in order of appearance
  const secs: any[] = [];
  a.items.forEach((src?: any, i?: any) => { const g = src.g || 'البنود'; let s = secs.find((x?: any) => x.g === g); if (!s){ s = { g, top:g.split(' · ')[0], rows:[] }; secs.push(s); } s.rows.push({ i, src, it:byIdx[i] || ({} as any) }); });
  const tally = (rows?: any) => { let p = 0, f = 0; rows.forEach((r?: any) => { if (r.it.result === 'مطابق') p++; else if (r.it.result === 'غير مطابق') f++; }); return { p, f, t:p + f, pct: p + f ? p / (p + f) * 100 : null }; };
  const tops: any[] = []; secs.forEach((s?: any) => { let t = tops.find((x?: any) => x.g === s.top); if (!t){ t = { g:s.top, rows:[] }; tops.push(t); } t.rows.push(...s.rows); });
  tops.forEach((t?: any) => Object.assign(t, tally(t.rows)));

  // --- simple pager: blocks with an estimated height, tables reopened on each page ---
  const PAGE = 990, pages: any[] = []; let cur = '', used = 0, open = null;
  const closeT = () => { if (open){ cur += '</tbody></table>'; open = null; } };
  const brk = () => { closeT(); if (cur) pages.push(cur); cur = ''; used = 0; };
  const add = (html?: any, h?: any) => { if (used && used + h > PAGE) brk(); cur += html; used += h; };
  const ensure = (h?: any) => { if (used && used + h > PAGE) brk(); };

  // cover
  add(`<div class="rp-cover"><img class="rp-logo" src="${repLogo()}" alt=""><i class="rp-dash"></i><div class="rp-title">${esc(form)}</div>${info.en ? `<div class="rp-en">${esc(info.en.toUpperCase())}</div>` : ''}<div class="rp-rule"></div>
    <div class="rp-who"><b>الموظف: ${esc(a.byName || '—')}</b> | ${esc(hName(a.hotel))}${a.room ? ` | غرفة <span class="num">${esc(a.room)}</span>` : ''}</div>
    <div class="rp-date"><small>${esc(wd)}</small> ${esc(fDateY(a.date))}</div>
    <div class="rp-verdict ${v.c}">${v.l}</div><div class="rp-pct ${v.c}" dir="ltr">${pct2(exact)} %</div><div class="rp-frac" dir="ltr">(${n1(c.p)}/${n1(scored)})</div>${c.cf ? `<div class="rp-crit">بسبب ${c.cf === 1 ? 'بند حرج غير مطابق' : c.cf + ' بنود حرجة غير مطابقة'}</div>` : ''}</div>`, 470);
  add(`<h2>الوصف</h2><p>${esc(info.desc || `قائمة تحقق ${form}.`)} عدد الأسئلة المُجابة <span class="num">${c.answered}</span> من <span class="num">${c.total}</span>، ويُستبعد «${esc(naL)}» من الحساب.</p>`, 120);
  const plan = caps.map(({ f }: any, k?: any) => `<li><span class="ln num">${k + 1}.</span><span>معالجة الملاحظة: ${esc(f.item)}${f.label && !['غير مطابق','لا','غير مطبق'].includes(f.label) ? ` (${esc(f.label)})` : ''}</span></li>`);
  add(`<h2>الملخص</h2><p style="margin-bottom:4px">خطة العمل:</p>`, 90);
  if (plan.length) plan.forEach((li?: any) => add(`<ol class="rp-plan">${li}</ol>`, 30)); else add(`<p class="ok">لا توجد ملاحظات، جميع البنود المُجابة مطابقة.</p>`, 30);
  // results per section
  add(`<h2>النتيجة حسب القسم</h2>`, 60);
  tops.forEach((t?: any) => add(`<div class="rp-bar"><div class="rp-bar-l">${esc(t.g)}</div><div class="rp-bar-r"><span class="rp-bar-v num" dir="rtl">${t.pct == null ? '—' : n1(t.pct).replace(/\.0$/, '') + '%'} (${n1(t.p)} من ${n1(t.t)})</span><div class="rp-bar-t"><i style="width:${t.pct == null ? 0 : Math.max(2, t.pct)}%"></i></div></div></div>`, 62));
  add(`<table class="rp-sum"><thead><tr><th>القسم</th><th>الفعلي</th><th>المستهدف</th><th>%</th></tr></thead><tbody>${tops.map((t?: any) => `<tr><td>${esc(t.g)}</td><td class="num">${n1(t.p)}</td><td class="num">${n1(t.t)}</td><td class="num">${t.pct == null ? '—' : n1(t.pct)}</td></tr>`).join('')}</tbody></table>`, 50 + tops.length * 34);

  // every question, section by section
  const thead = `<thead><tr><th class="n">#</th><th>السؤال</th><th class="n">الدرجة</th><th class="n">الإجابة</th></tr></thead>`;
  secs.forEach((s?: any) => {
    const t = tally(s.rows);
    const band = (more?: any) => `<h2 class="rp-sec"><span>${esc(s.g)}${more ? ' (تابع)' : ''}</span><span class="num" dir="ltr">${t.pct == null ? '—' : n1(t.pct).replace(/\.0$/, '')} % (${t.p}/${t.t})</span></h2>`;
    closeT(); ensure(150); cur += band(false) + `<table class="rp-q">${thead}<tbody>`; used += 100; open = s.g;
    s.rows.forEach((r?: any) => {
      const res = r.it.result, lab = res ? resLabel(r.it, a) : '';
      const cls = res === 'مطابق' ? 'ok' : res === 'غير مطابق' ? 'bad' : 'mut';
      const score = res === 'مطابق' ? '(1/1)' : res === 'غير مطابق' ? '(0/1)' : '—';
      const ph = res === 'غير مطابق' ? (r.it.photos || ([] as any[])).slice(0, 2) : [], vs = res === 'غير مطابق' ? (r.it.videos || ([] as any[])).slice(0, Math.max(0, 2 - ph.length)) : [];
      const h = 38 + Math.floor((r.src.t || '').length / 62) * 18 + (r.it.note ? 18 : 0) + (ph.length || vs.length ? 215 : 0);
      if (used + h > PAGE){ closeT(); brk(); cur += band(true) + `<table class="rp-q">${thead}<tbody>`; used = 100; open = s.g; }
      cur += `<tr><td class="n num">${r.i + 1}</td><td>${r.src.c ? '<span class="crit-b">حرج</span>' : ''}${esc(r.src.t)}${r.it.value ? ` <span class="mut">(${esc(r.it.value)})</span>` : ''}${r.it.note ? `<div class="mut" style="font-size:11.5px">${esc(r.it.note)}</div>` : ''}</td><td class="n num" dir="ltr">${score}</td><td class="n ${cls}">${esc(lab || '—')}</td></tr>` +
        (ph.length || vs.length ? `<tr class="rp-phr"><td></td><td colspan="3"><div class="rp-phs">${ph.map((pid?: any) => `<figure><img src="${PHOTOS[pid]}" alt=""><figcaption class="num" dir="ltr">${esc(fDateY(a.date))}${r.it.updatedAt ? ' · ' + hhmm(r.it.updatedAt) : ''}</figcaption></figure>`).join('')}${vs.map((v?: any) => `<figure class="rp-vid" data-pdf-link="${esc(avUrl(v.id, '?av=' + encodeURIComponent(r.it.id) + '&vi=' + encodeURIComponent(v.id)))}"><img src="${PHOTOS[v.poster]}" alt=""><b class="wkl-play">▶</b><figcaption>فيديو · اضغط للمشاهدة</figcaption></figure>`).join('')}</div></td></tr>` : '');
      used += h;
    });
    closeT();
  });

  // notes & action plan
  const notes = items.filter((i?: any) => i.note);
  add(`<h2>الملاحظات وخطة العمل</h2>`, 60);
  if (notes.length) notes.forEach((n?: any) => add(`<p style="margin:0 0 6px"><b class="num">${n.idx + 1}.</b> ${esc(n.item)}: ${esc(n.note)}</p>`, 30)); else add(`<p class="mut">لا توجد ملاحظات إضافية.</p>`, 30);

  // one block per corrective action, with before / after
  caps.forEach(({ f, cp }: any) => {
    const bs = f.photos || ([] as any[]), as = cp?.afterPhotos || ([] as any[]), av = cp?.afterVideos || ([] as any[]), fixed = cp && (cp.status === 'مغلقة' || as.length || av.length);
    const st = !cp ? '<span class="mut">—</span>' : fixed ? `<span class="rp-pill ok">تم الإصلاح</span> <span class="mut num" dir="ltr">${cp.afterAt ? esc(fDateY(cp.afterAt.slice(0,10))) + ' · ' + hhmm(cp.afterAt) : cp.closedAt ? esc(fDateY(cp.closedAt)) : ''}</span>` : `<span class="rp-pill warn">${esc(cp.status || 'مفتوحة')}</span>`;
    const fig = (pid?: any, k?: any, lbl?: any) => pid ? `<figure><img src="${PHOTOS[pid]}" alt=""><span class="rp-tag ${k}">${lbl}</span></figure>` : `<div class="rp-nophoto">${k === 'a' ? 'بانتظار صورة بعد الإصلاح' : 'لا توجد صورة'}</div>`;
    // a finding recorded with a video and no photo shows the video's first frame as «قبل», with its link in the PDF
    const bv = !bs.length ? (f.videos || ([] as any[]))[0] : null;
    const vfig = (v?: any) => `<figure class="rp-vid" data-pdf-link="${esc(avUrl(v.id, '?av=' + encodeURIComponent(f.id || '') + '&vi=' + encodeURIComponent(v.id)))}"><img src="${PHOTOS[v.poster] || PIXEL}" alt=""><b class="wkl-play">▶</b><span class="rp-tag b">قبل · فيديو</span></figure>`;
    // an «after» video: its first frame with ▶ and «بعد · فيديو», linked to the video in the PDF; beside the after photo when there is one too
    const afig = (v?: any) => `<figure class="rp-vid" data-pdf-link="${esc(avUrl(v.id, '?acv=' + encodeURIComponent(cp?.id || '') + '&vi=' + encodeURIComponent(v.id)))}"><img src="${PHOTOS[v.poster] || PIXEL}" alt=""><b class="wkl-play">▶</b><span class="rp-tag a">بعد · فيديو</span></figure>`;
    const pics = bs.length || as.length || av.length || bv, more = as.length ? av.slice(0, 2) : av.slice(1, 3);
    add(`<div class="rp-ac"><div class="rp-crumb">${esc(form)} › ${esc(a.items[f.idx]?.g || '')}</div>
      <div class="rp-ac-t">(إجراء رقم <span class="num">${cp ? cp.no : '—'}</span>) ${esc(f.item)}</div>
      <table class="rp-kv"><tbody><tr><th>الملاحظة</th><td>${esc(resLabel(f, a))}${f.note ? ` — ${esc(f.note)}` : ''}</td></tr><tr><th>الإجراء المطلوب</th><td>${esc(cp?.action || '—')}</td></tr><tr><th>الحالة</th><td>${st}</td></tr></tbody></table>
      ${pics ? `<div class="rp-ba">${!as.length && av.length ? afig(av[0]) : fig(as[0], 'a', `بعد${cp?.afterAt ? ' ' + fDate(cp.afterAt.slice(0,10)) : ''}`)}${bv ? vfig(bv) : fig(bs[0], 'b', 'قبل')}</div>` : ''}${more.length ? `<div class="rp-ba">${more.map(afig).join('')}</div>` : ''}
      <div class="rp-box"><div><b>القسم</b><span>${esc(cp?.dept || f.dept || a.dept || '—')}</span></div><div><b>الاستحقاق</b><span class="num">${cp?.due ? esc(fDateY(cp.due)) : '—'}</span></div><div><b>المسؤول</b><span>${esc(cp?.owner || '—')}</span></div></div></div>`, (pics ? 560 : 300) + (more.length ? 260 : 0));
  });

  // sign-off
  add(`<h2>الإقرار</h2><div class="rp-sign"><div><i></i><span>الموظف</span><span>(${esc(a.byName || '—')})</span></div>${a.reviewedByName ? `<div><i></i><span>راجعه من فريق الجودة</span><span>(${esc(a.reviewedByName)})</span></div>` : ''}</div>
    <table class="rp-meta"><tbody><tr><th>النموذج</th><td>${esc(form)}</td></tr><tr><th>الفندق</th><td>${esc(hName(a.hotel))}</td></tr><tr><th>التاريخ</th><td class="num">${esc(fDateY(a.date))}</td></tr>
    ${a.room ? `<tr><th>رقم الغرفة</th><td class="num">${esc(a.room)}</td></tr>` : ''}${a.bookingNo ? `<tr><th>رقم الحجز</th><td class="num">${esc(a.bookingNo)}</td></tr>` : ''}${aTime ? `<tr><th>الوقت</th><td class="num">${aTime}</td></tr>` : ''}
    ${a.pfRoom ? `<tr><th>منصة الحجز</th><td>${esc(a.pfRoom)}</td></tr>` : ''}${a.qcType ? `<tr><th>نوع الفحص</th><td>${esc(a.qcType)}</td></tr>` : ''}${a.complaintRef ? `<tr><th>رقم الشكوى المرتبطة</th><td class="num">${esc(a.complaintRef)}</td></tr>` : ''}</tbody></table>`, 330);
  brk();
  const foot = (i?: any, n?: any) => `<div class="pfoot"><span>${esc(form)} · ${esc(hName(a.hotel))}${a.room ? ' · غرفة ' + esc(a.room) : ''} · ${esc(fDateY(a.date))}</span><span class="num">صفحة ${i} من ${n}</span></div>`;
  return pages.map((h?: any, i?: any) => `<div class="paper rp">${h}${foot(i + 1, pages.length)}</div>`).join('');
}
/* English copy of a report: fixed labels from the dictionary, everything else (form items, notes, names) translated in one batch by Gemini */
export const EN_CACHE: Record<string, any> = {};
export async function toEnglish(root?: any){
  const nodes: any[] = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) if (AR_RE.test(n.nodeValue)) nodes.push(n);
  const uniq: any[] = [...new Set(nodes.map((x?: any) => x.nodeValue.trim()).filter(Boolean))];
  const todo = uniq.filter((t?: any) => !I18N[t] && !EN_CACHE[t]);
  for (let i = 0; i < todo.length; i += 120){
    const chunk = todo.slice(i, i + 120);
    const raw = await aiGenerate([`You translate a hotel quality inspection report from Arabic to English for international hotel owners.
Translate each string in the JSON array below into concise, professional hospitality English (housekeeping, front office, F&B, engineering terms).
Keep numbers, room numbers, dates and percentages exactly. Translate hotel and person names by transliteration (e.g. فندق إعمار الخليل = Emaar Al Khalil Hotel).
Return ONLY a JSON array of strings with exactly ${chunk.length} items, in the same order.
${JSON.stringify(chunk)}`]);
    let out; try { out = JSON.parse(raw); } catch { out = null; }
    if (out && !Array.isArray(out)) out = Object.values(out).find(Array.isArray) || null;
    if (!Array.isArray(out) || out.length !== chunk.length) throw new Error('translation format');
    chunk.forEach((t?: any, k?: any) => { if (typeof out[k] === 'string' && out[k].trim()) EN_CACHE[t] = out[k].trim(); });
  }
  nodes.forEach((x?: any) => { const k = x.nodeValue.trim(), v = I18N[k] || EN_CACHE[k]; if (v) x.nodeValue = x.nodeValue.replace(k, v); });
  root.querySelectorAll('.paper').forEach((p?: any) => { p.dir = 'ltr'; p.lang = 'en'; p.classList.add('en'); });
}
// the report on screen before any download: check it, fix the answers, look again, and download once at the end
export async function auditPreview(btn?: any){
  const a = curAudit(); if (!a) return;
  await withBusy(btn, 'جارٍ تجهيز المعاينة…', async () => {
    const html = await auditPapers(a);
    window.__hqiModal.open('auditPreview', { html }); // [react-modal] src/modals/SystemModals.tsx
    document.querySelector('#modalRoot .modal')?.classList.add('modal-wide');
    requestAnimationFrame(fitPapers);
  });
}
export async function auditExport(kind?: any, btn?: any){
  const a = curAudit(); if (!a) return;
  await withBusy(btn, 'جارٍ تجهيز التقرير…', async () => {
    const host = document.createElement('div'); host.className = 'export-host'; host.innerHTML = await auditPapers(a);
    document.body.appendChild(host);
    await Promise.all([...host.querySelectorAll('img')].map((im?: any) => im.complete ? 0 : new Promise((r?: any) => { im.onload = im.onerror = r; })));
    const papers: any[] = [...host.querySelectorAll('.paper')], name = auditFileName(a);
    try {
      if (kind === 'pdf-en'){
        if (!navigator.onLine){ toast('التقرير بالإنجليزي يحتاج اتصالاً بالإنترنت'); return; }
        try { await toEnglish(host); } catch (e){ toast(aiErrMsg(e).replace('تعذّر استخراج التقييمات', 'تعذّرت ترجمة التقرير')); return; }
        await nodesToPdf(papers, `Inspection report ${a.date}`);
      }
      else if (kind === 'pdf') await nodesToPdf(papers, name);
      else if (kind === 'doc') await htmlToDocx(papersToDocHtml(papers), name);
      else { doPrint(host); await new Promise((r?: any) => setTimeout(r, 400)); }
    } finally { if (kind !== 'print') host.remove(); else addEventListener('afterprint', () => host.remove(), { once:true }); }
  });
}

/* ---------- walk videos: shrunk on the device (≤960 px, bitrate fitted to the length) and kept in pieces in «photos» ----------
   finding.videos = [{ id, type, size, dur, w, h, poster, chunks:[photo ids] }]; each piece: photos/{id} = { kind:'vchunk', data:<base64 part>, vid, i, walkId, hotel } */
export const VID: Record<string, any> = { side:960, target:2.6e6, maxSec:60, chunk:700000, keepUnder:2.2e6 };
export const vidMime = () => ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
  .find((t?: any) => window.MediaRecorder && MediaRecorder.isTypeSupported?.(t)) || '';
export const vidSize = (n?: any) => n >= 1e6 ? (Math.round(n / 1e5) / 10) + ' م.ب' : Math.round(n / 1e3) + ' ك.ب';
export function vidEl(src?: any){ const v = document.createElement('video'); v.preload = 'auto'; v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.crossOrigin = 'anonymous'; v.src = src; return v; }
export async function vidReady(v?: any){ if (v.readyState >= 1) return; await new Promise((ok?: any, no?: any) => { v.onloadedmetadata = ok; v.onerror = () => no(new Error('تعذّرت قراءة الفيديو')); setTimeout(() => no(new Error('تعذّرت قراءة الفيديو')), 20000); }); }
export async function vidSeek(v?: any, t?: any){ await new Promise((r?: any) => { const done = () => { v.removeEventListener('seeked', done); r(); }; v.addEventListener('seeked', done); v.currentTime = t; setTimeout(done, 4000); }); }
// a still from the video (used in the list, the PDF and the PowerPoint)
export async function vidPoster(v?: any){
  await vidSeek(v, Math.min(1, (v.duration || 2) / 3));
  const sc = Math.min(1, 960 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas');
  c.width = Math.round(v.videoWidth * sc) || 640; c.height = Math.round(v.videoHeight * sc) || 360;
  c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.82);
}
export async function vidCompress(file?: any, onProg?: any){
  const url = URL.createObjectURL(file), v = vidEl(url);
  try {
    await vidReady(v); const dur = v.duration;
    if (isFinite(dur) && dur > VID.maxSec + 1) throw new Error(`الفيديو أطول من ${VID.maxSec} ثانية. قصّيه من الجوال ثم أرفقيه.`);
    const poster = await vidPoster(v), w0 = v.videoWidth, h0 = v.videoHeight, sc = Math.min(1, VID.side / Math.max(w0, h0));
    const keep = () => ({ blob:file, type:file.type || 'video/mp4', poster, dur:Math.round(dur || 0), w:w0, h:h0, kept:true });
    if (file.size <= VID.keepUnder) return keep();                       // already small: keep the original quality
    const mime = vidMime(); if (!mime || !HTMLCanvasElement.prototype.captureStream){ if (file.size <= 6e6) return keep(); throw new Error('هذا المتصفح لا يضغط الفيديو. صوّري مقطعاً أقصر أو استخدمي Chrome أو Safari الحديث.'); }
    const W = Math.round(w0 * sc / 2) * 2, H = Math.round(h0 * sc / 2) * 2, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const vbr = Math.round(Math.max(450e3, Math.min(1.4e6, VID.target * 8 / Math.max(dur, 1) - 64e3)));
    const stream = c.captureStream(30);
    try { const ac = new (window.AudioContext || window.webkitAudioContext)(), src = ac.createMediaElementSource(v), dst = ac.createMediaStreamDestination(); src.connect(dst); dst.stream.getAudioTracks().forEach((t?: any) => stream.addTrack(t)); v.muted = false; (v as any)._ac = ac; } catch {}
    const rec = new MediaRecorder(stream, { mimeType:mime, videoBitsPerSecond:vbr, audioBitsPerSecond:64000 }), parts: any[] = [];
    rec.ondataavailable = (e?: any) => { if (e.data?.size) parts.push(e.data); };
    const stopped = new Promise((r?: any) => { rec.onstop = r; });
    await vidSeek(v, 0); g.drawImage(v, 0, 0, W, H);
    rec.start(1000);
    try { await v.play(); } catch { v.muted = true; await v.play(); }
    let live = true; const draw = () => { if (!live) return; g.drawImage(v, 0, 0, W, H); onProg?.(Math.min(0.99, v.currentTime / (dur || 1)));
      if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(draw); else setTimeout(draw, 33); };
    draw();
    await new Promise((r?: any) => { v.onended = r; v.onerror = r; });
    live = false; g.drawImage(v, 0, 0, W, H); rec.stop(); await stopped; try { (v as any)._ac?.close(); } catch {}
    const blob = new Blob(parts, { type:mime.split(';')[0] });
    if (!blob.size || blob.size >= file.size) return file.size <= 8e6 ? keep() : (() => { throw new Error('تعذّر تصغير الفيديو. صوّري مقطعاً أقصر.'); })();
    onProg?.(1);
    return { blob, type:mime.split(';')[0], poster, dur:Math.round(dur || 0), w:W, h:H, from:file.size };
  } finally { v.pause(); v.removeAttribute('src'); v.load?.(); URL.revokeObjectURL(url); }
}
// save the pieces and the still; returns the record kept on the finding
export async function vidStore(r?: any, meta?: any){
  const b64 = await blobB64(r.blob), vid = newId('vd'), ids: any[] = [], at = new Date().toISOString();
  for (let i = 0, k = 0; i < (b64 as any).length; i += VID.chunk, k++){ const id = `${vid}_${k}`; await save('photos', id, { kind:'vchunk', data:(b64 as any).slice(i, i + VID.chunk), vid, i:k, ...meta, createdAt:at }); ids.push(id); }
  const pid = newId('ph'); PHOTOS[pid] = r.poster; await save('photos', pid, { kind:'vposter', data:r.poster, vid, ...meta, createdAt:at });
  return { id:vid, type:r.type, size:r.blob.size, dur:r.dur, w:r.w, h:r.h, poster:pid, chunks:ids };
}
export const VBLOB: Record<string, any> = {};
export async function vidBlob(v?: any, getPart?: any){
  if (VBLOB[v.id]) return VBLOB[v.id];
  const parts = await Promise.all((v.chunks || ([] as any[])).map(getPart)), bin = atob(parts.join('')), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return (VBLOB[v.id] = new Blob([u8], { type:v.type || 'video/mp4' }));
}
export const vidPartDb = (id?: any) => phData(id);
export async function vidB64(v?: any){ return blobB64(await vidBlob(v, vidPartDb)); }
export async function vidPlay(v?: any, getPart: any = vidPartDb, title: any = 'فيديو الملاحظة'){
  window.__hqiModal.open('vid', { title, size:vidSize(v.size || 0) }); // [react-modal] src/modals/SystemModals.tsx
  try { const b = await vidBlob(v, getPart), u = URL.createObjectURL(b), box = $('#vidBox'); if (!box) return;
    box.innerHTML = `<video controls autoplay playsinline src="${u}"></video><p class="note num" style="margin:6px 0 0">${v.dur ? v.dur + ' ث · ' : ''}${vidSize(v.size || b.size)}</p>`; }
  catch { const box = $('#vidBox'); if (box) box.innerHTML = '<p class="bad">تعذّر تحميل الفيديو. تأكد من الاتصال.</p>'; }
}
export function walkForm(cid?: any, keep?: any){
  const w = walkOf(W.id); if (!w) return;
  const c = cid ? find('capa', cid) : null, k = keep || ({} as any);
  const v = c ? { desc:c.desc || '', room:c.room || '', pos:c.pos || 'opp', place:c.place || '', area:c.area || WALK_AREAS[0], ftype:c.ftype || WALK_TYPES[0], dept:c.dept || DEPTS[0], due:c.due || '', dueK:c.dueK || (c.due ? 'date' : '1d') }
    : { desc:'', room:'', pos:k.pos || 'opp', place:k.place || '', area:k.area || WALK_AREAS[0], ftype:k.ftype || WALK_TYPES[0], dept:k.dept || (DEPTS.find((d?: any) => /صيانة|هندسة/.test(d)) || DEPTS[0]), due:k.due || ymd(addDays(G.NOW, 2)) };
  const past = [...new Set(S.capa.filter((x?: any) => x.walkId && x.desc).map((x?: any) => x.desc))].slice(0, 300);
  W.form = { cid, files:[], vids:[], rm:[], rmv:[] };
  window.__hqiModal.open('walk', { c, v, past }); // [react-modal] src/modals/WalkModals.tsx
  $('#wf_f').addEventListener('change', (e?: any) => { const fs: any[] = [...e.target.files]; e.target.value = ''; fs.forEach((f?: any) => { const u = URL.createObjectURL(f);
    $('#wf_th').insertAdjacentHTML('beforeend', `<span class="thumb"><img src="${u}" alt=""><button type="button" class="thx" data-nf="${W.form.files.push(f) - 1}" aria-label="حذف الصورة">×</button></span>`); }); });
  $('#wfF').addEventListener('click', (e?: any) => { const x = e.target.closest('.thx'); if (!x) return; e.preventDefault(); const f = W.form, d = x.dataset;
    if (d.old) f.rm.push(d.old); else if (d.oldv) f.rmv.push(+d.oldv); else if (d.nf) f.files[+d.nf] = null; else if (d.nv) f.vids[+d.nv] = null;
    x.closest('.thumb').remove(); });
  $('#wf_v').addEventListener('change', (e?: any) => { const file = e.target.files[0]; e.target.value = ''; if (!file) return;
    const st = $('#wf_vs'), slot = document.createElement('span'); slot.className = 'thumb wk-vid busy'; slot.innerHTML = '<i>…</i>'; $('#wf_vt').appendChild(slot);
    st.textContent = 'جارٍ تجهيز الفيديو…';
    const job = vidCompress(file, (p?: any) => { st.textContent = `جارٍ تصغير الفيديو ${Math.round(p * 100)}% · لا تغلق النافذة`; })
      .then((r?: any) => { slot.classList.remove('busy'); slot.innerHTML = `<img src="${r.poster}" alt=""><i>▶</i><button type="button" class="thx" data-nv="${slot.dataset.nv}" aria-label="حذف الفيديو">×</button>`;
        st.textContent = r.kept ? `الفيديو جاهز · ${vidSize(r.blob.size)} (صغير أصلاً، بقي بجودته الأصلية)` : `الفيديو جاهز · ${vidSize(r.from)} ← ${vidSize(r.blob.size)}`; return r; })
      .catch((er?: any) => { slot.remove(); st.innerHTML = `<b class="bad">${esc(er?.message || 'تعذّر تجهيز الفيديو')}</b>`; return null; });
    (slot.dataset.nv as any) = W.form.vids.push(job) - 1; });
  let more = false; $('#wfF').querySelectorAll('[type=submit]').forEach((b?: any) => b.addEventListener('click', () => { more = !!b.dataset.more; }));
  $('#wfF').addEventListener('submit', async (e?: any) => { e.preventDefault(); await walkSave(more); });
  const dk = () => { $('#wf_duW').hidden = $('#wf_dk').value !== 'date'; }; $('#wf_dk').addEventListener('change', dk); dk();
}
export async function walkSave(more?: any){
  const w = walkOf(W.id), f = W.form; if (!w || !f) return;
  const desc = $('#wf_d').value.trim(); if (!desc){ $('#wf_s').textContent = 'اكتب الملاحظة'; $('#wf_d').focus(); return; }
  const room = $('#wf_r').value.trim(), pos = $('#wf_p').value, place = $('#wf_pl').value.trim(), loc = walkLoc(room, pos, place);
  const data: Record<string, any> = { desc, room, pos, place, loc, area:$('#wf_a').value, ftype:$('#wf_t').value, dept:$('#wf_dp').value, owner:$('#wf_dp').value, ...($('#wf_dk').value === 'date' ? { due:$('#wf_du').value || ymd(addDays(G.NOW, 2)), dueAt:'', dueK:'date' } : (f.cid && find('capa', f.cid)?.dueK === $('#wf_dk').value ? (({ due, dueAt, dueK }: any) => ({ due, dueAt:dueAt || '', dueK }))(find('capa', f.cid)) : dueCalc($('#wf_dk').value))), observation: loc ? `${desc} – ${loc}` : desc };
  f.files = f.files.filter(Boolean); f.vids = f.vids.filter(Boolean);
  const btns = $('#wfF').querySelectorAll('button'); btns.forEach((b?: any) => b.disabled = true); $('#wf_s').textContent = f.files.length ? 'جارٍ رفع الصور…' : 'جارٍ الحفظ…';
  try {
    const id = f.cid || newId('a'), old = f.cid ? find('capa', f.cid) : null, pids: any[] = [];
    for (const file of f.files){ const d = await photoUrl(file), pid = newId('ph'); PHOTOS[pid] = d; await save('photos', pid, { data:d, hotel:w.hotel, capaId:id, walkId:w.id, kind:'before', createdAt:new Date().toISOString() }); pids.push(pid); usageBump(d.length, 1); }
    const vids: any[] = [];
    if (f.vids.length){ $('#wf_s').textContent = 'جارٍ تجهيز الفيديو…'; const ready = (await Promise.all(f.vids)).filter(Boolean);
      for (const [k, r] of ready.entries()){ $('#wf_s').textContent = `جارٍ رفع الفيديو ${ready.length > 1 ? (k + 1) + ' من ' + ready.length + ' ' : ''}(${vidSize(r.blob.size)})…`; vids.push(await vidStore(r, { hotel:w.hotel, capaId:id, walkId:w.id })); } }
    if (old){ await patch('capa', id, { ...data, photos:[...(old.photos || ([] as any[])).filter((p?: any) => !f.rm.includes(p)), ...pids], ...(vids.length || f.rmv.length ? { videos:[...(old.videos || ([] as any[])).filter((_?: any, k?: any) => !f.rmv.includes(k)), ...vids] } : {}) });
      f.rm.forEach((p?: any) => Promise.resolve().then(() => del('photos', p)).catch(() => {})); }
    else await save('capa', id, { ...data, photos:pids, videos:vids, no:nextCapaNo(), hotel:w.hotel, walkId:w.id, wn:Math.max(0, ...walkItems(w.id).map((x?: any) => x.wn || 0)) + 1, source:'جولة ملاحظات', status:'مفتوحة',
      createdAt:new Date().toISOString(), by:ST.ME.id, inspectorName:ST.ME.name || '', date:w.date });
    toast(old ? 'حُفظت الملاحظة' : 'أُضيفت الملاحظة');
    if (more) walkForm(null, { pos, place:'', area:data.area, ftype:data.ftype, dept:data.dept, due:data.due }); else closeModal();
  } catch (er){ $('#wf_s').textContent = 'تعذّر الحفظ' + (er?.code ? ' (' + er.code + ')' : ''); btns.forEach((b?: any) => b.disabled = false); }
}
/* professional rewording of the findings by Claude (through the messaging service): reviewed before it is saved, the original text is kept */
// the finding and its location are shown apart: the reworded text was asked of the finding alone; an older rewording that kept the location
// loses its location parts (the original finding when nothing is left)
export const WK_LOCW = /دور|الدور|طابق|غرفة|جناح|بجانب|بجوار|مقابل|فوق|تحت|أمام|امام|خلف|منطقة|ممر|سطح|[0-9٠-٩]/;
export const wkLocOf = (c?: any) => c.loc || (typeof walkLoc === 'function' ? walkLoc(c.room, c.pos, c.place) : '') || '';
export const wkText = (c?: any) => { const loc = wkLocOf(c);
  if (c.observationPro && (c.observationProDesc || !loc)) return c.observationPro;
  if (c.observationPro){ const keep = c.observationPro.split(/\s*[–—-]\s*/).map((x?: any) => x.trim()).filter((x?: any) => x && !x.includes(loc) && !WK_LOCW.test(x)); if (keep.length) return keep.join(' – '); }
  return c.desc || c.observation || ''; };
export async function walkAiForm(btn?: any){
  const w = walkOf(W.id); if (!w) return; const items = walkItems(w.id);
  if (!items.length){ toast('أضف ملاحظات أولاً'); return; }
  if (!G.OTPCFG.url){ toast('فعّل خدمة الرسائل أولاً من «الحساب ← الدخول والرسائل»'); return; }
  let res;
  const old = btn.innerHTML; btn.disabled = true; btn.textContent = 'جارٍ الصياغة بـ Claude…';
  try { res = await worker('/ai/rewrite', { items:items.map((c?: any) => ({ id:c.id, text:c.desc || c.observation || '', area:c.area || '', type:c.ftype || '' })) }, await ST.AUTH.currentUser.getIdToken()); }
  catch (e){ toast(e?.message && /[؀-ۿ]/.test(e.message) ? e.message : 'تعذّرت الصياغة' + (e?.code ? ' (' + e.code + ')' : '')); return; }
  finally { btn.disabled = false; btn.innerHTML = old; }
  const sug = Object.fromEntries((res.items || ([] as any[])).map((x?: any) => [x.id, x.text]));
  window.__hqiModal.open('walkAi', { items, sug }); // [react-modal] src/modals/WalkModals.tsx
}
export async function walkAiSave(btn?: any){
  const pick = [...document.querySelectorAll('[data-aion]')].filter((x?: any) => x.checked).map((x?: any) => [x.dataset.aion, (document.querySelector(`[data-aitx="${x.dataset.aion}"]`)?.value || '').trim()]).filter(([, t]: any) => t);
  if (!pick.length){ toast('حدّد ملاحظة واحدة على الأقل'); return; }
  btn.disabled = true;
  try { const b = ST.DB.batch(); pick.forEach(([id, t]: any) => b.update(ST.DB.collection('capa').doc(id), { observationPro:t.slice(0, 400), observationProAt:new Date().toISOString(), observationProDesc:true })); await b.commit();
    closeModal(); toast(`اعتُمدت صياغة ${pick.length} ملاحظة وستظهر في التقارير`); }
  catch (e){ btn.disabled = false; toast('تعذّر الحفظ' + (e?.code ? ' (' + e.code + ')' : '')); }
}

/* ---- report (same layout as the PowerPoint round report: summary, follow-up table, photo pages) ---- */
// PDF pages in the same landscape layout as the PowerPoint report (cover, summary, 15-row follow-up table, three findings a page)
export async function walkPapers(w?: any, items?: any, dept?: any, vlinks: any = {}){
  if (dept) items = items.filter((c?: any) => c.dept === dept);
  await Promise.all([...new Set(items.flatMap((c?: any) => [...(c.photos || ([] as any[])).slice(0, 2), (c.afterPhotos || ([] as any[])).slice(-1)[0], ...(c.videos || ([] as any[])).map((v?: any) => v.poster)]).filter(Boolean))].map(loadPhotoData));
  const hn = hName(w.hotel), byT = countBy(items, (c?: any) => c.ftype), byA = countBy(items, (c?: any) => c.area), mx = Math.max(1, ...byA.map((x?: any) => x[1]));
  let pg = 0; const pages: any[] = [], page = (body?: any, cls: any = '') => { pg++; pages.push(`<div class="paper wkl ${cls}">${body}<div class="wkl-foot"><span class="wkl-pg num">${pg}</span></div></div>`); };
  const head = (t?: any, pill?: any, extra: any = '') => `<div class="wkl-head"><h2>${esc(t)}</h2>${extra}${pill ? `<span class="wkl-pill">${esc(pill)}</span>` : ''}</div>`;
  const d = (x?: any) => x ? x.slice(0, 10).split('-').reverse().join('/') : '';
  page(`<img class="wkl-logo" src="${repLogo()}" alt=""><div class="wkl-cover"><div class="wkl-bldg">${BLDG_SVG}</div><h1>تقرير ${esc(hn)}${w.title ? ' – ' + esc(w.title) : ''}</h1><i class="wkl-line"></i>
    <b class="wkl-dl">التاريخ</b><p class="wkl-date">${esc(fDateY(w.date))}</p>${w.byName ? `<p class="wkl-by">أعدّه: ${esc(w.byName)}</p>` : ''}${dept ? `<p class="wkl-by">القسم: <b>${esc(dept)}</b></p>` : ''}</div>`, 'cover');
  const tiles = [['إجمالي الملاحظات', items.length, true], ...byT.map(([t, n]: any) => [t, n])].slice(0, 6), half = Math.ceil(byA.length / 2) || 1;
  page(head('ملخص النتائج') + `<p class="wkl-sub">${esc(hn)}${w.title ? ' – ' + esc(w.title) : ''}  •  تاريخ الجولة ${esc(w.date.split('-').reverse().join('-'))}  •  جولة تفتيش ميدانية</p>
    <div class="wkl-tiles">${tiles.map(([t, n, big]: any) => `<div class="wkl-tile ${big ? 'big' : ''}"><b class="num">${n}</b><span>${esc(t)}</span></div>`).join('')}</div>
    <h3 class="wkl-h3">توزيع الملاحظات حسب المنطقة</h3><div class="wkl-bars">${[byA.slice(0, half), byA.slice(half)].map((col?: any) => `<div>${col.map(([a, n]: any) => `<div class="wkl-br"><span>${esc(a)}</span><i><b style="width:${Math.round(n / mx * 100)}%"></b></i><em class="num">${n}</em></div>`).join('')}</div>`).join('')}</div>`);
  const legend = `<span class="wkl-leg"><i class="ok"></i>ضمن المدة<i class="last"></i>في آخر يوم من المدة<i class="late"></i>بعد انتهاء المدة (اكتب السبب في الحالة)</span>`;
  for (let i = 0; i < items.length; i += 15){ const ch = items.slice(i, i + 15);
    page(head('جدول متابعة الملاحظات', `من ${i + 1} إلى ${i + ch.length} (الإجمالي ${items.length})`, legend) + `<table class="wkl-tbl"><thead><tr><th>م</th><th>المنطقة</th><th>الموقع</th><th>الملاحظة</th><th>الجهة المسؤولة</th><th>الموعد المستهدف</th><th>تاريخ الإغلاق</th><th>الحالة</th></tr></thead><tbody>
      ${ch.map((c?: any) => { const st = fState(c); return `<tr><td class="num"><b>${c.wn || ''}</b></td><td>${esc(c.area || '')}</td><td class="tx">${esc(wkLocOf(c))}</td><td class="tx">${esc(wkText(c))}${c.deptStatus || c.deptNote ? `<small>رد القسم${c.deptStatus ? ' (' + esc(c.deptStatus) + (c.deptBy ? ' · ' + esc(c.deptBy) : '') + (c.deptAt ? ' · ' + esc(fDate(c.deptAt.slice(0, 10))) : '') + ')' : ''}: ${esc(c.deptNote || '—')}${c.deptStatus === 'تم' && !(c.afterPhotos || ([] as any[])).length ? ' · بدون صورة بعد' : ''}</small>` : ''}</td><td>${esc(c.dept || '')}</td><td class="num">${d(c.due)}</td><td class="num">${d(c.status === 'مغلقة' ? c.closedAt : '')}</td><td class="st ${walkTiming(c)}">${esc(st.k === 'closed' ? 'مغلقة' : st.label)}</td></tr>`; }).join('')}</tbody></table>`); }
  for (let i = 0; i < items.length; i += 3){ const ch = items.slice(i, i + 3), same = ch.every((c?: any) => c.area && c.area === ch[0].area);
    page(head(same ? ch[0].area : 'الملاحظات المرصودة', `الملاحظات من ${i + 1} إلى ${i + ch.length}`) + `<div class="wkl-grid">${ch.map((c?: any) => { const ph = (c.photos || ([] as any[]))[0], af = (c.afterPhotos || ([] as any[])).slice(-1)[0];
      const vp = !ph && c.videos?.[0] ? c.videos[0].poster : '';
      return `<div class="wkl-cell"><div class="wkl-img">${ph ? `<img src="${PHOTOS[ph] || PIXEL}" alt="">${(c.photos || ([] as any[]))[1] ? `<img class="wkl-b2" src="${PHOTOS[c.photos[1]] || PIXEL}" alt="">` : ''}` : vp ? `<img src="${PHOTOS[vp] || PIXEL}" alt=""><b class="wkl-play">▶</b>` : '<span>لا توجد صورة</span>'}${af ? `<div class="wkl-af"><img src="${PHOTOS[af] || PIXEL}" alt=""><em>بعد</em></div><em class="wkl-bf">قبل</em>` : ''}</div>
        <div class="wkl-card"><span class="wkl-n num">${c.wn || ''}</span><b>${esc(wkText(c))}</b>${wkLocOf(c) ? `<small>الموقع: <strong>${esc(wkLocOf(c))}</strong></small>` : ''}<small>الجهة المسؤولة: <strong>${esc(c.dept || '')}</strong>  |  ${esc(c.ftype || '')}${c.videos?.length ? '  |  🎬 فيديو' : ''}</small>${c.deptStatus ? `<small>رد القسم: <strong>${esc(c.deptStatus)}</strong>${c.deptNote ? ' — ' + esc(c.deptNote) : ''}${c.deptStatus === 'تم' && !af ? ' (بدون صورة بعد)' : ''}</small>` : ''}</div></div>`; }).join('')}</div>`); }
  const vItems = items.flatMap((c?: any) => (c.videos || ([] as any[])).map((v?: any) => ({ c, v })));
  for (let i = 0; i < vItems.length; i += 3){ const ch = vItems.slice(i, i + 3);
    page(head('فيديوهات الجولة', `${vItems.length} ${vItems.length === 1 ? 'فيديو' : 'فيديوهات'}`) + `<div class="wkl-grid">${ch.map(({ c, v }: any) => { const ln = vlinks[c.id] || '';
      return `<div class="wkl-cell"><div class="wkl-img wkl-vimg"${ln ? ` data-pdf-link="${esc(ln)}"` : ''}><img src="${PHOTOS[v.poster] || PIXEL}" alt=""><b class="wkl-play">▶</b></div>
        <div class="wkl-card"><span class="wkl-n num">${c.wn || ''}</span><b>${esc(wkText(c))}</b><small>${ln ? '<strong class="wkl-watch">اضغط على الصورة لمشاهدة الفيديو</strong>' : 'الفيديو في المنصة'}${v.dur ? '  |  ' + v.dur + ' ثانية' : ''}</small></div></div>`; }).join('')}</div>`); }
  return pages.join('');
}
export async function toJpeg(src?: any, max: any = 1400){
  if (!src || src === PIXEL) return null;
  return new Promise((res?: any) => { const im = new Image(); im.onload = () => { const s = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
    c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    res({ data:c.toDataURL('image/jpeg', 0.85), w:c.width, h:c.height }); }; im.onerror = () => res(null); im.src = src; });
}
// a simple gold building mark for the cover (drawn here, so the report needs no outside icon)
export const BLDG_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><g fill="#C5A059"><path d="M8 80V44h24v36H22v-6h-4v6z"/><path d="M36 80V52h24v28H50v-6h-4v6z"/><path d="M64 80V16h24v64H78v-6h-4v6z"/></g><g fill="#fff"><rect x="13" y="50" width="4" height="4"/><rect x="23" y="50" width="4" height="4"/><rect x="13" y="58" width="4" height="4"/><rect x="23" y="58" width="4" height="4"/><rect x="13" y="66" width="4" height="4"/><rect x="23" y="66" width="4" height="4"/><rect x="41" y="58" width="4" height="4"/><rect x="51" y="58" width="4" height="4"/><rect x="41" y="66" width="4" height="4"/><rect x="51" y="66" width="4" height="4"/><rect x="69" y="22" width="4" height="4"/><rect x="79" y="22" width="4" height="4"/><rect x="69" y="30" width="4" height="4"/><rect x="79" y="30" width="4" height="4"/><rect x="69" y="38" width="4" height="4"/><rect x="79" y="38" width="4" height="4"/><rect x="69" y="46" width="4" height="4"/><rect x="79" y="46" width="4" height="4"/><rect x="69" y="54" width="4" height="4"/><rect x="79" y="54" width="4" height="4"/><rect x="69" y="62" width="4" height="4"/><rect x="79" y="62" width="4" height="4"/></g></svg>`;
export async function toPng(src?: any){ return new Promise((res?: any) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); res(c.toDataURL('image/png')); }; im.onerror = () => res(null); im.src = src; }); }
export async function svgPng(svg?: any, px: any = 360){
  return new Promise((res?: any) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = px; c.getContext('2d').drawImage(im, 0, 0, px, px); res(c.toDataURL('image/png')); };
    im.onerror = () => res(null); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
}
export async function urlData(u?: any){ try { const b = await (await fetch(u)).blob(); return await new Promise((r?: any) => { const f = new FileReader(); f.onload = () => r(f.result); f.onerror = () => r(null); f.readAsDataURL(b); }); } catch { return null; } }
// timing colour used in the follow-up table and its legend: on time, on the last day, past the deadline
export function walkTiming(c?: any){
  const end = c.status === 'مغلقة' && c.closedAt ? c.closedAt.slice(0, 10) : today();
  if (!c.due) return 'ok';
  return end > c.due ? 'late' : end === c.due ? 'last' : 'ok';
}
/* PowerPoint copy of the walk report, laid out like the team's own round report (20×10 slides, patterned background,
   cover, summary with tiles and area bars, 15-row follow-up table, three findings per slide, numbered footer) */
export async function walkPptx(){
  const w = walkOf(W.id); if (!w) return; const items = walkItems(w.id);
  await loadLib(LIBS.pptx);
  await Promise.all([...new Set(items.flatMap((c?: any) => [...(c.photos || ([] as any[])).slice(0, 2), (c.afterPhotos || ([] as any[])).slice(-1)[0]]).filter(Boolean))].map(loadPhotoData));
  const P = new window.PptxGenJS(); P.defineLayout({ name:'HQ', width:20, height:10 }); P.layout = 'HQ'; P.rtlMode = true; P.title = `تقرير جولة ${hName(w.hotel)}`;
  const F = 'Dubai', BR = '7A5530', DK = '3B2918', MID = '6E5A45', BG1 = 'F1E7D9', BG2 = 'E8DAC6', GOLD = 'C29A66', hn = hName(w.hotel);
  const T = (o?: any) => ({ fontFace:F, rtlMode:true, lang:'ar-SA', align:'right', valign:'middle', color:DK, margin:0, ...o });
  const bg = await toJpeg(await urlData('brand/rep-bg.jpg') || '', 1600), logo = await logoImg(600), bldg = await svgPng(BLDG_SVG);
  let pg = 0;
  const slide = () => { const s = P.addSlide(); pg++; s.background = bg ? { data:(bg as any).data } : { color:'FFFFFF' }; return s; };
  const foot = (s?: any) => { s.addShape(P.shapes.LINE, { x:0.82, y:9.16, w:18.36, h:0, line:{ color:GOLD, width:1 } });
    s.addShape(P.shapes.OVAL, { x:0.82, y:9.3, w:0.57, h:0.57, fill:{ color:BR }, line:{ color:BR } });
    s.addText(String(pg), T({ x:0.82, y:9.3, w:0.57, h:0.57, fontSize:13, bold:true, color:'FFFFFF', align:'center' })); };
  const head = (s?: any, title?: any, pill?: any) => { s.addText(title, T({ x:4.5, y:0.36, w:14.68, h:0.77, fontSize:30, bold:true }));
    if (pill){ s.addShape(P.shapes.ROUNDED_RECTANGLE, { x:0.82, y:0.47, w:3.61, h:0.55, rectRadius:0.27, fill:{ color:BR }, line:{ color:BR } });
      s.addText(pill, T({ x:0.82, y:0.47, w:3.61, h:0.55, fontSize:14, bold:true, color:'FFFFFF', align:'center' })); } };
  // 1) cover
  let s = slide();
  if (logo) s.addImage({ data:(logo as any).data, x:0.82, y:0.44, w:1.78, h:1.78 * (logo as any).h / (logo as any).w });
  if (bldg) s.addImage({ data:bldg, x:9.11, y:1.66, w:1.78, h:1.78 });
  s.addText(`تقرير ${hn}${w.title ? ' – ' + w.title : ''}`, T({ x:2, y:3.6, w:16, h:0.95, fontSize:44, bold:true, color:'7A3E14', align:'center' }));
  s.addShape(P.shapes.LINE, { x:8.2, y:5.0, w:3.6, h:0, line:{ color:'4A3728', width:1 } });
  s.addText('التاريخ', T({ x:2, y:5.28, w:16, h:0.35, fontSize:13, bold:true, color:'4A3728', align:'center' }));
  s.addText(fDateY(w.date), T({ x:2, y:5.72, w:16, h:0.45, fontSize:18, color:'5D4D3F', align:'center' }));
  if (w.byName) s.addText(`أعدّه: ${w.byName}`, T({ x:2, y:6.3, w:16, h:0.4, fontSize:14, color:'5D4D3F', align:'center' }));
  // 2) summary
  s = slide(); head(s, 'ملخص النتائج');
  s.addText(`${hn}${w.title ? ' – ' + w.title : ''}  •  تاريخ الجولة ${w.date.split('-').reverse().join('-')}  •  جولة تفتيش ميدانية`, T({ x:0.82, y:1.15, w:18.36, h:0.45, fontSize:15, color:MID }));
  const byT = countBy(items, (c?: any) => c.ftype), byA = countBy(items, (c?: any) => c.area), tiles = [['إجمالي الملاحظات', items.length, true], ...byT.map(([t, n]: any) => [t, n])].slice(0, 6);
  const tw = 2.85, tg = 0.3, tx0 = 10 + (tiles.length * tw + (tiles.length - 1) * tg) / 2;
  tiles.forEach(([t, n, big]: any, i?: any) => { const x = tx0 - (i + 1) * tw - i * tg;
    s.addShape(P.shapes.ROUNDED_RECTANGLE, { x, y:1.95, w:tw, h:1.9, rectRadius:0.12, fill:{ color: big ? BR : BG1 }, line:{ color: big ? BR : BG2 }, shadow:{ type:'outer', blur:4, offset:2, angle:90, color:'000000', opacity:0.12 } });
    s.addText(String(n), T({ x, y:2.05, w:tw, h:1.05, fontSize:48, bold:true, color: big ? 'FFFFFF' : DK, align:'center' }));
    s.addText(t, T({ x, y:3.1, w:tw, h:0.5, fontSize:16, color: big ? 'FFFFFF' : MID, align:'center' })); });
  s.addText('توزيع الملاحظات حسب المنطقة', T({ x:8, y:4.3, w:11.18, h:0.55, fontSize:20, bold:true }));
  const rowsA = byA.slice(0, 12), perCol = Math.ceil(rowsA.length / 2) || 1, mx = Math.max(1, ...rowsA.map((x?: any) => x[1]));
  s.addShape(P.shapes.ROUNDED_RECTANGLE, { x:0.82, y:4.95, w:18.36, h:0.5 + perCol * 0.5, rectRadius:0.12, fill:{ color:BG1 }, line:{ color:BG2 } });
  rowsA.forEach(([a, n]: any, i?: any) => { const col = Math.floor(i / perCol), y = 5.2 + (i % perCol) * 0.5, xr = col ? 9.9 : 19.0;
    s.addText(a, T({ x:xr - 3.3, y, w:3.2, h:0.4, fontSize:15 }));
    const bw = 4.4 * n / mx; s.addShape(P.shapes.ROUNDED_RECTANGLE, { x:xr - 3.5 - bw, y:y + 0.1, w:bw, h:0.22, rectRadius:0.11, fill:{ color:BR }, line:{ color:BR } });
    s.addText(String(n), T({ x:xr - 3.5 - bw - 0.6, y, w:0.5, h:0.4, fontSize:15, bold:true, align:'left' })); });
  foot(s);
  // 3) follow-up table, 15 rows a slide
  const TC: Record<string, any> = { ok:'2E7D32', last:'E08A00', late:'C62828' };
  const hd = ['الحالة','تاريخ الإغلاق','الموعد المستهدف','الجهة المسؤولة','الملاحظة','الموقع','المنطقة','م'].map((t?: any) => ({ text:t, options:{ bold:true, color:'FFFFFF', fill:{ color:BR }, align:'center', fontSize:14 } }));
  for (let i = 0; i < items.length; i += 15){ const ch = items.slice(i, i + 15);
    s = slide(); head(s, 'جدول متابعة الملاحظات', `من ${i + 1} إلى ${i + ch.length} (الإجمالي ${items.length})`);
    [['ok','ضمن المدة', 12.95, 1.5], ['last','في آخر يوم من المدة', 11.15, 2.1], ['late','بعد انتهاء المدة (اكتب السبب في الحالة)', 7.65, 3.8]].forEach(([k, t, xr, tw2]: any) => {
      s.addShape(P.shapes.RECTANGLE, { x:xr - 0.2, y:0.665, w:0.16, h:0.16, fill:{ color:TC[k] }, line:{ color:TC[k] } });
      s.addText(t, T({ x:xr - 0.3 - tw2, y:0.5, w:tw2, h:0.5, fontSize:12, color:MID })); });
    const d = (x?: any) => x ? x.slice(0, 10).split('-').reverse().join('/') : '';
    const rows: any[] = [hd, ...ch.map((c?: any, k?: any) => { const fill: Record<string, any> = { color: k % 2 ? BG2 : BG1 }, tm = walkTiming(c), st = fState(c);
      const cell = (text?: any, o: any = {}) => ({ text, options:{ fill, ...o } });
      return [cell(st.k === 'closed' ? 'مغلقة' : st.label, { color:TC[tm], bold:true, align:'center' }), cell(d(c.status === 'مغلقة' ? c.closedAt : ''), { align:'center' }), cell(d(c.due), { align:'center' }),
        cell(c.dept || '', { align:'center' }), cell((wkText(c)) + (c.deptNote ? `\nرد القسم: ${c.deptNote}` : '')), cell(wkLocOf(c)), cell(c.area || '', { align:'center' }), cell(String(c.wn || ''), { bold:true, align:'center' })]; })];
    s.addTable(rows, { x:1.09, y:1.37, w:17.83, colW:[1.75, 1.6, 1.6, 2.2, 5.0, 2.9, 2.15, 0.63], fontFace:F, fontSize:12.5, color:DK, rtlMode:true, align:'right', valign:'middle', border:{ type:'solid', pt:0.75, color:'FFFFFF' }, rowH:0.46, autoPage:false });
    foot(s); }
  const vl = items.some((c?: any) => (c.videos || ([] as any[])).length) ? await walkVidLinks(w, items, '', '') : {};
  // 5) a finding's first video is in its box; any more follow the slide of their finding
  // iPhone videos are QuickTime (.mov): same family as MP4, so they are embedded as MP4, which PowerPoint plays (WebM stays a link)
  async function vidBox(s?: any, c?: any, v?: any, x?: any, y?: any, w?: any, h?: any){
    s.addShape(P.shapes.RECTANGLE, { x, y, w, h, fill:{ color:'000000' }, line:{ color:'000000' } });
    await loadPhotoData(v.poster); const pj = v.poster ? await toJpeg(PHOTOS[v.poster], 1280) : null;
    const r = v.w && v.h ? v.w / v.h : 9 / 16, vw = Math.min(w, h * r), vh = vw / r, vx = x + (w - vw) / 2, vy = y + (h - vh) / 2;
    let done = false;
    if (/mp4|quicktime|mov/i.test(v.type || '')){ try { const b64 = await vidB64(v), cover = pj ? await toPng((pj as any).data) : null;
      s.addMedia({ type:'video', data:'video/mp4;base64,' + b64, ...(cover ? { cover } : {}), x:vx, y:vy, w:vw, h:vh }); done = true; } catch {} }
    if (!done && pj) s.addImage({ data:(pj as any).data, x:vx, y:vy, w:vw, h:vh, hyperlink:{ url:vl[c.id] || location.origin } });
    s.addText(done ? '▶ فيديو' : '▶ فيديو (اضغط)', T({ x:x + 0.08, y:y + h - 0.38, w:1.5, h:0.32, fontSize:11, bold:true, color:'FFFFFF', fill:{ color:'1F4E79' }, align:'center' })); }
  async function vidSlides(list?: any){ for (const { c, v } of list.flatMap((c?: any) => (c.videos || ([] as any[])).slice(1).map((v?: any) => ({ c, v })))){ s = slide(); head(s, `فيديو الملاحظة ${c.wn || ''}`, c.area || '');
    await loadPhotoData(v.poster); const pj = await toJpeg(PHOTOS[v.poster], 1280);
    const bw = 15.5, bh = 6.9, r = v.w && v.h ? v.w / v.h : 16 / 9, vw = Math.min(bw, bh * r), vh = vw / r, vx = 10 - vw / 2, vy = 1.35 + (bh - vh) / 2;
    let done = false;
    if (/mp4|quicktime|mov/i.test(v.type || '')){ try { const b64 = await vidB64(v), cover = pj ? await toPng((pj as any).data) : null;
      s.addMedia({ type:'video', data:'video/mp4;base64,' + b64, ...(cover ? { cover } : {}), x:vx, y:vy, w:vw, h:vh }); done = true; } catch {} }
    if (!done){ if (pj) s.addImage({ data:(pj as any).data, x:vx, y:vy, w:vw, h:vh, hyperlink:{ url:vl[c.id] || location.origin } });
      s.addText('▶ اضغط على الصورة لمشاهدة الفيديو', T({ x:vx, y:vy + vh - 0.6, w:vw, h:0.5, fontSize:14, bold:true, color:'FFFFFF', fill:{ color:'000000', transparency:45 }, align:'center' })); }
    s.addText([{ text:wkText(c), options:{ bold:true } }, { text:`${wkLocOf(c) ? '   |   الموقع: ' + wkLocOf(c) : ''}   |   الجهة المسؤولة: ${c.dept || ''}${v.dur ? '   |   ' + v.dur + ' ثانية' : ''}`, options:{ color:MID } }], T({ x:0.82, y:8.45, w:18.36, h:0.55, fontSize:15 }));
    foot(s); } }
  // 4) findings, three a slide, titled by their area
  for (let i = 0; i < items.length; i += 3){ const ch = items.slice(i, i + 3), same = ch.every((c?: any) => c.area && c.area === ch[0].area);
    s = slide(); head(s, same ? ch[0].area : 'الملاحظات المرصودة', `الملاحظات من ${i + 1} إلى ${i + ch.length}`);
    for (let k = 0; k < ch.length; k++){ const c = ch[k], x = 19.18 - (k + 1) * 5.95 + 0.25, ph = (c.photos || ([] as any[]))[0], ph2 = (c.photos || ([] as any[]))[1], af = (c.afterPhotos || ([] as any[])).slice(-1)[0];
      const a = ph ? await toJpeg(PHOTOS[ph]) : null, a2 = ph2 ? await toJpeg(PHOTOS[ph2]) : null, b = af ? await toJpeg(PHOTOS[af]) : null;
      // «قبل» and «بعد» the same size side by side (قبل on the right); without an «بعد» photo the problem photo takes the whole width
      const pw = b ? 2.75 : 5.6, bx = b ? x + 2.9 : x + 0.05, tag = (tx?: any, t?: any, c?: any) => s.addText(t, T({ x:tx, y:6.72, w:0.7, h:0.32, fontSize:11, bold:true, color:'FFFFFF', fill:{ color:c }, align:'center' }));
      // the finding's first video sits in its box with the photos (in place of the second photo beside «بعد»), marked «▶ فيديو» under it
      const vd = (c.videos || ([] as any[]))[0], L = (b ? [a, vd ? null : a2, vd ? 'v' : null] : [a, a2, vd ? 'v' : null]).filter(Boolean);
      const cell = async (o?: any, cx?: any, cy?: any, cw?: any, chh?: any) => { if (o === 'v') await vidBox(s, c, vd, cx, cy, cw, chh); else s.addImage({ data:o.data, x:cx, y:cy, w:cw, h:chh, sizing:{ type:'cover', w:cw, h:chh } }); };
      if (!L.length){ s.addShape(P.shapes.RECTANGLE, { x:bx, y:1.35, w:pw, h:5.75, fill:{ color:BG1 }, line:{ color:BG2 } }); s.addText('لا توجد صورة', T({ x:bx, y:3.9, w:pw, h:0.5, fontSize:14, color:MID, align:'center' })); }
      else if (L.length === 1) await cell(L[0], bx, 1.35, pw, 5.75);
      else if (b){ await cell(L[0], bx, 1.35, pw, 2.83); await cell(L[1], bx, 4.27, pw, 2.83); }
      else if (L.length === 2){ await cell(L[0], x + 2.9, 1.35, 2.75, 5.75); await cell(L[1], x + 0.05, 1.35, 2.75, 5.75); }
      else { await cell(L[0], x + 2.9, 1.35, 2.75, 2.83); await cell(L[1], x + 2.9, 4.27, 2.75, 2.83); await cell(L[2], x + 0.05, 1.35, 2.75, 5.75); }
      if (b){ tag(bx + pw - 0.78, 'قبل', 'B23A2E');
        s.addImage({ data:(b as any).data, x:x + 0.05, y:1.35, w:2.75, h:5.75, sizing:{ type:'cover', w:2.75, h:5.75 } });
        s.addShape(P.shapes.RECTANGLE, { x:x + 0.05, y:1.35, w:2.75, h:5.75, fill:{ type:'none' }, line:{ color:'2E7D32', width:2 } });
        tag(x + 2.02, 'بعد', '2E7D32'); }
      s.addShape(P.shapes.ROUNDED_RECTANGLE, { x, y:7.3, w:5.7, h:1.55, rectRadius:0.1, fill:{ color:BG1 }, line:{ color:BG2 }, shadow:{ type:'outer', blur:3, offset:1, angle:90, color:'000000', opacity:0.1 } });
      s.addShape(P.shapes.OVAL, { x:x + 5.0, y:7.55, w:0.55, h:0.55, fill:{ color:BR }, line:{ color:BR } });
      s.addText(String(c.wn || ''), T({ x:x + 5.0, y:7.55, w:0.55, h:0.55, fontSize:14, bold:true, color:'FFFFFF', align:'center' }));
      s.addText([{ text:wkText(c), options:{ bold:true } }, ...(wkLocOf(c) ? [{ text:'الموقع: ' + wkLocOf(c), options:{ breakLine:false, fontSize:12, color:MID } }] : [])].map((r?: any, k?: any) => k ? { ...r, text:'\n' + r.text } : r), T({ x:x + 0.2, y:7.42, w:4.7, h:0.9, fontSize:14, valign:'middle', lineSpacingMultiple:1.15 }));
      s.addText([{ text:'الجهة المسؤولة: ', options:{ color:MID } }, { text:c.dept || '', options:{ bold:true, color:BR } }, { text:'   |   ' + (c.ftype || ''), options:{ color:MID } }], T({ x:x + 0.2, y:8.38, w:5.3, h:0.38, fontSize:12 })); }
    foot(s); await vidSlides(ch); }
  await saveFile(`تقرير جولة ${hn} ${w.date}.pptx`, await P.write({ outputType:'blob' }));
}
/* ========== التقرير الشهري للإدارة: the whole platform for one month, in the landscape report design, with a page per department ========== */
export const bossCfg = () => ((RAW.settings || ([] as any[])).find((x?: any) => x.id === 'lists') || ({} as any)).boss || ({} as any);
export const pctOf = (a?: any, b?: any) => b ? Math.round(a / b * 100) : null;
export function mrData(m?: any){
  const pm = shiftMonth(m, -1), hs = hotels();
  const C = S.complaints.filter((c?: any) => inM(c.datetime, m)), Cp = S.complaints.filter((c?: any) => inM(c.datetime, pm));
  const R = S.reviews.filter((r?: any) => inM(r.date, m)), Rp = S.reviews.filter((r?: any) => inM(r.date, pm));
  const stars = (l?: any) => l.length ? Math.round(l.reduce((s?: any, r?: any) => s + Number(r.stars || 0), 0) / l.length * 100) / 100 : null;
  const SV = (S.surveys || ([] as any[])).filter((s?: any) => inM(s.at, m)), SVp = (S.surveys || ([] as any[])).filter((s?: any) => inM(s.at, pm));
  const capaD = (c?: any) => (c.createdAt || c.date || '').slice(0, 10);
  const A = S.capa.filter((c?: any) => !c.walkId && inM(capaD(c), m)), Ap = S.capa.filter((c?: any) => !c.walkId && inM(capaD(c), pm));
  const AU = S.audits.filter((a?: any) => a.status === 'مكتملة' && a.kind !== 'sop' && inM(a.date, m)), AUp = S.audits.filter((a?: any) => a.status === 'مكتملة' && a.kind !== 'sop' && inM(a.date, pm));
  const avgPct = (l?: any) => { const v = l.map((a?: any) => Number(a.pct)).filter((x?: any) => x >= 0 && !isNaN(x)); return v.length ? Math.round(v.reduce((s?: any, x?: any) => s + x, 0) / v.length) : null; };
  const WF = S.capa.filter((c?: any) => c.walkId && inM(capaD(c), m)), WFp = S.capa.filter((c?: any) => c.walkId && inM(capaD(c), pm));
  const INC = (S.incidents || ([] as any[])).filter((x?: any) => inM(x.date || x.at || x.createdAt, m)), INCp = (S.incidents || ([] as any[])).filter((x?: any) => inM(x.date || x.at || x.createdAt, pm));
  const rnd = (v?: any) => v == null || isNaN(v) ? null : Math.round(Number(v) * 10) / 10;
  const kv = (id?: any) => { const k = KPIS.find((x?: any) => x.id === id); if (!k) return null; const e = evalKpi(k, null, m); return rnd(e?.cur?.v ?? null); };
  const kvp = (id?: any) => { const k = KPIS.find((x?: any) => x.id === id); if (!k) return null; const e = evalKpi(k, null, pm); return rnd(e?.cur?.v ?? null); };
  const closedIn = (l?: any) => l.filter((c?: any) => c.status === 'مغلقة').length;
  const tiles: any[] = [
    { t:'الشكاوى', v:C.length, p:Cp.length, good:-1 },
    { t:'حل الشكاوى ضمن SLA', v:kv('sla'), p:kvp('sla'), unit:'%', good:1 },
    ...PLATFORMS.map((pf?: any) => ({ t:`متوسط ${pf}`, v:pfAvg(R.filter((r?: any) => r.platform === pf), pf), p:pfAvg(Rp.filter((r?: any) => r.platform === pf), pf), unit:` من ${defScale(pf)}`, good:1 })),
    { t:'مؤشر توصية النزلاء NPS', v:SV.length ? npsOf(SV) : null, p:SVp.length ? npsOf(SVp) : null, good:1 },
    { t:'إغلاق الإجراءات التصحيحية', v:kv('capa'), p:kvp('capa'), unit:'%', good:1 },
    { t:'الامتثال في الجولات', v:avgPct(AU), p:avgPct(AUp), unit:'%', good:1 },
    { t:'ملاحظات جولات الملاحظات', v:WF.length, p:WFp.length, good:-1 },
    { t:'الحوادث', v:INC.length, p:INCp.length, good:-1 }
  ];
  const byHotel = hs.map((h?: any) => { const c = C.filter((x?: any) => x.hotel === h.id), r = R.filter((x?: any) => x.hotel === h.id), au = AU.filter((x?: any) => x.hotel === h.id), wf = WF.filter((x?: any) => x.hotel === h.id), a = A.filter((x?: any) => x.hotel === h.id);
    return { h, nC:c.length, cl:pctOf(closedIn(c), c.length), rating:stars(r), sa:pfEach(r), aud:avgPct(au), nW:wf.length, wCl:pctOf(closedIn(wf), wf.length), nA:a.length, aCl:pctOf(closedIn(a), a.length) }; });
  const deptList: any[] = [...new Set([...DEPTS, ...C.map((c?: any) => c.dept), ...A.map((c?: any) => c.dept), ...WF.map((c?: any) => c.dept)].filter(Boolean))];
  const depts = deptList.map((d?: any) => {
    const c = C.filter((x?: any) => x.dept === d), a = A.filter((x?: any) => x.dept === d), wf = WF.filter((x?: any) => x.dept === d);
    const openNow = S.capa.filter((x?: any) => x.dept === d && x.status !== 'مغلقة'), overdueNow = openNow.filter((x?: any) => x.due && x.due < today());
    if (!c.length && !a.length && !wf.length && !overdueNow.length) return null;
    const cats = countBy(c, (x?: any) => x.category).slice(0, 3), reps = countBy(wf, (x?: any) => x.desc).filter((x?: any) => x[1] > 1).slice(0, 3);
    const days = [...a, ...wf].filter((x?: any) => x.status === 'مغلقة' && x.closedAt && (x.createdAt || x.date)).map((x?: any) => Math.max(0, dayDiff(capaCloseDay(x), (x.createdAt || x.date).slice(0, 10))));
    const rate = pctOf(closedIn(c) + closedIn(a) + closedIn(wf), c.length + a.length + wf.length);
    const lateC = c.filter((x?: any) => cState(x).k === 'overdue').length;
    const grade = rate == null ? ['—', ''] : rate >= 90 && !overdueNow.length ? ['ممتاز', 'ok'] : rate >= 70 ? ['جيد', 'warn'] : ['يحتاج متابعة', 'bad'];
    return { d, c, a, wf, cats, reps, rate, lateC, openNow:openNow.length, overdueNow:overdueNow.length, avgDays: days.length ? Math.round(days.reduce((s?: any, x?: any) => s + x, 0) / days.length) : null, grade,
      cCl:closedIn(c), aCl:closedIn(a), wCl:closedIn(wf) };
  }).filter(Boolean).sort((x?: any, y?: any) => (x.rate ?? 101) - (y.rate ?? 101));
  // the same problem again in the same room (complaints by their problem, walk findings by their note)
  const rooms = countBy([...C.map((c?: any) => [c, rcaProb(c)]), ...WF.map((a?: any) => [a, String(a.observation || a.title || '').trim().slice(0, 40)])].filter(([x, pr]: any) => x.room && pr), ([x, pr]: any) => `${hName(x.hotel)} · غرفة ${cwRoomN(x).room || x.room} — ${pr}`).filter((x?: any) => x[1] > 1).slice(0, 8);
  const cats = countBy(C, (c?: any) => c.category).slice(0, 6);
  const recs: any[] = [];
  const sla = kv('sla'); if (sla != null && sla < 90) recs.push(`رفع نسبة حل الشكاوى ضمن الوقت من ${sla}% إلى 90% على الأقل، بالتركيز على ${cats[0] ? '«' + cats[0][0] + '»' : 'التصنيفات الأكثر تكراراً'}.`);
  depts.filter((x?: any) => x.overdueNow).slice(0, 3).forEach((x?: any) => recs.push(`متابعة قسم ${x.d}: ${x.overdueNow} إجراء تصحيحي متأخر حالياً.`));
  if (rooms[0]) recs.push(`فحص شامل للغرف المتكررة (${rooms.slice(0, 3).map((r?: any) => r[0].split(' · ')[1]).join('، ')}) لمعالجة السبب الجذري.`);
  PLATFORMS.forEach((pf?: any) => { const r0 = pfAvg(R.filter((r?: any) => r.platform === pf), pf), rp = pfAvg(Rp.filter((r?: any) => r.platform === pf), pf); if (r0 != null && rp != null && r0 < rp) recs.push(`انخفض متوسط ${pf} من ${rp} إلى ${r0} (من ${defScale(pf)}): مراجعة تقييماته السلبية والرد عليها خلال 24 ساعة.`); });
  if (!recs.length) recs.push('الأداء مستقر هذا الشهر. الاستمرار في الجولات الدورية ومتابعة الإغلاق في الموعد.');
  // complaints and reviews, week by week (Saturday to Friday) inside the month
  const mEnd = ymd(addDays(parseD(shiftMonth(m, 1) + '-01'), -1)), weeks: any[] = [];
  for (let w = cwSat(parseD(m + '-01')); ymd(w) <= mEnd; w = addDays(w, 7)){ const f = ymd(w) < m + '-01' ? m + '-01' : ymd(w), t = ymd(addDays(w, 6)) > mEnd ? mEnd : ymd(addDays(w, 6));
    const l = C.filter((c?: any) => c.datetime.slice(0, 10) >= f && c.datetime.slice(0, 10) <= t), r = R.filter((x?: any) => (x.date || '').slice(0, 10) >= f && (x.date || '').slice(0, 10) <= t), sc = l.map((c?: any) => Number(c.score)).filter((x?: any) => x > 0);
    weeks.push({ f, t, n:l.length, cl:pctOf(closedIn(l), l.length), score: sc.length ? Math.round(sc.reduce((a?: any, x?: any) => a + x, 0) / sc.length * 100) / 100 : null, sat:pctOf(l.filter((c?: any) => c.guestSat === 'راضٍ').length, l.length), top:countBy(l, (c?: any) => c.category || 'أخرى')[0], nR:r.length, rStars:stars(r), pfs:pfEach(r) }); }
  const satDist = ['راضٍ', 'محايد', 'غير راضٍ'].map((k?: any) => [k, C.filter((c?: any) => c.guestSat === k).length]).concat([['غير مسجل', C.filter((c?: any) => !['راضٍ', 'محايد', 'غير راضٍ'].includes(c.guestSat)).length]]);
  const platforms = [...new Set([...PLATFORMS, ...R.map((r?: any) => r.platform || 'أخرى')])].map((p?: any) => [p, R.filter((r?: any) => (r.platform || 'أخرى') === p).length]).map(([p, n]: any) => { const l = R.filter((r?: any) => (r.platform || 'أخرى') === p), lp = Rp.filter((r?: any) => (r.platform || 'أخرى') === p);
    return { p, n, avg:pfAvg(l, p), prev:pfAvg(lp, p), sc:defScale(p), neg:l.filter((r?: any) => Number(r.stars) <= 2).length, rep:pctOf(l.filter((r?: any) => isNeg(r) && (r.contacted || r.replied)).length, l.filter(isNeg).length) }; });
  const negThemes = countBy(R.filter((r?: any) => Number(r.stars) <= 2), (r?: any) => r.item || 'أخرى').slice(0, 6);
  const rvSat: any[] = [['راضون (4–5 نجوم)', R.filter((r?: any) => Number(r.stars) >= 4).length, '#2E7D32'], ['محايدون (3 نجوم)', R.filter((r?: any) => Number(r.stars) === 3).length, '#C9A227'], ['غير راضين (1–2 نجوم)', R.filter((r?: any) => Number(r.stars) <= 2).length, '#C62828']];
  const notes = R.filter((r?: any) => (r.note || '').trim() && r.note !== NO_TXT).sort((a?: any, b?: any) => (b.date || '').localeCompare(a.date || ''));
  const rvQuotes: any[] = [...notes.filter((r?: any) => Number(r.stars) >= 4).slice(0, 2), ...notes.filter((r?: any) => Number(r.stars) <= 2).slice(0, 2)];
  const NEG = R.filter(isNeg).sort((a?: any, b?: any) => Number(a.stars) - Number(b.stars) || (b.date || '').localeCompare(a.date || ''));
  const negF: Record<string, any> = { n:NEG.length, replied:NEG.filter((r?: any) => r.replied).length, contacted:NEG.filter((r?: any) => r.contacted || r.replied).length, changed:NEG.filter((r?: any) => r.fuResult === 'غيّر تقييمه').length,
    removed:NEG.filter((r?: any) => r.fuResult === 'حذف التقييم').length, waiting:NEG.filter((r?: any) => r.fuResult === 'بانتظار رد النزيل').length, none:NEG.filter((r?: any) => !r.contacted && !r.replied).length, list:NEG };
  // guest complaints and satisfaction, the same five measures as the weekly executive summary
  const cst = (l?: any) => { const sc = l.map((c?: any) => Number(c.score)).filter((x?: any) => x > 0), cl = closedIn(l), rated = l.filter((c?: any) => ['راضٍ', 'محايد', 'غير راضٍ'].includes(c.guestSat)).length;
    return { n:l.length, cl, open:l.length - cl, pct:pctOf(cl, l.length), score: sc.length ? Math.round(sc.reduce((a?: any, x?: any) => a + x, 0) / sc.length * 100) / 100 : null, scN:sc.length,
      sat:l.filter((c?: any) => c.guestSat === 'راضٍ').length, satPct:pctOf(l.filter((c?: any) => c.guestSat === 'راضٍ').length, l.length), rated }; };
  const cs = cst(C), csp = cst(Cp);
  const catsPct = countBy(C, (c?: any) => c.category || 'أخرى').slice(0, 5).map(([t, n]: any) => [t, n, pctOf(n, C.length)]);
  const deptsC = countBy(C, (c?: any) => cDept(c)).slice(0, 5).map(([t, n]: any) => { const l = C.filter((c?: any) => cDept(c) === t); return [t, n, pctOf(closedIn(l), n), pctOf(l.filter((c?: any) => c.guestSat === 'راضٍ').length, n)]; });
  // guest voice: post-stay surveys, NPS and QR complaints
  const savg = (l?: any, k?: any) => { const v = l.map((s?: any) => Number(s[k])).filter((x?: any) => x > 0); return v.length ? Math.round(v.reduce((a?: any, x?: any) => a + x, 0) / v.length * 10) / 10 : null; };
  const gvOf = (l?: any, q?: any) => ({ n:l.length, nps: l.length ? npsOf(l) : null, overall:savg(l, 'overall'), pro:l.filter((s?: any) => s.nps >= 9).length, pas:l.filter((s?: any) => s.nps >= 7 && s.nps <= 8).length, det:l.filter((s?: any) => s.nps <= 6).length,
    proPct:pctOf(l.filter((s?: any) => s.nps >= 9).length, l.length), com:l.filter((s?: any) => (s.comment || '').trim()).length, comNeg:l.filter((s?: any) => (s.comment || '').trim() && s.nps <= 6).length });
  const gv = gvOf(SV, C.filter((c?: any) => c.source === 'qr')), gvp = gvOf(SVp, Cp.filter((c?: any) => c.source === 'qr'));
  const gvDims = [['overall', 'الرضا العام'], ['clean', 'النظافة'], ['staff', 'الموظفون'], ['food', 'الطعام'], ['value', 'القيمة مقابل السعر']].map(([k, t]: any) => [t, savg(SV, k), savg(SVp, k)]);
  const withC = SV.filter((s?: any) => (s.comment || '').trim()).sort((a?: any, b?: any) => (b.at || '').localeCompare(a.at || ''));
  const gvQuotes: any[] = [...withC.filter((s?: any) => s.nps <= 6).slice(0, 2), ...withC.filter((s?: any) => s.nps >= 9).slice(0, 2)];
  const qrCats = countBy(C.filter((c?: any) => c.source === 'qr'), (c?: any) => c.category || 'أخرى').slice(0, 4);
  return { m, pm, tiles, byHotel, depts, rooms, cats, recs, nC:C.length, nW:WF.length, hs, weeks, satDist, platforms, negThemes, nR:R.length, rvSat, rvQuotes, negF, cs, csp, catsPct, deptsC, gv, gvp, gvDims, gvQuotes, qrCats };
}
export function mrPapers(m?: any){ return window.__hqiDocs.mrPapers(m); } // [react-docs] src/reports/
 // [react-docs] src/reports/
 // [react-docs] src/reports/
export async function mrPdf(m?: any, asBlob?: any){
  const host = document.createElement('div'); host.className = 'export-host'; host.innerHTML = mrPapers(m); document.body.appendChild(host);
  try { await Promise.all([...host.querySelectorAll('img')].map((im?: any) => im.complete ? 0 : new Promise((r?: any) => { im.onload = im.onerror = r; })));
    const name = `التقرير الشهري للجودة ${m}`;
    return asBlob ? { name:name + '.pdf', blob:await nodesToPdf([...host.querySelectorAll('.paper')], '', true, true) } : await nodesToPdf([...host.querySelectorAll('.paper')], name, true);
  } finally { host.remove(); }
}
/* ========== التقرير الأسبوعي لشكاوى النزلاء: لوحة PowerPoint، وحصر البلاغات PDF، وخطة العمل Excel ==========
   weeks run Saturday to Friday, like the reception's own reports */
export const cwSat = (d?: any) => { const x = new Date(d); x.setHours(0,0,0,0); x.setDate(x.getDate() - ((x.getDay() + 1) % 7)); return x; };

/* ---------- round scheduling ---------- */
export const PLAN: Record<string, any> = { m:null };

/* ---------- SOP follow-up: recurring audit plan, automatic re-audit under 85%, compliance by role and month ---------- */
export const SOP_EVERY: any[] = [['d', 'يومياً', 1], ['w', 'أسبوعياً', 7], ['m', 'شهرياً', 30], ['q', 'كل 3 أشهر', 91], ['y', 'سنوياً', 365]];
export const SOP_REDO = 85, SOP_TARGET = 95;
export const SOPF: Record<string, any> = { hotel:'', open:'' };
export const sopPlan = () => ((RAW.settings || ([] as any[])).find((x?: any) => x.id === 'lists') || ({} as any)).sopPlan || ([] as any[]);
export const sopCls = () => S.checklists.filter((c?: any) => c.kind === 'sop' && !c.archived);
export const sopRoles = (cl?: any) => [...new Set(((S.checklists.find((c?: any) => c.id === cl) || ({} as any)).items || ([] as any[])).map((i?: any) => i.g).filter(Boolean))];
export const sopPct = (l?: any) => { let p = 0, f = 0; l.forEach((a?: any) => { p += a.pass || 0; f += a.fail || 0; }); return p + f ? Math.round(p / (p + f) * 1000) / 10 : null; };
export const sopAudits = () => S.audits.filter((a?: any) => a.kind === 'sop' && a.status === 'مكتملة');
// one row per planned SOP audit: when it was last done, its score, and when the next one is due
export function sopRows(){
  const t = today();
  return sopPlan().filter((r?: any) => !SOPF.hotel || r.hotel === SOPF.hotel).map((r?: any) => {
    const cl = S.checklists.find((c?: any) => c.id === r.cl), ev = SOP_EVERY.find((x?: any) => x[0] === r.every) || SOP_EVERY[2];
    const done = sopAudits().filter((a?: any) => a.hotel === r.hotel && a.checklistId === r.cl && (!r.role || a.role === r.role)).sort((a?: any, b?: any) => b.date.localeCompare(a.date));
    const last = done[0];
    let due, why;
    if (!last){ due = t; why = 'لم يُدقَّق بعد'; }
    else if (last.pct != null && last.pct < SOP_REDO){ due = ymd(addDays(parseD(last.date), 7)); why = `إعادة تدقيق: آخر نتيجة ${last.pct}% أقل من ${SOP_REDO}%`; }
    else { due = ymd(addDays(parseD(last.date), ev[2])); why = `الموعد ${ev[1]}`; }
    // a new or changed procedure is checked within 30 days of its release
    const upd = (cl?.updatedAt || cl?.addedAt || '').slice(0, 10);
    if (upd && last && last.date < upd){ const d30 = ymd(addDays(parseD(upd), 30)); if (d30 < due){ due = d30; why = 'إجراء جديد أو معدّل: تدقيق خلال 30 يوماً من إصداره'; } }
    const dd = dayDiff(t, due), st = dd > 0 ? { k:'late', label:`متأخر ${dd} ${dd === 1 ? 'يوم' : 'أيام'}`, cls:'bad' } : dd >= -2 ? { k:'soon', label: dd === 0 ? 'اليوم' : `خلال ${-dd} ${dd === -1 ? 'يوم' : 'أيام'}`, cls:'warn' } : { k:'ok', label:fDate(due), cls:'ok' };
    return { r, cl, ev, last, due, why, st, redo: !!last && last.pct != null && last.pct < SOP_REDO, n:done.length };
  }).sort((a?: any, b?: any) => a.due.localeCompare(b.due));
}
export const sopLate = () => sopRows().filter((x?: any) => x.st.k === 'late').length;
export function sopForm(r?: any){
  const isNew = !r; r = r || { id:newId('sp'), hotel:hotels()[0]?.id, cl:sopCls()[0]?.id || '', role:'', every:'m' };
  if (!sopCls().length){ toast('أضيفي أولاً قائمة تدقيق من نوع SOP في صفحة الجولات الميدانية'); return; }
  const roleOpts = (cl?: any) => `<option value="">كل الوظائف في القائمة</option>${sopRoles(cl).map((g?: any) => `<option value="${esc(g)}" ${g === r.role ? 'selected' : ''}>${esc(g)}</option>`).join('')}`;
  window.__hqiModal.open('sop', { r, isNew }); // [react-modal] src/modals/SopModals.tsx
  $('#sp_c').addEventListener('change', (e?: any) => { $('#sp_r').innerHTML = roleOpts(e.target.value); });
  const put = async (list?: any) => { await save('settings', 'lists', { ...((RAW.settings || ([] as any[])).find((x?: any) => x.id === 'lists') || ({} as any)), sopPlan:list }); closeModal(); updateView(); };
  $('#sp_del')?.addEventListener('click', () => put(sopPlan().filter((x?: any) => x.id !== r.id)).then(() => toast('حُذف من الخطة')));
  $('#frm').addEventListener('submit', async (e?: any) => { e.preventDefault();
    const row: Record<string, any> = { id:r.id, hotel:$('#sp_h').value, cl:$('#sp_c').value, role:$('#sp_r').value, every:$('#sp_e').value };
    await put([...sopPlan().filter((x?: any) => x.id !== r.id), row]); toast('حُفظت الخطة'); });
}
// open the round scheduler already filled with this SOP and its due date
export function sopSchedule(id?: any){
  const x = sopRows().find((y?: any) => y.r.id === id); if (!x) return;
  schedForm();
  const set = (s?: any, v?: any) => { const el = $(s); if (el && v != null){ el.value = v; el.dispatchEvent(new Event('change')); } };
  set('#s_d', x.due < today() ? today() : x.due); set('#s_h', x.r.hotel); set('#s_c', x.r.cl);
  const n = $('#s_n'); if (n && !n.value) n.value = x.redo ? `إعادة تدقيق${x.r.role ? ' · ' + x.r.role : ''} (آخر نتيجة ${x.last.pct}%)` : (x.r.role ? 'وظيفة: ' + x.r.role : '');
}
export function schState(s?: any){
  const a = s.auditId ? S.audits.find((x?: any) => x.id === s.auditId) : null;
  if (a && a.status === 'مكتملة') return { k:'done', label:'منجزة', cls:'ok' };
  if (a) return { k:'run', label:'جارية', cls:'warn' };
  if (s.date < today()) return { k:'late', label:'متأخرة', cls:'bad' };
  return { k:'plan', label: s.date === today() ? 'اليوم' : 'مجدولة', cls:'neu' };
}
export function myScheds(){ return S.schedules.filter((s?: any) => (s.assignee === ST.ME.id || (!s.assignee && s.assigneeName === ST.ME.name) || (!s.assignee && !s.assigneeName)) && schState(s).k !== 'done' && s.date <= ymd(addDays(G.NOW, 7))).sort((a?: any,b?: any) => a.date.localeCompare(b.date)); }
export function schedCard(){
  const l = myScheds();
  return `<h2>${icon('rounds')}جولاتي المجدولة<span class="meta num">${l.length}</span></h2>` + (l.length ? l.slice(0, 6).map((s?: any) => { const x = schState(s); return `<button class="arow" data-act="sch-open" data-id="${s.id}"><span><b>${esc(s.title)}</b></span><span class="pill ${x.cls}">${x.label}</span><small>${esc(fDateY(s.date))} · ${esc(hName(s.hotel))}${s.dept ? ' · ' + esc(s.dept) : ''}${s.assigneeName ? ' · ' + esc(s.assigneeName) : ''}</small></button>`; }).join('') : '<p class="note" style="margin:0">لا توجد جولات مجدولة خلال الأسبوع.</p>');
}
export function schedForm(s?: any){
  const isNew = !s; s = s || { date:today(), hotel:hotels()[0]?.id, checklistId:'', assignee:'', assigneeName:'', notes:'' };
  const cls = S.checklists.filter((c?: any) => !c.archived && (can('sop') || c.kind !== 'sop') && (can('rounds') || c.kind === 'sop')).sort((a?: any,b?: any) => (a.order||99) - (b.order||99));
  const mem = can('users') ? RAW.members.filter((m?: any) => !m.removed && m.active !== false && (m.role === 'admin' || (roleDefs()[m.role] && permsOf(m.role).includes('rounds')))) : [];
  const x = isNew ? null : schState(s);
  window.__hqiModal.open('sched', { s, isNew }); // [react-modal] src/modals/PlanModals.tsx
  $('#frm').addEventListener('submit', async (e?: any) => { e.preventDefault();
    const cl = find('checklists', $('#s_c').value); if (!cl){ toast('اختاري قائمة التحقق'); return; }
    const aid = $('#s_a')?.value || '', an = aid ? (RAW.members.find((m?: any) => m.id === aid)?.name || '') : ($('#s_an')?.value.trim() || '');
    const base: Record<string, any> = { ...s, hotel:$('#s_h').value, checklistId:cl.id, title:cl.title, dept:$('#s_dp').value || (DEPTS.includes(cl.dept) ? cl.dept : ''), assignee:aid, assigneeName:an, notes:$('#s_n').value.trim(), createdBy:s.createdBy || ST.ME.id };
    const step = Number($('#s_r').value), n = step === 7 ? 4 : step === 14 ? 4 : step === 30 ? 3 : 1, d0 = $('#s_d').value, p0 = parseD(d0);
    closeModal();
    for (let k = 0; k < n; k++){ const d = k ? (step === 30 ? ymd(new Date(p0.getFullYear(), p0.getMonth() + k, p0.getDate())) : ymd(addDays(p0, step * k))) : d0;
      await save('schedules', isNew ? newId('sc') : s.id, { ...base, date:d }); }
    toast(n > 1 ? `جُدولت ${n} جولات` : 'حُفظت الجولة المجدولة'); });
}
export async function schedStart(id?: any){
  const s = find('schedules', id); if (!s) return;
  G.PICK.hotel = s.hotel; G.PICK.cl = s.checklistId; G.PICK.role = '';
  const cl = find('checklists', s.checklistId); if (!cl){ toast('قائمة التحقق لم تعد موجودة'); return; }
  if (cl.kind === 'room'){ closeModal(); location.hash = 'rounds'; toast('رقم الغرفة مطلوب قبل «بدء الجولة»'); return; }
  closeModal(); startAudit();
  if (G.RUN.id) await patch('schedules', id, { auditId:G.RUN.id });
}

/* ---- send to departments: each gets its own items as PDF + a private link to answer «تم» or «جاري» ---- */
export const deptEmails = () => ((RAW.settings || ([] as any[])).find((x?: any) => x.id === 'lists') || ({} as any)).deptEmails || ({} as any);
export function walkSendForm(){
  const w = walkOf(W.id); if (!w) return; const items = walkItems(w.id), depts = countBy(items, (c?: any) => c.dept), em = deptEmails();
  if (!depts.length){ toast('أضف ملاحظات أولاً'); return; }
  window.__hqiModal.open('walkSend', { depts, sent:w.sent || null, em }); // [react-modal] src/modals/WalkModals.tsx
  W.sendDepts = depts.map((x?: any) => x[0]);
}
export async function walkLinkFor(dept?: any){
  const w = walkOf(W.id), r = await worker('/walk/link', { walkId:w.id, dept }, await ST.AUTH.currentUser.getIdToken());
  return `${location.origin}${location.pathname}?w=${r.token}`;
}
export async function walkSendGo(btn?: any){
  const w = walkOf(W.id); if (!w) return; const st = $('#ws_s'); if (!G.OTPCFG.url){ st.textContent = 'فعّل خدمة الرسائل أولاً من «الحساب ← الدخول والرسائل».'; return; }
  const rows = W.sendDepts.map((d?: any, i?: any) => ({ d, on:$(`[data-sd="${i}"]`).checked, to:$(`[data-se="${i}"]`).value.split(/[,;،\s]+/).map((x?: any) => x.trim().toLowerCase()).filter(Boolean) })).filter((r?: any) => r.on);
  const bad = rows.find((r?: any) => !r.to.length || r.to.some((x?: any) => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x))); if (bad){ st.innerHTML = `<b class="bad">اكتب إيميل صحيح لقسم ${esc(bad.d)}</b>`; return; }
  if (!rows.length) return; btn.disabled = true; const sent: Record<string, any> = { ...(w.sent || ({} as any)) }, em: Record<string, any> = { ...deptEmails() }; let ok = 0;
  try {
    for (const r of rows){
      st.textContent = `جارٍ تجهيز تقرير ${r.d}…`;
      const link = await walkLinkFor(r.d), f = await walkPdf(r.d, true, link), n = walkItems(w.id).filter((c?: any) => c.dept === r.d).length;
      st.textContent = `جارٍ الإرسال إلى ${r.d}…`;
      await worker('/mail/send', { to:r.to, subject:`تقرير جولة ${hName(w.hotel)} – ${w.title || ''} – ${r.d}`.slice(0, 200),
        text:`السلام عليكم،\n\nمرفق تقرير جولة ${hName(w.hotel)} بتاريخ ${fDateY(w.date)}، وفيه ${n} ملاحظة على قسم ${r.d}.\n\nنرجو تحديث حالة كل ملاحظة من الرابط التالي (لا يحتاج تسجيل دخول):\n${link}\n\nلكل ملاحظة اضغطوا «تم» مع صورة بعد الإصلاح، أو «جاري» مع الموعد المتوقع.\n\nمع التحية،\n${ST.ME.name || ''}`,
        attachment:{ name:f.name, b64:await blobB64(f.blob) } }, await ST.AUTH.currentUser.getIdToken());
      sent[r.d] = { at:new Date().toISOString(), to:r.to.join(', ') }; em[r.d] = r.to.join(', '); ok++;
    }
    await patch('walks', w.id, { sent });
    try { await ST.DB.collection('settings').doc('lists').set({ deptEmails:em }, ({ mergeFields:['deptEmails'] } as any)); } catch {}
    closeModal(); toast(`أُرسل التقرير إلى ${ok} ${ok === 1 ? 'قسم' : 'أقسام'}`);
  } catch (e){ st.innerHTML = `<b class="bad">${esc(e?.message && /[؀-ۿ]/.test(e.message) ? e.message : 'تعذّر الإرسال' + (e?.code ? ' (' + e.code + ')' : ''))}</b>${ok ? ` · أُرسل إلى ${ok} قبل الخطأ` : ''}`; btn.disabled = false;
    if (ok) patch('walks', w.id, { sent }).catch(() => {}); }
}

/* ---- analytics: most frequent findings, rooms with most problems, repeats ---- */
export function paintWalkAn(){
  const a = W.an, since = a.months === 'all' ? '' : ymd(addDays(G.NOW, -30 * Number(a.months)));
  const all = S.capa.filter((c?: any) => c.walkId && (!a.hotel || c.hotel === a.hotel) && (!since || (c.date || c.createdAt || '').slice(0, 10) >= since));
  const walks = new Set(all.map((c?: any) => c.walkId)).size;
  const norm = (t?: any) => String(t || '').replace(/\s+/g, ' ').trim();
  const byDesc: Record<string, any> = {}; all.forEach((c?: any) => { const k = norm(c.desc || c.observation); if (!k) return; const x = byDesc[k] = byDesc[k] || { n:0, rooms:new Set(), walks:new Set(), open:0, area:c.area }; x.n++; if (c.room) x.rooms.add(c.room); x.walks.add(c.walkId); if (c.status !== 'مغلقة') x.open++; });
  const topD = Object.entries(byDesc).sort((p?: any, q?: any) => q[1].n - p[1].n).slice(0, 12);
  const byRoom: Record<string, any> = {}; all.filter((c?: any) => c.room).forEach((c?: any) => { const x = byRoom[c.room] = byRoom[c.room] || { n:0, hotel:c.hotel, items:{}, walks:new Set(), last:'' }; x.n++; x.walks.add(c.walkId); const k = norm(c.desc); x.items[k] = (x.items[k] || 0) + 1; const d = (c.date || c.createdAt || '').slice(0, 10); if (d > x.last) x.last = d; });
  const topR = Object.entries(byRoom).sort((p?: any, q?: any) => q[1].n - p[1].n).slice(0, 12);
  const reps: any[] = []; Object.entries(byRoom).forEach(([room, x]: any) => Object.entries(x.items).forEach(([d, n]: any) => { if (n > 1) reps.push({ room, d, n, hotel:x.hotel }); }));
  reps.sort((p?: any, q?: any) => q.n - p.n);
  const byA = countBy(all, (c?: any) => c.area), mx = Math.max(1, ...byA.map((x?: any) => x[1]));
  const closeDays = all.filter((c?: any) => c.status === 'مغلقة' && c.closedAt && c.createdAt).map((c?: any) => Math.max(0, dayDiff(c.closedAt.slice(0, 10), c.createdAt.slice(0, 10))));
  const avgClose = closeDays.length ? Math.round(closeDays.reduce((s?: any, x?: any) => s + x, 0) / closeDays.length) : null;
  const byDept = countBy(all, (c?: any) => c.dept).map(([d, n]: any) => { const di = all.filter((c?: any) => c.dept === d), cl = di.filter((c?: any) => c.status === 'مغلقة').length; return [d, n, Math.round(cl / n * 100)]; });
  $('#wkBody').innerHTML = `<section class="card acc-bar"><label class="fld">الفندق<select id="anH"><option value="">كل الفنادق</option>${opt(hotels().map((h?: any) => [h.id, h.name]), a.hotel)}</select></label>
      <label class="fld">الفترة<select id="anM">${opt([['3','آخر 3 أشهر'],['6','آخر 6 أشهر'],['12','آخر سنة'],['all','الكل']], a.months)}</select></label></section>
    <div class="kpis"><div class="card kpi"><span class="ic">${icon('rounds')}</span><span class="v num">${walks}</span><span class="l">جولة</span></div><div class="card kpi"><span class="ic">${icon('camera')}</span><span class="v num">${all.length}</span><span class="l">ملاحظة</span></div>
      <div class="card kpi ${reps.length ? 'bad' : 'ok'}"><span class="ic">${icon('repeat')}</span><span class="v num">${reps.length}</span><span class="l">ملاحظة تكررت في نفس الغرفة</span></div><div class="card kpi"><span class="ic">${icon('late')}</span><span class="v num">${avgClose ?? '—'}</span><span class="l">متوسط أيام الإغلاق</span></div></div>
    ${all.length ? `<div class="grid2"><section class="card"><h2>${icon('repeat')}أكثر الملاحظات تكراراً</h2><table class="wk-an"><thead><tr><th>الملاحظة</th><th>المرات</th><th>غرف</th><th>مفتوحة</th></tr></thead><tbody>${topD.map(([d, x]: any) => `<tr><td>${esc(d)}<small>${esc(x.area || '')} · في ${x.walks.size} ${x.walks.size === 1 ? 'جولة' : 'جولات'}</small></td><td><b class="num">${x.n}</b></td><td class="num">${x.rooms.size || '—'}</td><td class="num ${x.open ? 'bad' : ''}">${x.open}</td></tr>`).join('')}</tbody></table></section>
      <section class="card"><h2>${icon('flag')}أكثر الغرف مشاكل</h2>${topR.length ? `<table class="wk-an"><thead><tr><th>الغرفة</th><th>الملاحظات</th><th>جولات</th><th>آخرها</th></tr></thead><tbody>${topR.map(([r, x]: any) => `<tr><td><b class="num">${esc(r)}</b>${!a.hotel ? `<small>${esc(hName(x.hotel))}</small>` : ''}<small>${Object.entries(x.items).sort((p?: any, q?: any) => q[1] - p[1]).slice(0, 2).map(([d, n]: any) => esc(d) + (n > 1 ? ` (×${n})` : '')).join(' · ')}</small></td><td><b class="num">${x.n}</b></td><td class="num">${x.walks.size}</td><td class="num">${esc(fDate(x.last))}</td></tr>`).join('')}</tbody></table>` : '<div class="empty">سجّل رقم الغرفة مع الملاحظات ليظهر هذا الترتيب.</div>'}</section></div>
      <section class="card"><h2>${icon('alert')}ملاحظات تكررت في نفس الغرفة</h2>${reps.length ? `<div class="wk-reps">${reps.slice(0, 20).map((x?: any) => `<div class="arow" style="cursor:default"><span><b>غرفة <span class="num">${esc(x.room)}</span>${!a.hotel ? ' · ' + esc(hName(x.hotel)) : ''}</b></span><span class="pill bad num">${x.n} مرات</span><small>${esc(x.d)}</small></div>`).join('')}</div>` : '<p class="note" style="margin:0">لم تتكرر أي ملاحظة في نفس الغرفة خلال هذه الفترة.</p>'}</section>
      <div class="grid2"><section class="card"><h2>${icon('chart')}حسب المنطقة</h2><div class="wk-bars">${byA.map(([x, n]: any) => `<div class="wk-br"><span>${esc(x)}</span><i><b style="width:${Math.round(n / mx * 100)}%"></b></i><span class="num">${n}</span></div>`).join('')}</div></section>
      <section class="card"><h2>${icon('user')}حسب القسم</h2><table class="wk-an"><thead><tr><th>القسم</th><th>الملاحظات</th><th>نسبة الإغلاق</th></tr></thead><tbody>${byDept.map(([d, n, p]: any) => `<tr><td>${esc(d)}</td><td class="num">${n}</td><td><div class="rg-bar"><i style="width:${p}%"></i></div><small class="num">${p}%</small></td></tr>`).join('')}</tbody></table></section></div>`
    : `<section class="card"><div class="empty">لا توجد ملاحظات من جولات في هذه الفترة.</div></section>`}`;
  $('#anH').addEventListener('change', (e?: any) => { W.an.hotel = e.target.value; paintWalkAn(); });
  $('#anM').addEventListener('change', (e?: any) => { W.an.months = e.target.value; paintWalkAn(); });
}

/* ---- the page a department opens from the email (no login): answer each finding ---- */
export const WALKTOK = /^[a-f0-9]{32}$/.test(GQ.get('w') || '') ? GQ.get('w') : null;
export const WR: Record<string, any> = { data:null, ph:{} };
// a round report's video link «?avt=<token>&vi=<video>»: the video alone, played at once, with no sign-in
export const AVTOK = /^[a-f0-9]{32}$/.test(GQ.get('avt') || '') ? GQ.get('avt') : null;
export async function avBoot(){
  document.getElementById('boot')?.remove(); document.querySelector('.app')?.remove(); document.getElementById('auth')?.remove();
  document.documentElement.setAttribute('data-theme', 'light'); document.documentElement.dir = 'rtl';
  const root = document.createElement('div'); root.id = 'wrRoot'; root.className = 'wr'; document.body.appendChild(root);
  root.innerHTML = `<div class="wr-card"><p class="note">جارٍ فتح الفيديو…</p></div>`;
  try {
    let u = ''; try { u = localStorage.getItem('hqi_otp') || ''; } catch {}
    G.OTPCFG = otpCfgFrom({ otpUrl:u || SVC_URL });
    const vi = GQ.get('vi') || '', d = await worker(`/av/view?t=${AVTOK}&vi=${encodeURIComponent(vi)}`);
    const part = (id?: any) => worker(`/av/part?t=${AVTOK}&id=${encodeURIComponent(id)}`).then((r?: any) => r.data || '');
    root.innerHTML = `<div class="wr-card"><h1>${esc(d.title || 'فيديو')}</h1><p class="note">${esc(d.sub || '')}</p><div class="vid-box" id="avBox"><p class="note">جارٍ تحميل الفيديو… <span class="num">${vidSize(d.v.size || 0)}</span></p></div></div>`;
    const b = await vidBlob(d.v, part), url = URL.createObjectURL(b);
    $('#avBox').innerHTML = `<video controls autoplay playsinline src="${url}" style="width:100%;max-height:75vh;border-radius:12px;background:#000"></video><p class="note num" style="margin:6px 0 0">${d.v.dur ? d.v.dur + ' ث · ' : ''}${vidSize(d.v.size || b.size)}</p>`;
  } catch (e){ root.innerHTML = `<div class="wr-card"><h1>تعذّر فتح الفيديو</h1><p class="note">${esc(e?.message && /[؀-ۿ]/.test(e.message) ? e.message : 'تأكد من الاتصال، أو نزّلي التقرير من جديد من المنصة.')}</p></div>`; }
}
export async function walkReplyBoot(){
  document.getElementById('boot')?.remove(); document.querySelector('.app')?.remove(); document.getElementById('auth')?.remove();
  document.documentElement.setAttribute('data-theme', 'light'); document.documentElement.dir = 'rtl';
  const root = document.createElement('div'); root.id = 'wrRoot'; root.className = 'wr'; document.body.appendChild(root);
  root.innerHTML = `<div class="wr-card"><p class="note">جارٍ التحميل…</p></div>`;
  try {
    if (window.firebase && cfgOk()){ firebase.initializeApp(window.FIREBASE_CONFIG); ST.DB = firebase.firestore(); if (window.FIREBASE_EMULATOR) ST.DB.useEmulator('127.0.0.1', 8080); }
    // the messaging service's link without reading Firebase; Firebase's settings only if that link doesn't answer
    let u = ''; try { u = localStorage.getItem('hqi_otp') || ''; } catch {}
    G.OTPCFG = otpCfgFrom({ otpUrl:u || SVC_URL });
    try { WR.data = await worker('/walk/view?t=' + WALKTOK); }
    catch (e){ if (e?.code !== 'unavailable') throw e; const d = await ST.DB.collection('settings').doc('public').get(); G.OTPCFG = otpCfgFrom(d.data() || ({} as any)); WR.data = await worker('/walk/view?t=' + WALKTOK); }
    paintWalkReply();
  } catch (e){ root.innerHTML = `<div class="wr-card"><h1>تعذّر فتح الرابط</h1><p class="note">${esc(e?.message && /[؀-ۿ]/.test(e.message) ? e.message : 'تأكد من الرابط أو اطلب رابطاً جديداً من فريق الجودة.')}</p></div>`; }
}
export const wrPart = (id?: any) => worker(`/walk/photo?t=${WALKTOK}&id=${encodeURIComponent(id)}`).then((r?: any) => r.data || '');
export async function wrPhoto(id?: any){ if (WR.ph[id]) return; WR.ph[id] = PIXEL; try { const r = await worker(`/walk/photo?t=${WALKTOK}&id=${encodeURIComponent(id)}`); WR.ph[id] = r.data; document.querySelectorAll(`[data-wph="${id}"]`).forEach((im?: any) => im.src = r.data); } catch {} }
export function paintWalkReply(){
  const d = WR.data, items = d.items || ([] as any[]), done = items.filter((x?: any) => x.closed || x.deptStatus === 'تم').length;
  $('#wrRoot').innerHTML = `<div class="wr-card"><div class="wr-head"><img class="lockup" src="${lockupSrc()}" alt=""><div><h1>ملاحظات الجولة · ${esc(d.dept)}</h1><p class="note">${esc(d.walk.hotel)}${d.walk.title ? ' · ' + esc(d.walk.title) : ''}${d.walk.date ? ' · ' + esc(fDateY(d.walk.date)) : ''}</p></div></div>
    <div class="wr-prog"><b class="num">${done} من ${items.length}</b> تم الرد عليها بـ «تم»<div class="rg-bar"><i style="width:${items.length ? Math.round(done / items.length * 100) : 0}%"></i></div></div>
    <label class="fld">اسمك (يظهر لفريق الجودة مع ردك)<input id="wrN" maxlength="60" value="${esc(localStorage.getItem?.('wr-name') || '')}"></label></div>
    ${items.map((x?: any) => { const st = x.closed ? ['ok', 'مغلقة · تم التحقق'] : x.deptStatus === 'تم' ? ['ok', 'تم · بانتظار تحقق الجودة'] : x.deptStatus === 'جاري' ? ['warn', 'جاري' + (x.deptEta ? ' · ' + fDate(x.deptEta) : '')] : [x.due && x.due < today() ? 'bad' : 'neu', 'بانتظار ردكم'];
      return `<div class="wr-card wr-item" id="wri-${x.id}"><div class="wr-ph">${(x.photos || ([] as any[])).map((p?: any) => `<img data-wph="${esc(p)}" src="${WR.ph[p] || PIXEL}" alt="">`).join('')}${(x.afterPhotos || ([] as any[])).map((p?: any) => `<span class="wr-af"><img data-wph="${esc(p)}" src="${WR.ph[p] || PIXEL}" alt=""><i>بعد</i></span>`).join('')}${(x.videos || ([] as any[])).map((v?: any, i?: any) => `<button type="button" class="wr-vid" data-wrv="${x.id}" data-i="${i}"><img data-wph="${esc(v.poster)}" src="${WR.ph[v.poster] || PIXEL}" alt=""><i>▶</i></button>`).join('')}</div>
        <p class="wr-t"><span class="wk-n num">${x.wn || ''}</span>${esc(x.desc)}</p><p class="note">${x.loc ? esc(x.loc) + ' · ' : ''}${esc(x.area || '')} · الموعد المستهدف ${x.due ? esc(fDateY(x.due)) : '—'}</p>
        <span class="pill ${st[0]}">${st[1]}</span>${x.deptNote ? `<p class="note">ردكم: ${esc(x.deptNote)}</p>` : ''}
        ${x.closed ? '' : `<div class="wr-act"><button class="btn pri" data-wr="done" data-id="${x.id}">${icon('check')}تم</button><button class="btn" data-wr="progress" data-id="${x.id}">${icon('late')}جاري</button></div><div class="wr-form" id="wrf-${x.id}" hidden></div>`}</div>`; }).join('')}
    <p class="note" style="text-align:center;margin:18px 0 30px">${esc(d.app || 'HQI')}</p>`;
  items.forEach((x?: any) => [...(x.photos || ([] as any[])), ...(x.afterPhotos || ([] as any[])), ...(x.videos || ([] as any[])).map((v?: any) => v.poster)].forEach(wrPhoto));
  $('#wrRoot').querySelectorAll('[data-wrv]').forEach((b?: any) => b.addEventListener('click', () => { const x = items.find((y?: any) => y.id === b.dataset.wrv), v = x?.videos?.[+b.dataset.i || 0]; if (v) vidPlay(v, wrPart, `فيديو الملاحظة ${x.wn || ''}`); }));
  const want = GQ.get('v'); if (want && !WR.opened){ WR.opened = true; const x = items.find((y?: any) => y.id === want); if (x){ $(`#wri-${x.id}`)?.scrollIntoView({ block:'center' }); if (x.videos?.[0]) vidPlay(x.videos[0], wrPart, `فيديو الملاحظة ${x.wn || ''}`); } }
  $('#wrRoot').querySelectorAll('[data-wr]').forEach((b?: any) => b.addEventListener('click', () => wrForm(b.dataset.id, b.dataset.wr)));
}
export function wrForm(id?: any, kind?: any){
  const box = $(`#wrf-${id}`); box.hidden = false; let photo = '';
  box.innerHTML = kind === 'done'
    ? `<label class="btn wk-cam">${icon('camera')}صورة بعد الإصلاح<input type="file" accept="image/*" capture="environment" id="wrp-${id}" style="position:absolute;opacity:0;width:1px;height:1px;pointer-events:none"></label><div class="wr-prev" id="wrv-${id}"></div>
       <label class="fld">ملاحظة (اختياري)<input id="wrt-${id}" maxlength="300" placeholder="مثال: تم تغيير القفل"></label>`
    : `<label class="fld">ماذا تم حتى الآن؟<input id="wrt-${id}" maxlength="300" placeholder="مثال: بانتظار وصول القطعة" required></label><label class="fld">الموعد المتوقع للإنجاز<input type="date" id="wre-${id}" min="${today()}"></label>`;
  box.insertAdjacentHTML('beforeend', `<div class="wr-act"><button class="btn pri" id="wrs-${id}">إرسال الرد</button><button class="btn ghost" id="wrc-${id}">إلغاء</button></div><p class="auth-err" id="wrr-${id}"></p>`);
  $(`#wrc-${id}`).onclick = () => { box.hidden = true; box.innerHTML = ''; };
  $(`#wrp-${id}`)?.addEventListener('change', async (e?: any) => { const f = e.target.files[0]; if (!f) return; try { photo = await photoUrl(f); $(`#wrv-${id}`).innerHTML = `<img src="${photo}" alt="">`; } catch { $(`#wrr-${id}`).textContent = 'تعذّرت قراءة الصورة'; } });
  $(`#wrs-${id}`).onclick = async () => {
    const note = $(`#wrt-${id}`).value.trim(), eta = $(`#wre-${id}`)?.value || '', name = $('#wrN').value.trim();
    if (kind === 'progress' && !note){ $(`#wrr-${id}`).textContent = 'اكتب ماذا تم حتى الآن'; return; }
    try { localStorage.setItem('wr-name', name); } catch {}
    const b = $(`#wrs-${id}`); b.disabled = true; b.textContent = 'جارٍ الإرسال…';
    try { await worker('/walk/reply', { t:WALKTOK, id, status:kind, note, eta, name, photo });
      WR.data = await worker('/walk/view?t=' + WALKTOK); paintWalkReply(); $(`#wri-${id}`)?.scrollIntoView({ block:'center' });
    } catch (e){ $(`#wrr-${id}`).textContent = e?.message && /[؀-ۿ]/.test(e.message) ? e.message : 'تعذّر الإرسال، حاول مرة أخرى'; b.disabled = false; b.textContent = 'إرسال الرد'; }
  };
}
