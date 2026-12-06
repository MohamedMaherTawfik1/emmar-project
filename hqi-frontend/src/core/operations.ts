/* eslint-disable @typescript-eslint/no-explicit-any */
/*
 * Incidents and lost and found, suppliers, compliance and licences, work orders, SOP documents.
 *
 * Moved from the legacy app.legacy.js (tools/carve.cjs) and still loosely typed (tsconfig.core.json): parameters
 * are `any`, and `as any` marks the places that need a real type.
 */

import { find } from './events';
import { AIC, aiJson, aicDay, aicIn } from './ai';
import { closeModal, nowLocal, toast } from './messaging';
import { RAW, S } from '../data/collections';
import { state as ST } from '../data/session';
import { can } from './accounts';
import { aiErrMsg, aiGenerate } from './aiFiles';
import { dayDiff, fDateY, newId } from './base';
import { hName, hotels } from './domain';
import { $, esc, parseD, today, ymd } from './format';
import { htmlToDocx } from './reports';
import { countBy } from './reviews';
import { save, saveFile } from './session';
import { G } from './state';
import { addDays } from './tasks';
import { DEPTS, WO_PRI, improvement } from './training';
import { bindPhStrips, phStrip } from './ui';

/* ---------- incidents & lost and found ---------- */
export const INC_TYPES: any[] = ['إصابة نزيل','إصابة موظف','حريق أو إنذار','سرقة أو فقدان مقتنيات','تسرب أو ضرر بالممتلكات','حالة غذائية / تسمم','شجار أو إزعاج','حالة طبية','أخرى'];
export const INC_SEV: any[] = [['منخفضة','neu'],['متوسطة','warn'],['عالية','bad'],['حرجة','bad']];
export const INC_ST: any[] = ['مفتوحة','قيد المعالجة','مغلقة'];
export const LF_ST: any[] = ['محفوظ','سُلِّم للنزيل','أُرسل للنزيل','تُصرّف فيه'];
export const LF_KEEP = 90; // days to keep an item before disposal
export const sevCls = (v?: any) => (INC_SEV.find((x?: any) => x[0] === v) || [, 'neu'])[1];
export function incForm(x?: any){
  const isNew = !x?.id; x = x || { datetime:nowLocal(), hotel:hotels()[0]?.id, type:INC_TYPES[0], severity:'متوسطة', status:'مفتوحة' };
  window.__hqiModal.open('inc', { x, isNew }); // [react-modal] src/modals/SopModals.tsx
  $('#incF').addEventListener('submit', async (e?: any) => { e.preventDefault(); if (!$('#i_d').value.trim()){ toast('اكتبي وصف الحادثة'); return; }
    const d: Record<string, any> = { ...x, datetime:$('#i_dt').value, hotel:$('#i_h').value, type:$('#i_t').value, severity:$('#i_s').value, location:$('#i_l').value.trim(), people:$('#i_p').value.trim(), description:$('#i_d').value.trim(), actions:$('#i_a').value.trim(), status:$('#i_st').value, authorities:$('#i_auth').checked,
      ...(isNew ? { reportedBy:ST.ME.id || '', reportedByName:ST.ME.name || '', createdAt:new Date().toISOString() } : {}), ...($('#i_st').value === 'مغلقة' && !x.closedAt ? { closedAt:new Date().toISOString() } : {}) };
    closeModal(); await save('incidents', x.id || newId('in'), d); toast(isNew ? 'سُجّلت الحادثة' : 'حُفظت التعديلات'); });
}
export function lfForm(x?: any){
  const isNew = !x?.id; x = x || { date:today(), hotel:hotels()[0]?.id, status:'محفوظ', foundBy:ST.ME.name || '' };
  window.__hqiModal.open('lf', { x, isNew }); // [react-modal] src/modals/SopModals.tsx
  $('#lfF').addEventListener('submit', async (e?: any) => { e.preventDefault(); if (!$('#l_i').value.trim()){ toast('اكتبي اسم الغرض'); return; }
    const st = $('#l_st').value;
    const d: Record<string, any> = { ...x, date:$('#l_d').value, hotel:$('#l_h').value, item:$('#l_i').value.trim(), place:$('#l_p').value.trim(), description:$('#l_ds').value.trim(), foundBy:$('#l_f').value.trim(), storedAt:$('#l_s').value.trim(), status:st, owner:$('#l_o').value.trim(),
      ...(isNew ? { enteredBy:ST.ME.id || '', enteredByName:ST.ME.name || '' } : {}), ...(st !== 'محفوظ' && !x.closedAt ? { closedAt:today() } : {}) };
    closeModal(); await save('lostfound', x.id || newId('lf'), d); toast(isNew ? 'سُجّل المفقود' : 'حُفظت التعديلات'); });
}

