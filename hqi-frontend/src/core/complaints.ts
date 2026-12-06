/* eslint-disable @typescript-eslint/no-explicit-any */
/*
 * Importing complaints from the reception's sheet, and complaints received from authorities.
 *
 * Moved from the legacy app.legacy.js (tools/carve.cjs) and still loosely typed (tsconfig.core.json): parameters
 * are `any`, and `as any` marks the places that need a real type.
 */

import { RAW, S } from '../data/collections';
import { state as ST } from '../data/session';
import { ciDup, ciPaint } from './aiFiles';
import { dayDiff, fDateY, newId } from './base';
import { hName, hotels } from './domain';
import { $, esc, icon, pad, today, ymd } from './format';
import { REQ_TYPES, closeModal, opt, shiftOf, toast, worker } from './messaging';
import { fullRender } from './nav';
import { LIBS, loadLib } from './reports';
import { save } from './session';
import { G } from './state';
import { DEPTS } from './training';

/* ---------- import complaints from the reception's daily sheet (Excel / CSV, or PDF / photo read by AI) ---------- */
export const CI: Record<string, any> = { rows:[], hotel:'', file:'' };
// column headers as the hotels write them → complaint fields
export const CI_COLS: any[] = [ // most specific titles first, so «هل تمت معالجة المشكلة؟» is never taken as the description
  ['solved', /هل\s*تمت\s*معالجة|تمت\s*المعالجة|معالجة\s*المشكلة|^الحالة$|status/i],
  ['contacted', /تم\s*التواصل|التواصل\s*مع|follow\s*up|contacted/i], ['sat', /هل\s*الضيف\s*راض|رضا\s*الضيف|راضي|satisf/i], ['score', /درجة\s*الرضا|^الدرجة$|score|rating/i],
  ['handoverTo', /سُ?لِّ?مت|سلمت|للشفت\s*التالي|handover/i], ['recvDept', /القسم\s*الذي\s*استلم|القسم\s*المستلم|received\s*dept/i],
  ['closedOn', /تاريخ\s*المعالجة|تاريخ\s*الإغلاق|تاريخ\s*الاغلاق|تاريخ\s*الحل|(resolved|closed|close|completion|completed)\s*(date|on|time)?/i],
  ['ticketNo', /رقم\s*البلاغ|رقم\s*الطلب|ticket|req(uest)?\.?\s*(no|#|number|id)|^(no|#|id)\.?$/i],
  ['date', /^التاريخ$|تاريخ\s*البلاغ|تاريخ\s*الطلب|تاريخ\s*الشكوى|^date$|(req(uest)?|created|open(ed)?|report(ed)?|log(ged)?)\.?\s*date|^date\s*(\/|&|and)?\s*time$/i],
  ['shift', /الشفت|الوردية|shift/i], ['tower', /البرج|المبنى|tower|building|wing/i],
  ['time', /وقت\s*البلاغ|وقت\s*الطلب|^الوقت$|(req(uest)?|created|report(ed)?)\.?\s*time|^time$/i],
  ['guestName', /اسم\s*النزيل|اسم\s*الضيف|^النزيل$|^الضيف$|guest(\s*name)?/i], ['room', /رقم\s*الغرفة|^الغرفة$|room/i], ['bookingSource', /مصدر\s*الحجز|^المصدر$|source|channel|company/i],
  ['type', /نوع\s*المشكلة|نوع\s*الطلب|نوع\s*الشكوى|التصنيف|الفئة|type|category/i],
  ['description', /وصف|تفاصيل|^المشكلة$|^الشكوى$|^الطلب$|description|details|issue|complaint|^request$|comment/i],
  ['dept', /القسم\s*المسؤول|القسم\s*المختص|^القسم$|department|dept|assigned\s*(to|dept)/i],
  ['receivedBy', /اسم\s*الموظف|الموظف\s*المستلم|المستلم|received\s*by|taken\s*by|reported\s*by|agent|employee|staff|user/i], ['action', /الإجراء|الاجراء|action|resolution|solution/i],
  ['notes', /ملاحظات|notes|remarks/i]
];
export const CI_LBL: Record<string, any> = { ticketNo:'رقم البلاغ', date:'التاريخ', time:'الوقت', shift:'الشفت', tower:'البرج', guestName:'اسم النزيل', room:'رقم الغرفة', bookingSource:'مصدر الحجز', type:'نوع المشكلة', description:'وصف المشكلة',
  recvDept:'القسم المستلم', dept:'القسم المسؤول', receivedBy:'الموظف المستلم', action:'الإجراء المتخذ', solved:'هل تمت المعالجة / الحالة', closedOn:'تاريخ الإغلاق', handoverTo:'سُلّمت للشفت التالي', contacted:'تم التواصل مع النزيل', sat:'رضا الضيف', score:'درجة الرضا', notes:'ملاحظات' };
export const CI_REQ: any[] = [['date','التاريخ'],['room','الغرفة'],['type','نوع الطلب'],['dept','القسم'],['description','الوصف']];
export const yes = (v?: any) => /^(نعم|yes|y|true|1|✓|تم|مغلق|closed|resolved|completed|done)/i.test(String(v || '').trim());
// a date far from the file's own date (or in the future) is tried with day and month swapped (2026-07-11 → 7 November), then the file's date
export const ciFileDate = () => { const n = String(CI?.file || ''); let m = n.match(/(\d{1,2})[.\-_](\d{1,2})[.\-_](\d{4})/); if (m) return `${m[3]}-${pad(+m[2])}-${pad(+m[1])}`;
  m = n.match(/(?<!\d)(\d{1,2})-(\d{1,2})(?!\d)/); if (m){ const y = today().slice(0, 4); for (const [mo, dy] of [[+m[1], +m[2]], [+m[2], +m[1]]]) if (mo >= 1 && mo <= 12 && dy >= 1 && dy <= 31) return `${y}-${pad(mo)}-${pad(dy)}`; } return ''; };
export function ciFixDate(d?: any){
  const fd = ciFileDate(), far = (x?: any) => !x || x > today() || (!!fd && Math.abs(dayDiff(x, fd)) > 20);   // without a date in the file name only a future date is suspect
  if (!far(d)) return d;
  if (d){ const [y, mo, dy] = d.split('-').map(Number), sw = dy <= 12 ? `${y}-${pad(dy)}-${pad(mo)}` : ''; if (sw && !far(sw)) return sw; }
  return ciFileDate() || d;
}
export function ciDate(v?: any){
  if (v instanceof Date && !isNaN((v as any))) return ymd(v);
  if (typeof v === 'number' && v > 20000 && v < 80000) return ymd(new Date(Math.round((v - 25569) * 864e5) + new Date().getTimezoneOffset() * 6e4));
  const s = String(v || '').trim().replace(/[٠-٩]/g, ((d?: any) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d) as any)); let m;
  if ((m = s.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/))) return `${m[1]}-${pad(+m[2])}-${pad(+m[3])}`;
  if ((m = s.match(/(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/))) return `${m[3]}-${pad(+m[2])}-${pad(+m[1])}`;
  return '';
}
export function ciTime(v?: any){
  if (typeof v === 'number' && v >= 0 && v < 1){ const mins = Math.round(v * 1440); return `${pad(Math.floor(mins / 60) % 24)}:${pad(mins % 60)}`; }
  if (v instanceof Date && !isNaN((v as any))) return `${pad(v.getHours())}:${pad(v.getMinutes())}`;
  const s = String(v || '').trim().replace(/[٠-٩]/g, ((d?: any) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d) as any)), m = s.match(/(\d{1,2})[:.](\d{1,2})(?:[:.]\d{1,2})?[\s:.]*(am|pm|ص|م)?/i); if (!m) return '';
  let h = +m[1]; const ap = (m[3] || '').toLowerCase(); if ((ap === 'pm' || ap === 'م') && h < 12) h += 12; if ((ap === 'am' || ap === 'ص') && h === 12) h = 0;
  return h > 23 ? '' : `${pad(h)}:${pad(+m[2] % 60)}`;
}
export function ciType(v?: any){ // the sheet's own wording → one of the site's request types (left empty when unsure, to be chosen in the preview)
  const s = String(v || '').trim(); if (!s) return '';
  const hit = REQ_TYPES.find((r?: any) => r[0] === s) || REQ_TYPES.find((r?: any) => s.includes(r[0]) || r[0].includes(s));
  if (hit) return hit[0];
  const map: any[] = [[/تكييف|مكيف|حرار|برود|\bac\b|a\/c|air\s*con|cooling|heating|hvac/i, 'تكييف'], [/نظاف|رائح|اتساخ|متسخ|غبار|housekeeping|clean|dirty|towel|linen|smell|odou?r/i, 'نظافة'],
    [/صيان|تسريب|كهرب|سباك|عطل|مكسور|maintenance|engineering|leak|plumb|electric|broken|repair/i, 'صيانة'], [/انترنت|إنترنت|واي|wifi|wi-fi|شبكة|internet|\bit\b|network/i, 'إنترنت'],
    [/إفطار|افطار|breakfast/i, 'إفطار'], [/طعام|مطعم|أكل|food|f\s*&\s*b|restaurant|room\s*service/i, 'طعام وشراب'], [/دخول|استقبال|تسجيل|front\s*(office|desk)|check.?in|reception/i, 'تسجيل دخول'], [/ضوضاء|إزعاج|ازعاج|صوت|noise|noisy|loud/i, 'ضوضاء']];
  const g = map.find(([re]: any) => re.test(s)); return g && REQ_TYPES.some((r?: any) => r[0] === g[1]) ? g[1] : '';
}
export function ciNorm(o?: any){ // raw values (by field key) → complaint draft
  const type = ciType(o.type) || ciType(o.description), rt = REQ_TYPES.find((r?: any) => r[0] === type), dRaw = String(o.dept || '').trim(), dEn = [[/housekeeping|hk/i, /تدبير|إشراف|اشراف/], [/engineering|maintenance|eng/i, /هندسة|صيانة/], [/front|reception|fo\b/i, /أمامي|استقبال/], [/f\s*&\s*b|food|restaurant/i, /أغذية|مطعم/], [/kitchen/i, /مطبخ/], [/security|safety/i, /أمن|سلامة/], [/\bit\b|information/i, /تقنية|معلومات/]].find(([re]: any) => re.test(dRaw)), dHit = dRaw && (DEPTS.find((d?: any) => d === dRaw) || DEPTS.find((d?: any) => d.includes(dRaw) || dRaw.includes(d)) || (dEn && DEPTS.find((d?: any) => dEn[1].test(d))));
  // satisfaction as written (diacritics and odd spacing removed); when the column is empty or unclear the 1–5 score decides
  const sv = String(o.sat || '').replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/\s+/g, ' ').trim(), scN = Math.round(Number(String(o.score || '').replace(/[^\d.]/g, '')));
  const sat = /غير\s*راض|not\s*satisf|unsatisf|^لا$|^no$/i.test(sv) ? 'غير راضٍ' : /محايد|neutral/i.test(sv) ? 'محايد' : /راض|satisf|^نعم$|^yes$/i.test(sv) ? 'راضٍ'
    : scN >= 4 && scN <= 5 ? 'راضٍ' : scN === 3 ? 'محايد' : scN >= 1 && scN <= 2 ? 'غير راضٍ' : 'غير مسجل';
  const shOf = (v?: any) => { const t = String(v || '').replace(/ى/g, 'ي'); return /صباح/.test(t) ? 'صباحي' : /مسا/.test(t) ? 'مسائي' : /ليل/.test(t) ? 'ليلي' : ''; };
  let shift = shOf(o.shift), time = ciTime(o.time) || '00:00';
  // no shift written: from the file name (ليلي/صباحي/مسائي), otherwise from the hour when the hour was written
  if (!shift) shift = shOf(CI?.file) || (time !== '00:00' ? shiftOf(time) : '');
  if (shift === 'ليلي' && /^12:/.test(time) && !/pm|م/i.test(String(o.time || ''))) time = '00' + time.slice(2);
  const sc = Math.round(Number(String(o.score || '').replace(/[^\d.]/g, '')));
  return { ticketNo:String(o.ticketNo || '').trim().slice(0, 30), date:ciFixDate(ciDate(o.date)), time, shift,
    tower:String(o.tower || '').trim().slice(0, 20), guestName:String(o.guestName || '').trim().slice(0, 60), room:String(o.room || '').trim().slice(0, 10), bookingSource:String(o.bookingSource || '').trim().slice(0, 40),
    typeRaw:String(o.type || '').trim(), type, dept: dHit || (rt ? rt[1] : ''), sla: rt ? rt[2] : 60, description:String(o.description || '').trim().slice(0, 1000), receivedBy:String(o.receivedBy || '').trim().slice(0, 60),
    action:String(o.action || '').trim().slice(0, 1000), closed: yes(o.solved), closedOn:ciDate(o.closedOn), handoverTo:String(o.handoverTo || '').trim().slice(0, 60), contacted: yes(o.contacted),
    sat, score: sc >= 1 && sc <= 5 ? sc : '', notes:String(o.notes || '').trim().slice(0, 500) };
}
export function ciGuess(row?: any){ const m: Record<string, any> = {}; (row || ([] as any[])).forEach((h?: any, j?: any) => { const t = String(h || '').replace(/\s+/g, ' ').trim(); if (!t || t.length > 60) return;
    const k = CI_COLS.find(([key, re]: any) => !Object.values(m).includes(key) && re.test(t)); if (k) m[j] = k[0]; }); return m; }
