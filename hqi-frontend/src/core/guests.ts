/* eslint-disable @typescript-eslint/no-explicit-any */
/*
 * Courtesy calls, guest messages, in-house guests, scheduling from an arrivals file, the booking file.
 *
 * Moved from the legacy app.legacy.js (tools/carve.cjs) and still loosely typed (tsconfig.core.json): parameters
 * are `any`, and `as any` marks the places that need a real type.
 */

import { GV, gvPapers, srcRead } from './guestVoice';
import { find } from './events';
import { RAW, S } from '../data/collections';
import { state as ST } from '../data/session';
import { can, logAct, roleDefs } from './accounts';
import { aiErrMsg, aiFilePart, aiGenerate } from './aiFiles';
import { appName, brandName, dayDiff, dur, fDate, fDateY, fTime, newId, nextWorkday, signTitle } from './base';
import { ciDate, ciTime, xcState } from './complaints';
import { PLATFORMS, RV_FU, aState, cState, fuTxt, guessItem, hName, hotels, isNeg, monthName, overdueUnesc } from './domain';
import { $, esc, icon, pad, parseD, today, ymd } from './format';
import { capaCloseDay, kpiMonths, shiftMonth } from './kpi';
import { REQ_TYPES, closeModal, hOpts, nowLocal, opt, shiftOf, toast, worker } from './messaging';
import { F, fullRender, updateView } from './nav';
import { rcaAutoForRoom, rcaRepeats } from './rca';
import { LIBS, REP, canPub, cwDay, cwLabel, cwPapers, cwRange, loadLib, nodesToPdf, opsData, pubPack, pubUnpack, weekSun, weeklyData, weeklyHtml, withRepHotels } from './reports';
import { CC_DEPT_AR, RV_DEF, W, guestUrl, gwData, gwLabel, gwPapers, gwPptx, rdData, rdPaper, reviewLinks, walkItems, walkOf } from './reviews';
import { auditPapers, bossCfg, cwSat, fPct, hhmm, loadPhotoData, mrData, mrPapers, mrPdf, reportText, runItems, vidCompress, vidStore, walkLinkFor, walkPapers } from './rounds';
import { PHOTOS, PIXEL, foSees, patch, persistLocal, photoUrl, save, scheduleUpdate } from './session';
import { G } from './state';
import { addDays } from './tasks';
import { WO_PRI } from './training';

/* ---------- «مكالمات المجاملة» (Courtesy calls): a call to each in-house guest, their comment, any request and the follow-up ----------
   courtesy/{id}: { hotel, date, resId, depart, time, guest, room, source, online, comments, noAnswer, reqDept, staff, action, fuTime, fuNotes, sat, score, notes, by, byName, createdAt } */
export const CC_SRC: any[] = ['BOOKING', 'AGODA', 'EXPEDIA', 'مباشر', 'شركة', 'أخرى'];
export const CC_ON: any[] = ['جيد', 'متوسط', 'سيئ'];
export const CC_DEPT: any[] = ['Rec', 'H/K', 'Maintenance', 'F&B', 'Security'];
export const CC_NOANS = 'تم إرسال رسالة عبر الواتساب';
export const CCV: Record<string, any> = { hotel:'', from:'', to:'', st:'' }, CC_OPEN = new Set();
// a request needs both the department that received it and a real action (not «لا يوجد» / «-» / «All good» / the WhatsApp note),
// so an empty or placeholder column in the reception's sheet is not counted as a request
export const ccGeneric = (v?: any) => { const t = String(v || '').trim().toLowerCase(); return !t || /^(-+|—|–|\.+|0|لا ?يوجد|لايوجد|لا شي|لا شيء|لاشي|لا|none|no|non|n\/?a|nil|nothing|no request|no requests|all good|good|ok|okay|fine|thanks?|thank you|شكرا|شكراً|تم|تمام|ممتاز|طيب)$/.test(t) || t === CC_NOANS.toLowerCase(); };
export const ccReq = (x?: any) => !x.noAnswer && !!String(x.reqDept || '').trim() && !ccGeneric(x.reqDept) && !ccGeneric(x.action);
export const ccState = (x?: any) => x.noAnswer ? { k:'none', cls:'neu', label:'لا يوجد رد' } : ccReq(x) ? (x.fuNotes || x.fuTime ? { k:'done', cls:'ok', label:'طلب منفّذ' } : { k:'req', cls:'warn', label:'طلب قيد المتابعة' }) : { k:'ok', cls:'ok', label:'تم التواصل' };
export function ccRows(){
  const f = CCV;
  return (S.courtesy || ([] as any[])).filter((x?: any) => (!f.hotel || x.hotel === f.hotel) && (!f.from || (x.date || '') >= f.from) && (!f.to || (x.date || '') <= f.to) && (!f.st || ccState(x).k === f.st || (f.st === 'reqs' && ['req', 'done'].includes(ccState(x).k)) || (f.st === 'ans' && !x.noAnswer)))
    .sort((a?: any, b?: any) => (b.date || '').localeCompare(a.date || '') || String(a.room || '').localeCompare(String(b.room || ''), 'en', { numeric:true }));
}
export const hotelOf = (id?: any) => (RAW.hotels || ([] as any[])).find((h?: any) => h.id === id) || ({} as any);
export const hNums = (id?: any) => { const h = hotelOf(id);
  return `<span class="note hnums">${h.callFrom ? `${icon('phone')}رقم مكالمات الفندق: <a href="tel:${esc(h.callFrom)}" dir="ltr" class="num">${esc(h.callFrom)}</a>` : 'لا يوجد رقم مكالمات لهذا الفندق (يُضاف من إعدادات الفنادق)'} · ${icon('mail')}الرسائل تُرسل من: <span dir="ltr" class="num">${esc(h.waFrom || 'الرقم العام')}</span></span>`; };
export function ccForm(x?: any, pre?: any){
  const isNew = !x, n = new Date(), last = isNew ? (S.courtesy || ([] as any[])).filter((y?: any) => y.by === ST.ME.id).sort((a?: any, b?: any) => (b.createdAt || '').localeCompare(a.createdAt || ''))[0] : null;
  x = x || { hotel:last?.hotel || hotels()[0]?.id, date:today(), time:`${pad(n.getHours())}:${pad(n.getMinutes())}`, staff:ST.ME.name || '', source:'', ...(pre || ({} as any)) };
  window.__hqiModal.open('cc', { x, isNew }); // [react-modal] src/modals/WalkModals.tsx
  const F = $('#ccF2'), val: Record<string, any> = { online:x.online || '', reqDept:x.reqDept || '', sat:x.sat || '', score:x.score || '' };
  F.querySelectorAll('[data-cc]').forEach((g?: any) => g.addEventListener('click', (e?: any) => { const b = e.target.closest('button'); if (!b) return; const on = b.getAttribute('aria-pressed') === 'true';
    g.querySelectorAll('button').forEach((y?: any) => y.setAttribute('aria-pressed', 'false')); if (!on) b.setAttribute('aria-pressed', 'true'); val[g.dataset.cc] = on ? '' : b.dataset.v; }));
  const na = () => F.querySelectorAll('.cc-ans').forEach((el?: any) => { el.hidden = $('#k_na').checked; }); $('#k_na').addEventListener('change', na); na();
  const bka = () => { bkAutoFill($('#k_id'), $('#k_idh'), $('#k_h').value, $('#k_r').value, $('#k_d').value || today()); const g = bkForRoom($('#k_h').value, $('#k_r').value, $('#k_d').value || today()); if (g?.guest && !$('#k_g').value.trim()) $('#k_g').value = g.guest; };
  ['#k_r', '#k_d'].forEach((q?: any) => $(q)?.addEventListener('input', bka)); $('#k_h').addEventListener('change', () => { bka(); $('#k_hn').innerHTML = hNums($('#k_h').value); }); $('#k_id').addEventListener('input', (e?: any) => { delete e.target.dataset.auto; $('#k_idh').textContent = ''; }); if (isNew) bka();
  let next = false; F.querySelectorAll('[type=submit]').forEach((b?: any) => b.addEventListener('click', () => { next = !!b.dataset.next; }));
  F.addEventListener('submit', async (e?: any) => { e.preventDefault();
    if (!$('#k_r').value.trim()){ $('#k_e').innerHTML = '<b class="bad">اكتبي رقم الغرفة</b>'; $('#k_r').focus(); return; }
    const noA = $('#k_na').checked;
    const d: Record<string, any> = { ...x, hotel:$('#k_h').value, date:$('#k_d').value || today(), time:$('#k_t').value, room:$('#k_r').value.trim().slice(0, 10), guest:$('#k_g').value.trim().slice(0, 80), resId:$('#k_id').value.trim().slice(0, 30),
      depart:$('#k_dp').value, source:$('#k_s').value, noAnswer:noA, online: noA ? '' : val.online, comments: noA ? '' : $('#k_c').value.trim().slice(0, 600),
      reqDept: noA ? '' : val.reqDept, staff:$('#k_st').value.trim().slice(0, 60), action: noA ? CC_NOANS : $('#k_a').value.trim().slice(0, 200), fuTime: noA ? '' : $('#k_ft').value, fuNotes: noA ? '' : $('#k_fn').value.trim().slice(0, 200),
      sat: noA ? '' : val.sat, score: noA ? '' : (Number(val.score) || ''), notes:$('#k_n').value.trim().slice(0, 300),
      ...(isNew ? { createdAt:new Date().toISOString(), by:ST.ME.id || '', byName:ST.ME.name || '' } : { updatedAt:new Date().toISOString() }) };
    try { await save('courtesy', x.id || newId('cc'), d); toast(isNew ? 'سُجّلت المكالمة' : 'حُفظت التعديلات');
      if (next){ closeModal(); ccForm(); const h = $('#k_h'); if (h) h.value = d.hotel; $('#k_d').value = d.date; $('#k_r')?.focus(); } else closeModal(); }
    catch (er){ $('#k_e').innerHTML = `<b class="bad">تعذّر الحفظ${er?.code === 'permission-denied' ? ': حدّثي قواعد الحماية في Firebase أولاً' : ''}</b>`; } });
}
export async function ccXlsx(){
  await loadLib(LIBS.xlsx); const X = window.XLSX, l = ccRows().slice().sort((a?: any, b?: any) => (a.date || '').localeCompare(b.date || '') || String(a.room || '').localeCompare(String(b.room || ''), 'en', { numeric:true }));
  const head: any[] = ['تاريخ الاتصال', 'ID RES', 'تاريخ المغادرة', 'وقت', 'اسم النزيل', 'رقم الغرفة', 'مصدر الحجز', 'تعليقات الإنترنت', 'التعليقات / Comments', 'القسم الذي استلم الطلب', 'اسم الموظف المستلم', 'الإجراء المتخذ', 'وقت المتابعة', 'ملاحظات المتابعة', 'هل الضيف راضي؟', 'درجة الرضا (1-5)', 'ملاحظات إضافية', 'الفندق'];
  const per = CCV.from && CCV.from === CCV.to ? fDateY(CCV.from) : `${CCV.from ? fDateY(CCV.from) : ''}${CCV.to ? ' - ' + fDateY(CCV.to) : ''}`;
  const aoa: any[] = [[`Courtesy calls · مكالمات المجاملة${per ? ' · ' + per : ''}`], [], head, ...l.map((x?: any) => [x.date || '', x.resId || '', x.depart || '', x.time || '', x.guest || '', x.room || '', x.source || '', x.online || '',
    x.noAnswer ? 'لا يوجد رد' : x.comments || '', x.reqDept || '', x.staff || '', x.action || '', x.fuTime || '', x.fuNotes || '', x.sat || '', x.score || '', x.notes || '', hName(x.hotel)])];
  const ws = X.utils.aoa_to_sheet(aoa); ws['!cols'] = head.map((h?: any, i?: any) => ({ wch: i === 8 ? 44 : i === 11 ? 30 : i === 4 ? 24 : 14 })); ws['!views'] = [{ RTL:true }];
  ws['!merges'] = [{ s:{ r:0, c:0 }, e:{ r:0, c:head.length - 1 } }];
  const wb = X.utils.book_new(); wb.Workbook = { Views:[{ RTL:true }] }; X.utils.book_append_sheet(wb, ws, 'Courtesy calls');
  X.writeFile(wb, `Courtesy calls ${CCV.from || ''}${CCV.to && CCV.to !== CCV.from ? ' - ' + CCV.to : ''}.xlsx`.replace(/\s+\.xlsx$/, '.xlsx'));
}

/* ---------- import courtesy calls from the daily sheet (Excel/CSV read directly; PDF or photo read by AI) ---------- */
export const KI: Record<string, any> = { rows:[], hotel:'', file:'', date:'', stage:'' };
export const KI_COLS: any[] = [['resId', /ID\s*RES|RES\s*ID|رقم\s*الحجز|confirmation|reservation/i], ['depart', /المغادرة|departure|check.?out/i], ['fuTime', /وقت\s*المتابعة|follow.?up\s*time/i],
  ['date', /تاريخ\s*الاتصال|^التاريخ$|^date$/i], ['time', /^وقت$|^الوقت$|^time$|وقت\s*الاتصال|call\s*time/i], ['guest', /اسم\s*النزيل|اسم\s*الضيف|guest/i], ['room', /رقم\s*الغرفة|^الغرفة$|^room/i],
  ['source', /مصدر\s*الحجز|source|channel/i], ['online', /تعليقات\s*ال?[اإأ]?ل?[اإ]?نترنت|online/i], ['comments', /التعليقات|comments?/i], ['reqDept', /القسم/i],
  ['staff', /اسم\s*الموظف|الموظف\s*المستلم|staff|agent/i], ['action', /الإجراء|الاجراء|action/i], ['fuNotes', /ملاحظات\s*المتابعة|follow.?up\s*notes?/i],
  ['score', /درجة|score|1\s*-\s*5/i], ['sat', /راض|satisf/i], ['notes', /ملاحظات|notes|remarks/i]];
export const kiGuess = (row?: any) => { const m: Record<string, any> = {}; (row || ([] as any[])).forEach((h?: any, j?: any) => { const t = String(h || '').replace(/\s+/g, ' ').trim(); if (!t || t.length > 60) return;
  const k = KI_COLS.find(([key, re]: any) => !Object.values(m).includes(key) && re.test(t)); if (k) m[j] = k[0]; }); return m; };