/* ---------- supplier evaluation ---------- */
export const SUP_CATS: any[] = ['أغذية ومشروبات','مواد تنظيف','مغسلة','صيانة ومقاولات','أمن وحراسة','مستلزمات الغرف','نقل ومواصلات','أخرى'];
export const SUP_CRIT: any[] = [['q','جودة المنتج أو الخدمة'],['t','الالتزام بالمواعيد'],['p','السعر مقابل القيمة'],['r','سرعة الاستجابة والتواصل'],['h','السلامة والنظافة والاشتراطات']];
export const supAvg = (e?: any) => { const v = SUP_CRIT.map(([k]: any) => Number(e[k]) || 0).filter(Boolean); return v.length ? v.reduce((a?: any, b?: any) => a + b, 0) / v.length : null; };
export const supGrade = (v?: any) => v == null ? ['لم يُقيَّم','neu'] : v >= 4.5 ? ['ممتاز','ok'] : v >= 3.5 ? ['جيد','ok'] : v >= 2.5 ? ['مقبول','warn'] : ['ضعيف — يُراجَع العقد','bad'];
export function supForm(x?: any){
  const isNew = !x?.id; x = x || { category:SUP_CATS[0], evals:[] };
  window.__hqiModal.open('sup', { x, isNew }); // [react-modal] src/modals/PlanModals.tsx
  $('#spF').addEventListener('submit', async (e?: any) => { e.preventDefault(); const n = $('#sp_n').value.trim(); if (!n){ toast('اكتبي اسم المورد'); return; }
    const d: Record<string, any> = { ...x, name:n, category:$('#sp_c').value, contact:$('#sp_ct').value.trim(), evals:x.evals || ([] as any[]) };
    closeModal(); await save('suppliers', x.id || newId('sp'), d); toast(isNew ? 'أُضيف المورد' : 'حُفظ المورد'); });
}
export function supEval(x?: any){
  const val: Record<string, any> = {};
  window.__hqiModal.open('supEval', { name:x.name }); // [react-modal] src/modals/PlanModals.tsx
  const F0 = $('#seF');
  F0.querySelectorAll('[data-seg]').forEach((g?: any) => g.addEventListener('click', (e?: any) => { const b2 = e.target.closest('button'); if (!b2) return; g.querySelectorAll('button').forEach((x2?: any) => x2.setAttribute('aria-checked', 'false')); b2.setAttribute('aria-checked', 'true'); val[g.dataset.seg.slice(2)] = Number(b2.dataset.v); }));
  F0.addEventListener('submit', async (e?: any) => { e.preventDefault();
    if (SUP_CRIT.some(([k]: any) => !val[k])){ $('#seS').innerHTML = '<b class="bad">قيّمي كل المعايير الخمسة</b>'; return; }
    const ev: Record<string, any> = { ...val, date:$('#se_d').value || today(), hotel:$('#se_h').value, note:$('#se_n').value.trim(), by:ST.ME.id || '', byName:ST.ME.name || '' };
    closeModal(); await save('suppliers', x.id, { ...x, evals:[...(x.evals || ([] as any[])), ev] }); toast(`حُفظ التقييم: ${supAvg(ev).toFixed(1)} من 5`); });
}

