/* eslint-disable @typescript-eslint/no-explicit-any */
/*
 * Hotels, categories, platforms and the shared rules for due dates, states and the day plan.
 *
 * Moved from the legacy app.legacy.js (tools/carve.cjs) and still loosely typed (tsconfig.core.json): parameters
 * are `any`, and `as any` marks the places that need a real type.
 */

import { closeModal, toast } from './messaging';
import { rolesDoc } from './accounts';
import { F, fullRender } from './nav';
import { addDays } from './tasks';
import { S } from '../data/collections';
import { state as ST } from '../data/session';
import { L, dayDiff, dur, fDateY } from './base';
import { $, esc, pad, parseD, today, ymd } from './format';
import { scheduleUpdate } from './session';
import { G } from './state';

/* ---------- domain logic ---------- */
export const CATS: any[] = ['نظافة','صيانة','تكييف','إفطار','طعام وشراب','تسجيل دخول','ضوضاء','إنترنت','أمتعة','فاتورة','أخرى'];
export const DEF_CATS = CATS.slice();
export const PLATFORMS: any[] = ['Google','Booking','Agoda','Tripadvisor'];
// the hotels this account works on: a user limited to some hotels sees only those in every list and dropdown (the system administrator sees all)
export const allHotels = () => S.hotels.filter((h?: any) => !h.archived).sort((a?: any,b?: any) => (a.order||0)-(b.order||0));
export const hotels = () => { const l = allHotels(); return ST.MYHOTELS.length && ST.ROLE !== 'admin' ? l.filter((h?: any) => ST.MYHOTELS.includes(h.id)) : l; };
/* one hotel only: the «الفندق» field disappears everywhere and the work is on that hotel.
   Any dropdown whose options are hotels (with or without «كل الفنادق») and the hotel buttons of the indicators page are hidden; the hidden dropdown keeps that hotel. */
export function oneHotelTidy(root?: any){
  const hs = hotels(); if (hs.length !== 1 || !root?.querySelectorAll) return;
  const id = hs[0].id, ids = new Set(allHotels().map((h?: any) => h.id));
  root.querySelectorAll('select').forEach((el?: any) => { if (el.dataset.oneH) return; const vs = [...el.options].map((o?: any) => o.value);
    if (!vs.some((v?: any) => ids.has(v)) || !vs.every((v?: any) => v === '' || ids.has(v))) return;
    el.dataset.oneH = '1'; if (el.value !== id && vs.includes(id) && !vs.includes('')) el.value = id;
    const box = el.closest('label.fld, .fld, label') || el; box.style.display = 'none'; });
  root.querySelectorAll('.ksel').forEach((el?: any) => { const box = el.closest('.fld') || el; box.style.display = 'none'; });
}
export const hName = (id?: any) => S.hotels.find((h?: any) => h.id === id)?.name || '—';
export function cState(c?: any){
  if (c.status === 'مغلقة') return { k:'closed', label:'مغلقة', cls:'ok' };
  const start = parseD(c.datetime).getTime(), sla = (Number(c.sla)||0)*6e4;
  const rem = start + sla - G.NOW.getTime();
  if (rem < 0 || c.status === 'متأخرة') return { k:'overdue', label:'متأخرة', cls:'bad', rem };
  if (rem <= Math.max(15*6e4, sla*0.25)) return { k:'near', label:'قريبة من الموعد', cls:'warn', rem };
  return { k:'open', label:'مفتوحة', cls:'neu', rem };
}
// how long a finding has to be fixed: hours (a timestamp) or days (a date)
export const DUE_OPTS: any[] = [['1h', 'خلال ساعة'], ['4h', 'خلال 4 ساعات'], ['1d', 'خلال يوم'], ['3d', 'خلال 3 أيام'], ['7d', 'خلال 7 أيام'], ['14d', 'خلال 14 يوماً'], ['30d', 'خلال 30 يوماً'], ['date', 'تاريخ محدد']];
export function dueCalc(k?: any, from: any = new Date()){
  const m = String(k || '7d').match(/^(\d+)([hd])$/); if (!m) return null;
  if (m[2] === 'h'){ const t = new Date(from.getTime() + Number(m[1]) * 36e5); return { due:ymd(t), dueAt:t.toISOString(), dueK:k }; }
  return { due:ymd(addDays(from, Number(m[1]))), dueAt:'', dueK:k };
}
export const dueTxt = (a?: any) => a.dueAt ? `${fDateY(ymd(new Date(a.dueAt)))} · ${pad(new Date(a.dueAt).getHours())}:${pad(new Date(a.dueAt).getMinutes())}` : (a.due ? fDateY(a.due) : '—');
export function aState(a?: any){
  if (a.status === 'مغلقة') return { k:'closed', label:'مغلقة', cls:'ok' };
  if (a.dueAt){ const ms = (new Date(a.dueAt) as any) - G.NOW; if (ms < 0) return { k:'overdue', label:`متأخرة ${dur(-ms)}`, cls:'bad', days:Math.floor(-ms / 864e5) };
    if (ms < 36e5 * 6) return { k:'near', label:`تستحق خلال ${dur(ms)}`, cls:'warn' }; }
  const d = dayDiff(today(), a.due);
  if (d > 0 || a.status === 'متأخرة') return { k:'overdue', label:`متأخرة ${Math.max(d,0)} يوماً`, cls:'bad', days: Math.max(d,0) };
  if (d >= -2) return { k:'near', label: d === 0 ? 'تستحق اليوم' : `تستحق خلال ${-d} يوم`, cls:'warn' };
  return { k:'open', label:'مفتوحة', cls:'neu' };
}
export const isNeg = (r?: any) => Number(r.stars) <= 3;
// the review's topic, read from what the guest wrote (replaces the old «البند» field)
export const RV_TOPICS: any[] = [['النظافة', /نظاف|نظيف|وسخ|متسخ|غبار|قذر|clean|dirty|dust/i], ['الموظفون والخدمة', /موظف|استقبال|خدمة|تعامل|staff|service|reception|rude|friendly/i], ['تسجيل الدخول', /تسجيل الدخول|تسجيل الوصول|check.?in|انتظار|انتظرنا|تأخر/i],
  ['الإفطار والطعام', /فطور|إفطار|افطار|طعام|أكل|اكل|مطعم|breakfast|food|restaurant|buffet/i], ['التكييف والصيانة', /تكييف|مكيف|صيانة|عطل|معطل|خراب|تسريب|ماء|سباك|كهرب|ac\b|air.?con|broken|leak/i],
  ['الإزعاج', /إزعاج|ازعاج|صوت|ضجيج|noise|noisy|loud/i], ['الغرفة والراحة', /غرفة|غرف|سرير|مخدة|حمام|راحة|room|bed|bathroom|comfort/i], ['الموقع', /موقع|قريب|الحرم|مسافة|location|close to|walk/i],
  ['السعر والقيمة', /سعر|غالي|قيمة|price|value|expensive/i], ['الإنترنت', /واي فاي|وايفاي|انترنت|إنترنت|wifi|wi-fi|internet/i], ['المواقف', /موقف|مواقف|parking/i]];