export function kiNorm(o?: any){
  const s = (v?: any) => String(v ?? '').replace(/\s+/g, ' ').trim(), com = s(o.comments), act = s(o.action);
  const noA = /لا\s*يوجد\s*رد|no\s*answer|no\s*reply/i.test(com) || (!com && /واتس|whats/i.test(act));
  const on = s(o.online), online = /good|جيد|ممتاز|excellent/i.test(on) ? 'جيد' : /average|متوسط|fair/i.test(on) ? 'متوسط' : /bad|poor|سيئ|سيء/i.test(on) ? 'سيئ' : '';
  const sv = s(o.sat).replace(/[ً-ْٰـ]/g, ''), scN = Math.round(Number(s(o.score).replace(/[^\d.]/g, '')));
  const sat = /غير\s*راض|not\s*satisf|unsatisf/i.test(sv) ? 'غير راضٍ' : /را\s*ض|satisf|^yes$|^نعم$/i.test(sv) ? 'راضٍ' : '';
  const src = s(o.source).toUpperCase(), source = /BOOK/.test(src) ? 'BOOKING' : /AGO+DA/.test(src) ? 'AGODA' : /EXPED/.test(src) ? 'EXPEDIA' : s(o.source).slice(0, 30);
  return { date:ciDate(o.date) || KI.date || today(), time:ciTime(o.time), room:s(o.room).slice(0, 10), guest:s(o.guest).slice(0, 80), resId:s(o.resId).replace(/\.0$/, '').slice(0, 30), depart:ciDate(o.depart), source,
    noAnswer:noA, online: noA ? '' : online, comments: noA ? '' : com.slice(0, 600), reqDept: noA ? '' : s(o.reqDept).slice(0, 30), staff:s(o.staff).slice(0, 60),
    action: noA ? (act || CC_NOANS).slice(0, 200) : act.slice(0, 200), fuTime: noA ? '' : ciTime(o.fuTime), fuNotes: noA ? '' : s(o.fuNotes).slice(0, 200), sat: noA ? '' : sat,
    score: !noA && scN >= 1 && scN <= 5 ? scN : '', notes:s(o.notes).slice(0, 300) };
}
export function kiFromSheet(wb?: any){
  let best = null;
  wb.SheetNames.forEach((sn?: any) => { const aoa = window.XLSX.utils.sheet_to_json(wb.Sheets[sn], { header:1, raw:true, defval:'' });
    for (let i = 0; i < Math.min(aoa.length, 30); i++){ const m = kiGuess(aoa[i]), k = Object.values(m); if (k.length < 3 || !k.includes('room')) continue;
      if (!best || k.length > best.n) best = { n:k.length, aoa, hr:i, map:m }; }
    // a title row like «DATE : 11-11-2026» gives the date of the calls
    if (!KI.fileDate) for (const r of aoa.slice(0, 5)) for (const c of r || ([] as any[])){ const t = String(c || ''); if (/date/i.test(t) || /تاريخ/.test(t)){ const d = ciDate(t.replace(/^[^\d]*/, '')); if (d){ KI.fileDate = d; break; } } } });
  if (!best) throw new Error('لم أجد في الملف صف عناوين فيه «رقم الغرفة». تأكدي أنه ملف مكالمات المجاملة.');
  let last: Record<string, any> = {};
  return best.aoa.slice(best.hr + 1).map((r?: any) => { const o: Record<string, any> = {}; Object.entries(best.map).forEach(([j, k]: any) => { o[k] = r[j]; });
    // merged cells (one comment for two rooms of the same guest): the empty columns take the row above
    if (String(o.room || '').trim() && !String(o.comments || '').trim() && !String(o.action || '').trim() && String(o.guest || '').trim() && String(o.guest).trim() === String(last.guest || '').trim()) ['comments', 'online', 'staff', 'time', 'action', 'fuTime', 'fuNotes', 'sat', 'score', 'reqDept'].forEach((k?: any) => { if (!String(o[k] ?? '').trim()) o[k] = last[k]; });
    if (String(o.room || '').trim()) last = o; return o; }).filter((o?: any) => String(o.room || '').trim()).map(kiNorm);
}
export async function kiFromAi(file?: any){
  const raw = await aiGenerate([`هذا ملف «Courtesy calls» (مكالمات المجاملة) من فندق: جدول فيه صف لكل غرفة. استخرج كل صف فيه رقم غرفة.
أعد JSON فقط بهذا الشكل: {"date":"تاريخ الملف إن كان مكتوباً في العنوان مثل DATE : 11-11-2026","rows":[{...}]} وكل صف كائن بهذه المفاتيح (القيمة كما هي في الملف، ونص فارغ إن لم توجد):
resId (ID RES)، depart (تاريخ المغادرة)، time (الوقت)، guest (اسم النزيل)، room (رقم الغرفة)، source (مصدر الحجز)، online (تعليقات الانترنت مثل GOOD أو جيد)، comments (التعليقات / Comments: كلام النزيل، أو «لا يوجد رد»)،
reqDept (القسم الذي استلم الطلب)، staff (اسم الموظف المستلم)، action (الإجراء المتخذ)، fuTime (وقت المتابعة)، fuNotes (ملاحظات المتابعة)، sat (هل الضيف راضي؟)، score (درجة الرضا 1-5)، notes (ملاحظات إضافية).
إذا كانت خلية مدموجة لغرفتين (نفس النزيل) فاكتب قيمتها في الصفين. انتبه للنص العربي واكتبه صحيحاً.`, await aiFilePart(file)], (t?: any) => { KI.stage = t; });
  let j; try { j = JSON.parse(raw); } catch { j = null; }
  const rows = Array.isArray(j) ? j : j?.rows; if (!Array.isArray(rows)) throw new Error('تعذّرت قراءة الجدول من الملف');
  if (!Array.isArray(j) && j?.date){ const d = ciDate(String(j.date).replace(/^[^\d]*/, '')); if (d) KI.fileDate = d; }
  return rows.filter((o?: any) => String(o.room || '').trim()).map(kiNorm);
}
export const kiDup = (r?: any) => (S.courtesy || ([] as any[])).some((x?: any) => x.hotel === KI.hotel && x.date === r.date && String(x.room) === String(r.room) && (!r.resId || !x.resId || x.resId === r.resId));
export function kiForm(){
  KI.rows = []; KI.file = ''; KI.fileDate = ''; const hs = hotels(); KI.hotel = CCV.hotel || hs[0]?.id || ''; KI.date = CCV.to || today();
  window.__hqiModal.open('ki', { hotel:KI.hotel, date:KI.date }); // [react-modal] src/modals/SopModals.tsx
  $('#ki_h').addEventListener('change', (e?: any) => { KI.hotel = e.target.value; if (KI.rows.length){ KI.rows.forEach((r?: any) => { r.dup = kiDup(r); }); kiPaint(); } });
  $('#ki_d').addEventListener('change', (e?: any) => { const old = KI.date; KI.date = e.target.value || today(); KI.rows.forEach((r?: any) => { if (r.date === old) r.date = KI.date; r.dup = kiDup(r); }); if (KI.rows.length) kiPaint(); });
  $('#ki_f').addEventListener('change', async (e?: any) => { const f = e.target.files[0]; if (!f) return; const st = $('#ki_s'); KI.file = f.name; KI.fileDate = ''; $('#ki_r').innerHTML = '';
    try {
      if (/\.(xlsx|xls|csv)$/i.test(f.name)){ st.textContent = 'جارٍ قراءة الملف…'; await loadLib(LIBS.xlsx); KI.rows = kiFromSheet(window.XLSX.read(await f.arrayBuffer(), { type:'array', cellDates:true })); }
      else { if (!navigator.onLine) throw new Error('قراءة PDF والصور تحتاج اتصالاً بالإنترنت');
        const t0 = Date.now(), tick = () => { st.textContent = `جارٍ قراءة الملف بالذكاء الاصطناعي… ${Math.round((Date.now() - t0) / 1000)} ثانية${KI.stage ? ' · ' + KI.stage : ''}`; }; KI.stage = ''; tick(); const iv = setInterval(tick, 1000);
        try { KI.rows = await Promise.race([kiFromAi(f), new Promise((_?: any, rej?: any) => setTimeout(() => rej(new Error('استغرقت القراءة أكثر من 4 دقائق. جرّبي ملف Excel، أو صورة أوضح للجدول.')), 240000))]); }
        finally { clearInterval(iv); } }
      // the date written in the file's title wins over the date box (rows without their own date)
      if (KI.fileDate && KI.fileDate !== KI.date){ KI.rows.forEach((r?: any) => { if (r.date === KI.date) r.date = KI.fileDate; }); KI.date = KI.fileDate; $('#ki_d').value = KI.date; }
      if (!KI.rows.length) throw new Error('لم أجد في الملف صفوفاً فيها رقم غرفة.');
      KI.rows.forEach((r?: any) => { r.dup = kiDup(r); r.on = !r.dup; }); kiPaint();
    } catch (er){ st.innerHTML = `<b class="bad">${esc(er?.message && /[؀-ۿ]/.test(er.message) ? er.message : aiErrMsg(er))}</b>`; }
  });
}
export function kiPaint(){
  const n = KI.rows.length, sel = KI.rows.filter((r?: any) => r.on).length, dups = KI.rows.filter((r?: any) => r.dup).length, na = KI.rows.filter((r?: any) => r.noAnswer).length;
  $('#ki_s').innerHTML = `وُجدت <b class="num">${n}</b> مكالمة · <span class="num">${na}</span> بدون رد${dups ? ` · <span class="warn"><b class="num">${dups}</b> مسجّلة مسبقاً (غير محددة)</span>` : ''}`;
  $('#ki_r').innerHTML = `<div class="tbl-wrap ci-wrap"><table class="ci-t"><thead><tr><th><input type="checkbox" id="ki_all" ${sel === n ? 'checked' : ''} aria-label="تحديد الكل"></th><th>الغرفة</th><th>اسم النزيل</th><th>RES ID</th><th>المصدر</th><th style="min-width:220px">التعليق</th><th>الموظف</th><th style="min-width:160px">الإجراء</th><th>الرضا</th></tr></thead><tbody>
    ${KI.rows.map((r?: any, i?: any) => `<tr class="${r.on ? '' : 'off'}"><td><input type="checkbox" data-ki-on="${i}" ${r.on ? 'checked' : ''}>${r.dup ? '<small class="warn">مكرر</small>' : ''}</td>
      <td><input data-ki="${i}" data-k="room" value="${esc(r.room)}" style="width:66px"></td><td><input data-ki="${i}" data-k="guest" value="${esc(r.guest)}" style="width:150px"></td>
      <td class="num">${esc(r.resId)}</td><td>${esc(r.source)}</td>
      <td>${r.noAnswer ? '<span class="pill neu">لا يوجد رد</span>' : `<textarea data-ki="${i}" data-k="comments" rows="2">${esc(r.comments)}</textarea>`}</td>
      <td><input data-ki="${i}" data-k="staff" value="${esc(r.staff)}" style="width:96px"></td><td><small>${esc(r.action)}${r.fuNotes ? ' · ' + esc(r.fuNotes) : ''}</small></td>
      <td>${r.sat ? esc(r.sat) : ''}${r.score ? ` <small class="num">${r.score}/5</small>` : ''}</td></tr>`).join('')}</tbody></table></div>
    <div class="mfoot"><button class="btn pri" data-act="ki-save">${icon('check')}استيراد <span class="num">${sel}</span> مكالمة</button><button class="btn" data-act="x">إلغاء</button></div>`;
  $('#ki_r').querySelectorAll('[data-ki]').forEach((el?: any) => el.addEventListener('change', () => { KI.rows[+el.dataset.ki][el.dataset.k] = el.value.trim(); }));
  $('#ki_r').querySelectorAll('[data-ki-on]').forEach((el?: any) => el.addEventListener('change', () => { KI.rows[+el.dataset.kiOn].on = el.checked; kiPaint(); }));
  $('#ki_all').addEventListener('change', (e?: any) => { KI.rows.forEach((r?: any) => { r.on = e.target.checked; }); kiPaint(); });
}
export async function kiSave(btn?: any){
  const list = KI.rows.filter((r?: any) => r.on && String(r.room || '').trim()); if (!list.length){ toast('حدّدي مكالمة واحدة على الأقل'); return; }
  btn.disabled = true; const now = new Date().toISOString(); let n = 0;
  try {
    for (let i = 0; i < list.length; i += 400){ const batch = ST.DB.batch();
      list.slice(i, i + 400).forEach((r?: any) => { const { on, dup, ...d } = r; batch.set(ST.DB.collection('courtesy').doc(newId('cc')), { ...d, hotel:KI.hotel, source:d.source || '', importFile:KI.file.slice(0, 80), by:ST.ME.id || '', byName:ST.ME.name || '', createdAt:now }); n++; });
      await batch.commit(); }
    if (CCV.from && CCV.from > KI.date) CCV.from = KI.date; if (CCV.to && CCV.to < KI.date) CCV.to = KI.date; CC_OPEN.add(KI.date);
    closeModal(); toast(`استُوردت ${n} مكالمة`); fullRender();
  } catch (e){ $('#ki_s').innerHTML = `<b class="bad">تعذّر الحفظ${e?.code === 'permission-denied' ? ': حدّثي قواعد الحماية في Firebase أولاً' : e?.code ? ' (' + esc(e.code) + ')' : ''}</b>`; btn.disabled = false; }
}
// the last room check of a room (who inspected it, when, and for which booking): shown in the complaint form
// the booking number of a room on a day: the in-house guest list, a courtesy call during the stay, or the room's platform check in the 3 days before
export function bkForRoom(hotel?: any, room?: any, day?: any){
  room = String(room || '').trim(); if (!room || !hotel) return null; day = day || today();
  const R = (x?: any) => x.hotel === hotel && String(x.room || '').trim() === room, d3 = ymd(addDays(parseD(day), -3)), nw = (k?: any) => (a?: any, b?: any) => String(b[k] || '').localeCompare(String(a[k] || ''));
  const ih = (S.inhouse || ([] as any[])).filter((x?: any) => R(x) && x.resId && (x.ad || '') <= day && (x.dd || '9999') >= day).sort(nw('ad'))[0];
  if (ih) return { no:ih.resId, src:'قائمة النزلاء المقيمين', guest:ih.guest || '' };
  const cc = (S.courtesy || ([] as any[])).filter((x?: any) => R(x) && x.resId && (x.date || '') <= day && (x.depart ? x.depart >= day : (x.date || '') >= d3)).sort(nw('date'))[0];
  if (cc) return { no:cc.resId, src:'مكالمة المجاملة', guest:cc.guest || '' };
  const au = (S.audits || ([] as any[])).filter((a?: any) => R(a) && a.bookingNo && (a.date || '') <= day && (a.date || '') >= d3).sort(nw('date'))[0];
  if (au) return { no:au.bookingNo, src:`فحص الغرفة${au.pfRoom ? ' (' + au.pfRoom + ')' : ''}`, guest:'' };
  return null;
}
// fills a booking-number field from the room (only while it is empty or was filled this way), with a short note under it
export function bkAutoFill(input?: any, note?: any, hotel?: any, room?: any, day?: any){
  if (!input || (input.value.trim() && !input.dataset.auto)) return;
  const g = bkForRoom(hotel, room, day);
  if (g){ input.value = g.no; input.dataset.auto = '1'; if (note) note.textContent = `رقم الحجز من ${g.src}${g.guest ? ' · ' + g.guest : ''}`; }
  else if (input.dataset.auto){ input.value = ''; delete input.dataset.auto; if (note) note.textContent = ''; }
}
export function roomLastCheck(hotel?: any, room?: any){
  room = String(room || '').trim(); if (!room) return null;
  return (S.audits || ([] as any[])).filter((a?: any) => a.kind === 'room' && String(a.room || '').trim() === room && (!hotel || a.hotel === hotel)).sort((a?: any, b?: any) => (b.startedAt || b.date || '').localeCompare(a.startedAt || a.date || ''))[0] || null;
}

/* ---------- «رسائل النزلاء»: scheduled WhatsApp messages to guests (up to 100 numbers a batch) ----------
   msgjobs/{id}: { hotel, tpl, tplName, waName, lang, text, bookDate, sendAt (ISO), numbers:[{ n, st:'pending'|'sent'|'failed', at, err, manual }], status:'scheduled'|'sending'|'done', sentN, failN, by, byName, createdAt }
   msgtpl/{key}: { name, waName, lang, text } — overrides of the default texts below. The worker sends each due batch through the WhatsApp Business API
   (the text must be approved in Meta as a template with the same name); until that is set up, a due batch is sent from the page one tap per guest. */
// each message type has a text per language; in Meta it is one template name with one approved version per language (Meta allows at most 1024 characters each)
export const MSG_DEF: any[] = [
 {
  "id": "arrival",
  "name": "يوم الوصول",
  "waName": "hqi_arrival_v2",
  "texts": {
   "ar": "ضيفنا العزيز، {التحية}!\nأهلاً وسهلاً بك في مكة المكرمة.\nيسعدنا نبلغك أن غرفتك لليوم في {الفندق} مؤكدة، ونحن في انتظار وصولك.\nوقت الدخول: الساعة 4:00 عصراً، والمغادرة: الساعة 12:00 ظهراً.\nممكن تبلغنا كم وقت وصولك المتوقع اليوم، عشان نجهز لك غرفتك قبل ما توصل؟\nإذا وصلت بدري، نقدر نحفظ شنطك عندنا بأمان، وترتاح في اللوبي لين تجهز غرفتك.\nلا تنسى إحضار جواز السفر / الهوية عند الدخول.\nإذا احتجت أي شيء، تواصل معنا مباشرة على هذا الرقم.\n\nمع تحيات\n{الاسم}\n{المسمى}\nفي انتظار استقبالك!",
   "en": "Dear Guest, {التحية}!\nWelcome to Makkah.\nWe are happy to inform you that your room for today at {الفندق} is confirmed, and we are waiting for you.\nCheck-in time is at 4:00 PM, Check-out at 12:00 PM.\nCould you please let us know your estimated arrival time today, so we can prepare your room before you arrive?\nIf you arrive early, we will keep your luggage safely with us, and you can rest in the lobby until your room is ready.\nPlease don't forget to bring your passport / ID for check-in.\nIf you need anything, please contact us directly on this number.\n\nBest Regards,\n{الاسم}\n{المسمى}\nLooking forward to welcoming you!"
  }
 },
 {
  "id": "checkin",
  "name": "بعد تسجيل الدخول",
  "waName": "hqi_checkin_v2",
  "texts": {
   "ar": "ضيفنا العزيز، {التحية}!\nتحياتنا من {الفندق}.\nنأمل أن تكون قد استقريت بشكل مريح في غرفتك، ونود الاطمئنان عليك ومعرفة ما إذا كانت جميع الأمور على ما يرام، وهل أنت راضٍ عن الغرفة والخدمات المقدمة.\nلا تتردد في التواصل معنا إذا كنت بحاجة إلى أي مساعدة، فنحن دائماً سعداء بخدمتك.\n\nمع أطيب التحيات،\n{الاسم}\n{المسمى}\nنتمنى لك إقامة سعيدة.",
   "en": "Dear Guest, {التحية}!\nGreetings from {الفندق}.\nWe hope you have settled comfortably into your room. We would like to check on you and make sure everything is going well, and we would appreciate knowing if you are satisfied with your room and the services provided.\nPlease do not hesitate to contact us if you need any assistance. We are always happy to serve you.\n\nBest Regards,\n{الاسم}\n{المسمى}\nWe wish you a pleasant stay."
  }
 },
 {
  "id": "noanswer",
  "name": "لم يرد على الاتصال",
  "waName": "hqi_no_answer_v2",
  "waLang": {
   "en": "en_AU"
  },
  "texts": {
   "ar": "ضيفنا العزيز، {التحية}!\nحاولنا التواصل معكم عبر الهاتف من {الفندق} للاطمئنان عليكم، ولم نجد رد منكم.\nحبينا نطمن، كيف الخدمات معكم؟ وهل الغرفة مريحة وكل شيء حسب رغبتكم؟\nنحن متواجدون لخدمتكم في أي وقت، فقط تواصلوا معنا هنا على الواتساب.\n\nمع تحيات\n{الاسم}\n{المسمى}\nنتمنى لكم إقامة سعيدة.",
   "en": "Dear Guest, {التحية}!\nWe tried to reach you by phone from {الفندق} to check on you, but we couldn't get an answer.\nWe just wanted to make sure everything is going well. Is your room comfortable and are all services up to your expectations?\nWe are always here to assist you. Please feel free to contact us here on WhatsApp anytime.\n\nBest Regards,\n{الاسم}\n{المسمى}\nWe wish you a pleasant stay."
  }
 },
 {
  "id": "busy",
  "name": "النزيل مشغول",
  "waName": "hqi_busy_v2",
  "texts": {
   "ar": "ضيفنا العزيز، {التحية}!\nشكراً لردكم. تواصلنا معكم من {الفندق} واتضح أنكم مشغولون، ولم نحب إزعاجكم.\nاتصالنا كان فقط للاطمئنان عليكم ومعرفة كيف خدماتنا معكم، وهل كل شيء على ما يرام في الغرفة.\nفي حال احتجتم أي شيء، نحن متواجدون لخدمتكم هنا على الواتساب.\n\nمع تحيات\n{الاسم}\n{المسمى}\nنتمنى لكم إقامة سعيدة.",
   "en": "Dear Guest, {التحية}!\nThank you for answering. We called you from {الفندق} and noticed you were busy, so we didn't want to disturb you.\nOur call was just to check on you and to know how our services are with you, and if everything is fine in your room.\nIf you need anything, we are here to assist you on WhatsApp.\n\nBest Regards,\n{الاسم}\n{المسمى}\nWe wish you a pleasant stay."
  }
 },
 {
  "id": "checkout",
  "name": "يوم المغادرة",
  "waName": "hqi_checkout_v2",
  "texts": {
   "ar": "ضيفنا العزيز، {التحية}!\nشكراً لإقامتكم معنا في {الفندق}، نتمنى أنكم استمتعتم.\nخروجكم اليوم مؤكد، وفريقنا جاهز لمساعدتكم في الأمتعة.\nنسعد بتقييمكم لنا على {المنصة}:\n{رابط_التقييم}\n\nمع تحيات\n{الاسم}\n{المسمى}\nرحلة سعيدة!",
   "en": "Dear Guest, {التحية}!\nThank you for staying with us at {الفندق}. We hope you enjoyed your stay.\nYour check-out for today is confirmed. Our team is ready to assist you with your luggage.\nWe would appreciate your kind review on {المنصة}:\n{رابط_التقييم}\n\nBest Regards,\n{الاسم}\n{المسمى}\nHave a safe trip!",
   "tr": "Değerli Misafirimiz, {التحية}!\n{الفندق} otelimizde konakladığınız için teşekkür ederiz, umarız konaklamanızdan memnun kalmışsınızdır.\nBugünkü çıkış işleminiz onaylanmıştır. Ekibimiz bavullarınız için size yardımcı olmaya hazırdır.\n{المنصة} üzerindeki değerlendirmenizden memnuniyet duyarız:\n{رابط_التقييم}\n\nSaygılarımla,\n{الاسم}\n{المسمى}\nİyi yolculuklar dileriz!"
  }
 },
 {
  "id": "badreview",
  "name": "بعد تقييم سيئ",
  "waName": "hqi_bad_review_v2",
  "texts": {
   "ar": "ضيفنا العزيز، {التحية}!\nمعك فريق علاقات النزلاء في {الفندق}.\nأولاً، شكراً لك على اختيارك لنا، ونعتذر منك بصدق عن أي تقصير أو إزعاج واجهته خلال إقامتك معنا.\nملاحظاتك وصلتنا، وتم رفعها لإدارة الفندق مباشرة، وتم العمل على معالجتها حتى لا تتكرر مع أي ضيف آخر.\nنحن نتحمل المسؤولية الكاملة، وهدفنا أن تكون تجربتك القادمة أفضل بكثير.\nنتمنى أن تمنحنا فرصة ثانية، ونتمنى تحديث تقييمك إذا شعرت بالفرق.\nويسعدنا أن نستقبلك مرة أخرى في مكة، وسنحرص على تجهيز غرفتك والتأكد من كل التفاصيل قبل وصولك.\n\nمع خالص الاحترام،\n{الاسم}\n{المسمى}\nشكراً لك مرة أخرى.",
   "en": "Dear Guest, {التحية}!\nThis is the Guest Relations team at {الفندق}.\nFirst of all, thank you for choosing us, and we sincerely apologize for any shortcoming or inconvenience you faced during your stay with us.\nYour feedback has reached us, and it has been raised directly to the hotel management, and we have worked on fixing it so it will not happen again to any other guest.\nWe take full responsibility, and our goal is to make your next experience much better.\nWe hope you will give us a second chance, and we would appreciate it if you could update your review if you feel the difference.\nWe would be delighted to welcome you again in Makkah, and we will make sure your room is prepared and check all the details before your arrival.\n\nWith sincere respect,\n{الاسم}\n{المسمى}\nThank you again."
  }
 }
];
export const MSG_LANGS: any[] = [['ar', 'العربية'], ['en', 'English'], ['tr', 'Türkçe']];
export const msgLangName = (l?: any) => l === 'both' ? 'العربية + الإنجليزية' : (MSG_LANGS.find((x?: any) => x[0] === l) || [, l])[1];
// «العربية + الإنجليزية»: one message with the Arabic text then the English one (by hand), or the two approved templates one after the other (automatic)
export const enGreet = (g?: any) => MSG_GREET.en[MSG_GREET.ar.indexOf(g)] || g;
export const msgTxt = (t?: any, lg?: any) => lg === 'both' ? `${t?.texts?.ar || ''}\n\n${t?.texts?.en || ''}` : (t?.texts?.[lg] || '');
export const vvEn = (vv?: any) => ({ ...vv, greet:enGreet(vv.greet), name:vv.nameEn || vv.name, title:vv.titleEn || vv.title, hotel:vv.hotelEn || vv.hotel });
export const msgFillL = (t?: any, lg?: any, vv?: any) => { const T = t?.texts || ({} as any); return lg === 'both' ? `${msgFill(T.ar || '', vv)}\n\n${msgFill(T.en || '', vvEn(vv))}` : msgFill(T[lg] || '', vv); };
export const MSG_MAX = 100, MV: Record<string, any> = { tab:'due', id:null, hotel:'' };
// texts saved from the editor before the unified texts (ver 2) are set aside for the message types that changed
export const MSG_V = 2, MSG_V_IDS: any[] = ['arrival','checkin','busy','checkout','badreview','noanswer'];
export const msgTpls = () => MSG_DEF.map((d?: any) => { let ov = (S.msgtpl || ([] as any[])).find((x?: any) => x.id === d.id) || ({} as any); if (MSG_V_IDS.includes(d.id) && (ov.ver || 1) < MSG_V) ov = {};
  return { ...d, name:ov.name || d.name, waName:ov.waName || d.waName, texts:{ ...d.texts, ...(ov.texts || ({} as any)), ...(ov.text && !ov.texts ? { ar:ov.text } : {}) } }; });