export function ciFixMap(aoa?: any, hr?: any, map?: any){
  const body = aoa.slice(hr + 1, hr + 40), vals = (j?: any) => body.map((r?: any) => String((r || ([] as any[]))[j] ?? '').trim()).filter(Boolean);
  const yn = (j?: any) => { const v = vals(j); return v.length && v.filter((x?: any) => /^(نعم|لا|yes|no|y|n|✓|✗|-)$/i.test(x)).length >= v.length * 0.6; };
  const avg = (j?: any) => { const v = vals(j); return v.length ? v.reduce((a?: any, x?: any) => a + x.length, 0) / v.length : 0; };
  const dj = Object.keys(map).find((j?: any) => map[j] === 'description');
  if (dj != null && (yn(+dj) || avg(+dj) < 5)){
    const cand = (aoa[hr] || ([] as any[])).map((_?: any, j?: any) => j).filter((j?: any) => String(j) !== dj && !['action','notes','guestName','receivedBy','handoverTo'].includes(map[j])).sort((x?: any, y?: any) => avg(y) - avg(x))[0];
    if (cand != null && avg(cand) > avg(+dj) + 6){ const old = map[cand]; delete map[dj]; if (old) map[dj] = old === 'description' ? undefined : (yn(+dj) ? 'solved' : old); map[cand] = 'description'; }
  }
  return map;
}
export function ciRows(aoa?: any, hr?: any, map?: any){
  map = ciFixMap(aoa, hr, { ...map });
  return aoa.slice(hr + 1).map((r?: any) => { const o: Record<string, any> = {}; Object.entries(map).forEach(([j, k]: any) => { if (k) o[k] = r[j]; }); return o; })
    .filter((o?: any) => String(o.description || '').trim() || String(o.room || '').trim()).map(ciNorm);
}
export function ciPickSheet(wb?: any){ // the sheet and row that look most like a header row: most recognised titles (3 or more), else the first row with 3 filled cells
  let best: Record<string, any> = { score:-1 }, first = null;
  wb.SheetNames.forEach((sn?: any) => { const aoa = window.XLSX.utils.sheet_to_json(wb.Sheets[sn], { header:1, raw:true, defval:'' });
    for (let i = 0; i < Math.min(aoa.length, 30); i++){ const row = aoa[i] || ([] as any[]), m = ciGuess(row), keys = Object.values(m), txt = row.filter((x?: any) => typeof x === 'string' && x.trim()).length;
      if (!first && row.filter((x?: any) => String(x).trim()).length >= 3) first = { score:0, sn, aoa, hr:i, map:m };
      if (keys.length < 3) continue;
      const sc = keys.length * 10 + (keys.includes('description') ? 15 : 0) + (keys.includes('room') ? 10 : 0) + Math.min(txt, 8);
      if (sc > best.score) best = { score:sc, sn, aoa, hr:i, map:m }; } });
  return best.score >= 0 ? best : (first || best);
}
export function ciMapForm(){ // let the user say which column is which
  const b = CI.sheet, head = b.aoa[b.hr] || ([] as any[]), sample = b.aoa.slice(b.hr + 1).find((r?: any) => (r || ([] as any[])).some((x?: any) => String(x).trim())) || ([] as any[]);
  const keys = Object.keys(CI_LBL), hdrOpts = b.aoa.slice(0, 30).map((r?: any, i?: any) => [String(i), `الصف ${i + 1}: ${(r || ([] as any[])).filter((x?: any) => String(x).trim()).slice(0, 4).join(' | ').slice(0, 70)}`]).filter(([, t]: any) => !/:\s*$/.test(t));
  $('#ci_s').innerHTML = `اختر لكل عمود في ملفك ما يقابله في الموقع. <b>رقم الغرفة</b> و<b>وصف المشكلة</b> أهمها.`;
  $('#ci_r').innerHTML = `<label class="fld" style="max-width:520px">صف العناوين<select id="ci_hr">${opt(hdrOpts, String(b.hr))}</select></label>
    <div class="tbl-wrap ci-wrap"><table class="ci-t"><thead><tr><th>العمود في ملفك</th><th>مثال من الملف</th><th>يقابله في الموقع</th></tr></thead><tbody>
    ${head.map((h?: any, j?: any) => String(h).trim() || String(sample[j] ?? '').trim() ? `<tr><td><b>${esc(String(h).trim() || 'عمود ' + (j + 1))}</b></td><td class="note">${esc(String(sample[j] ?? '').slice(0, 50))}</td>
      <td><select data-cm="${j}"><option value="">— تجاهل —</option>${opt(keys.map((k?: any) => [k, CI_LBL[k]]), b.map[j] || '')}</select></td></tr>` : '').join('')}</tbody></table></div>
    <div class="mfoot"><button class="btn pri" data-act="ci-map-go">${icon('check')}متابعة</button><button class="btn" data-act="x">إلغاء</button></div>`;
  $('#ci_hr').addEventListener('change', (e?: any) => { b.hr = +e.target.value; b.map = ciGuess(b.aoa[b.hr]); ciMapForm(); });
}
export function ciMapGo(){
  const b = CI.sheet, map: Record<string, any> = {}; document.querySelectorAll('[data-cm]').forEach((sel?: any) => { if (sel.value) map[sel.dataset.cm] = sel.value; });
  const used = Object.values(map); if (!used.includes('description') && !used.includes('room')){ $('#ci_s').innerHTML = '<b class="bad">حدّد على الأقل عمود «وصف المشكلة» أو «رقم الغرفة»</b>'; return; }
  b.map = map; CI.rows = ciRows(b.aoa, b.hr, map); ciReady();
}
export function ciReady(){
  CI.rows.forEach((r?: any) => { r.on = !ciDup(r); r.dup = !r.on; });
  if (!CI.rows.length){ $('#ci_s').textContent = 'لم أجد شكاوى تحت صف العناوين. تأكد من اختيار الصف الصحيح.'; if (CI.sheet) ciMapForm(); return; }
  ciPaint();
}