export const guessItem = (t?: any) => { let best = null; RV_TOPICS.forEach(([k, re]: any) => { const m = (t || '').match(re); if (m && (!best || m.index < best[1])) best = [k, m.index]; }); return best ? best[0] : ''; }; // the topic mentioned first
export const RV_FU: any[] = ['بانتظار رد النزيل', 'غيّر تقييمه', 'حذف التقييم', 'لم يغيّر تقييمه'];
export const fuTxt = (r?: any) => !isNeg(r) ? '' : r.fuResult === 'غيّر تقييمه' ? `غيّر تقييمه${r.newStars ? ' إلى ' + r.newStars + '★' : ''}` : r.fuResult || (r.contacted || r.replied ? 'تم التواصل' : 'لم يتم التواصل');
// ISO 9001: 30 days after a corrective action is closed, check it really worked (did the problem come back?)
export const VERIFY_SINCE = '2026-11-10';
export const verifyDue = (c?: any) => c.status === 'مغلقة' && c.closedAt && c.closedAt >= VERIFY_SINCE && !c.verifiedAt && dayDiff(today(), ymd(addDays(parseD(c.closedAt.slice(0, 10)), 30))) >= 0;
export const unreplied = () => S.reviews.filter((r?: any) => isNeg(r) && !r.replied && !r.contacted);
export const byLine = (x?: any) => x.enteredByName ? `<small class="note" style="display:block;margin-top:4px">أدخلها: ${esc(x.enteredByName)}</small>` : '';
export const overdueC = () => S.complaints.filter((c?: any) => cState(c).k === 'overdue');
export const overdueUnesc = () => overdueC().filter((c?: any) => !c.escalated);
export const openC = () => S.complaints.filter((c?: any) => cState(c).k !== 'closed');
export const overdueA = () => S.capa.filter((a?: any) => aState(a).k === 'overdue');
export function repeatAlerts(){
  const g: Record<string, any> = {};
  // only the bad reviews (3★ or less): a repeated item in good reviews needs no corrective action
  // «عام» names no department or cause, so it cannot lead to a corrective action
  S.reviews.forEach((r?: any) => { if (!String(r.item || '').trim() || /^(عام|عامة|أخرى|اخرى|غير محدد)$/.test(String(r.item).trim()) || !isNeg(r) || (F.r?.hotel && r.hotel !== F.r.hotel) || (F.r?.pf && r.platform !== F.r.pf)) return; const m = (r.date||'').slice(0,7); const k = m + '|' + r.item; (g[k] = g[k] || { month:m, item:r.item, list:[] }).list.push(r); });
  return Object.values(g).filter((x?: any) => x.list.length >= 3).sort((a?: any,b?: any) => b.month.localeCompare(a.month));
}
export const monthName = (m?: any) => new Intl.DateTimeFormat(L,{month:'long',year:'numeric'}).format(parseD(m + '-01'));