export const msgLangs = (t?: any) => MSG_LANGS.filter(([l]: any) => String(t?.texts?.[l] || '').trim());
export const msgTpl = (id?: any) => msgTpls().find((t?: any) => t.id === id);
// {{1}} in a template text is the sender's name (filled per batch; the worker sends it to WhatsApp as the template's variable)
// fillable parts of a message: {الاسم} (or {{1}}) = employee, {المسمى} = job title, {الفندق} = hotel name.
// In Meta the same template numbers them {{1}}, {{2}}, {{3}} in the order they appear in the text; the worker sends the values in that order.
export const MSG_TOK = /\{\{1\}\}|\{الاسم\}|\{المسمى\}|\{الفندق\}|\{المنصة\}|\{رابط_التقييم\}|\{التحية\}/g;
export const MSG_KEY: Record<string, any> = { '{{1}}':'name', '{الاسم}':'name', '{المسمى}':'title', '{الفندق}':'hotel', '{المنصة}':'pf', '{رابط_التقييم}':'link', '{التحية}':'greet' };
export const MSG_GREET: Record<string, any> = { ar:['صباح الخير', 'مساء الخير', 'مرحباً'], en:['Good Morning', 'Good Evening', 'Hello'], tr:['Günaydın', 'İyi akşamlar', 'Merhaba'] };
// review link for a hotel: straight to the guest's platform when known, otherwise the «rate us» page with all platforms
export function msgReviewLink(hid?: any, pf?: any){ const L = reviewLinks()[hid] || ({} as any), h = (S.hotels || ([] as any[])).find((x?: any) => x.id === hid);
  const m: Record<string, any> = { 'Booking.com':L.booking || RV_DEF.booking, 'Agoda':L.agoda || RV_DEF.agoda, 'Google':L.google, 'Tripadvisor':L.tripadvisor };
  return (pf && m[pf]) || (h ? guestUrl('r', h) : ''); }
export const msgKeys = (tx?: any) => (String(tx || '').match(MSG_TOK) || ([] as any[])).map((t?: any) => MSG_KEY[t]);
export const msgFill = (tx?: any, v?: any) => String(tx || '').replace(MSG_TOK, (t?: any) => (typeof v === 'string' ? (MSG_KEY[t] === 'name' ? v : '') : (v || ({} as any))[MSG_KEY[t]]) || '');
export const msgVars = (tx?: any, v?: any) => msgKeys(tx).map((k?: any) => v[k] || '');
// a phone number as WhatsApp wants it (country code, digits only): 05xxxxxxxx / 5xxxxxxxx → 9665xxxxxxxx; +44… / 0044… → 44…
export function msgNum(raw?: any){
  let t = String(raw || '').replace(/[٠-٩]/g, ((d?: any) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d) as any)).replace(/[۰-۹]/g, ((d?: any) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d) as any)).replace(/[\s\-().‎‏]/g, '');
  if (!t) return null;
  if (t.startsWith('+')) t = t.slice(1); else if (t.startsWith('00')) t = t.slice(2);
  else if (/^05\d{8}$/.test(t)) t = '966' + t.slice(1); else if (/^5\d{8}$/.test(t)) t = '966' + t;
  return /^[1-9]\d{7,14}$/.test(t) ? t : null;
}
// booking platform written next to a number («0551234567 booking»): the review request names that platform
export const MSG_PF: any[] = [['Booking.com', /booking(\.com)?|بوكينج|بوكنج|بوكينق/i], ['Agoda', /agoda|أقودا|اقودا|أجودا|اجودا/i], ['Expedia', /expedia|إكسبيديا|اكسبيديا/i], ['Google', /google|جوجل|قوقل/i], ['Tripadvisor', /trip\s*advisor|تريب ?أدفايزر|تريب/i]];
export function msgParse(txt?: any){
  const ok: any[] = [], bad: any[] = [], dup: any[] = [], pf: Record<string, any> = {};
  String(txt || '').split(/[\n,;،]+/).map((x?: any) => x.trim()).filter(Boolean).forEach((x?: any) => { let p0 = '', y = x;
    for (const [name, re] of MSG_PF) if (re.test(y)){ p0 = name; y = y.replace(re, ''); break; }
    const n = msgNum(y); if (!n) bad.push(x); else if (ok.includes(n)) dup.push(x); else { ok.push(n); if (p0) pf[n] = p0; } });
  return { ok, bad, dup, pf };
}

/* ---------- «النزلاء المقيمون»: one guest list read from the reception's file (room, phone, booking site, arrival, departure),
   shown in courtesy calls (who to call, how many nights are left) and in guest messages (messages scheduled from each guest's dates)
   inhouse/{id}: { hotel, guest, phone, n, resId, room, source, ad, at, dd, dt, lang, file, by, byName, createdAt } ---------- */
export const IH: Record<string, any> = { tab:'now', hotel:'', rows:[], file:'', sched:true };
export const ihSrc = (s?: any) => { const t = String(s || '').trim(); for (const [name, re] of MSG_PF) if (re.test(t)) return name; return /مباشر|direct|walk/i.test(t) ? 'مباشر' : /شرك|corp|company/i.test(t) ? 'شركة' : t.slice(0, 30); };
export const ihCcSrc = (s?: any) => (({ 'Booking.com':'BOOKING', Agoda:'AGODA', Expedia:'EXPEDIA', 'مباشر':'مباشر', 'شركة':'شركة' } as any))[s] || (s ? 'أخرى' : '');
export function ihLeft(x?: any){
  const t = today(), nights = Math.max(1, dayDiff(x.dd, x.ad)), gone = Math.min(nights, Math.max(0, dayDiff(t, x.ad))), pct = Math.round(gone / nights * 100);
  if (!x.ad || !x.dd) return { k:'now', label:'بدون تواريخ', cls:'neu', pct:0, nights:0 };
  if (x.ad > t){ const n = dayDiff(x.ad, t); return { k:'soon', label: n === 1 ? 'يصل غداً' : `يصل بعد ${n} أيام`, cls:'neu', pct:0, nights }; }
  if (x.dd < t) return { k:'gone', label:'غادر', cls:'neu', pct:100, nights };
  if (x.dd === t) return { k:'now', label:'يغادر اليوم', cls:'bad', pct:100, nights, left:0 };
  const n = dayDiff(x.dd, t); return { k:'now', label: n === 1 ? 'يغادر غداً' : `باقي ${n} ${n <= 10 ? 'ليالٍ' : 'ليلة'}`, cls: n === 1 ? 'warn' : 'ok', pct, nights, left:n };
}
export const ihCalls = (x?: any) => (S.courtesy || ([] as any[])).filter((c?: any) => c.hotel === x.hotel && (c.stayId === x.id || (x.room && String(c.room) === String(x.room) && c.date >= x.ad && c.date <= x.dd)));
export const ihJobs = (x?: any) => (S.msgjobs || ([] as any[])).filter((j?: any) => j.stayId === x.id || (x.n && j.hotel === x.hotel && (j.numbers || ([] as any[])).some((y?: any) => y.n === x.n) && (j.sendAt || '').slice(0, 10) >= x.ad && (j.sendAt || '').slice(0, 10) <= x.dd));
// a guest without a room number or a valid mobile number is imported and listed, marked in red
export const ihFull = (x?: any) => !!String(x.room || '').trim() && !!x.n;
export const ihMiss = (x?: any) => [!String(x.room || '').trim() && 'بدون رقم غرفة', !x.n && 'بدون جوال'].filter(Boolean).join(' · ');
export function ihRows(hid?: any){
  const t = today(), wk = ymd(addDays(G.NOW, -7)), all = (S.inhouse || ([] as any[])).filter((x?: any) => !hid || x.hotel === hid);
  const by: Record<string, any> = { now:all.filter((x?: any) => x.ad <= t && x.dd >= t), soon:all.filter((x?: any) => x.ad > t), gone:all.filter((x?: any) => x.dd < t && x.dd >= wk) };
  by.now.sort((a?: any, b?: any) => a.dd.localeCompare(b.dd) || String(a.room).localeCompare(String(b.room), 'en', { numeric:true }));
  by.soon.sort((a?: any, b?: any) => a.ad.localeCompare(b.ad)); by.gone.sort((a?: any, b?: any) => b.dd.localeCompare(a.dd));
  return by;
}
export function ihCard(mode?: any){
  const hid = mode === 'cc' ? CCV.hotel : IH.hotel, by = ihRows(hid), l = by[IH.tab] || ([] as any[]), ed = can('complaints');
  const tabs: any[] = [['now', 'المقيمون الآن'], ['soon', 'يصلون قريباً'], ['gone', 'غادروا (7 أيام)']];
  const out = by.now.filter((x?: any) => x.dd === today()).length, notCalled = by.now.filter((x?: any) => !ihCalls(x).length).length;
  const head = `<h2>${icon('user')}النزلاء المقيمون<span class="meta num">${by.now.length} مقيم · ${out} يغادرون اليوم${mode === 'cc' ? ` · ${notCalled} بدون مكالمة` : ''}</span></h2>
    <div class="ih-bar">${mode === 'msg' && hotels().length > 1 ? `<label class="fld">الفندق<select id="ihH"><option value="">كل الفنادق</option>${hOpts(IH.hotel)}</select></label>` : ''}
      <div class="seg wk-tabs" role="tablist">${tabs.map(([k, t]: any) => `<button type="button" data-act="ih-tab" data-t="${k}" aria-pressed="${IH.tab === k}">${t} <span class="num">${by[k].length}</span></button>`).join('')}</div>
      ${ed ? `<button class="btn sm" data-act="ih-imp">${icon('download')}استيراد قائمة النزلاء</button>${mode === 'msg' && by.now.length + by.soon.length ? `<button class="btn sm gold" data-act="ih-sched">${icon('mail')}جدولة الرسائل حسب التواريخ</button>` : ''}` : ''}</div>`;
  if (!(S.inhouse || ([] as any[])).some((x?: any) => !hid || x.hotel === hid)) return head + `<div class="empty">ارفعي قائمة النزلاء من الاستقبال (Excel أو PDF أو صورة) فيها الغرفة والجوال وموقع الحجز وتاريخ الوصول والمغادرة، وتظهر هنا بكم باقي لكل نزيل.</div>`;
  if (!l.length) return head + `<div class="empty">لا يوجد نزلاء في هذا القسم.</div>`;
  return head + `<div class="tbl-wrap ih-wrap"><table class="sla-t ih-t"><thead><tr><th>الغرفة</th><th>رقم الحجز (ID)</th><th>النزيل</th><th>الجوال</th><th>الموقع</th><th>الوصول</th><th>المغادرة</th><th>المتبقي</th>${ed ? '<th></th>' : ''}<th>${mode === 'cc' ? 'مكالمة المجاملة' : 'الرسائل'}</th></tr></thead><tbody>
    ${l.map((x?: any) => { const s = ihLeft(x), c = mode === 'cc' ? ihCalls(x) : [], j = mode === 'msg' ? ihJobs(x) : [], sent = j.filter((y?: any) => msgState(y).k === 'done').length, rep = j.some((y?: any) => (y.numbers || ([] as any[])).some((n?: any) => n.reply === 'yes'));
      const last = c.slice().sort((a?: any, b?: any) => (b.date + b.time).localeCompare(a.date + a.time))[0];
      return `<tr class="${s.cls === 'bad' ? 'ih-out' : ''}${ihFull(x) ? '' : ' ih-miss'}"${ihFull(x) ? '' : ` title="${esc(ihMiss(x))}"`}><td class="num"><b>${esc(x.room || '—')}</b>${ihFull(x) ? '' : `<small class="ih-mtag">${esc(ihMiss(x))}</small>`}</td><td class="num" dir="ltr">${esc(x.resId || '—')}</td><td>${esc(x.guest || '—')}</td><td class="num" dir="ltr">${x.n ? `<a href="tel:+${esc(x.n)}">${esc(msgFmtN(x.n))}</a>` : '<span class="note">—</span>'}</td><td>${esc(x.source || '—')}</td>
        <td class="num">${esc(fDate(x.ad))}${x.at ? ' ' + esc(x.at) : ''}</td><td class="num">${esc(fDate(x.dd))}${x.dt ? ' ' + esc(x.dt) : ''}</td>
        <td><span class="pill ${s.cls}">${esc(s.label)}</span>${s.k === 'now' ? `<span class="ih-prog" title="${s.nights} ليالٍ"><i style="width:${s.pct}%"></i></span>` : ''}</td>
        ${ed ? `<td style="white-space:nowrap"><button class="btn sm ghost" data-act="ih-edit" data-id="${x.id}" aria-label="تعديل النزيل" title="تعديل">${icon('edit')}</button><button class="btn sm ghost" data-act="ih-del" data-id="${x.id}" aria-label="حذف النزيل" title="حذف">${icon('trash')}</button></td>` : ''}
        <td>${mode === 'cc' ? (last ? `<span class="pill ${ccState(last).cls}">${esc(ccState(last).label)}</span> <small class="num">${esc(fDate(last.date))}</small>` : '') + (ed && s.k !== 'gone' ? ` <button class="btn sm ${last ? '' : 'pri'}" data-act="ih-call" data-id="${x.id}">${icon('phone')}${last ? 'مكالمة أخرى' : 'تسجيل المكالمة'}</button>` : '')
          : (j.length ? `<small>${j.length - sent ? `${j.length - sent} مجدولة` : ''}${j.length - sent && sent ? ' · ' : ''}${sent ? `${sent} أُرسلت` : ''}${rep ? ' · <b class="ok-t">ردّ</b>' : ''}</small>` : '<small class="note">لا رسائل</small>') + (ed && x.n && s.k !== 'gone' ? ` <button class="btn sm" data-act="ih-sched" data-id="${x.id}">جدولة</button>` : '')}</td></tr>`; }).join('')}</tbody></table></div>`;
}
// one guest of the list: fix the room, mobile, booking ID or dates, or remove the guest
export function ihEditForm(x?: any){
  if (!x) return;
  window.__hqiModal.open('ihEdit', { x }); // [react-modal] src/modals/WalkModals.tsx
  $('#ieF').addEventListener('submit', async (e?: any) => { e.preventDefault();
    const ph = $('#ie_p').value.trim(), n = ph ? (msgParse(ph).ok[0] || '') : '', ad = $('#ie_ad').value, dd = $('#ie_dd').value;
    if (ph && !n){ $('#ie_st').innerHTML = '<b class="bad-t">رقم الجوال غير صحيح</b>'; return; }
    if (!ad || !dd || dd < ad){ $('#ie_st').innerHTML = '<b class="bad-t">تحققي من تاريخي الوصول والمغادرة</b>'; return; }
    try { await save('inhouse', x.id, { ...x, room:$('#ie_r').value.trim(), resId:$('#ie_id').value.trim(), guest:$('#ie_g').value.trim(), phone:ph, n, source:$('#ie_s').value.trim(), ad, dd, updatedAt:new Date().toISOString() });
      closeModal(); toast('حُفظ التعديل'); } catch {} });
}
export function ihBind(){ $('#ihH')?.addEventListener('change', (e?: any) => { IH.hotel = e.target.value; if (ST.cur === 'msgs'){ MV.hotel = e.target.value; const t = $('#mvH'); if (t) t.value = MV.hotel; } updateView(); }); }
export function ihImportForm(){
  const hs = hotels(); IH.rows = []; IH.hotel = IH.hotel || CCV.hotel || hs[0]?.id || '';
  window.__hqiModal.open('ihImport', { hotel:IH.hotel, sched:!!IH.sched }); // [react-modal] src/modals/WalkModals.tsx
  $('#ih_h').addEventListener('change', (e?: any) => { IH.hotel = e.target.value; });
  $('#ih_f').addEventListener('change', async (e?: any) => { const f = e.target.files[0]; if (!f) return; const st = $('#ih_st'); IH.file = f.name; $('#ih_r').innerHTML = ''; st.textContent = 'جارٍ قراءة الملف بالذكاء الاصطناعي…';
    try { const raw = await aiGenerate([`هذا جدول نزلاء فندق من الاستقبال (مقيمون أو وصول ومغادرة). استخرج كل نزيل في صف.
أعد JSON فقط: {"rows":[{"room":"رقم الغرفة","guest":"اسم النزيل","phone":"الجوال كما هو أو فارغ","resId":"رقم الحجز أو Confirmation أو RES ID كما هو أو فارغ","source":"موقع أو مصدر الحجز كما هو (Booking أو Agoda أو Expedia أو مباشر أو شركة...)","arrivalDate":"YYYY-MM-DD","arrivalTime":"HH:MM أو فارغ","departDate":"YYYY-MM-DD","departTime":"HH:MM أو فارغ","lang":"ar أو en"}]}
اليوم ${today()}. حوّل التواريخ إلى YYYY-MM-DD (انتبه لصيغة اليوم/الشهر) والأوقات إلى 24 ساعة. lang = en إذا الاسم أو الجنسية غير عربية، وإلا ar. لا تخترع أرقاماً ولا تواريخ.`, await aiFilePart(f)]);
      let j; try { j = JSON.parse(raw); } catch { j = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)); }
      const d10 = (v?: any) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? v : '', t5 = (v?: any) => /^\d{1,2}:\d{2}/.test(String(v || '')) ? String(v).padStart(5, '0').slice(0, 5) : '';
      IH.rows = (j.rows || ([] as any[])).map((r?: any) => ({ room:String(r.room || '').trim().slice(0, 10), guest:String(r.guest || '').trim().slice(0, 80), phone:String(r.phone || '').trim(), n:msgParse(r.phone).ok[0] || '', resId:String(r.resId || '').replace(/\.0$/, '').trim().slice(0, 30), source:ihSrc(r.source),
        ad:d10(r.arrivalDate), at:t5(r.arrivalTime), dd:d10(r.departDate), dt:t5(r.departTime), lang: r.lang === 'en' ? 'en' : 'ar', on:true })).filter((r?: any) => r.room || r.guest || r.n);
      if (!IH.rows.length) throw new Error('لم أجد نزلاء في الملف');
      const miss = IH.rows.filter((r?: any) => !ihFull(r)).length;
      ihPaint(); st.textContent = `قُرئ ${IH.rows.length} نزيلاً${miss ? ` (منهم ${miss} بدون رقم غرفة أو جوال، معلّمين بالأحمر)` : ''}. راجعي الصفوف (الغرفة والتواريخ) ثم اضغطي «حفظ قائمة النزلاء».`;
    } catch (er){ st.innerHTML = `<b class="bad">${esc(er?.message && /[؀-ۿ]/.test(er.message) ? er.message : aiErrMsg(er))}</b>`; } });
}
export function ihPaint(){
  const ok = (r?: any) => r.ad && r.dd && r.dd >= r.ad;
  $('#ih_r').innerHTML = `<div class="tbl-wrap"><table class="sla-t"><thead><tr><th><input type="checkbox" id="ih_all" ${IH.rows.every((r?: any) => r.on) ? 'checked' : ''}></th><th>الغرفة</th><th>رقم الحجز (ID)</th><th>النزيل</th><th>الجوال</th><th>الموقع</th><th>الوصول</th><th>المغادرة</th><th>المتبقي</th></tr></thead><tbody>
    ${IH.rows.map((r?: any, i?: any) => `<tr class="${ok(r) && ihFull(r) ? '' : 'late'}"><td><input type="checkbox" data-ihon="${i}" ${r.on ? 'checked' : ''}></td><td><input data-ihk="room" data-i="${i}" value="${esc(r.room)}" style="width:64px"></td><td><input data-ihk="resId" data-i="${i}" value="${esc(r.resId || '')}" dir="ltr" style="width:110px" placeholder="—"></td><td><input data-ihk="guest" data-i="${i}" value="${esc(r.guest)}" style="width:150px"></td>
      <td class="num" dir="ltr">${r.n ? esc(msgFmtN(r.n)) : `<span class="note">${esc(r.phone || '—')}</span>`}</td><td><input data-ihk="source" data-i="${i}" value="${esc(r.source)}" style="width:100px"></td>
      <td><input type="date" data-ihk="ad" data-i="${i}" value="${esc(r.ad)}"></td><td><input type="date" data-ihk="dd" data-i="${i}" value="${esc(r.dd)}"></td><td>${ok(r) ? `<span class="pill ${ihLeft(r).cls}">${esc(ihLeft(r).label)}</span>` : '<b class="bad-t">التواريخ ناقصة</b>'}${ihFull(r) ? '' : `<div class="bad-t" style="font-size:12px;font-weight:700">${esc(ihMiss(r))}</div>`}</td></tr>`).join('')}</tbody></table></div>`;
  $('#ih_go').disabled = !IH.rows.some((r?: any) => r.on && ok(r));
  $('#ih_all').addEventListener('change', (e?: any) => { IH.rows.forEach((r?: any) => { r.on = e.target.checked; }); ihPaint(); });
  document.querySelectorAll('[data-ihon]').forEach((el?: any) => el.addEventListener('change', () => { IH.rows[+el.dataset.ihon].on = el.checked; $('#ih_go').disabled = !IH.rows.some((r?: any) => r.on && ok(r)); }));
  document.querySelectorAll('[data-ihk]').forEach((el?: any) => el.addEventListener('change', () => { IH.rows[+el.dataset.i][el.dataset.ihk] = el.value.trim(); ihPaint(); }));
}
export async function ihSave(btn?: any){
  const L = IH.rows.filter((r?: any) => r.on && r.ad && r.dd && r.dd >= r.ad), hid = $('#ih_h').value; if (!L.length) return;
  IH.sched = $('#ih_sc').checked; btn.disabled = true; const saved: any[] = [];
  try { for (const r of L){ const old = (RAW.inhouse || ([] as any[])).find((x?: any) => x.hotel === hid && x.ad === r.ad && ((r.n && x.n === r.n) || (r.room && String(x.room) === String(r.room))));
      const id = old?.id || newId('ih'), d: Record<string, any> = { ...(old || ({} as any)), hotel:hid, room:r.room, guest:r.guest, phone:r.phone, n:r.n, resId:(r.resId || old?.resId || '').slice(0, 30), source:r.source, ad:r.ad, at:r.at, dd:r.dd, dt:r.dt, lang:r.lang, file:IH.file.slice(0, 80),
        ...(old ? { updatedAt:new Date().toISOString() } : { createdAt:new Date().toISOString(), by:ST.ME.id || '', byName:ST.ME.name || '' }) };
      await save('inhouse', id, d); saved.push({ id, ...d }); }
    toast(`حُفظ ${saved.length} نزيلاً في قائمة المقيمين`); IH.hotel = hid;
    if (IH.sched && saved.some((x?: any) => x.n && x.dd >= today())) mgForm(hid, saved.filter((x?: any) => x.n && x.dd >= today())); else closeModal(); }
  catch (er){ btn.disabled = false; $('#ih_st').innerHTML = `<b class="bad">تعذّر الحفظ${er?.code === 'permission-denied' ? ': حدّثي قواعد الحماية في Firebase أولاً' : er?.code ? ' (' + esc(er.code) + ')' : ''}</b>`; }
}