/* ---------- compliance & risk register (collection compliance): licences and certificates with their expiry, periodic inspections
   (fire system, lifts, water tanks…) with their cycle, maintenance contracts, the group's standards library, and risks scored
   likelihood × impact. Feeds the AI compliance & risk monitor, which may only cite what is recorded here. ---------- */
export const CMP_TYPES: any[] = [['licence', 'ترخيص'], ['cert', 'شهادة'], ['periodic', 'فحص دوري'], ['contract', 'عقد صيانة أو خدمة'], ['standard', 'معيار أو متطلب'], ['risk', 'خطر']];
export const CMP: Record<string, any> = { type:'', hotel:'', q:'' };
export const cmpType = (k?: any) => (CMP_TYPES.find((t?: any) => t[0] === k) || [, k])[1];
export const cmpNext = (x?: any) => x.type === 'periodic' && x.lastDone && Number(x.freq) > 0 ? ymd(addDays(parseD(x.lastDone), Number(x.freq))) : (x.expiry || '');
export function cmpState(x?: any){
  if (x.type === 'standard') return { k:'ok', label:'مرجع', cls:'neu' };
  if (x.type === 'risk'){ const s = (Number(x.likelihood) || 0) * (Number(x.impact) || 0); return x.status === 'مغلق' ? { k:'ok', label:'مُعالج', cls:'ok', s } : s >= 15 ? { k:'bad', label:`خطر عالٍ (${s})`, cls:'bad', s } : s >= 8 ? { k:'warn', label:`خطر متوسط (${s})`, cls:'warn', s } : { k:'ok', label:`خطر منخفض (${s})`, cls:'neu', s }; }
  const d = cmpNext(x); if (!d) return { k:'none', label:'بلا تاريخ', cls:'neu' };
  const left = dayDiff(d, today());
  if (x.type === 'periodic') return left < 0 ? { k:'bad', label:`الفحص متأخر ${-left} يوم`, cls:'bad', left } : left <= 30 ? { k:'warn', label:`الفحص بعد ${left} يوم`, cls:'warn', left } : { k:'ok', label:`الفحص القادم ${fDateY(d)}`, cls:'ok', left };
  return left < 0 ? { k:'bad', label:`منتهٍ منذ ${-left} يوم`, cls:'bad', left } : left <= 30 ? { k:'warn', label:`ينتهي خلال ${left} يوم`, cls:'warn', left } : { k:'ok', label:`ساري حتى ${fDateY(d)}`, cls:'ok', left };
}
export function cmpFacts(hid?: any){
  const L = (S.compliance || ([] as any[])).filter((x?: any) => !hid || !x.hotel || x.hotel === hid), st = (x?: any) => cmpState(x);
  return { expired:L.filter((x?: any) => x.type !== 'risk' && st(x).k === 'bad').map((x?: any) => `${cmpType(x.type)}: ${x.title} (${x.hotel ? hName(x.hotel) : 'المجموعة'})`).slice(0, 15),
    expiring30:L.filter((x?: any) => x.type !== 'risk' && st(x).k === 'warn').map((x?: any) => `${cmpType(x.type)}: ${x.title} — ${st(x).label}`).slice(0, 15),
    risks:L.filter((x?: any) => x.type === 'risk' && x.status !== 'مغلق').map((x?: any) => ({ t:x.title, score:st(x).s, hotel:x.hotel ? hName(x.hotel) : 'المجموعة', mitigation:x.mitigation || '' })).sort((a?: any, b?: any) => b.score - a.score).slice(0, 12),
    standards:L.filter((x?: any) => x.type === 'standard').map((x?: any) => `${x.ref ? x.ref + ' ' : ''}${x.title}${x.note ? ': ' + String(x.note).slice(0, 200) : ''}`).slice(0, 40), count:L.length };
}
export function cmpForm(x?: any, preset?: any){
  x = x || { type:preset || 'licence', hotel:CMP.hotel || '', likelihood:3, impact:3 };
  window.__hqiModal.open('cmp', { x }); // [react-modal] src/modals/SopModals.tsx
  const sync = () => { const t = $('#c_t').value; document.querySelectorAll('#frm .cm-x').forEach((el?: any) => { el.hidden = !el.classList.contains('cm-' + t); }); $('#c_nl').textContent = t === 'standard' ? 'نص المعيار أو المتطلب' : 'ملاحظات'; };
  $('#c_t').addEventListener('change', sync); sync();
  $('#frm').addEventListener('submit', async (e?: any) => { e.preventDefault(); const t = $('#c_t').value, ti = $('#c_ti').value.trim(); if (!ti){ toast('اكتبي العنوان'); return; }
    const d: Record<string, any> = { ...x, type:t, hotel:$('#c_h').value, title:ti.slice(0, 160), ref:$('#c_r').value.trim(), authority:$('#c_a').value.trim(), owner:$('#c_o').value.trim(), dept:$('#c_d').value, note:$('#c_n').value.trim(),
      issue:$('#c_i').value, expiry:$('#c_e').value, freq:Number($('#c_f').value) || '', lastDone:$('#c_l').value, likelihood:Number($('#c_lk').value), impact:Number($('#c_im').value), mitigation:$('#c_m').value.trim(), status:$('#c_s').value,
      ...(x.id ? { updatedAt:new Date().toISOString() } : { createdAt:new Date().toISOString(), by:ST.ME.id || '', byName:ST.ME.name || '' }) };
    closeModal(); await save('compliance', x.id || newId('cm'), d); toast('حُفظ'); });
}
// training analyst: what each department keeps getting wrong, what training it had and whether it helped (improvement() compares before/after)
export function trnFacts(f?: any, t?: any){
  const inS = (x?: any) => !AIC.hotel || x.hotel === AIC.hotel, A = S.capa.filter((a?: any) => inS(a) && aicIn(aicDay(a), f, t)), T = S.trainings.filter((x?: any) => inS(x));
  const byDept = countBy(A, (a?: any) => a.dept || 'غير محدد').map(([d, n]: any) => ({ dept:d, findings:n, topics:countBy(A.filter((a?: any) => (a.dept || 'غير محدد') === d), (a?: any) => { const o = String(a.observation || ''), b = /^(ملاحظة|حادثة|خطر|تكررت)/.test(o) && o.includes(':') ? o.slice(o.indexOf(':') + 1) : o; return b.split(/[—،,]| - /)[0].replace(/\d{3,4}/g, '').trim().slice(0, 40); }).slice(0, 4).map((x?: any) => x[0]),
    sessions:T.filter((x?: any) => x.dept === d && aicIn(x.date, f, t)).length, lastTraining:T.filter((x?: any) => x.dept === d).map((x?: any) => x.date).sort().pop() || '' }));
  const impact = T.filter((x?: any) => aicIn(x.date, ymd(addDays(parseD(f), -90)), t)).map((x?: any) => { const im = improvement(x); return { sop:x.sop, dept:x.dept, date:x.date, attendees:Number(x.attendees) || 0, points:im ? im.pts : null }; }).slice(0, 20);
  return { byDept:byDept.slice(0, 10), impact };
}
export function quizForm(){
  const F = trnFacts(ymd(addDays(G.NOW, -AIC.days + 1)), today()), top = F.byDept[0];
  window.__hqiModal.open('quiz', { dept:top?.dept && DEPTS.includes(top.dept) ? top.dept : DEPTS[0], topic:top?.topics?.[0] || '', topics:top ? top.topics.join('، ') : '—' }); // [react-modal] src/modals/TrainingModals.tsx
  let QZ = null;
  $('#qz_d').addEventListener('change', (e?: any) => { const d = F.byDept.find((x?: any) => x.dept === e.target.value); if (d && !$('#qz_t').value.trim()) $('#qz_t').value = d.topics[0] || ''; });
  $('#qz_go').addEventListener('click', async (e?: any) => { const b = e.currentTarget, dept = $('#qz_d').value, topic = $('#qz_t').value.trim() || dept, n = Number($('#qz_n').value);
    const std = (S.compliance || ([] as any[])).filter((x?: any) => x.type === 'standard' && (!x.dept || x.dept === dept)).map((x?: any) => `${x.title}: ${String(x.note || '').slice(0, 300)}`).slice(0, 8);
    const sop = (S.docs || ([] as any[])).filter((x?: any) => !x.dept || x.dept === dept).map((x?: any) => x.title || x.name).filter(Boolean).slice(0, 10);
    b.disabled = true; $('#qz_s').textContent = 'جارٍ إعداد الأسئلة…';
    try { const j = ST.DEMO ? demoQuiz(dept, topic, n) : aiJson(await aiGenerate([`أنت مدرب جودة فندقية. اكتب اختبار تقييم بالعربية لموظفي قسم «${dept}» عن «${topic}»، ${n} أسئلة اختيار من متعدد عملية من واقع العمل اليومي، لكل سؤال 4 خيارات وإجابة صحيحة واحدة وشرح قصير.
${std.length ? `اعتمد على معايير المجموعة المسجلة: ${std.join(' | ')}` : ''}${sop.length ? ` وإجراءات التشغيل: ${sop.join('، ')}` : ''}
الملاحظات المتكررة: ${(F.byDept.find((x?: any) => x.dept === dept)?.topics || ([] as any[])).join('، ') || '—'}.
أعد JSON فقط: {"title":"","questions":[{"q":"","options":["","","",""],"answer":0,"why":""}]}`]));
      QZ = { title:String(j.title || `اختبار ${dept}: ${topic}`), dept, topic, qs:(j.questions || ([] as any[])).slice(0, n).map((q?: any) => ({ q:String(q.q || ''), o:(q.options || ([] as any[])).slice(0, 4).map(String), a:Math.max(0, Math.min(3, Number(q.answer) || 0)), w:String(q.why || '') })) };
      $('#qz_o').innerHTML = quizHtml(QZ, true); $('#qz_doc').hidden = false; $('#qz_s').textContent = `${QZ.qs.length} سؤال. راجعيها قبل الاستخدام.`;
      try { await save('ailog', newId('ai'), { agent:'trn', agentName:'محلل التدريب والتطوير', question:`اختبار تقييم: ${dept} — ${topic}`, scope:AIC.hotel ? hName(AIC.hotel) : 'كل الفنادق', summary:`${QZ.qs.length} سؤال`, findings:QZ.qs.map((q?: any) => q.q), recommendations:[], at:new Date().toISOString(), by:ST.ME.id || '', byName:ST.ME.name || '' }); } catch {} }
    catch (er){ $('#qz_s').innerHTML = `<b class="bad">${esc(aiErrMsg(er))}</b>`; } finally { b.disabled = false; } });
  $('#qz_doc').addEventListener('click', async () => { if (QZ) await htmlToDocx(`<h1>${esc(QZ.title)}</h1><p>الاسم: ............................ القسم: ${esc(QZ.dept)} التاريخ: ............ الدرجة: ...... / ${QZ.qs.length}</p>${quizHtml(QZ, false)}<br clear="all" style="page-break-before:always"><h2>الإجابات النموذجية</h2><ol>${QZ.qs.map((q?: any) => `<li>${esc(q.o[q.a] || '')} — ${esc(q.w)}</li>`).join('')}</ol>`, QZ.title); });
}
export const demoQuiz = (dept?: any, topic?: any, n?: any) => ({ title:`اختبار ${dept}: ${topic}`, questions:[['متى تُسلَّم الغرفة للنزيل؟', ['بعد فحصها والتأكد من كل البنود', 'فور انتهاء التنظيف', 'عند طلب النزيل', 'بعد ساعة من المغادرة'], 0, 'معيار تجهيز الغرفة قبل التسليم'],
  ['ما أول خطوة عند تلقي شكوى؟', ['الاعتذار وتسجيل الشكوى', 'تحويلها للمدير فوراً', 'انتظار تكرارها', 'إغلاقها بعد الاتصال'], 0, 'تسجيل الشكوى يضمن متابعتها ضمن الوقت'],
  ['متى يُغلق الإجراء التصحيحي؟', ['بعد صورة تُثبت المعالجة والتحقق', 'عند استلامه', 'بعد يوم من فتحه', 'عند انتهاء الشفت'], 0, 'الإغلاق يحتاج دليلاً'],
  ['ما البند الحرج في فحص الغرفة؟', ['بند يمنع تسليم الغرفة حتى يُعالج', 'أي ملاحظة بسيطة', 'بند اختياري', 'بند للتقرير فقط'], 0, 'لا تُسلَّم غرفة بها بند حرج'],
  ['كم مرة تُراجع قائمة الفحص؟', ['كل شفت', 'كل شهر', 'عند الشكاوى فقط', 'مرة في السنة'], 0, 'المراجعة المستمرة تمنع التكرار']].slice(0, n).map(([q, options, answer, why]: any) => ({ q, options, answer, why })) });