/* ---------- daily schedule ---------- */
export const DAY_BASE: Record<string, any> = {
  0:{ field:'إعداد التقرير الأسبوعي للإدارة', fAxis:'التقارير', fOut:'تقرير أسبوعي مُرسل', ana:'تحليل أبرز 3 شكاوى متكررة', aAxis:'التحليل', aOut:'ملخص الأسباب الجذرية' },
  1:{ ana:'تقرير الجولة', aAxis:'التقارير', aOut:'تقرير الجولة' },
  2:{ ana:'متابعة إجراءات الأسبوع الماضي', aAxis:'الإجراءات التصحيحية', aOut:'حالة إجراءات الأسبوع' },
  3:{ ana:'مراجعة تقييمات Google', aAxis:'التقييمات', aOut:'خطة الرد على Google' },
  4:{ field:'المراجعة الأسبوعية', fAxis:'المتابعة', fOut:'مؤشرات الأسبوع', ana:'جلسة تدريب على SOP', aAxis:'التدريب', aOut:'سجل حضور التدريب' }
};
export const ROUND_FB: Record<string, any> = { grand:1, khalil:2, sultan:3 }, NOTE_FB: Record<string, any> = { sultan:'وجبات المورد الخارجي ورضا الشركات' };
export const legacyRounds = () => !rolesDoc().formsv3; // old installs only, until the admin's first visit stores them on the hotels
export const roundDayOf = (h?: any) => 'roundDay' in h ? h.roundDay : legacyRounds() ? ROUND_FB[h.id] : undefined;
export const roundNoteOf = (h?: any) => 'roundNote' in h ? h.roundNote : (legacyRounds() ? NOTE_FB[h.id] || '' : '');
export const WEEKDAYS: any[] = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
export function planForm(){
  const pl = ST.MYPREFS.plan || ({} as any), days = pl.days || ({} as any);
  const defBlocks = blocksFor(new Date(2026, 0, 4)).map((x?: any) => ({ s:x.s, e:x.e, title:x.key === 'field' ? '{field}' : x.key === 'analysis' ? '{ana}' : x.title, brk:!!x.brk }));
  const blocks = Array.isArray(pl.blocks) && pl.blocks.length ? pl.blocks : defBlocks;
  window.__hqiModal.open('plan', { days, blocks0:blocks }); // [react-modal] src/modals/PlanModals.tsx
  const persist = async (plan?: any) => { try { await ST.DB.collection('prefs').doc(ST.ME.id).set({ plan }, { merge:true }); ST.MYPREFS.plan = plan; closeModal(); fullRender(); toast('حُفظ جدولك'); } catch { toast('تعذّر الحفظ. تأكّدي من تحديث قواعد الحماية.'); } };
  $('#plReset').addEventListener('click', () => persist({}));
  $('#plF').addEventListener('submit', (e?: any) => { e.preventDefault();
    const days2: Record<string, any> = {}; WEEKDAYS.forEach((_?: any, d?: any) => { const f = $(`[data-df="${d}"]`).value.trim(), a = $(`[data-da="${d}"]`).value.trim(); if (f || a) days2[d] = { ...(f ? { field:f } : {}), ...(a ? { ana:a } : {}) }; });
    const bl = [...document.querySelectorAll('#plB .pl-b')].map((r?: any, k?: any) => { let t = r.querySelector('[data-bt]').value.trim(); t = t === '{مهمة الميدان}' ? '{field}' : t === '{مهمة المتابعة}' ? '{ana}' : t;
      return { k, s:r.querySelector('[data-bs]').value, e:r.querySelector('[data-be]').value, title:t, brk:r.querySelector('[data-bb]').checked }; }).filter((x?: any) => x.s && x.e && x.title).sort((x?: any, y?: any) => x.s.localeCompare(y.s));
    persist({ days:days2, blocks:bl });
  });
}
// Personal schedule (prefs/{uid}.plan) overrides the default plan: { days:{0:{field,ana}…}, blocks:[{s,e,title}] }
/* moved to ST: MYPREFS */
export async function loadPrefs(){ try { const d = await ST.DB.collection('prefs').doc(ST.ME.id).get(); ST.MYPREFS = d.exists ? d.data() : {}; } catch { ST.MYPREFS = {}; } scheduleUpdate(); }
export function dayPlan(day?: any){
  const ov = (ST.MYPREFS.plan as any)?.days?.[day];
  const b0 = DAY_BASE[day]; if (!b0 && !ov?.field && !ov?.ana) return null;
  const b: Record<string, any> = { ...(b0 || ({} as any)), ...(ov?.field ? { field:ov.field, fAxis:ov.fAxis || 'مهمة اليوم', fOut:ov.fOut || '—' } : {}), ...(ov?.ana ? { ana:ov.ana, aAxis:ov.aAxis || 'متابعة', aOut:ov.aOut || '—' } : {}) };
  const hs = hotels().filter((h?: any) => roundDayOf(h) === day);
  const rounds = hs.map((h?: any) => `جولة ${h.name}${roundNoteOf(h) ? ` (${roundNoteOf(h)})` : ''}`).join(' + ');
  return { ...b, field: b.field ? (rounds ? `${b.field} + ${rounds}` : b.field) : (rounds || 'لا جولة مجدولة'),
    fAxis: b.fAxis || 'جولة ميدانية', fOut: b.fOut || 'ملاحظات الجولة', hotel: hs[0]?.id, hotels: hs.map((h?: any) => h.id) };
}
export function blocksFor(d?: any){
  const p = dayPlan(d.getDay()) || { field:'لا جولة مجدولة (عطلة نهاية الأسبوع)', fAxis:'—', fOut:'—', ana:'لا جلسة مجدولة', aAxis:'—', aOut:'—' };
  const own = (ST.MYPREFS.plan as any)?.blocks;
  if (Array.isArray(own) && own.length) return own.filter((x?: any) => x.s && x.e && x.title).map((x?: any, i?: any) => ({ key:'u' + (x.k || i), s:x.s, e:x.e, title:x.title === '{field}' ? p.field : x.title === '{ana}' ? (p as any).ana : x.title, axis:x.axis || '—', out:x.out || '—', brk:!!x.brk, day: x.title === '{field}' || x.title === '{ana}' }));
  return [
    { key:'b1000', s:'10:00', e:'10:30', title:'مراجعة الشكاوى مقابل SLA', axis:'الشكاوى', out:'قائمة المتأخر والقريب من الموعد', go:'complaints' },
    { key:'b1030', s:'10:30', e:'11:00', title:'رصد التقييمات', axis:'التقييمات', out:'التقييمات السلبية محالة للرد', go:'reviews' },
    { key:'b1100', s:'11:00', e:'11:30', title:'التواصل مع مديري الفنادق', axis:'التواصل', out:'نقاط متابعة متفق عليها' },
    { key:'b1130', s:'11:30', e:'12:00', title:'تحديث سجل الإجراءات التصحيحية', axis:'الإجراءات التصحيحية', out:'سجل محدّث', go:'capa' },
    { key:'field', s:'12:00', e:'15:00', title:p.field, axis:p.fAxis, out:p.fOut, day:true, go: (p as any).hotel ? 'rounds' : undefined },
    { key:'break', s:'15:00', e:'16:00', title:'استراحة', brk:true },
    { key:'analysis', s:'16:00', e:'17:30', title:(p as any).ana, axis:(p as any).aAxis, out:(p as any).aOut, day:true, go:(({0:'rca',1:'rounds',2:'capa',3:'reviews',4:'training'} as any))[d.getDay()] },
    { key:'b1730', s:'17:30', e:'18:30', title:'متابعة الإغلاق والتصعيد', axis:'التصعيد', out:'رسائل تصعيد مرسلة', go:'capa' }
  ];
}
export const toMin = (t?: any) => { const [h,m] = t.split(':').map(Number); return h*60+m; };
export const t12 = (t?: any) => { let [h,m] = t.split(':').map(Number); h = h > 12 ? h-12 : h; return `${h}:${pad(m)}`; };