/* ---------- scheduling from an arrivals file: one message per guest, at a time worked out from that guest's arrival and departure ---------- */
export const MG: Record<string, any> = { rows:[], hotel:'', file:'' };
// the messaging service reads the scheduled messages only when one is due (fewer database reads): a new message tells it to look again
export function msgPoke(){ if (ST.DEMO || !G.OTPCFG.url || !ST.AUTH?.currentUser) return; ST.AUTH.currentUser.getIdToken().then((t?: any) => worker('/msg/poke', {}, t)).catch(() => {}); }
export function mgForm(hid?: any, preset?: any){
  const hs = hotels(), ts = msgTpls(); MG.rows = []; MG.hotel = hid || F.c?.hotel || hs[0]?.id || ''; MG.file = preset ? 'قائمة النزلاء المقيمين' : '';
  window.__hqiModal.open('mg', { hotel:MG.hotel, fileHidden:!!preset }); // [react-modal] src/modals/MessageModals.tsx
  const re = () => { MG.rows.forEach(mgTimes); mgPaint(); };
  ['#mg_t1', '#mg_h1', '#mg_t2', '#mg_h2'].forEach((k?: any) => $(k).addEventListener('change', re)); $('#mg_h').addEventListener('change', (e?: any) => { MG.hotel = e.target.value; });
  $('#mg_f').addEventListener('change', async (e?: any) => { const f = e.target.files[0]; if (!f) return; const st = $('#mg_st'); MG.file = f.name; $('#mg_r').innerHTML = ''; st.textContent = 'جارٍ قراءة الملف بالذكاء الاصطناعي…';
    try { const raw = await aiGenerate([`هذا جدول نزلاء فندق (وصول ومغادرة). استخرج كل نزيل له رقم جوال.
أعد JSON فقط: {"rows":[{"guest":"اسم النزيل","phone":"الجوال كما هو","room":"","resId":"رقم الحجز أو Confirmation أو RES ID كما هو أو فارغ","arrivalDate":"YYYY-MM-DD","arrivalTime":"HH:MM أو فارغ","departDate":"YYYY-MM-DD","departTime":"HH:MM أو فارغ","lang":"ar أو en"}]}
اليوم ${today()}. حوّل التواريخ إلى YYYY-MM-DD والأوقات إلى 24 ساعة. lang = en إذا الاسم أو الجنسية غير عربية، وإلا ar. لا تخترع أرقاماً.`, await aiFilePart(f)]);
      let j; try { j = JSON.parse(raw); } catch { j = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)); }
      MG.rows = (j.rows || ([] as any[])).map((r?: any) => { const n = msgParse(r.phone).ok[0] || ''; return { guest:String(r.guest || '').slice(0, 60), phone:String(r.phone || ''), n, room:String(r.room || '').slice(0, 10), resId:String(r.resId || '').replace(/\.0$/, '').trim().slice(0, 30), ad:r.arrivalDate || '', at:r.arrivalTime || '', dd:r.departDate || '', dt:r.departTime || '', lang: r.lang === 'en' ? 'en' : 'ar', on:!!n }; });
      if (!MG.rows.length) throw new Error('لم أجد نزلاء بأرقام جوالات في الملف');
      MG.rows.forEach(mgTimes); mgPaint(); st.textContent = `قُرئ ${MG.rows.length} نزيلاً. راجعي الأوقات ثم اضغطي «جدولة الرسائل».`;
    } catch (er){ st.innerHTML = `<b class="bad">${esc(er?.message && /[؀-ۿ]/.test(er.message) ? er.message : aiErrMsg(er))}</b>`; } });
  if (preset){ // guests already in «النزلاء المقيمون»: their dates are known, no file needed; one already scheduled is left unticked
    MG.rows = preset.map((x?: any) => { const has = ihJobs(x).some((j?: any) => msgState(j).k !== 'done'); return { guest:x.guest || '', phone:x.phone || '', n:x.n || '', room:x.room || '', resId:x.resId || '', ad:x.ad, at:x.at || '', dd:x.dd, dt:x.dt || '', lang:x.lang || 'ar', on:!!x.n && !has, sid:x.id }; });
    MG.rows.forEach(mgTimes); mgPaint(); $('#mg_st').textContent = `${MG.rows.length} نزيلاً من قائمة المقيمين${MG.rows.some((r?: any) => !r.on) ? ' (غير المحدد: له رسائل مجدولة من قبل أو بدون جوال)' : ''}. راجعي الأوقات ثم اضغطي «جدولة الرسائل».`; } // the file field is hidden by the dialog itself
}
// the send times: arrival + N hours, and the departure day at the chosen hour (past times are left out)
export function mgTimes(r?: any){
  const h1 = Number($('#mg_h1')?.value) || 0, h2 = $('#mg_h2')?.value || '09:00', loc = (d?: any) => `${ymd(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const a = r.ad ? new Date(`${r.ad}T${/^\d{1,2}:\d{2}/.test(r.at) ? r.at.padStart(5, '0').slice(0, 5) : '14:00'}`) : null;
  r.t1 = $('#mg_t1')?.value && a && !isNaN((a as any)) ? loc(new Date(a.getTime() + h1 * 36e5)) : '';
  r.t2 = $('#mg_t2')?.value && r.dd ? `${r.dd}T${h2}` : '';
}
export function mgPaint(){
  const past = (v?: any) => v && new Date(v) < new Date(Date.now() - 5 * 6e4), n = MG.rows.filter((r?: any) => r.on).length;
  $('#mg_r').innerHTML = `<div class="tbl-wrap"><table class="sla-t"><thead><tr><th><input type="checkbox" id="mg_all" ${n === MG.rows.length ? 'checked' : ''}></th><th>النزيل</th><th>الجوال</th><th>الغرفة</th><th>رقم الحجز (ID)</th><th>الوصول</th><th>المغادرة</th><th>اللغة</th><th>رسالة الوصول</th><th>رسالة المغادرة</th></tr></thead><tbody>
    ${MG.rows.map((r?: any, i?: any) => `<tr class="${r.n ? '' : 'late'}"><td><input type="checkbox" data-mgon="${i}" ${r.on ? 'checked' : ''} ${r.n ? '' : 'disabled'}></td><td>${esc(r.guest)}</td><td class="num" dir="ltr">${r.n ? esc(msgFmtN(r.n)) : `<span class="bad-t">${esc(r.phone || 'لا يوجد')}</span>`}</td><td class="num">${esc(r.room)}</td><td class="num" dir="ltr">${esc(r.resId || '—')}</td>
      <td class="num">${esc(r.ad)} ${esc(r.at)}</td><td class="num">${esc(r.dd)} ${esc(r.dt)}</td><td><select data-mgl="${i}">${opt([['ar', 'عربي'], ['en', 'English'], ['both', 'الاثنين']], r.lang)}</select></td>
      <td><input type="datetime-local" data-mg1="${i}" value="${esc(r.t1)}" class="${past(r.t1) ? 'bad-t' : ''}"></td><td><input type="datetime-local" data-mg2="${i}" value="${esc(r.t2)}" class="${past(r.t2) ? 'bad-t' : ''}"></td></tr>`).join('')}</tbody></table></div>
    <p class="note">الأوقات اللي مضت (بالأحمر) ما تُجدول. النزيل بدون جوال صحيح ما يُختار.</p>`;
  $('#mg_go').disabled = !n;
  $('#mg_all').addEventListener('change', (e?: any) => { MG.rows.forEach((r?: any) => { if (r.n) r.on = e.target.checked; }); mgPaint(); });
  document.querySelectorAll('[data-mgon]').forEach((el?: any) => el.addEventListener('change', () => { MG.rows[+el.dataset.mgon].on = el.checked; $('#mg_go').disabled = !MG.rows.some((r?: any) => r.on); }));
  document.querySelectorAll('[data-mgl]').forEach((el?: any) => el.addEventListener('change', () => { MG.rows[+el.dataset.mgl].lang = el.value; }));
  document.querySelectorAll('[data-mg1]').forEach((el?: any) => el.addEventListener('change', () => { MG.rows[+el.dataset.mg1].t1 = el.value; }));
  document.querySelectorAll('[data-mg2]').forEach((el?: any) => el.addEventListener('change', () => { MG.rows[+el.dataset.mg2].t2 = el.value; }));
}
// one job per guest and message, built like the «رسائل جديدة» form (sender, title, hotel, greeting by the hour, review link)
export function mgJob(t?: any, lang?: any, at?: any, r?: any, v?: any, md?: any){
  const L = lang === 'both' ? 'ar' : lang, greet = MSG_GREET[L][at.getHours() < 12 ? 0 : 1], vv: Record<string, any> = { ...v, greet, pf:'Google', link:msgReviewLink(MG.hotel, 'Google') };
  return { hotel:MG.hotel, tpl:t.id, tplName:t.name, waName:t.waName, lang, waLang: lang === 'both' ? ((t.waLang || ({} as any)).ar || 'ar') : ((t.waLang || ({} as any))[lang] || lang), text:msgFillL(t, lang, vv), vars:msgVars(t.texts[L], vv),
    ...(lang === 'both' ? { waLangEn:(t.waLang || ({} as any)).en || 'en', varsEn:msgVars(t.texts.en, vvEn(vv)) } : { waLangEn:'', varsEn:[] }), mode:md, sender:v.name, senderTitle:v.title, hotelName:v.hotel, greet,
    bookDate:r.ad || '', sendAt:at.toISOString(), pf:'Google', guestName:r.guest, room:r.room, resId:r.resId || '', numbers:[{ n:r.n, st:'pending', guest:r.guest }], status:'scheduled', sentN:0, failN:0, source:'arrivals', stayId:r.sid || '', importFile:MG.file.slice(0, 80),
    by:ST.ME.id || '', byName:ST.ME.name || '', createdAt:new Date().toISOString() };
}
export async function mgSave(btn?: any){
  const md = $('#mg_md').value === 'auto' ? 'auto' : 'manual', v: Record<string, any> = { name:$('#mg_s').value.trim(), title:$('#mg_ti').value.trim(), hotel:hName(MG.hotel) };
  try { localStorage.setItem('qa-msg-mode', md); if (v.title) localStorage.setItem('qa-msg-title', v.title); } catch {}
  const plan = [[$('#mg_t1').value, 't1'], [$('#mg_t2').value, 't2']].filter((x?: any) => x[0]).map(([id, k]: any) => [msgTpl(id), k]).filter((x?: any) => x[0]);
  const jobs: any[] = []; MG.rows.filter((r?: any) => r.on && r.n).forEach((r?: any) => plan.forEach(([t, k]: any) => { const at = r[k] ? new Date(r[k]) : null; if (!at || isNaN((at as any)) || at < new Date(Date.now() - 5 * 6e4)) return;
    const lang = r.lang === 'both' && !(t.texts?.en && t.texts?.ar) ? 'ar' : (t.texts?.[r.lang === 'both' ? 'ar' : r.lang] ? r.lang : 'ar'); jobs.push(mgJob(t, lang, at, r, v, md)); }));
  if (!jobs.length){ $('#mg_st').innerHTML = '<b class="bad">لا توجد رسائل بأوقات قادمة لجدولتها</b>'; return; }
  btn.disabled = true;
  try { for (const j of jobs) await save('msgjobs', newId('mj'), j); msgPoke(); closeModal(); MV.tab = 'due'; toast(`جُدولت ${jobs.length} رسالة لـ ${new Set(jobs.map((j?: any) => j.numbers[0].n)).size} نزيلاً`); }
  catch (er){ btn.disabled = false; $('#mg_st').innerHTML = `<b class="bad">تعذّر الحفظ${er?.code ? ' (' + esc(er.code) + ')' : ''}</b>`; }
}
export const msgFmtN = (n?: any) => n.startsWith('966') ? '0' + n.slice(3) : '+' + n;
export const msgPending = (j?: any) => (j.numbers || ([] as any[])).filter((x?: any) => x.st !== 'sent').length;
export const msgDue = (j?: any) => j.status !== 'done' && j.sendAt && new Date(j.sendAt) <= G.NOW;
export function msgState(j?: any){
  const n = (j.numbers || ([] as any[])).length, s = (j.numbers || ([] as any[])).filter((x?: any) => x.st === 'sent').length, f = (j.numbers || ([] as any[])).filter((x?: any) => x.st === 'failed').length;
  if (j.status === 'done' || (n && s === n)) return { k:'done', cls:f ? 'warn' : 'ok', label: f ? `أُرسلت ${s} · فشلت ${f}` : `أُرسلت كلها (${s})` };
  if (msgDue(j)) return { k:'due', cls:'bad', label: G.MSG_WA && j.mode !== 'manual' ? (j.status === 'sending' ? `جارٍ الإرسال ${s}/${n}` : 'تُرسل الآن') : `حان وقتها · باقي ${n - s}` };
  return { k:'sched', cls:'neu', label:`مجدولة · ${fDate(ymd(new Date(j.sendAt)))} ${pad(new Date(j.sendAt).getHours())}:${pad(new Date(j.sendAt).getMinutes())}` };
}
export async function msgCheckWa(){
  if (G.MSG_WA !== null || !G.OTPCFG.url) return;
  try { const h = await fetch(G.OTPCFG.url + '/health', { cache:'no-store' }).then((r?: any) => r.json()); G.MSG_WA = !!h.wa; } catch { G.MSG_WA = false; }
  if (location.hash.slice(1) === 'msgs') updateView();
}
export function msgForm(j?: any){
  const isNew = !j, ts = msgTpls(), d0 = today();
  j = j || { hotel:hotels()[0]?.id, tpl:ts[0].id, bookDate:d0, sendAt:'', numbers:[] };
  const sd = j.sendAt ? new Date(j.sendAt) : null, sDate = sd ? ymd(sd) : (j.bookDate || d0), sTime = sd ? `${pad(sd.getHours())}:${pad(sd.getMinutes())}` : '10:00';
  window.__hqiModal.open('msg', { j, isNew, sDate, sTime }); // [react-modal] src/modals/MessageModals.tsx
  const langs = () => { const t = msgTpl($('#g_t').value), cur = $('#g_l').value || j.lang || 'ar', ls = msgLangs(t); if (ls.some((x?: any) => x[0] === 'ar') && ls.some((x?: any) => x[0] === 'en')) ls.push(['both', 'العربية + الإنجليزية']); $('#g_l').innerHTML = opt(ls.map(([l, n]: any) => [l, n]), ls.some((x?: any) => x[0] === cur) ? cur : 'ar'); };
  $('#g_t').addEventListener('change', langs); langs(); $('#g_l').addEventListener('change', () => paint()); ['#g_s','#g_ti','#g_hn','#g_pf','#g_gr','#g_sE','#g_tiE','#g_hnE'].forEach((x?: any) => $(x).addEventListener(x === '#g_pf' || x === '#g_gr' ? 'change' : 'input', () => paint()));
  $('#g_h').addEventListener('change', () => { $('#g_hn').innerHTML = hNums($('#g_h').value); });
  $('#g_tm').addEventListener('change', () => { const gl = MSG_GREET[$('#g_l').value] || MSG_GREET.ar, sel = $('#g_gr'); if (gl.slice(0, 2).includes(sel.value)){ sel.value = gl[Number(($('#g_tm').value || '09').slice(0, 2)) < 12 ? 0 : 1]; paint(); } }); $('#g_h').addEventListener('change', () => { if (!j.hotelName) $('#g_hn').value = ''; paint(); });
  const paint = () => { const p = msgParse($('#g_n').value), t = msgTpl($('#g_t').value);
    $('#g_c').innerHTML = `<b class="num ${p.ok.length > MSG_MAX ? 'bad' : ''}">${p.ok.length}</b> رقم صحيح${p.ok.length > MSG_MAX ? ` <b class="bad">(الحد ${MSG_MAX})</b>` : ''}${p.dup.length ? ` · <span class="warn"><span class="num">${p.dup.length}</span> مكرر (يُرسل مرة واحدة)</span>` : ''}${p.bad.length ? ` · <span class="bad"><span class="num">${p.bad.length}</span> غير صحيح: <span dir="ltr">${esc(p.bad.slice(0, 5).join('، '))}</span></span>` : ''}`;
    const tx = msgTxt(t, $('#g_l').value), ks = msgKeys(tx); if (!$('#g_hn').value) $('#g_hn').value = hName($('#g_h').value) || '';
    $('#g_ew').hidden = $('#g_l').value !== 'both' || !(ks.includes('name') || ks.includes('title') || ks.includes('hotel'));
    $('#g_sw').hidden = !ks.includes('name'); $('#g_tw').hidden = !ks.includes('title'); $('#g_hw').hidden = !ks.includes('hotel'); $('#g_pw').hidden = !ks.includes('pf') && !ks.includes('link'); $('#g_gw').hidden = !ks.includes('greet');
    { const gl = MSG_GREET[$('#g_l').value === 'both' ? 'ar' : $('#g_l').value] || MSG_GREET.ar, sel = $('#g_gr'), keep = gl.includes(sel.value) ? sel.value : (j.greet && gl.includes(j.greet) ? j.greet : gl[Number(($('#g_tm').value || '09').slice(0, 2)) < 12 ? 0 : 1]);
      if (sel.dataset.l !== $('#g_l').value){ sel.innerHTML = gl.map((x?: any) => `<option ${x === keep ? 'selected' : ''}>${x}</option>`).join(''); sel.dataset.l = $('#g_l').value; } }
    $('#g_p').dir = ['ar', 'both'].includes($('#g_l').value) ? 'rtl' : 'ltr'; $('#g_p').textContent = msgFillL(t || ({} as any), $('#g_l').value, { name:$('#g_s').value, title:$('#g_ti').value, hotel:$('#g_hn').value, pf:$('#g_pf').value, greet:$('#g_gr').value, link:msgReviewLink($('#g_h').value, $('#g_pf').value), nameEn:$('#g_sE').value.trim(), titleEn:$('#g_tiE').value.trim(), hotelEn:$('#g_hnE').value.trim() }); };
  $('#g_b').addEventListener('change', () => { if (isNew) $('#g_d').value = $('#g_b').value; });
  ['#g_n', '#g_t'].forEach((k?: any) => { $(k).addEventListener('input', paint); $(k).addEventListener('change', paint); }); paint();
  $('#msgF').addEventListener('submit', async (e?: any) => { e.preventDefault();
    const p = msgParse($('#g_n').value), t = msgTpl($('#g_t').value), at = new Date(`${$('#g_d').value}T${$('#g_tm').value || '10:00'}`), err = (m?: any) => { $('#g_e').innerHTML = `<b class="bad">${m}</b>`; };
    if (!p.ok.length) return err('أدخلي رقماً واحداً على الأقل');
    if (p.ok.length > MSG_MAX) return err(`الحد ${MSG_MAX} رقم في المرة الواحدة`);
    if (p.bad.length) return err('صحّحي أو احذفي الأرقام غير الصحيحة أولاً');
    if (isNaN((at as any))) return err('اختاري يوم وساعة الإرسال');
    if (at < new Date(Date.now() - 5 * 6e4)) return err('وقت الإرسال مضى، اختاري وقتاً قادماً');
    const lg = $('#g_l').value || 'ar'; if (lg === 'both' ? !String(t.texts?.ar || '').trim() || !String(t.texts?.en || '').trim() : !String(t.texts?.[lg] || '').trim()) return err('لا يوجد نص لهذه اللغة');
    const v: Record<string, any> = { name:($('#g_s').value || '').trim(), title:($('#g_ti').value || '').trim(), hotel:($('#g_hn').value || '').trim(), pf:$('#g_pf').value, greet:$('#g_gr').value, nameEn:$('#g_sE').value.trim(), titleEn:$('#g_tiE').value.trim(), hotelEn:$('#g_hnE').value.trim() }, ks = msgKeys(msgTxt(t, lg));
    const miss = [['name','اسم الموظف'],['title','المسمى الوظيفي'],['hotel','اسم الفندق']].filter(([k]: any) => ks.includes(k) && !v[k]).map((x?: any) => x[1]); if (miss.length) return err('اكتبي: ' + miss.join('، '));
    if (v.title) try { localStorage.setItem('qa-msg-title', v.title); } catch {}
    const md = $('#g_md').value === 'auto' ? 'auto' : 'manual'; try { localStorage.setItem('qa-msg-mode', md); } catch {}
    const mk = (vv?: any, nums?: any) => ({ ...j, hotel:$('#g_h').value, tpl:t.id, tplName:t.name, waName:t.waName, lang:lg, waLang: lg === 'both' ? ((t.waLang || ({} as any)).ar || 'ar') : ((t.waLang || ({} as any))[lg] || lg), text:msgFillL(t, lg, vv), vars:msgVars(t.texts[lg === 'both' ? 'ar' : lg], vv), ...(lg === 'both' ? { waLangEn:(t.waLang || ({} as any)).en || 'en', varsEn:msgVars(t.texts.en, vvEn(vv)), senderEn:vv.nameEn || '', senderTitleEn:vv.titleEn || '', hotelNameEn:vv.hotelEn || '' } : { waLangEn:'', varsEn:[] }), mode:md, sender:v.name, senderTitle:v.title, hotelName:v.hotel, greet: ks.includes('greet') ? v.greet : '', bookDate:$('#g_b').value, sendAt:at.toISOString(),
      pf: byPf ? vv.pf : '', numbers:nums.map((n?: any) => ({ n, st:'pending' })), status:'scheduled', sentN:0, failN:0, ...(isNew ? { by:ST.ME.id || '', byName:ST.ME.name || '', createdAt:new Date().toISOString() } : { updatedAt:new Date().toISOString() }) });
    const byPf = ks.includes('pf') || ks.includes('link'), groups: Record<string, any> = {}; p.ok.forEach((n?: any) => { const g = byPf ? (p.pf[n] || v.pf) : ''; (groups[g] = groups[g] || ([] as any[])).push(n); });
    try { let first = true; for (const [g, nums] of Object.entries(groups)){ await save('msgjobs', first && j.id ? j.id : newId('mj'), mk({ ...v, pf:g || v.pf, link:msgReviewLink($('#g_h').value, g || v.pf) }, nums)); first = false; } msgPoke(); closeModal(); toast(`جُدولت ${p.ok.length} رسالة · ${fDate(ymd(at))} ${pad(at.getHours())}:${pad(at.getMinutes())}`); MV.tab = 'due'; }
    catch (er){ err(`تعذّر الحفظ${er?.code === 'permission-denied' ? ': حدّثي قواعد الحماية في Firebase أولاً' : ''}`); } });
}
// one guest by hand: opens WhatsApp with the text ready, and marks the number as sent
// send a whole batch from the staff phone: one window that steps through the numbers (WhatsApp needs one tap on «send» per chat)
export const MSGQ: Record<string, any> = { skip:new Set() };
export function msgAll(id?: any, cont?: any){
  if (!cont) MSGQ.skip = new Set();
  setTimeout(() => { const j = find('msgjobs', id); if (!j) return;
    const nums = j.numbers || ([] as any[]), left = nums.filter((x?: any) => x.st !== 'sent' && !MSGQ.skip.has(x.n)), done = nums.filter((x?: any) => x.st === 'sent').length;
    if (!left.length){ closeModal(); toast(`انتهى الإرسال · أُرسلت ${done} من ${nums.length}`); return; }
    const x = left[0], k = nums.indexOf(x);
    window.__hqiModal.open('msgAll', { id:j.id, done, left:left.length, k, total:nums.length, n:x.n }); // [react-modal] src/modals/MessageModals.tsx
  }, cont ? 300 : 0);
}
// guest replies, recorded by staff after the message: replied (with what they said) or no answer
export async function msgReplySet(id?: any, i?: any, part?: any){ const j = find('msgjobs', id); if (!j) return;
  const nums = (j.numbers || ([] as any[])).map((y?: any, k?: any) => k === i ? { ...y, ...part, replyAt:new Date().toISOString(), replyBy:ST.ME.name || '' } : y); await patch('msgjobs', id, { numbers:nums }); }
export async function msgXlsx(){
  await loadLib(LIBS.xlsx); const X = window.XLSX;
  const jobs = (S.msgjobs || ([] as any[])).slice().sort((a?: any, b?: any) => (a.sendAt || '').localeCompare(b.sendAt || ''));
  const head: any[] = ['تاريخ الإرسال', 'الوقت', 'الفندق', 'نوع الرسالة', 'اللغة', 'المنصة', 'رقم النزيل', 'حالة الإرسال', 'رد النزيل', 'نص الرد', 'سجّل الرد', 'أرسلها'];
  const rows: any[] = [];
  jobs.forEach((j?: any) => (j.numbers || ([] as any[])).forEach((x?: any) => { const d = j.sendAt ? new Date(x.at || j.sendAt) : null;
    rows.push([d ? ymd(d) : '', d ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : '', hName(j.hotel), j.tplName || '', msgLangName(j.lang || 'ar'), j.pf || '', msgFmtN(x.n),
      x.st === 'sent' ? (x.manual ? 'أُرسلت يدوياً' : 'أُرسلت') : x.st === 'failed' ? 'لم تُرسل' : 'بانتظار الإرسال',
      x.reply === 'yes' ? 'رد' : x.reply === 'no' || (x.st === 'sent' && d && Date.now() - d.getTime() > 864e5) ? 'لم يرد' : '', x.replyText || '', x.replyBy || (x.reply ? '' : x.st === 'sent' && d && Date.now() - d.getTime() > 864e5 ? 'تلقائي (بعد 24 ساعة)' : ''), x.by || j.byName || '']); }));
  const n = rows.length, yes = rows.filter((r?: any) => r[8] === 'رد').length, no = rows.filter((r?: any) => r[8] === 'لم يرد').length;
  const aoa: any[] = [['ردود النزلاء على الرسائل'], [`المجموع ${n} · ردّوا ${yes} · لم يردوا ${no} · لم يُسجَّل ${n - yes - no}`], [], head, ...rows];
  const ws = X.utils.aoa_to_sheet(aoa); ws['!cols'] = head.map((h?: any, k?: any) => ({ wch: k === 9 ? 44 : k === 3 ? 20 : 14 })); ws['!views'] = [{ RTL:true }];
  ws['!merges'] = [{ s:{ r:0, c:0 }, e:{ r:0, c:head.length - 1 } }, { s:{ r:1, c:0 }, e:{ r:1, c:head.length - 1 } }];
  const wb = X.utils.book_new(); wb.Workbook = { Views:[{ RTL:true }] }; X.utils.book_append_sheet(wb, ws, 'الردود');
  X.writeFile(wb, `ردود النزلاء ${today()}.xlsx`);
}
export async function msgWaOne(j?: any, i?: any){
  const x = j.numbers[i]; if (!x) return;
  window.open(`https://wa.me/${x.n}?text=${encodeURIComponent(j.text || '')}`, '_blank', 'noopener');
  const nums = j.numbers.map((y?: any, k?: any) => k === i ? { ...y, st:'sent', manual:true, at:new Date().toISOString(), by:ST.ME.name || '' } : y), left = nums.filter((y?: any) => y.st !== 'sent').length;
  await patch('msgjobs', j.id, { numbers:nums, sentN:nums.filter((y?: any) => y.st === 'sent').length, status: left ? 'sending' : 'done', ...(left ? {} : { doneAt:new Date().toISOString() }) });
}
// the saved message texts as Meta templates: {الاسم}… → {{1}} {{2}}… in order, with a sample value for each (Meta asks for one)
export const MSG_SAMPLE: Record<string, any> = { name:['سارة', 'Sara', 'Sara'], title:['علاقات النزلاء', 'Guest Relations', 'Misafir İlişkileri'], hotel:['فندق جراند', 'Grand Hotel', 'Grand Hotel'], pf:['Google', 'Google', 'Google'], link:['https://g.page/r/review', 'https://g.page/r/review', 'https://g.page/r/review'], greet:['مساء الخير', 'Good Evening', 'İyi akşamlar'] };
export function msgMetaTpls(){
  const out: any[] = [];
  msgTpls().forEach((t?: any) => MSG_LANGS.forEach(([l]: any, li?: any) => { const tx = String(t.texts?.[l] || '').trim(); if (!tx) return;
    let n = 0; const text = tx.replace(MSG_TOK, () => `{{${++n}}}`);
    out.push({ id:t.id, title:t.name, name:t.waName, language:(t.waLang || ({} as any))[l] || l, text, examples:msgKeys(tx).map((k?: any) => (MSG_SAMPLE[k] || ([] as any[]))[li] || '-'), category:'UTILITY' }); }));
  return out;
}
export const YC_ST: Record<string, any> = { APPROVED:['ok', 'معتمد'], PENDING:['warn', 'قيد المراجعة'], IN_APPEAL:['warn', 'اعتراض'], REJECTED:['bad', 'مرفوض'], PAUSED:['bad', 'موقوف'], DISABLED:['bad', 'معطّل'], exists:['ok', 'موجود'], error:['bad', 'تعذّر'] };
export function ycStatusHtml(r?: any){
  const want = msgMetaTpls(), items = r.items || ([] as any[]), res = r.results || ([] as any[]);
  return `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>الرسالة</th><th>القالب</th><th>اللغة</th><th>الحالة</th></tr></thead><tbody>${want.map((w?: any) => {
    const it = items.find((x?: any) => x.name === w.name && x.language === w.language), rr = res.find((x?: any) => x.name === w.name && x.language === w.language);
    const st = it?.status || (rr && rr.st !== 'exists' ? rr.st : '') || '', s = YC_ST[st] || (st ? ['', st] : ['', 'غير مُنشأ']);
    return `<tr><td>${esc(w.title)}</td><td dir="ltr">${esc(w.name)}</td><td dir="ltr">${esc(w.language)}</td><td><span class="pill ${s[0]}">${esc(s[1])}</span>${it?.reason || rr?.err ? `<div class="note">${esc(it?.reason || rr?.err)}</div>` : ''}</td></tr>`; }).join('')}</tbody></table></div>`;
}
export async function ycTpl(op?: any){
  const box = $('#mtYc'); if (!box) return;
  if (ST.DEMO){ toast('النسخة التجريبية لا تتصل بـ YCloud'); return; }
  box.innerHTML = `<p class="note">${op === 'create' ? 'جاري إنشاء القوالب في YCloud…' : 'جاري قراءة القوالب من YCloud…'}</p>`;
  try { const r = await worker('/wa/templates', op === 'create' ? { op, tpls:msgMetaTpls(), waba:G.YC_WABA } : { op:'list', waba:G.YC_WABA }, await ST.AUTH.currentUser.getIdToken());
    G.YC_WABA = r.waba || G.YC_WABA;
    const pick = (r.wabas || ([] as any[])).length > 1 ? `<label class="fld" style="max-width:420px;margin-bottom:8px">حساب واتساب للأعمال (الفندق)<select id="mtYcW">${r.wabas.map((w?: any) => `<option value="${esc(w.id)}" ${w.id === r.waba ? 'selected' : ''}>${esc(w.name)} · ${esc(w.id)}</option>`).join('')}</select></label>` : '';
    box.innerHTML = pick + ycStatusHtml(r) + `<p class="note">حساب واتساب للأعمال: <span dir="ltr" class="num">${esc(r.waba || '')}</span>. Meta تراجع القوالب عادة خلال دقائق إلى 24 ساعة؛ اضغطي «تحديث الحالة» لاحقاً.</p>`;
    $('#mtYcW')?.addEventListener('change', (e?: any) => { G.YC_WABA = e.target.value; ycTpl('list'); });
    if (op === 'create'){ const bad = (r.results || ([] as any[])).filter((x?: any) => x.st === 'error').length; toast(bad ? `تعذّر إنشاء ${bad} من القوالب، راجعي السبب في الجدول` : 'أُرسلت القوالب لمراجعة Meta'); }
  } catch (e){ box.innerHTML = `<p class="note bad">${esc(e.message || 'تعذّر الاتصال بـ YCloud')}</p>`; }
}
export function msgTplForm(){
  const ts = msgTpls();
  window.__hqiModal.open('msgTpl'); // [react-modal] src/modals/MessageModals.tsx
  $('#mtYcC')?.addEventListener('click', () => ycTpl('create')); $('#mtYcL')?.addEventListener('click', () => ycTpl('list'));
  $('#mtF').addEventListener('input', (e?: any) => { const el = e.target; if (el.dataset?.mt && MSG_LANGS.some((x?: any) => x[0] === el.dataset.k)){ const c = $(`[data-mlen="${el.dataset.mt}_${el.dataset.k}"]`); if (c){ c.textContent = el.value.length; c.className = el.value.length > 1024 ? 'bad' : ''; } } });
  $('#mtF').addEventListener('submit', async (e?: any) => { e.preventDefault();
    try { for (const t of ts){ const v: Record<string, any> = {}; document.querySelectorAll(`[data-mt="${t.id}"]`).forEach((el?: any) => { v[el.dataset.k] = el.value.trim(); });
        if (!v.waName || !/^[a-z0-9_]+$/.test(v.waName)){ toast('اسم القالب: حروف إنجليزية صغيرة وأرقام و _ فقط'); return; }
        const texts = Object.fromEntries(MSG_LANGS.map(([l]: any) => [l, v[l] || '']));
        if (!texts.ar && !texts.en){ toast(`أدخلي نصاً لرسالة «${v.name || t.name}»`); return; }
        const long = MSG_LANGS.find(([l]: any) => texts[l].length > 1024); if (long){ toast(`نص «${v.name || t.name}» بـ${long[1]} أطول من 1024 حرفاً، وهذا حد Meta`); return; }
        await save('msgtpl', t.id, { name:v.name || t.name, waName:v.waName, texts, ver:MSG_V }); }
      closeModal(); toast('حُفظت نصوص الرسائل'); } catch {} });
}
export function complaintForm(c?: any){
  const isNew = !c?.id;
  c = c || { datetime: nowLocal(), hotel: hotels()[0]?.id, category:'', sla:60, status:'مفتوحة', guestSat:'غير مسجل', receivedBy: ST.ME.name || '' };
  window.__hqiModal.open('complaint', { c, isNew }); // [react-modal] src/modals/ComplaintModals.tsx
  const F0 = $('#frm'), val: Record<string, any> = {};
  const lc = () => { const a = roomLastCheck($('#m_h').value, $('#m_room').value), el = $('#m_lc'); if (!el) return;
    el.innerHTML = a ? `${icon('rounds')} آخر فحص لهذه الغرفة: <b>${esc(a.byName || '—')}</b> · ${esc(fDateY(a.date))}${a.finishedAt || a.startedAt ? ' · ' + hhmm(a.finishedAt || a.startedAt) : ''}${a.bookingNo ? ` · حجز <span dir="ltr">${esc(a.bookingNo)}</span>` : ''}${a.pct != null ? ` · <span class="num">${fPct(a.pct)}</span>` : ''}` : ''; };
  $('#m_room').addEventListener('input', lc); $('#m_h').addEventListener('change', lc); lc();
  const bka = () => bkAutoFill($('#m_cbk'), $('#m_cbkh'), $('#m_h').value, $('#m_room').value, $('#m_d').value);
  ['#m_room', '#m_d'].forEach((q?: any) => $(q).addEventListener('input', bka)); $('#m_h').addEventListener('change', bka); $('#m_cbk').addEventListener('input', (e?: any) => { delete e.target.dataset.auto; $('#m_cbkh').textContent = ''; }); if (isNew) bka();
  $('#m_type').addEventListener('change', (e?: any) => { const rt = REQ_TYPES.find((r?: any) => r[0] === e.target.value); if (rt){ $('#m_dept').value = rt[1]; if (isNew) $('#m_sla').value = rt[2]; } });
  ['input','click'].forEach((ev?: any) => F0.addEventListener(ev, (e?: any) => { if (!e.target.closest('[type=submit]')) $('#cfErr').textContent = ''; }));
  F0.querySelectorAll('[data-seg]').forEach((g?: any) => { const on = g.querySelector('[aria-checked="true"]'); val[g.dataset.seg] = on ? on.dataset.v : '';
    g.addEventListener('click', (e?: any) => { const b = e.target.closest('button'); if (!b) return;
      const same = b.getAttribute('aria-checked') === 'true' && g.dataset.seg === 'score';
      g.querySelectorAll('button').forEach((x?: any) => x.setAttribute('aria-checked', 'false'));
      if (!same) b.setAttribute('aria-checked', 'true'); val[g.dataset.seg] = same ? '' : b.dataset.v;
      if (g.dataset.seg === 'type'){ const rt = REQ_TYPES.find((r?: any) => r[0] === b.dataset.v); if (rt){ $('#m_dept').value = rt[1]; if (isNew) $('#m_sla').value = rt[2]; } }
    }); });
  $('#m_aiap')?.addEventListener('click', () => { const ai = c.ai || ({} as any); if (ai.category && [...$('#m_type').options].some((o?: any) => o.value === ai.category)){ $('#m_type').value = ai.category; $('#m_type').dispatchEvent(new Event('change')); }
    if (ai.dept && [...$('#m_dept').options].some((o?: any) => o.value === ai.dept)) $('#m_dept').value = ai.dept; toast('طُبّق الاقتراح: راجعيه ثم احفظي'); });
  $('#m_t').addEventListener('change', () => { const g = F0.querySelector('[data-seg="shift"]'), sh = shiftOf($('#m_t').value); g.querySelectorAll('button').forEach((x?: any) => x.setAttribute('aria-checked', String(x.dataset.v === sh))); val.shift = sh; });
  F0.addEventListener('submit', async (e?: any) => { e.preventDefault();
    val.type = $('#m_type').value;
    const miss = [!$('#m_room').value.trim() && 'رقم الغرفة', !val.type && 'نوع الطلب', !$('#m_dept').value && 'القسم المسؤول', !$('#m_desc').value.trim() && 'وصف المشكلة', !$('#m_d').value && 'التاريخ'].filter(Boolean);
    if (miss.length){ $('#cfErr').textContent = 'أكمل: ' + miss.join('، '); return; }
    const d: Record<string, any> = { ...c, ...(isNew ? { enteredOn:today(), enteredBy:ST.ME.id || '', enteredByName:ST.ME.name || '', ...(foSees() ? { fo:true } : {}) } : {}),
      datetime:`${$('#m_d').value}T${($('#m_t').value || '00:00').slice(0, 5)}`, shift:val.shift || shiftOf($('#m_t').value), hotel:$('#m_h').value, room:$('#m_room').value.trim(), ticketNo:$('#m_tk').value.trim(), bookingNo:($('#m_cbk')?.value || '').trim().slice(0, 40),
      category:val.type, dept:$('#m_dept').value, sla:Number($('#m_sla').value) || 60, description:$('#m_desc').value.trim(), action:$('#m_act').value.trim(),
      status: val.status === 'مغلقة' ? 'مغلقة' : (c.status === 'متأخرة' ? 'متأخرة' : 'مفتوحة'), guestSat:val.sat || 'غير مسجل', score: val.score ? Number(val.score) : '', receivedBy:$('#m_rcv').value.trim(),
      rcApology:$('#rc_ap').checked, rcCall:$('#rc_call').checked, rcComp:$('#rc_comp').value, rcNote:$('#rc_note').value.trim(), rcSat:val.rcsat || '', needsInfo:false };
    const ca = $('#m_ca')?.value;
    if (d.status === 'مغلقة' && ca){ const t = new Date(ca); if (!isNaN((t as any))){ if (t < parseD(d.datetime)){ $('#cfErr').textContent = 'وقت الإغلاق قبل وقت الشكوى'; return; } d.closedAt = t.toISOString(); d.closedEst = false; } }
    if (d.status === 'مغلقة' && c.status !== 'مغلقة'){ d.closedBy = ST.ME.id || ''; d.closedByName = ST.ME.name || ''; d.guestConfirm = ''; }
    if (d.status === 'مغلقة' && !d.closedAt) d.closedAt = new Date().toISOString();
    if (d.status !== 'مغلقة'){ d.closedAt = ''; d.closedEst = false; }
    const cid = c.id || newId('c'); closeModal(); await save('complaints', cid, d); toast(isNew ? 'سُجّلت الشكوى' : 'حُفظت التعديلات'); if (isNew) rcaAutoForRoom(d, cid); });
}
export function closeComplaint(c?: any){
  window.__hqiModal.open('closeComplaint', { c }); // [react-modal] src/modals/ComplaintModals.tsx
  $('#frm').addEventListener('submit', async (e?: any) => { e.preventDefault(); const a = $('#m_act').value.trim(); closeModal();
    await patch('complaints', c.id, { status:'مغلقة', action:a, closedAt:new Date().toISOString(), closedBy:ST.ME.id || '', closedByName:ST.ME.name || '', guestConfirm:'' }); toast('أُغلقت الشكوى'); });
}
export const defScale = (pf?: any) => (pf === 'Booking' || pf === 'Agoda') ? 10 : 5;
 // [react-docs] src/reports/