export const quizHtml = (Q?: any, ans?: any) => `<ol class="qz">${Q.qs.map((q?: any) => `<li><b>${esc(q.q)}</b><ol type="a">${q.o.map((o?: any, i?: any) => `<li${ans && i === q.a ? ' class="ok-t"' : ''}>${esc(o)}${ans && i === q.a ? ' ✓' : ''}</li>`).join('')}</ol>${ans && q.w ? `<small class="note">${esc(q.w)}</small>` : ''}</li>`).join('')}</ol>`;

/* ---------- maintenance work orders ---------- */
export const WV: Record<string, any> = { hotel:'', st:'open' };
export function woState(w?: any){
  if (w.status === 'مكتمل') return { k:'done', label:'مكتمل', cls:'ok' };
  const due = new Date(w.dueAt || w.createdAt).getTime(), rem = due - G.NOW.getTime();
  if (rem < 0) return { k:'late', label:'متأخر', cls:'bad', rem };
  if (w.status === 'قيد التنفيذ') return { k:'prog', label:'قيد التنفيذ', cls:'warn', rem };
  return { k:'new', label:'جديد', cls:'neu', rem };
}
export function woForm(w?: any, pre?: any){
  const isNew = !w, nextNo = S.workorders.reduce((m?: any,x?: any) => Math.max(m, Number(x.no)||0), 0) + 1;
  w = w || { no:nextNo, hotel:pre?.hotel || hotels()[0]?.id, location:pre?.location || '', issue:pre?.issue || '', category:pre?.category || 'أخرى', priority:'عالي', assignee:'', status:'جديد', source:pre?.source || 'يدوي', refId:pre?.refId || '', before:[], after:[] };
  window.__hqiModal.open('wo', { w, isNew }); // [react-modal] src/modals/PlanModals.tsx
  const paint = () => { const box = $('#woPh'), r = (RAW.workorders || ([] as any[])).find((x?: any) => x.id === w.id); if (!box || !r) return; const ce = can('maint');
    box.innerHTML = phStrip('workorders', w.id, 'before', r.before, ce, 'قبل', 'b') + phStrip('workorders', w.id, 'after', r.after, ce, 'بعد', 'a'); bindPhStrips(box, paint); };
  if (!isNew) paint();
  $('#frm').addEventListener('submit', async (e?: any) => { e.preventDefault();
    const cur0 = isNew ? w : ((RAW.workorders || ([] as any[])).find((x?: any) => x.id === w.id) || w);
    const d: Record<string, any> = { ...cur0, hotel:$('#w_h').value, location:$('#w_l').value.trim(), issue:$('#w_i').value.trim(), category:$('#w_c').value, priority:$('#w_p').value, assignee:$('#w_a').value.trim(), status:$('#w_s').value, doneNote:$('#w_n').value.trim() };
    if (isNew){ d.createdAt = new Date().toISOString(); d.by = ST.ME.id; d.byName = ST.ME.name || ''; }
    if (isNew || d.priority !== w.priority) d.dueAt = new Date(new Date(d.createdAt || Date.now()).getTime() + WO_PRI[d.priority] * 3600e3).toISOString();
    if (d.status === 'مكتمل' && !d.doneAt) d.doneAt = new Date().toISOString(); if (d.status !== 'مكتمل') d.doneAt = '';
    const id = w.id || newId('wo'); closeModal(); await save('workorders', id, d); toast(isNew ? `أُنشئ أمر الصيانة رقم ${d.no}` : 'حُفظ أمر الصيانة');
    if (isNew) setTimeout(() => woForm({ ...d, id }), 400); });
}