/* ---------- «الشكاوى الخارجية»: complaints received from authorities (Ministry of Tourism, municipality, labour office…) with a reply deadline ----------
   extcomplaints/{id}: { no, hotel, recvDate, recvTime, authority, authorityOther, complainant, nationality, bookingNo, bookingSource, room,
                         subject, summary, hours, owner, reply, replyAt, status, notes, createdAt, by, byName } */
export const XC_AUTH: any[] = ['وزارة السياحة', 'البلدية (الأمانة)', 'مكتب العمل', 'الدفاع المدني', 'هيئة الغذاء والدواء', 'وزارة التجارة', 'أخرى'];
export const XC_SRC: any[] = ['Booking.com', 'Agoda', 'Expedia', 'حجز مباشر', 'شركة أو مجموعة', 'أخرى'];
export const XC_ST: any[] = ['قيد المعالجة', 'تم الرد', 'مغلقة من الجهة'];
export const XV: Record<string, any> = { hotel:'', auth:'', st:'open', src:'', from:'', to:'' };
export const xcAuth = (x?: any) => x.authority === 'أخرى' && x.authorityOther ? x.authorityOther : (x.authority || '');
export function xcDeadline(x?: any){ if (!x.recvDate || !(Number(x.hours) > 0)) return null; const d = new Date(`${x.recvDate}T${x.recvTime || '00:00'}`); return isNaN((d as any)) ? null : new Date(d.getTime() + Number(x.hours) * 36e5); }
export function xcOnTime(x?: any){ const dl = xcDeadline(x); if (!dl || !x.replyAt) return null; return new Date(x.replyAt) <= dl; }
export function xcState(x?: any){
  const dl = xcDeadline(x), ot = xcOnTime(x);
  if (x.status === 'مغلقة من الجهة') return { k:'closed', cls:'ok', label:'مغلقة من الجهة' };
  if (x.review === 'dismissed') return { k:'dismissed', cls:'neu', label:'ليست شكوى' };
  if (x.review === 'pending' && !x.replyAt) return { k:'review', cls:'warn', label:'بانتظار المراجعة' };
  if (x.status === 'تم الرد' || x.replyAt) return { k:'replied', cls: ot === false ? 'warn' : 'ok', label: ot === false ? 'تم الرد بعد المهلة' : 'تم الرد' };
  if (dl && dl < G.NOW) return { k:'late', cls:'bad', label:'متأخرة عن المهلة', rem: (dl as any) - G.NOW };
  return { k:'open', cls: dl && (dl as any) - G.NOW < 6 * 36e5 ? 'warn' : 'neu', label:'قيد المعالجة', rem: dl ? (dl as any) - G.NOW : null };
}
export const fDT = (d?: any) => d ? `${fDateY(ymd(d))} · ${pad(d.getHours())}:${pad(d.getMinutes())}` : '—';
export const xcCfg = () => (RAW.settings || ([] as any[])).find((x?: any) => x.id === 'ministry') || null;
export const xcIsMgr = () => ST.ROLE === 'admin' || ST.ROLE === 'quality';
export const xcLogE = (act?: any) => ({ at:new Date().toISOString(), by:ST.ME.name || ST.ME.email || '', act:String(act).slice(0, 300) });
export const XC_OPEN: any[] = ['open', 'late', 'review'];
export function xcRows(){
  return (S.extcomplaints || ([] as any[])).map((x?: any) => ({ x, s:xcState(x) })).filter(({ x, s }: any) => (!XV.hotel || x.hotel === XV.hotel) && (!XV.auth || x.authority === XV.auth)
    && (!XV.src || (XV.src === 'email' ? x.source === 'email' : x.source !== 'email')) && (!XV.from || (x.recvDate || '') >= XV.from) && (!XV.to || (x.recvDate || '') <= XV.to)
    && (!XV.st || (XV.st === 'open' ? XC_OPEN.includes(s.k) : s.k === XV.st)));
}
export function xcFwdForm(x?: any){
  const pick = x.hotel || x.aiHotel || '', em = (id?: any) => (RAW.hotels.find((h?: any) => h.id === id) || ({} as any)).email || '';
  window.__hqiModal.open('xcFwd', { x, pick, to:em(pick) }); // [react-modal] src/modals/ComplaintModals.tsx
  $('#xf_h').addEventListener('change', () => { $('#xf_to').value = em($('#xf_h').value); });
  $('#xfF').addEventListener('submit', async (e?: any) => { e.preventDefault();
    const hotel = $('#xf_h').value, to = $('#xf_to').value.split(/[,;،\s]+/).map((t?: any) => t.trim()).filter(Boolean), btn = $('#xfF button[type=submit]');
    if (!hotel){ $('#xf_e').innerHTML = '<b class="bad">اختاري الفندق</b>'; return; }
    if (!to.length || to.some((t?: any) => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(t))){ $('#xf_e').innerHTML = '<b class="bad">اكتبي إيميل الفندق</b>'; return; }
    btn.disabled = true; $('#xf_e').textContent = 'جارٍ التحويل…';
    try { await worker('/xc/forward', { id:x.id, hotel, to, note:$('#xf_n').value.trim() }, await ST.AUTH.currentUser.getIdToken()); closeModal(); toast('حُوّلت الشكوى للفندق'); }
    catch (er){ btn.disabled = false; $('#xf_e').innerHTML = `<b class="bad">${esc(er?.message || 'تعذّر التحويل')}</b>`; } });
}
export function xcCfgForm(){
  const c = xcCfg() || ({} as any);
  window.__hqiModal.open('xcCfg', { c }); // [react-modal] src/modals/ComplaintModals.tsx
  $('#xsF').addEventListener('submit', async (e?: any) => { e.preventDefault();
    const L = (v?: any) => v.split(/[,;،\s]+/).map((t?: any) => t.trim().toLowerCase()).filter(Boolean), n = L($('#xs_n').value), cc = L($('#xs_cc').value);
    if ([...n, ...cc].some((t?: any) => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(t))){ $('#xs_e').innerHTML = '<b class="bad">تحقّقي من الإيميلات</b>'; return; }
    const d: Record<string, any> = { auto:$('#xs_a').checked, minConf:Number($('#xs_c').value), hours: Number($('#xs_h').value) > 0 ? Math.round(Number($('#xs_h').value)) : '', notifyTo:n.slice(0, 10), cc:cc.slice(0, 5), alertsOff:!$('#xs_al').checked, updatedAt:new Date().toISOString(), updatedBy:ST.ME.name || '' };
    try { await ST.DB.collection('settings').doc('ministry').set(d, { merge:true }); if (ST.DEMO){ RAW.settings = S.settings = [...(RAW.settings || ([] as any[])).filter((x?: any) => x.id !== 'ministry'), { id:'ministry', ...(xcCfg() || ({} as any)), ...d }]; }
      ST.DB.collection('logs').doc(newId('lg')).set({ col:'settings', docId:'ministry', action:'update', summary:`استقبال شكاوى الوزارة: ${d.auto ? 'تلقائي' : 'يدوي'}`, hotel:'', by:ST.ME.id, byName:ST.ME.name || ST.ME.email || '', at:new Date().toISOString() }).catch(() => {});
      closeModal(); toast('حُفظت الإعدادات'); fullRender(); }
    catch (er){ $('#xs_e').innerHTML = `<b class="bad">تعذّر الحفظ${er?.code === 'permission-denied' ? ': حدّثي قواعد الحماية في Firebase أولاً' : ''}</b>`; } });
}
export async function xcXlsx(){
  await loadLib(LIBS.xlsx); const X = window.XLSX, wb = X.utils.book_new(); wb.Workbook = { Views:[{ RTL:true }] };
  const rows = xcRows().sort((a?: any, b?: any) => (a.x.recvDate || '').localeCompare(b.x.recvDate || ''));
  const head: any[] = ['رقم الشكوى', 'الجهة', 'الفندق', 'تاريخ الاستلام', 'وقت الاستلام', 'المصدر', 'الشاكي', 'رقم الحجز', 'الغرفة', 'الموضوع', 'الملخص', 'مدة الرد (ساعة)', 'آخر موعد', 'حُوّلت للفندق', 'إلى', 'ردّ الفندق', 'تاريخ الرد للجهة', 'خلال المهلة', 'الحالة', 'الرد المرسل', 'المسؤول'];
  const aoa: any[] = [['سجل الشكاوى الخارجية'], [`${rows.length} شكوى · ${XV.from || '…'} إلى ${XV.to || today()}`], [], head, ...rows.map(({ x, s }: any) => { const dl = xcDeadline(x), ot = xcOnTime(x);
    return [x.no || '', xcAuth(x), x.hotel ? hName(x.hotel) : 'غير محدد', x.recvDate || '', x.recvTime || '', x.source === 'email' ? 'البريد' : 'يدوي', x.complainant || '', x.bookingNo || '', x.room || '', x.subject || '', x.summary || '', x.hours || '',
      dl ? fDT(dl) : '', x.fwdAt ? fDT(new Date(x.fwdAt)) : '', (x.fwdTo || ([] as any[])).join(', '), (x.hotelReplies || ([] as any[])).map((r?: any) => r.text).join(' | ').slice(0, 2000), x.replyAt ? fDT(new Date(x.replyAt)) : '', ot == null ? '' : ot ? 'نعم' : 'لا', s.label, x.reply || '', x.owner || '']; })];
  const ws = X.utils.aoa_to_sheet(aoa); ws['!cols'] = [14, 14, 18, 12, 8, 8, 16, 14, 8, 30, 50, 8, 16, 16, 24, 40, 16, 8, 16, 40, 16].map((wch?: any) => ({ wch })); ws['!views'] = [{ RTL:true }];
  ws['!merges'] = [{ s:{ r:0, c:0 }, e:{ r:0, c:head.length - 1 } }, { s:{ r:1, c:0 }, e:{ r:1, c:head.length - 1 } }];
  X.utils.book_append_sheet(wb, ws, 'الشكاوى الخارجية'); X.writeFile(wb, `الشكاوى الخارجية ${today()}.xlsx`);
}
export function xcNextNo(){ const n = Math.max(0, ...(RAW.extcomplaints || ([] as any[])).map((x?: any) => parseInt(String(x.no || '').replace(/\D/g, ''), 10) || 0)) + 1; return 'C-' + String(n).padStart(6, '0'); }
export function xcForm(x?: any){
  const isNew = !x; x = x || { no:xcNextNo(), hotel:hotels()[0]?.id, recvDate:today(), recvTime:`${pad(G.NOW.getHours())}:${pad(G.NOW.getMinutes())}`, authority:XC_AUTH[0], status:'قيد المعالجة', hours:'' };
  window.__hqiModal.open('xc', { x, isNew }); // [react-modal] src/modals/ComplaintModals.tsx
  let st = x.status || 'قيد المعالجة';
  const F2: Record<string, any> = { a:['#x_no', '#x_d', '#x_t', '#x_h'], b:['#x_c', '#x_n', '#x_b', '#x_bs', '#x_r'], c:['#x_s', '#x_sm'], d:['#x_hr', '#x_o', '#x_rp', '#x_ra', '#x_nt', '#x_dl'] };
  const paint = () => {
    $('#x_aoW').hidden = $('#x_a').value !== 'أخرى';
    const y: Record<string, any> = { recvDate:$('#x_d').value, recvTime:$('#x_t').value, hours:$('#x_hr').value, replyAt:$('#x_ra').value }, dl = xcDeadline(y), ot = xcOnTime(y);
    $('#x_dl').value = dl ? fDT(dl) : ''; $('#x_ot').value = ot == null ? '' : ot ? 'نعم، خلال المهلة' : 'لا، بعد انتهاء المهلة'; $('#x_ot').className = 'xc-calc ' + (ot == null ? '' : ot ? 'ok' : 'bad');
    Object.entries(F2).forEach(([k, ids]: any) => { const filled = ids.filter((i?: any) => String($(i)?.value || '').trim()).length; $(`[data-cnt="${k}"]`).textContent = `${filled}/${ids.length}`; });
  };
  $('#xcF').addEventListener('input', paint); $('#xcF').addEventListener('change', paint); paint();
  $('#xcF').querySelectorAll('[data-st]').forEach((b?: any) => b.addEventListener('click', () => { st = b.dataset.st; $('#xcF').querySelectorAll('[data-st]').forEach((y?: any) => y.setAttribute('aria-pressed', String(y === b)));
    if (st === 'تم الرد' && !$('#x_ra').value){ const n = new Date(); $('#x_ra').value = `${ymd(n)}T${pad(n.getHours())}:${pad(n.getMinutes())}`; paint(); } }));
  $('#xcF').addEventListener('submit', async (e?: any) => { e.preventDefault();
    const need = [['#x_no', 'رقم الشكوى'], ['#x_d', 'تاريخ الاستلام'], ['#x_c', 'اسم الشاكي'], ['#x_s', 'موضوع الشكوى']].find(([i]: any) => !$(i).value.trim());
    if (need){ $('#x_e').innerHTML = `<b class="bad">اكتبي ${need[1]}</b>`; $(need[0]).closest('details').open = true; $(need[0]).focus(); return; }
    const d: Record<string, any> = { ...x, no:$('#x_no').value.trim().slice(0, 30), recvDate:$('#x_d').value, recvTime:$('#x_t').value, hotel:$('#x_h').value, authority:$('#x_a').value, authorityOther: $('#x_a').value === 'أخرى' ? $('#x_ao').value.trim().slice(0, 80) : '',
      complainant:$('#x_c').value.trim().slice(0, 80), nationality:$('#x_n').value.trim().slice(0, 40), bookingNo:$('#x_b').value.trim().slice(0, 40), bookingSource:$('#x_bs').value, room:$('#x_r').value.trim().slice(0, 10),
      subject:$('#x_s').value.trim().slice(0, 200), summary:$('#x_sm').value.trim().slice(0, 2000), hours: Number($('#x_hr').value) > 0 ? Math.round(Number($('#x_hr').value)) : '', owner:$('#x_o').value.trim().slice(0, 80),
      reply:$('#x_rp').value.trim().slice(0, 3000), replyAt:$('#x_ra').value, status: st === 'قيد المعالجة' && $('#x_ra').value ? 'تم الرد' : st, notes:$('#x_nt').value.trim().slice(0, 1000),
      ...(isNew ? { createdAt:new Date().toISOString(), by:ST.ME.id || '', byName:ST.ME.name || '' } : { updatedAt:new Date().toISOString() }) };
    if (RAW.extcomplaints?.some((y?: any) => y.id !== x.id && y.no === d.no)){ $('#x_e').innerHTML = '<b class="bad">رقم الشكوى مسجّل من قبل</b>'; return; }
    if (!isNew){ const ch: any[] = []; if (d.hotel !== x.hotel) ch.push('الفندق: ' + hName(d.hotel)); if (d.status !== x.status) ch.push('الحالة: ' + d.status); if (d.replyAt && d.replyAt !== x.replyAt) ch.push('سُجّل الرد للجهة'); if (ch.length) d.log = [...(x.log || ([] as any[])), xcLogE(ch.join('، '))].slice(-100); }
    if (x.review === 'pending' && d.hotel && d.replyAt) d.review = 'done';
    try { await save('extcomplaints', x.id || newId('xc'), d); closeModal(); toast(isNew ? 'سُجّلت الشكوى الخارجية' : 'حُفظت التعديلات'); }
    catch (er){ $('#x_e').innerHTML = `<b class="bad">تعذّر الحفظ${er?.code === 'permission-denied' ? ': حدّثي قواعد الحماية في Firebase أولاً' : ''}</b>`; } });
}