export function pfAvg(l?: any, pf?: any){ const S = defScale(pf), v = l.map((r?: any) => Number(r.score) > 0 ? Number(r.score) * S / (Number(r.scoreMax) || S) : Number(r.stars) * S / 5).filter((x?: any) => x > 0);
  return v.length ? Math.round(v.reduce((a?: any, b?: any) => a + b, 0) / v.length * 100) / 100 : null; }
// every platform on its own (never two platforms in one figure): count and average on the platform's own scale, all four platforms even with no reviews
export const pfEach = (R?: any) => PLATFORMS.map((p?: any) => { const l = R.filter((r?: any) => r.platform === p); return { p, n:l.length, avg:pfAvg(l, p), sc:defScale(p) }; });
export const pfTxt = (R?: any) => pfEach(R).filter((x?: any) => x.n).map((x?: any) => `${x.p} ${x.avg ?? '—'} من ${x.sc}`).join('، ');
 // [react-docs] src/reports/
export const starsFrom = (v?: any, mx?: any) => Math.min(5, Math.max(1, Math.round(v / mx * 5)));
export const scoreTxt = (r?: any) => r.score === '' || r.score == null ? '—' : `${r.score}/${r.scoreMax || defScale(r.platform)}`;
// Google shows «منذ 5 ساعات / منذ يومين» instead of a date: the date is worked out from now
export const agoDate = (n?: any, u?: any) => { const ms = ({ h:36e5, d:864e5, w:7 * 864e5, m:30 * 864e5 } as any)[u] || 864e5; return ymd(new Date(Date.now() - Math.max(0, Number(n) || 0) * ms)); };
export const rvBkNorm = (v?: any) => String(v || '').replace(/[\s\-#]/g, '').toLowerCase();
export function rvBkFind(no?: any, hid?: any){
  const k = rvBkNorm(no); if (k.length < 4) return null; const hit = (x?: any) => rvBkNorm(x) === k;
  const cc = (RAW.courtesy || ([] as any[])).filter((x?: any) => hit(x.resId)).sort((a?: any, b?: any) => (b.date || '').localeCompare(a.date || '')), xc = (RAW.extcomplaints || ([] as any[])).filter((x?: any) => hit(x.bookingNo));
  const c = cc.find((x?: any) => !hid || x.hotel === hid) || cc[0]; if (c) return { guest:c.guest || '', room:c.room || '', date:c.date, src:'مكالمات المجاملة' };
  const e = xc[0]; return e ? { guest:e.complainant || '', room:e.room || '', date:e.recvDate, src:'شكاوى الجهات' } : null;
}
export function reviewForm(r?: any, preset?: any){
  r = r || { platform:'Google', hotel:hotels()[0]?.id, date:today(), stars:3, replied:false, ...(preset || ({} as any)) };
  window.__hqiModal.open('review', { r }); // [react-modal] src/modals/ReviewModals.tsx
  const syncStars = () => { const v = parseFloat($('#m_sc').value), mx = Number($('#m_sm').value); if (v > 0) $('#m_s').value = String(starsFrom(v, mx)); };
  const syncFu = () => { $('#m_fu').hidden = Number($('#m_s').value) > 3; $('#m_nsW').hidden = $('#m_fr').value !== 'غيّر تقييمه'; if ($('#m_ct').value === 'yes' && !$('#m_cd').value) $('#m_cd').value = today(); };
  ['#m_s', '#m_fr', '#m_ct'].forEach((k?: any) => $(k).addEventListener('change', syncFu)); syncFu();
  // the guest's reply as a picture: kept as the reference, and read by AI into contacted / result / new rating / note
  const fuNew: any[] = [];
  $('#m_fi').addEventListener('change', async (e?: any) => { const files = [...e.target.files].slice(0, 4); e.target.value = ''; if (!files.length) return; const st = $('#m_fis');
    for (const f of files){ try { const dataUrl = await photoUrl(f); fuNew.push(dataUrl); $('#m_fpv').insertAdjacentHTML('beforeend', `<span class="thumb"><img src="${dataUrl}" alt="رد النزيل"></span>`); } catch { toast('تعذّر قراءة الصورة'); } }
    if (!fuNew.length) return; st.textContent = 'جارٍ قراءة رد النزيل بالذكاء الاصطناعي…';
    try { const raw = await aiGenerate([`هذه لقطة/لقطات لرد نزيل فندق بعد أن تواصل معه الفندق بخصوص تقييمه السلبي (${$('#m_pf').value}، ${$('#m_s').value} نجوم): «${$('#m_n').value.trim().slice(0, 300)}».
اقرأ رد النزيل واستنتج بدقة دون تخمين. أعد JSON فقط:
{"contacted":true,"result":"واحدة فقط من: ${RV_FU.join(' | ')} أو فارغ إن لم يتضح","newStars":0,"note":"ملخص رد النزيل وما اتُّفق عليه بالعربية في جملة أو جملتين","date":"YYYY-MM-DD إن ظهر تاريخ الرسالة وإلا فارغ"}
newStars = عدد النجوم الجديد إذا ذكر النزيل أنه عدّل تقييمه، وإلا 0. اليوم ${today()}.`, ...fuNew.map((d?: any) => ({ inlineData:{ mimeType:'image/jpeg', data:d.split(',')[1] } }))]);
      let j; try { j = JSON.parse(raw); } catch { j = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)); }
      $('#m_ct').value = 'yes'; if (/^\d{4}-\d{2}-\d{2}$/.test(j.date || '')) $('#m_cd').value = j.date;
      if (RV_FU.includes(j.result)) $('#m_fr').value = j.result; if (Number(j.newStars) >= 1 && Number(j.newStars) <= 5){ $('#m_fr').value = RV_FU.includes('غيّر تقييمه') ? 'غيّر تقييمه' : $('#m_fr').value; $('#m_ns').value = String(Number(j.newStars)); }
      if (j.note) $('#m_fn').value = String(j.note).slice(0, 300); if (!$('#m_resp').value.trim()) $('#m_resp').value = ST.ME.name || '';
      syncFu(); st.innerHTML = '<b class="ok-t">قُرئ رد النزيل وعُبّئت المتابعة. راجعيها ثم احفظي.</b>'; }
    catch (er){ st.innerHTML = `<b class="bad">${esc(er?.message && /[؀-ۿ]/.test(er.message) ? er.message : aiErrMsg(er))}</b> الصورة ستُحفظ كمرجع مع الحفظ.`; } });
  // the booking number finds who stayed: courtesy calls (RES ID) and authority complaints carry it with the guest and room
  const bkFind = () => { const no = $('#m_bk').value.trim(), el = $('#m_bkh'); if (no.length < 4){ el.textContent = ''; return; }
    const m = rvBkFind(no, $('#m_h').value); if (!m){ el.textContent = 'لا يوجد هذا الحجز في مكالمات المجاملة أو شكاوى الجهات — اكتبي اسم صاحب الحجز يدوياً.'; return; }
    if (!$('#m_gn').value.trim() && m.guest) $('#m_gn').value = m.guest; if (!$('#m_rm').value.trim() && m.room) $('#m_rm').value = m.room;
    el.innerHTML = `<b class="ok-t">صاحب الحجز: ${esc(m.guest || '—')}${m.room ? ` · غرفة ${esc(m.room)}` : ''}</b> <span>(من ${esc(m.src)}${m.date ? ' ' + esc(fDateY(m.date)) : ''})</span>`; };
  $('#m_bk').addEventListener('input', bkFind); $('#m_h').addEventListener('change', bkFind); bkFind();
  $('#m_sc').addEventListener('input', () => { syncStars(); syncFu(); }); $('#m_sm').addEventListener('change', () => { syncStars(); syncFu(); });
  $('#m_pf').addEventListener('change', () => { if (!$('#m_sc').value) $('#m_sm').value = String(defScale($('#m_pf').value)); });
  const agoSync = () => { const v = $('#m_ago').value; if (v !== '') $('#m_d').value = agoDate(v, $('#m_agu').value); };
  $('#m_ago').addEventListener('input', agoSync); $('#m_agu').addEventListener('change', agoSync); $('#m_d').addEventListener('change', () => { $('#m_ago').value = ''; });
  $('#frm').addEventListener('submit', async (e?: any) => { e.preventDefault();
    const more = !!e.submitter?.dataset.more;
    const scv = $('#m_sc').value.trim(), scm = Number($('#m_sm').value);
    if (scv !== '' && (Number(scv) < 0 || Number(scv) > scm)){ toast(`درجة التقييم يجب أن تكون بين 0 و${scm}`); return; }
    const d: Record<string, any> = { ...r, ...(r.id ? {} : { enteredOn:today(), enteredBy:ST.ME.id || '', enteredByName:ST.ME.name || '' }), platform:$('#m_pf').value, hotel:$('#m_h').value, date:$('#m_d').value, stars:Number($('#m_s').value), note:$('#m_n').value.trim(),
      score: scv === '' ? '' : Number(scv), scoreMax: scm, bookingNo:$('#m_bk').value.trim().slice(0, 40), guest:$('#m_gn').value.trim().slice(0, 80), room:$('#m_rm').value.trim().slice(0, 10) };
    if (!r.item || r.note !== d.note) d.item = guessItem(d.note) || r.item || 'عام';
    if (d.stars <= 3){ d.responder = $('#m_resp').value.trim(); d.contacted = $('#m_ct').value === 'yes'; d.contactOn = d.contacted ? $('#m_cd').value || today() : ''; d.fuResult = $('#m_fr').value; d.newStars = d.fuResult === 'غيّر تقييمه' ? Number($('#m_ns').value) || '' : ''; d.fuNote = $('#m_fn').value.trim().slice(0, 300);
      if (d.fuResult && !d.contacted){ d.contacted = true; d.contactOn = d.contactOn || today(); } d.replied = d.contacted; }
    for (const data of fuNew){ try { const pid = newId('ph'); PHOTOS[pid] = data; await save('photos', pid, { data, hotel:d.hotel, reviewId:r.id || '', kind:'guest-reply', createdAt:new Date().toISOString() }); d.fuPhotos = [...(d.fuPhotos || ([] as any[])), pid]; } catch { toast('تعذّر رفع صورة الرد'); } }
    closeModal(); await save('reviews', r.id || newId('r'), d); toast('حُفظ التقييم');
    if (more) reviewForm(null, { hotel:d.hotel, platform:d.platform }); });
}
export function capaForm(a?: any){
  const nextNo = S.capa.reduce((m?: any,x?: any) => Math.max(m, Number(x.no)||0), 0) + 1;
  a = a || { no:nextNo, hotel:hotels()[0]?.id, source:'جولة', due: ymd(new Date(G.NOW.getTime() + 7*864e5)), status:'مفتوحة' };
  window.__hqiModal.open('capa', { a }); // [react-modal] src/modals/CapaModals.tsx
  if (a.id) bindCapaPhotos(a.id);
  $('#frm').addEventListener('submit', async (e?: any) => { e.preventDefault();
    const d: Record<string, any> = { ...(a.id ? (RAW.capa.find((x?: any) => x.id === a.id) || a) : a), no:Number($('#m_no').value), hotel:$('#m_h').value, dept:$('#m_dep').value.trim(), source:$('#m_src').value, observation:$('#m_obs').value.trim(),
      owner:$('#m_own').value.trim(), due:$('#m_due').value, status:$('#m_st').value, closedAt:$('#m_cl').value || '' };
    if (d.status === 'مغلقة' && !d.closedAt) d.closedAt = today();
    if (d.status !== 'مغلقة') d.closedAt = '';
    // keep the exact closing time when the day was not changed in the form
    if (d.status === 'مغلقة' && a.closedAt && capaCloseDay(a) === d.closedAt) d.closedAt = a.closedAt;
    closeModal(); await save('capa', a.id || newId('a'), d); toast('حُفظ الإجراء'); });
}
export const CP_UP: Record<string, any> = {};
export const capaCur = (id?: any) => RAW.capa.find((x?: any) => x.id === id) || S.capa.find((x?: any) => x.id === id);
export async function beforePhotos(cp?: any){
  if (!cp?.auditItem) return [];
  try { const d = await ST.DB.collection('auditItems').doc(cp.auditItem).get(); return d.data()?.photos || ([] as any[]); } catch { return []; }
}
export function thumbHtml(pid?: any, rmCapa?: any){
  return `<span class="th" data-act="ph-view" data-pid="${pid}" role="button" tabindex="0" aria-label="عرض الصورة"><img data-ph="${pid}" src="${PHOTOS[pid] && PHOTOS[pid] !== PIXEL ? PHOTOS[pid] : PIXEL}" alt="">${rmCapa ? `<button type="button" class="rm" data-act="cp-ph-del" data-id="${rmCapa}" data-pid="${pid}" aria-label="حذف الصورة">×</button>` : ''}</span>`;
}
export function capaPhotosHtml(a?: any){
  const after = a.afterPhotos || ([] as any[]), up = CP_UP[a.id] || 0, canAdd = can('capa') || can('rounds');
  return `<div class="cph"><div><h4><span class="tag b">قبل</span>صور المشكلة${a.auditItem ? ' (من الجولة)' : ''}</h4><div class="thumbs" id="cpBefore"><span class="note">${a.auditItem ? 'جارٍ التحميل…' : 'لا توجد صور من جولة.'}</span></div></div>
    <div><h4><span class="tag a">بعد</span>صور بعد الإصلاح${a.afterByName ? ` <small class="note">· ${esc(a.afterByName)} ${a.afterAt ? esc(fDate(a.afterAt)) : ''}</small>` : ''}</h4><div class="thumbs">${after.map((pid?: any) => thumbHtml(pid, canAdd ? a.id : '')).join('')}
      ${up ? `<span class="add" aria-busy="true">جارٍ الرفع… <span class="num">${up}</span></span>` : ''}
      ${canAdd ? `<label class="add">${icon('camera')}<span>إضافة صور بعد</span><input type="file" accept="image/*" multiple id="cpFile"></label>` : (after.length ? '' : '<span class="note">لم تُضف صور بعد.</span>')}</div></div></div>`;
}
export async function paintCapaPhotos(id?: any){
  const box = $('#cpPh'); const a = capaCur(id); if (!box || !a) return;
  box.innerHTML = capaPhotosHtml(a); bindCapaPhotos(id, true);
}
export async function bindCapaPhotos(id?: any, quick?: any){
  const a = capaCur(id); if (!a) return;
  $('#cpFile')?.addEventListener('change', (e?: any) => { const fs: any[] = [...e.target.files]; e.target.value = ''; if (fs.length) capaAddPhotos(id, fs); });
  const fill = () => document.querySelectorAll('#cpPh img[data-ph]').forEach(async (im?: any) => { im.src = await loadPhotoData(im.dataset.ph); });
  fill();
  const bp = await beforePhotos(a); const el = $('#cpBefore'); if (!el) return;
  el.innerHTML = (bp as any).length ? (bp as any).map((pid?: any) => thumbHtml(pid)).join('') : '<span class="note">لا توجد صور للمشكلة.</span>'; fill();
}
// opts.close: photos added by the person who did the round (during it or from its report) close the round's corrective action — no review by the quality manager
export async function capaAddVideo(id?: any, file?: any, opts: any = {}){
  const key = opts.key || id; G.RUN.avprog = { ...(G.RUN.avprog || ({} as any)), [key]:'0%' }; G.RUN.sumBuilt = false; scheduleUpdate();
  try {
    const r = await vidCompress(file, (p?: any) => { G.RUN.avprog[key] = Math.round(p * 100) + '%'; scheduleUpdate(); });
    G.RUN.avprog[key] = 'جارٍ الرفع'; scheduleUpdate();
    const c0 = capaCur(id), v = await vidStore(r, { hotel:c0.hotel, capaId:id, after:true }), cp = capaCur(id);
    const shut = opts.close && cp.auto && cp.source === 'جولة' && cp.status !== 'مغلقة' ? { status:'مغلقة', closedAt:today(), closedBy:ST.ME.id || '', verifiedByName:ST.ME.name || '', closedHow:'صور بعد من منفّذ الجولة' } : {};
    await patch('capa', id, { afterVideos:[...(cp.afterVideos || ([] as any[])), v], afterAt:new Date().toISOString(), afterBy:ST.ME.id || '', afterByName:ST.ME.name || '', ...shut });
    toast(shut.status ? 'أُضيف فيديو بعد وأُغلق الإجراء التصحيحي' : 'أُضيف فيديو بعد');
  } catch (er){ toast(er?.message && /[\u0600-\u06FF]/.test(er.message) ? er.message : 'تعذّر حفظ الفيديو، حاولي مرة أخرى'); }
  finally { if (G.RUN.avprog) delete G.RUN.avprog[key]; G.RUN.sumBuilt = false; scheduleUpdate(); }
}
export async function capaAddPhotos(id?: any, files?: any, opts: any = {}){
  CP_UP[id] = (CP_UP[id] || 0) + files.length; paintCapaPhotos(id);
  const added: any[] = [];
  for (const file of files){
    try {
      const data = await photoUrl(file);
      const cp = capaCur(id), pid = newId('ph'); PHOTOS[pid] = data;
      await save('photos', pid, { data, hotel:cp.hotel, capaId:id, kind:'after', createdAt:new Date().toISOString() }); added.push(pid);
    } catch { toast('تعذّر رفع إحدى الصور'); }
    finally { CP_UP[id]--; }
  }
  if (added.length){
    const cp = capaCur(id);
    const shut = opts.close && cp.auto && cp.source === 'جولة' && cp.status !== 'مغلقة' ? { status:'مغلقة', closedAt:today(), closedBy:ST.ME.id || '', verifiedByName:ST.ME.name || '', closedHow:'صور بعد من منفّذ الجولة' } : {};
    try { await patch('capa', id, { afterPhotos:[...(cp.afterPhotos || ([] as any[])), ...added], afterAt:new Date().toISOString(), afterBy:ST.ME.id || '', afterByName:ST.ME.name || '', ...shut }); if (shut.status) toast('أُضيفت صور بعد وأُغلق الإجراء التصحيحي'); else toast(added.length === 1 ? 'أُضيفت صورة بعد' : `أُضيفت ${added.length} صور بعد`); } catch {}
  }
  setTimeout(() => paintCapaPhotos(id), 300);
}
export function sendToDept(a?: any){
  const fails = runItems().filter((i?: any) => i.result === 'غير مطابق').length;
  const text = reportText(a, runItems()).replace('مع التحية،', (fails ? `نرجو معالجة الملاحظات ثم إضافة «صور بعد» لكل إجراء تصحيحي من صفحة الإجراءات التصحيحية في ${appName()}:\n${location.origin}/#capa\n\n` : '') + 'مع التحية،');
  window.__hqiModal.open('sendToDept', { text }); // [react-modal] src/modals/CapaModals.tsx
  patch('audits', a.id, { sentToDeptAt:new Date().toISOString() }).catch(() => {});
}
export const SIGN = () => `${ST.ME?.name ? ST.ME.name + '\n' : ''}${signTitle()}\n${brandName()}`;
export const blobB64 = (blob?: any) => new Promise((res?: any, rej?: any) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(blob); });
// Send to ANY email address (registered or not) through the message service (Brevo). attach: async () => ({ name, blob })
export function emailModal({ title, to = '', subject, text, attach, attachLabel }: any){
  if (!G.OTPCFG.mail){ toast('الإرسال بالإيميل غير مفعّل. فعّليه من «الحساب ← الرسائل والتحقق».'); return; }
  window.__hqiModal.open('email', { title, to, subject, text, attach:!!attach, attachLabel }); // [react-modal] src/modals/ComplaintModals.tsx
  $('#emF').addEventListener('submit', async (e?: any) => {
    e.preventDefault(); const btn = e.target.querySelector('[type=submit]'), st = $('#em_st');
    const to = $('#em_to').value.split(/[,;،\s]+/).map((x?: any) => x.trim().toLowerCase()).filter(Boolean);
    if (!to.length || to.some((x?: any) => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x))){ st.innerHTML = '<b class="bad">تحقّقي من عنوان البريد</b>'; return; }
    btn.disabled = true;
    try {
      let attachment = null;
      if (attach && $('#em_a')?.checked){ st.textContent = 'جارٍ تجهيز الملف…'; const f = await attach(); if (f?.blob) attachment = { name:f.name, b64:await blobB64(f.blob) }; }
      st.textContent = 'جارٍ الإرسال…';
      await worker('/mail/send', { to, subject:$('#em_s').value.trim(), text:$('#em_t').value, attachment }, await ST.AUTH.currentUser.getIdToken());
      closeModal(); toast(to.length === 1 ? `أُرسل إلى ${to[0]}` : `أُرسل إلى ${to.length} عناوين`);
      logAct('mail', 'mail', 'create', { to, subject:$('#em_s')?.value || '' });
    } catch (er){ st.innerHTML = `<b class="bad">لم يُرسل:</b> ${esc(er?.message || 'حاولي مرة أخرى')}`; btn.disabled = false; }
  });
}
// the file is named as the round reads in the list: «فندق إعمار جراند · تقرير فحص الغرف · غرفة A-1302»
export const auditFileName = (a?: any) => `${hName(a.hotel)} · ${a.title}${a.room ? ' · غرفة ' + a.room : ''}`.replace(/[\\/:*?"<>|]/g, ' ').trim();
export async function auditPdfBlob(a?: any){
  const host = document.createElement('div'); host.className = 'export-host'; host.innerHTML = await auditPapers(a); document.body.appendChild(host);
  try { await Promise.all([...host.querySelectorAll('img')].map((im?: any) => im.complete ? 0 : new Promise((r?: any) => { im.onload = im.onerror = r; })));
    return { name:auditFileName(a) + '.pdf', blob:await nodesToPdf([...host.querySelectorAll('.paper')], '', false, true) }; }
  finally { host.remove(); }
}
export function mailModal(title?: any, text?: any, onLog?: any, logLabel?: any){
  window.__hqiModal.open('mailCopy', { title, text, logLabel }); // [react-modal] src/modals/ComplaintModals.tsx
  $('#m_log').addEventListener('click', async () => { closeModal(); await onLog(); toast('سُجِّل التصعيد'); });
}
export function escalateCapa(a?: any){
  const s = aState(a);
  const text = `الموضوع: تصعيد – الملاحظة رقم ${a.no} – ${hName(a.hotel)}

الأستاذ/ة ${a.owner} المحترم/ة،
تحية طيبة وبعد،

الملاحظة رقم ${a.no} متأخرة ${s.days} يوماً، نرجو تحديد موعد إغلاق نهائي.

تفاصيل الملاحظة:
• الفندق: ${hName(a.hotel)}
• القسم: ${a.dept}
• الملاحظة: ${a.observation}
• المصدر: ${a.source}
• موعد الإغلاق الأصلي: ${fDateY(a.due)}

نرجو إفادتنا بالموعد الجديد والإجراء المتخذ خلال 48 ساعة.

مع التحية،
${SIGN()}`;
  mailModal(`تصعيد الإجراء رقم ${a.no}`, text, () => patch('capa', a.id, { escalatedAt: today() }), 'تسجيل أنه أُرسل');
}
export function escalateComplaint(c?: any){
  const s = cState(c);
  const text = `الموضوع: تصعيد شكوى متأخرة – ${hName(c.hotel)} – غرفة ${c.room}

السادة/ ${c.dept} المحترمين،
تحية طيبة وبعد،

الشكوى المسجلة بتاريخ ${fDateY(c.datetime)} الساعة ${fTime(c.datetime)} (التصنيف: ${c.category}) تجاوزت مدة الاستجابة المحددة (${c.sla} دقيقة) بـ ${dur(s.rem)}.

وصف الشكوى: ${c.description}

نرجو التعامل الفوري مع الضيف، وإفادتنا بالإجراء المتخذ وموعد الإغلاق.

مع التحية،
${SIGN()}`;
  mailModal('تصعيد شكوى متأخرة', text, () => patch('complaints', c.id, { escalated:true, escalatedAt:new Date().toISOString() }), 'تسجيل التصعيد');
}
export async function closeDay(){
  if (overdueUnesc().length){ toast('صعّدي الشكاوى المتأخرة أولاً'); return; }
  const td = today(), nd = nextWorkday(td);
  const dc = S.dayclose.find((d?: any) => d.id === td) || { date:td, checks:{} };
  await save('dayclose', td, { ...dc, date:td, closed:true, closedAt:new Date().toISOString() });
  for (let i = 0; i < 3; i++){
    const v = (G.prioDraft?.v[i] || '').trim(), id = `${nd}_${i+1}`;
    if (v) await save('priorities', id, { date:nd, task:v, rank:i+1, writtenOn:td });
    else if (S.priorities.find((p?: any) => p.id === id)) { if (ST.DB) await ST.DB.collection('priorities').doc(id).delete(); else { S.priorities = S.priorities.filter((p?: any) => p.id !== id); persistLocal(); } }
  }
  toast('أُغلق اليوم وحُفظت أولويات الغد');
}

/* ---------- booking file: everything recorded about one booking number, newest first ---------- */
/* a guest's stay (from the in-house list) ties records that carry no booking number to the booking:
   a QR report or survey from the same hotel and room during the stay, and a WhatsApp message to the guest's mobile */
export const phoneKey = (v?: any) => String(v || '').replace(/\D/g, '').replace(/^00/, '').replace(/^0(5\d{8})$/, '966$1');
export function inStay(st?: any, hotel?: any, room?: any, day?: any){ return st.hotel === hotel && st.room && String(st.room).trim() === String(room || '').trim() && day && st.ad && day >= st.ad && day <= (st.dd || st.ad); }
export function stayFor(hotel?: any, room?: any, day?: any){ return (S.inhouse || ([] as any[])).find((st?: any) => st.resId && inStay(st, hotel, room, day)) || null; }
export function stayByPhone(n?: any, day?: any){ const k = phoneKey(n); if (k.length < 8) return null; return (S.inhouse || ([] as any[])).find((st?: any) => st.resId && phoneKey(st.n || st.phone) === k && (!day || (day >= st.ad && day <= addDayStr(st.dd || st.ad, 3)))) || null; }
export const addDayStr = (d?: any, n?: any) => ymd(addDays(new Date(d + 'T12:00:00'), n));
export function bkRecords(no?: any){
  const k = rvBkNorm(no); if (k.length < 4) return [];
  const hit = (v?: any) => rvBkNorm(v) === k, L: any[] = [];
  const myStays = (S.inhouse || ([] as any[])).filter((x?: any) => hit(x.resId)), ofStay = (hotel?: any, room?: any, day?: any) => myStays.some((st?: any) => inStay(st, hotel, room, day));
  const myPhones = new Set(myStays.map((st?: any) => phoneKey(st.n || st.phone)).filter((x?: any) => x.length >= 8));
  S.complaints.filter((c?: any) => hit(c.bookingNo) || (!c.bookingNo && ofStay(c.hotel, c.room, String(c.datetime || '').slice(0, 10)))).forEach((c?: any) => L.push({ t:String(c.datetime || '').replace('T', ' '), kind:c.source === 'qr' ? 'بلاغ النزيل (رمز QR)' : 'شكوى', cls:c.status === 'مغلقة' ? 'ok' : 'warn', hotel:c.hotel, room:c.room, guest:c.guestName, title:`${c.category || ''}: ${c.description || ''}`, sub:c.action ? 'الإجراء: ' + c.action : '', st:cState(c).label, go:'complaints' }));
  S.reviews.filter((r?: any) => hit(r.bookingNo)).forEach((r?: any) => L.push({ t:r.date || '', kind:`تقييم ${r.platform}`, cls:isNeg(r) ? 'bad' : 'ok', hotel:r.hotel, room:r.room, guest:r.guest, title:`${scoreTxt(r) !== '—' ? scoreTxt(r) : r.stars + '★'} — ${r.note || ''}`, sub:isNeg(r) ? fuTxt(r) : '', st:'', go:'reviews' }));
  (S.courtesy || ([] as any[])).filter((x?: any) => hit(x.resId) || (!x.resId && ofStay(x.hotel, x.room, x.date))).forEach((x?: any) => L.push({ t:`${x.date || ''} ${x.time || ''}`, kind:'مكالمة مجاملة', cls:x.noAnswer ? 'neu' : x.sat === 'غير راضٍ' ? 'bad' : 'ok', hotel:x.hotel, room:x.room, guest:x.guest, title:x.noAnswer ? 'لا يوجد رد' : `${x.sat || ''}${x.comments ? ' — ' + x.comments : ''}`, sub:ccReq(x) ? `طلب: ${CC_DEPT_AR[x.reqDept] || x.reqDept}${x.fuNotes ? ' · ' + x.fuNotes : ''}` : '', st:ccState(x).label, go:'calls' }));
  (S.extcomplaints || ([] as any[])).filter((x?: any) => hit(x.bookingNo)).forEach((x?: any) => L.push({ t:`${x.recvDate || ''} ${x.recvTime || ''}`, kind:`شكوى ${x.authority || 'جهة رسمية'}`, cls:xcState(x).cls, hotel:x.hotel, room:x.room, guest:x.complainant, title:`${x.no || ''} ${x.subject || ''}`, sub:x.reply ? 'الرد: ' + String(x.reply).slice(0, 140) : '', st:xcState(x).label, go:'ext' }));
  S.audits.filter((a?: any) => hit(a.bookingNo)).forEach((a?: any) => L.push({ t:a.date || '', kind:'فحص غرفة', cls:a.critFail ? 'bad' : 'ok', hotel:a.hotel, room:a.room, guest:'', title:`${a.title} — ${fPct(a.pct)}${a.pfRoom ? ' · ' + a.pfRoom : ''}`, sub:[a.byName ? `فحصها: ${a.byName}` : '', a.fail ? `${a.fail} غير مطابق` : ''].filter(Boolean).join(' · '), st:a.status, go:'rounds' }));
  (S.inhouse || ([] as any[])).filter((x?: any) => hit(x.resId)).forEach((x?: any) => L.push({ t:`${x.ad || ''} ${x.at || ''}`.trim(), kind:'الإقامة', cls:'neu', hotel:x.hotel, room:x.room, guest:x.guest, title:`وصول ${x.ad ? fDateY(x.ad) : '—'} · مغادرة ${x.dd ? fDateY(x.dd) : '—'}${x.source ? ' · ' + x.source : ''}`, sub:'', st:'', go:'calls' }));
  // the guest's WhatsApp messages: by booking number, or through the stay they were scheduled for
  const stays = new Set((S.inhouse || ([] as any[])).filter((x?: any) => hit(x.resId)).map((x?: any) => x.id));
  const mine = (j?: any) => hit(j.resId) || (j.stayId && stays.has(j.stayId)) || (j.numbers || ([] as any[])).some((n?: any) => myPhones.has(phoneKey(n.n)));
  (S.msgjobs || ([] as any[])).filter(mine).forEach((j?: any) => (j.numbers || ([] as any[])).filter((n?: any) => n.reply && n.replyText && (myPhones.has(phoneKey(n.n)) || (j.numbers || ([] as any[])).length === 1)).forEach((n?: any) => L.push({ t:String(n.replyAt || '').replace('T', ' ').slice(0, 16), kind:'ردّ النزيل على الواتساب', cls:'ok', hotel:j.hotel, room:j.room, guest:n.guest || j.guestName, title:n.replyText, sub:n.replyBy ? 'سجّله: ' + n.replyBy : '', st:'' })));
  (S.surveys || ([] as any[])).filter((v?: any) => { const day = String(v.at || '').slice(0, 10); return ofStay(v.hotel, v.room, day) || (v.guestPhone && myPhones.has(phoneKey(v.guestPhone))); }).forEach((v?: any) => L.push({ t:String(v.at || '').replace('T', ' ').slice(0, 16), kind:'استبيان النزيل (صوت النزيل)', cls:Number(v.nps) >= 9 ? 'ok' : Number(v.nps) <= 6 ? 'bad' : 'neu', hotel:v.hotel, room:v.room, guest:v.guestName, title:`التوصية ${v.nps}/10${v.overall ? ' · العام ' + v.overall + '/5' : ''}${v.comment ? ' — ' + v.comment : ''}`, sub:'', st:'' }));
  (S.msgjobs || ([] as any[])).filter(mine).forEach((j?: any) => L.push({ t:String(j.sendAt || j.createdAt || '').replace('T', ' ').slice(0, 16), kind:'رسالة واتساب', cls:msgState(j).cls || 'neu', hotel:j.hotel, room:j.room, guest:j.guestName, title:`${j.tplName || 'رسالة'} — ${msgState(j).label || ''}`, sub:(j.numbers || ([] as any[])).some((n?: any) => n.reply === 'yes') ? 'ردّ النزيل' : '', st:'' }));
  // the same record saved more than once (a file imported twice, a group booking under one number) shows once, with its count and rooms
  const G = new Map(); L.forEach((x?: any) => { const k = [x.kind, x.t, x.title, x.st].join('|'), e = G.get(k);
    if (e){ e.dup++; if (x.room && !e.rooms.includes(x.room)) e.rooms.push(x.room); } else G.set(k, { ...x, dup:1, rooms:x.room ? [x.room] : [] }); });
  return [...G.values()].map((x?: any) => ({ ...x, sub:[x.rooms.length ? 'غرفة ' + x.rooms.join('، ') : '', x.dup > 1 ? `مسجّلة ${x.dup} مرات` : '', x.sub].filter(Boolean).join(' · ') })).sort((a?: any, b?: any) => b.t.localeCompare(a.t));
}
// every booking with something recorded about it (stay, calls, messages, complaints, reviews, authority complaints, room checks), newest first
export function bkAll(){
  const M = new Map(), add = (no?: any, t?: any, kind?: any, x?: any) => { const k = rvBkNorm(no); if (k.length < 4) return; const e = M.get(k) || { no:String(no).trim(), k, t:'', from:'', to:'', n:{}, guest:'', hotel:'', room:'' };
    const d = String(t).slice(0, 10); if (String(t) > e.t) e.t = String(t); if (d && (!e.from || d < e.from)) e.from = d; if (d > e.to) e.to = d; if (x.to && x.to > e.to) e.to = x.to; e.n[kind] = (e.n[kind] || 0) + 1; e.guest = e.guest || x.guest || ''; e.hotel = e.hotel || x.hotel || ''; e.room = e.room || x.room || ''; M.set(k, e); };
  (S.inhouse || ([] as any[])).forEach((x?: any) => add(x.resId, x.ad || '', 'إقامة', { guest:x.guest, hotel:x.hotel, room:x.room, to:x.dd || '' }));
  (S.courtesy || ([] as any[])).forEach((x?: any) => add(x.resId, x.date || '', 'مكالمة', { guest:x.guest, hotel:x.hotel, room:x.room }));
  (S.msgjobs || ([] as any[])).forEach((j?: any) => { const d = String(j.sendAt || '').slice(0, 10), st = j.resId ? null : stayByPhone((j.numbers || ([] as any[]))[0]?.n, d); add(j.resId || st?.resId, d, 'رسالة', { guest:j.guestName, hotel:j.hotel, room:j.room || st?.room }); });
  S.complaints.forEach((c?: any) => { const d = String(c.datetime || '').slice(0, 10), st = c.bookingNo ? null : stayFor(c.hotel, c.room, d); add(c.bookingNo || st?.resId, d, c.source === 'qr' ? 'بلاغ QR' : 'شكوى', { guest:c.guestName, hotel:c.hotel, room:c.room }); });
  (S.surveys || ([] as any[])).forEach((v?: any) => { const d = String(v.at || '').slice(0, 10), st = stayFor(v.hotel, v.room, d) || (v.guestPhone ? stayByPhone(v.guestPhone, d) : null); if (st) add(st.resId, d, 'استبيان', { guest:v.guestName, hotel:v.hotel, room:v.room }); });
  S.reviews.forEach((r?: any) => add(r.bookingNo, r.date || '', 'تقييم', { guest:r.guest, hotel:r.hotel, room:r.room }));
  (S.extcomplaints || ([] as any[])).forEach((x?: any) => add(x.bookingNo, x.recvDate || '', 'شكوى جهة', { guest:x.complainant, hotel:x.hotel, room:x.room }));
  S.audits.forEach((a?: any) => add(a.bookingNo, a.date || '', 'فحص غرفة', { hotel:a.hotel, room:a.room }));
  return [...M.values()].sort((a?: any, b?: any) => b.t.localeCompare(a.t));
}
export function bookingFile(no?: any){ window.__hqiModal.open('bookingFile', { no }); } // [react-modal] src/modals/WalkModals.tsx
// preventive maintenance: the same maintenance problem twice in a room opens ONE preventive work order (from the quality manager's session)
export const PM_DONE = new Set();
export async function pmAutoScan(){
  if (!ST.loaded || ST.ROLE !== 'quality' || ST.DEMO || !can('maint')) return;
  const isMaint = (g?: any) => g.list.some((c?: any) => /صيانة|الهندسة/.test(c.dept || '') || /تكييف|سباك|كهرب|تسريب|صيانة|مصعد|إنارة|إضاءة|باب|قفل/.test(`${c.category} ${g.prob}`));
  for (const g of rcaRepeats().filter(isMaint)){
    const key = `${g.hotel}|${g.room}|${g.prob}`; if (PM_DONE.has(key)) continue; PM_DONE.add(key);
    if (S.workorders.some((w?: any) => w.pmKey === key && (w.status !== 'مكتمل' || String(w.doneAt || '') > String(g.last.datetime || '')))) continue;
    const cat = /تكييف/.test(g.prob) ? 'تكييف' : /سباك|تسريب|مياه/.test(g.prob) ? 'سباكة' : /كهرب|إنارة|إضاءة/.test(g.prob) ? 'كهرباء' : /باب|قفل|نجار/.test(g.prob) ? 'نجارة' : 'أخرى', now = new Date();
    const no = S.workorders.reduce((m?: any, x?: any) => Math.max(m, Number(x.no) || 0), 0) + 1;
    try { await save('workorders', newId('wo'), { no, hotel:g.hotel, location:`غرفة ${g.room}`, issue:`صيانة وقائية: تكررت مشكلة «${g.prob}» ${g.list.length} مرات خلال 30 يوماً — فحص شامل ومعالجة السبب`, category:cat, priority:'عالي', assignee:'', status:'جديد',
      source:'وقائي', pmKey:key, refId:g.last.id, before:[], after:[], createdAt:now.toISOString(), dueAt:new Date(now.getTime() + WO_PRI['عالي'] * 36e5).toISOString(), by:ST.ME.id || '', byName:'تلقائي (صيانة وقائية)' }); } catch (e){ console.warn('pm', e); }
  }
}
export function pubForm(kind?: any, title?: any, list?: any){
  // list: [{ hotel, period, html }] — one approved copy per hotel (or one for all hotels)
  if (!canPub()){ toast('الاعتماد لمدير الجودة'); return; }
  if (!list.length){ toast('لا توجد بيانات في هذه الفترة'); return; }
  window.__hqiModal.open('pub', { title, list }); // [react-modal] src/modals/PlanModals.tsx
  $('#pub_go').addEventListener('click', async (e?: any) => { const aud = [...document.querySelectorAll('.pub-aud:checked')].map((x?: any) => x.value); if (!aud.length){ $('#pub_s').innerHTML = '<b class="bad">اختاري من يظهر له التقرير</b>'; return; }
    e.currentTarget.disabled = true; $('#pub_s').textContent = 'جارٍ النشر…';
    try { for (const x of list) await save('pubreports', newId('pr'), { kind, title, period:x.period, hotel:x.hotel || '', html:pubPack(x.html), audience:aud, note:$('#pub_n').value.trim().slice(0, 400),
        approvedBy:ST.ME.id || '', approvedByName:ST.ME.name || '', approvedAt:new Date().toISOString() });
      closeModal(); toast(`اعتُمد ونُشر ${list.length > 1 ? list.length + ' تقارير' : 'التقرير'}`); }
    catch (er){ console.error(er); $('#pub_s').innerHTML = '<b class="bad">تعذّر النشر، تأكدي من تحديث قواعد قاعدة البيانات</b>'; e.currentTarget.disabled = false; } });
}
// what each report window hands to the approval
export async function pubFrom(kind?: any){
  if (kind === 'gw'){ const L = gwRanges().filter((d?: any) => d.R.length || d.C.length); return pubForm('gw', 'تقرير التقييمات ومكالمات المجاملة', L.map((d?: any) => ({ hotel:d.hotel || '', period:gwLabel(d), html:gwPapers(d) }))); }
  if (kind === 'cw'){ const d = cwRange(); return pubForm('cw', 'التقرير الأسبوعي لشكاوى النزلاء', d.C.length ? [{ hotel:d.hotel || '', period:cwLabel(d), html:cwPapers(d) }] : []); }
  if (kind === 'mr'){ const m = $('#mr_m').value; return pubForm('mr', 'التقرير الشهري للإدارة', [{ hotel:'', period:monthName(m), html:mrPapers(m) }]); }
  if (kind === 'gv'){ GV.m = $('#gr_m').value; GV.src = srcRead('gr_s'); return pubForm('gv', 'تقرير صوت النزيل', [{ hotel:'', period:monthName(GV.m), html:gvPapers(GV.m, GV.src) }]); }
  if (kind === 'rd'){ const d = $('#rd_d').value, hid = $('#rd_h').value; return pubForm('rd', 'التقرير اليومي للتقييمات', (hid ? hotels().filter((h?: any) => h.id === hid) : hotels()).map((h?: any) => ({ hotel:h.id, period:fDateY(d), html:rdPaper(rdData(h, d)) }))); }
}
export const pubMine = () => (S.pubreports || ([] as any[])).filter((x?: any) => canPub() || (x.audience || ([] as any[])).includes(ST.ROLE) || roleDefs()[ST.ROLE]?.custom).sort((a?: any, b?: any) => (b.approvedAt || '').localeCompare(a.approvedAt || ''));
export function pubView(x?: any){ const w = document.createElement('div'); w.className = 'pub-ov'; w.innerHTML = `<div class="pub-bar"><b>${esc(x.title)} · ${esc(x.hotel ? hName(x.hotel) : 'كل الفنادق')} · ${esc(x.period || '')}</b><button class="btn sm" data-pubx>${icon('x')}إغلاق</button></div><div class="pub-pages">${pubUnpack(x.html)}</div>`;
  document.body.appendChild(w); w.querySelector('[data-pubx]').addEventListener('click', () => w.remove()); }
export async function pubPdf(x?: any){ const host = document.createElement('div'); host.className = 'export-host'; host.innerHTML = pubUnpack(x.html); document.body.appendChild(host);
  try { await Promise.all([...host.querySelectorAll('img')].map((im?: any) => im.complete ? 0 : new Promise((r?: any) => { im.onload = im.onerror = r; })));
    const pages: any[] = [...host.querySelectorAll('.paper')]; await nodesToPdf(pages.length ? pages : [host.firstElementChild], `${x.title} - ${x.hotel ? hName(x.hotel) : 'كل الفنادق'} ${x.period || ''}`, !!host.querySelector('.paper.wkl')); } finally { host.remove(); } }
export function gwForm(){
  const sat = cwSat(G.NOW), f0 = ymd(addDays(sat, -7)), t0 = ymd(addDays(sat, -1)), b = bossCfg(), hs = hotels();
  window.__hqiModal.open('gw'); // [react-modal] src/modals/PlanModals.tsx
  const paint = () => { const L = gwRanges(); if (!L.length){ $('#gw_s').innerHTML = '<b class="bad">تاريخ «من» يجب أن يكون قبل «إلى» (في الفترة وفي المقارنة)</b>'; return; }
    $('#gw_s').innerHTML = `<b>${esc(cwDay(L[0].from))} – ${esc(cwDay(L[0].to))}</b>${L[0].to > today() ? ' (حتى اليوم)' : ''} مقارنة بـ <b>${esc(cwDay(L[0].pf))} – ${esc(cwDay(L[0].pt))}</b><br>` + L.map((d?: any) => `${L.length > 1 ? `<b>${esc(hName(d.hotel))}:</b> ` : ''}${d.r.n} تقييم (${d.r.neg} سلبي) · ${d.c.n} مكالمة (نسبة الرد ${d.c.ansPct ?? '—'}%) · ${d.recs.length} حلول مقترحة`).join('<br>'); };
  // n weeks ending with the current week (0) or with last week; the comparison = the same number of whole weeks just before
  const setP = (f?: any, t?: any) => { $('#gw_f').value = f; $('#gw_t').value = t; const len = dayDiff(t, f) + 1; $('#gw_cf').value = ymd(addDays(parseD(f), -len)); $('#gw_ct').value = ymd(addDays(parseD(f), -1)); paint(); };
  $('#modalRoot').querySelectorAll('[data-gwq]').forEach((btn?: any) => btn.addEventListener('click', () => { const n = Number(btn.dataset.gwq);
    if (!n) setP(ymd(sat), ymd(addDays(sat, 6))); else setP(ymd(addDays(sat, -7 * n)), ymd(addDays(sat, -1))); }));
  ['#gw_f', '#gw_t'].forEach((k?: any) => $(k).addEventListener('change', () => setP($('#gw_f').value, $('#gw_t').value)));
  ['#gw_cf', '#gw_ct', '#gw_h'].forEach((k?: any) => $(k).addEventListener('change', paint)); paint();
}
// one report per hotel: «*» gives every hotel its own file
export function gwRanges(){ const f = $('#gw_f').value, t = $('#gw_t').value, h = $('#gw_h').value, cf = $('#gw_cf').value, ct = $('#gw_ct').value;
  if (!f || !t || f > t || !cf || !ct || cf > ct) return [];
  return (h === '*' ? hotels().map((x?: any) => x.id) : [h]).map((id?: any) => gwData(f, t, id, { from:cf, to:ct })); }
export async function gwSend(btn?: any){
  const to = $('#gw_be').value.trim().toLowerCase(), st = $('#gw_s');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)){ st.innerHTML = '<b class="bad">اكتب إيميل الرئيس بشكل صحيح</b>'; return; }
  const L = gwRanges().filter((d?: any) => d.R.length || d.C.length); if (!L.length){ st.innerHTML = '<b class="bad">لا توجد تقييمات ولا مكالمات في هذه الفترة</b>'; return; }
  const old = btn.innerHTML; btn.disabled = true; let sent = 0;
  try { const boss = bossCfg(); try { await ST.DB.collection('settings').doc('lists').set({ boss:{ ...boss, email:to } }, ({ mergeFields:['boss'] } as any)); } catch {}
    for (const d of L){ const hn = hName(d.hotel), { r, c } = d; btn.textContent = `جارٍ الإرسال… ${hn}`; const f = await gwPptx(d);
      await worker('/mail/send', { to:[to], subject:`${(d as any).title} للتقييمات ومكالمات المجاملة – ${hn} – ${gwLabel(d)}`.slice(0, 200),
        text:`${boss.name ? 'سعادة ' + boss.name + ' المحترم،' : 'السلام عليكم،'}\n\nمرفق تقرير التقييمات ومكالمات المجاملة لـ${hn} لـ${(d as any).per} (${gwLabel(d)}).\n\n• التقييمات: ${r.n} (متوسط ${r.avg ?? '—'} من 5)، منها ${r.neg} سلبية وتم التواصل مع ${r.cont}\n• مكالمات المجاملة: ${c.n}، نسبة الرد ${c.ansPct ?? '—'}%، النزلاء الراضون ${c.satPct ?? '—'}%\n• طلبات النزلاء: ${c.req}، نُفّذ منها ${c.reqDone}\n\nأهم الحلول ${(d as any).nextP}:\n${d.recs.slice(0, 4).map((x?: any, i?: any) => `${i + 1}. ${x.t} (${x.dept})`).join('\n')}\n\nمع التحية،\n${ST.ME.name || ''}`,
        attachment:{ name:f.name, b64:await blobB64(f.blob), type:'application/vnd.openxmlformats-officedocument.presentationml.presentation' } }, await ST.AUTH.currentUser.getIdToken());
      sent++; }
    closeModal(); toast(sent > 1 ? `أُرسلت ${sent} تقارير (تقرير لكل فندق) إلى ${to}` : 'أُرسل التقرير إلى ' + to); }
  catch (e){ st.innerHTML = `<b class="bad">${sent ? `أُرسل ${sent} ثم توقف: ` : ''}${esc(e?.message && /[؀-ۿ]/.test(e.message) ? e.message : 'تعذّر الإرسال' + (e?.code ? ' (' + e.code + ')' : ''))}</b>`; }
  finally { btn.disabled = false; btn.innerHTML = old; }
}
export function mrForm(){
  const ms = kpiMonths(), def = ms.includes(shiftMonth(today().slice(0, 7), -1)) ? shiftMonth(today().slice(0, 7), -1) : ms[0], b = bossCfg(), auto = ((RAW.settings || ([] as any[])).find((x?: any) => x.id === 'notify') || ({} as any)).monthlyAuto;
  window.__hqiModal.open('mr'); // [react-modal] src/modals/PlanModals.tsx
}
export async function mrSaveCfg(){
  const name = $('#mr_bn').value.trim(), email = $('#mr_be').value.trim().toLowerCase(), auto = $('#mr_auto').checked, wauto = !!$('#mr_wauto')?.checked;
  try { await ST.DB.collection('settings').doc('lists').set({ boss:{ name, email } }, ({ mergeFields:['boss'] } as any)); } catch {}
  try { await ST.DB.collection('settings').doc('notify').set({ monthlyAuto:auto, weeklyAuto:wauto, monthlyTo:email, monthlyBoss:name }, { merge:true }); } catch {}
  return { name, email };
}
export async function mrSend(m?: any, to?: any, quiet?: any){
  const f = await mrPdf(m, true), d = mrData(m), boss = bossCfg();
  await worker('/mail/send', { to:[to], subject:`التقرير الشهري للجودة – ${monthName(m)}`.slice(0, 200),
    text:`${boss.name ? 'سعادة ' + boss.name + ' المحترم،' : 'السلام عليكم،'}\n\nمرفق التقرير الشهري للجودة لشهر ${monthName(m)}.\n\nأبرز الأرقام:\n${d.tiles.filter((x?: any) => x.v != null).slice(0, 6).map((x?: any) => `• ${x.t}: ${x.v}${x.unit === '%' ? '%' : x.unit ? ' ' + x.unit.trim() : ''}`).join('\n')}\n\nأبرز التوصيات:\n${d.recs.slice(0, 3).map((r?: any) => '• ' + r).join('\n')}\n\nمع التحية،\n${ST.ME.name || ''}${signTitle() ? '\n' + signTitle() : ''}`,
    attachment:{ name:f.name, b64:await blobB64(f.blob) } }, await ST.AUTH.currentUser.getIdToken());
  try { await ST.DB.collection('settings').doc('notify').set({ monthlySent:{ [m]:new Date().toISOString() } }, { merge:true }); } catch {}
  if (!quiet) toast('أُرسل التقرير الشهري إلى ' + to);
}
// the detailed weekly report (complaints, reviews, corrective actions, and the operations, training and compliance page) for the chairman, all hotels
export async function wkSend(ws?: any, to?: any, quiet?: any){
  const keep = REP.hs; REP.hs = [];
  let html, d; try { d = withRepHotels(() => weeklyData(ws)); html = withRepHotels(() => weeklyHtml(d)); } finally { REP.hs = keep; }
  const host = document.createElement('div'); host.className = 'export-host'; host.innerHTML = html; document.body.appendChild(host);
  let blob; try { await Promise.all([...host.querySelectorAll('img')].map((im?: any) => im.complete ? 0 : new Promise((r?: any) => { im.onload = im.onerror = r; }))); blob = await nodesToPdf([...host.querySelectorAll('.paper')], '', true, true); } finally { host.remove(); }
  const boss = bossCfg(), o = opsData(d.a, d.b).cur, name = `التقرير الأسبوعي للجودة ${d.a} إلى ${d.b}`;
  await worker('/mail/send', { to:[to], subject:`التقرير الأسبوعي للجودة – ${fDateY(d.a)} إلى ${fDateY(d.b)}`.slice(0, 200),
    text:`${boss.name ? 'سعادة ' + boss.name + ' المحترم،' : 'السلام عليكم،'}\n\nمرفق التقرير الأسبوعي للجودة للأسبوع من ${fDateY(d.a)} إلى ${fDateY(d.b)}.\n\nأبرز الأرقام:\n• الشكاوى: ${d.C.length}\n• التقييمات: ${d.rev.n} (متوسط النجوم ${d.rev.avg ?? '—'} من 5)\n• الإجراءات التصحيحية المتأخرة حالياً: ${d.capaLate.length}\n• متوسط نتائج الجولات: ${o.auPct ?? '—'}%\n• رضا مكالمات المجاملة: ${o.ccSat ?? '—'}%\n• الشكاوى الخارجية المتأخرة: ${o.xcLate}\n• جلسات التدريب: ${o.tr}\n\nمع التحية،\n${SIGN()}`,
    attachment:{ name:name + '.pdf', b64:await blobB64(blob) } }, await ST.AUTH.currentUser.getIdToken());
  try { await ST.DB.collection('settings').doc('notify').set({ weeklySent:{ [ws]:new Date().toISOString() } }, { merge:true }); } catch {}
  if (!quiet) toast('أُرسل التقرير الأسبوعي إلى ' + to);
}
export async function wkAuto(){
  if (G.WK_AUTO_TRIED || !ST.loaded || !G.OTPCFG.mail || !can('reports') || !can('checklists') || ST.ROLE === 'admin') return;
  const n = (RAW.settings || ([] as any[])).find((x?: any) => x.id === 'notify') || ({} as any), ws = ymd(addDays(weekSun(G.NOW), -7));
  if (!n.weeklyAuto || !n.monthlyTo || (n.weeklySent || ({} as any))[ws]) return;
  if (n.weeklySending === ws && n.weeklySendingAt && Date.now() - Date.parse(n.weeklySendingAt) < 30 * 60e3) return;
  G.WK_AUTO_TRIED = true;
  try { await ST.DB.collection('settings').doc('notify').set({ weeklySending:ws, weeklySendingAt:new Date().toISOString() }, { merge:true }); await wkSend(ws, n.monthlyTo, true); toast('أُرسل التقرير الأسبوعي للرئيس تلقائياً'); }
  catch (e){ console.warn('weekly report', e); }
}
export async function mrAuto(){
  if (G.MR_AUTO_TRIED || !ST.loaded || !G.OTPCFG.mail || !can('reports') || !can('checklists') || ST.ROLE === 'admin') return;
  const n = (RAW.settings || ([] as any[])).find((x?: any) => x.id === 'notify') || ({} as any), prev = shiftMonth(today().slice(0, 7), -1);
  const sent = n.monthlySent && typeof n.monthlySent === 'object' ? n.monthlySent : {};
  if (!n.monthlyAuto || !n.monthlyTo || sent[prev]) return;
  if (n.monthlySending === prev && n.monthlySendingAt && Date.now() - Date.parse(n.monthlySendingAt) < 30 * 60e3) return;
  G.MR_AUTO_TRIED = true;
  try { await ST.DB.collection('settings').doc('notify').set({ monthlySending:prev, monthlySendingAt:new Date().toISOString() }, { merge:true });
    const keepHs = REP.hs; REP.hs = [];   // the automatic report covers all hotels, whatever is picked on screen
    try { await mrSend(prev, n.monthlyTo, true); } finally { REP.hs = keepHs; } toast(`أُرسل تقرير ${monthName(prev)} الشهري للرئيس تلقائياً`); } catch (e){ console.warn('monthly report', e); }
}
export async function walkVidLinks(w?: any, items?: any, dept?: any, link?: any){
  const out: Record<string, any> = {}, withV = items.filter((c?: any) => c.videos?.length && (!dept || c.dept === dept)); if (!withV.length) return out;
  const per: Record<string, any> = {}; for (const c of withV){ let base = dept ? link : null;
    if (!base && G.OTPCFG.url){ try { base = per[c.dept] = per[c.dept] || await walkLinkFor(c.dept); } catch {} }
    out[c.id] = base ? `${base}&v=${encodeURIComponent(c.id)}` : `${location.origin}${location.pathname}#walks`; }
  return out;
}
export async function walkPdf(dept?: any, asBlob?: any, link?: any){
  const w = walkOf(W.id); if (!w) return null;
  const host = document.createElement('div'); host.className = 'export-host'; host.innerHTML = await walkPapers(w, walkItems(w.id), dept, await walkVidLinks(w, walkItems(w.id), dept, link)); document.body.appendChild(host);
  try { await Promise.all([...host.querySelectorAll('img')].map((im?: any) => im.complete ? 0 : new Promise((r?: any) => { im.onload = im.onerror = r; })));
    const name = `تقرير جولة ${hName(w.hotel)}${dept ? ' - ' + dept : ''} ${w.date}`;
    return asBlob ? { name:name + '.pdf', blob:await nodesToPdf([...host.querySelectorAll('.paper')], '', true, true) } : await nodesToPdf([...host.querySelectorAll('.paper')], name, true);
  } finally { host.remove(); }
}