/* ---------- SOP document control ---------- */
export const DV: Record<string, any> = { q:'', dept:'' };
export function docForm(d?: any){
  const isNew = !d, ed = can('docs');
  d = d || { code:'', title:'', dept:DEPTS[0], hotel:'', version:'1.0', effective:today(), review:ymd(addDays(G.NOW, 365)), status:'ساري', url:'', history:[] };
  window.__hqiModal.open('doc', { d, isNew }); // [react-modal] src/modals/SopModals.tsx
  if (!ed) return;
  $('#frm').addEventListener('submit', async (e?: any) => { e.preventDefault(); const bt = e.target.querySelector('[type=submit]');
    const nd: Record<string, any> = { ...d, code:$('#d_c').value.trim(), title:$('#d_t').value.trim(), dept:$('#d_d').value, hotel:$('#d_h').value, version:$('#d_v').value.trim(), status:$('#d_s').value, effective:$('#d_e').value, review:$('#d_r').value, url:$('#d_u').value.trim() };
    if (!nd.title) return;
    const f = $('#d_f').files?.[0];
    if (f && f.size > 700 * 1024){ toast('الملف أكبر من 700 ك.ب. ضعي رابطه بدلاً من رفعه.'); return; }
    bt.disabled = true;
    try {
      const id = d.id || newId('dc');
      if (f){ const data = await new Promise((res?: any, rej?: any) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });
        const fid = newId('df'); await save('docfiles', fid, { data, name:f.name, type:f.type, docId:id, at:new Date().toISOString() }); nd.fileId = fid; nd.fileName = f.name; }
      if (isNew || nd.version !== d.version || f) nd.history = [...(d.history || ([] as any[])), { version:nd.version, effective:nd.effective, at:new Date().toISOString(), by:ST.ME.id, byName:ST.ME.name || '', note:$('#d_n')?.value.trim() || (isNew ? 'الإصدار الأول' : ''), fileId:nd.fileId || '' }];
      closeModal(); await save('docs', id, nd); toast('حُفظت الوثيقة');
    } catch { bt.disabled = false; }
  });
}
export async function docOpen(id?: any){
  const d = find('docs', id); if (!d) return;
  if (d.fileId){ try { const s = await ST.DB.collection('docfiles').doc(d.fileId).get(); const f = s.data(); if (f?.data){ const blob = await (await fetch((f.data as any))).blob(); const u = URL.createObjectURL(blob); const w = window.open(u, '_blank'); if (!w) await saveFile(f.name || 'document', blob); return; } } catch {} toast('تعذّر فتح الملف'); return; }
  if (d.url) window.open(d.url, '_blank', 'noopener');
}
