/* eslint-disable @typescript-eslint/no-explicit-any */
/*
 * Root cause analysis (5 whys) and its AI help.
 *
 * Moved from the legacy app.legacy.js (tools/carve.cjs) and still loosely typed (tsconfig.core.json): parameters
 * are `any`, and `as any` marks the places that need a real type.
 */

import { cwClassify, cwRoomN } from './reports';
import { closeModal, opt, toast } from './messaging';
import { capaForm } from './guests';
import { addDays } from './tasks';
import { DEPTS, tpForm } from './training';
import { find } from './events';
import { S } from '../data/collections';
import { state as ST } from '../data/session';
import { aiErrMsg, aiGenerate } from './aiFiles';
import { dayDiff, fDate, newId } from './base';
import { hName, hotels } from './domain';
import { $, esc, icon, parseD, today, ymd } from './format';
import { nextCapaNo } from './rounds';
import { PHOTOS, photoUrl, save } from './session';
import { G } from './state';

/* ---------- root cause analysis (5 Whys) ---------- */
export function rcaState(r?: any){
  if (r.status === 'مغلق') return { k:'closed', label:'تمت المتابعة', cls:'ok' };
  if (!r.followUp) return { k:'open', label:'مفتوح', cls:'neu' };
  const d = dayDiff(today(), r.followUp);
  if (d > 0) return { k:'overdue', label:`المتابعة متأخرة ${d} يوماً`, cls:'bad' };
  if (d >= -2) return { k:'near', label: d === 0 ? 'المتابعة اليوم' : `المتابعة خلال ${-d} يوم`, cls:'warn' };
  return { k:'open', label:`المتابعة ${fDate(r.followUp)}`, cls:'neu' };
}
export function rcaSource(r?: any){
  if (r.sourceType === 'شكوى'){ const c = find('complaints', r.sourceId); return c ? `شكوى · غرفة ${c.room} · ${c.category}` : 'شكوى'; }
  if (r.sourceType === 'ملاحظة'){ const a = find('capa', r.sourceId); return a ? `ملاحظة رقم ${a.no}` : 'ملاحظة'; }
  return 'مصدر آخر';
}
export const WHY_Q: any[] = ['لماذا حدثت المشكلة؟','لماذا حدث ذلك؟','ولماذا حدث ذلك؟','لماذا؟','لماذا؟ (السبب الأعمق)'];
export function rcaProblemFor(type?: any, id?: any){
  if (type === 'شكوى'){ const c = find('complaints', id); return c ? { hotel:c.hotel, problem:`${c.category}: ${c.description} (غرفة ${c.room})`, owner:c.dept } : null; }
  if (type === 'ملاحظة'){ const a = find('capa', id); return a ? { hotel:a.hotel, problem:a.observation, owner:a.owner } : null; }
  return null;
}
/* turning a finding into follow-up work: a scheduled training for the department (training plan) or an SOP update task (a corrective action
   «تحديث إجراء التشغيل» with an owner and a due date), both keeping the reference of where they came from (rcaId / aiRef) */
export const sopUpdates = (k?: any, id?: any) => S.capa.filter((a?: any) => a.sopUpd && a[k] === id), trnFrom = (k?: any, id?: any) => (S.trplan || ([] as any[])).filter((t?: any) => t[k] === id);
// the training form / SOP-update form, filled from an RCA or an approved AI recommendation
export function followTrn(src?: any){
  tpForm({ date:ymd(addDays(G.NOW, 7)), time:'10:00', duration:60, hotel:src.hotel || hotels()[0]?.id, dept:DEPTS.includes(src.dept) ? src.dept : (DEPTS[0] || ''), topic:String(src.topic || '').slice(0, 100),
    trainer:ST.ME.name || '', place:'', note:String(src.note || '').slice(0, 200), status:'مجدولة', ...(src.rcaId ? { rcaId:src.rcaId } : {}), ...(src.aiRef ? { aiRef:src.aiRef } : {}) });
}
export function followSop(src?: any){
  const nextNo = S.capa.reduce((m?: any, a?: any) => Math.max(m, Number(a.no) || 0), 0) + 1;
  capaForm({ no:nextNo, hotel:src.hotel || hotels()[0]?.id, source:'جولة', dept:src.dept || '', owner:src.owner || '', observation:`تحديث إجراء التشغيل (SOP): ${src.text}`.slice(0, 500),
    due:ymd(addDays(G.NOW, 14)), status:'مفتوحة', sopUpd:true, ...(src.rcaId ? { rcaId:src.rcaId, rcaLinked:true } : {}), ...(src.aiRef ? { aiRef:src.aiRef } : {}) });
}
export function rcaForm(r?: any, preset?: any){
  const isNew = !r;
  r = r || { date:today(), hotel:hotels()[0]?.id, sourceType:'شكوى', sourceId:'', problem:'', whys:['','','','',''], root:'', solution:'', owner:'', followUp:ymd(new Date(G.NOW.getTime()+7*864e5)), status:'مفتوح', capaId:'' };
  if (preset){ r = { ...r, ...preset }; const p = rcaProblemFor(r.sourceType, r.sourceId); if (p) r = { ...r, ...p }; }
  const linkOpts = (t?: any) => t === 'شكوى'
    ? [...S.complaints].sort((a?: any,b?: any) => b.datetime.localeCompare(a.datetime)).map((c?: any) => [c.id, `${fDate(c.datetime)} · ${hName(c.hotel)} · غرفة ${c.room} · ${c.category}`])
    : t === 'ملاحظة' ? [...S.capa].sort((a?: any,b?: any) => (b.no||0)-(a.no||0)).map((a?: any) => [a.id, `رقم ${a.no} · ${hName(a.hotel)} · ${(a.observation||'').slice(0,48)}`]) : [];
  window.__hqiModal.open('rca', { r, isNew }); // [react-modal] src/modals/CapaModals.tsx
  $('#x_t').addEventListener('change', () => {
    const t = $('#x_t').value;
    $('#x_lw').hidden = t === 'أخرى';
    $('#x_lw').firstChild.textContent = t === 'ملاحظة' ? 'الملاحظة (إجراء تصحيحي)' : 'الشكوى';
    $('#x_l').innerHTML = `<option value="">اختاري…</option>` + opt(linkOpts(t), '');
    if ($('#x_cw')) $('#x_cw').hidden = t === 'ملاحظة';
  });
  // new photos wait in memory and are uploaded with the save
  const newPh: Record<string, any> = { b:[], a:[] }, addPh = (k?: any, files?: any) => { [...files].forEach(async (f?: any) => { try { const d = await photoUrl(f); newPh[k].push(d); $(k === 'b' ? '#x_phb' : '#x_pha').insertAdjacentHTML('beforeend', `<span class="thumb"><img src="${d}" alt=""></span>`); } catch { toast('تعذّر قراءة الصورة'); } }); };
  $('#x_fb').addEventListener('change', (e?: any) => { addPh('b', e.target.files); e.target.value = ''; }); $('#x_fa').addEventListener('change', (e?: any) => { addPh('a', e.target.files); e.target.value = ''; });
  const paintHist = () => { const h = rcaHistory($('#x_t').value, $('#x_l').value, $('#x_h').value); $('#x_hist').innerHTML = h.txt ? `<details class="rca-hist"><summary>${icon('list')}سجل سابق مرتبط: ${esc(h.sum)}</summary><pre>${esc(h.txt)}</pre></details>` : ''; };
  paintHist(); $('#x_l').addEventListener('change', paintHist);
  $('#x_ai')?.addEventListener('click', async () => { if (ST.ROLE !== 'quality') return; const btn = $('#x_ai'), st = $('#x_ais'); btn.disabled = true; st.textContent = 'جارٍ التحليل… قد يستغرق حتى 30 ثانية.';
    try { const j = await rcaAi({ type:$('#x_t').value, id:$('#x_l').value, hotel:$('#x_h').value, problem:$('#x_p').value.trim() });
      (j.whys || ([] as any[])).slice(0, 5).forEach((w?: any, i?: any) => { if (w) $('#x_w' + i).value = w; });
      if (j.root) $('#x_r').value = j.root; if (j.corrective) $('#x_s').value = j.corrective; if (j.preventive) $('#x_pv').value = j.preventive; if (j.owner && !$('#x_o').value.trim()) $('#x_o').value = j.owner;
      st.innerHTML = `<b class="ok-t">تمت الكتابة.</b> ${esc(j.pattern || 'راجعي النص وعدّلي ما يلزم قبل الحفظ.')}`;
    } catch (er){ st.innerHTML = `<b class="bad">${esc(aiErrMsg(er))}</b>`; } finally { btn.disabled = false; } });
  let auto = '';
  $('#x_l').addEventListener('change', () => {
    const p = rcaProblemFor($('#x_t').value, $('#x_l').value); if (!p) return;
    if (!$('#x_p').value.trim() || $('#x_p').value === auto){ $('#x_p').value = p.problem; auto = p.problem; }
    $('#x_h').value = p.hotel; if (!$('#x_o').value.trim()) $('#x_o').value = p.owner || '';
  });
  $('#frm').addEventListener('submit', async (e?: any) => {
    e.preventDefault();
    const t = $('#x_t').value;
    const d: Record<string, any> = { ...r, sourceType:t, sourceId: t === 'أخرى' ? '' : $('#x_l').value, hotel:$('#x_h').value, date:$('#x_d').value, problem:$('#x_p').value.trim(),
      whys:[0,1,2,3,4].map((i?: any) => $('#x_w'+i).value.trim()), root:$('#x_r').value.trim(), solution:$('#x_s').value.trim(), prevention:$('#x_pv').value.trim(), owner:$('#x_o').value.trim(),
      followUp:$('#x_f').value, status:$('#x_st').value, dept:$('#x_dp').value };
    if (d.status === 'مغلق' && r.status !== 'مغلق') d.closedAt = new Date().toISOString();
    // waiting for the department's input, the analysis can be saved before the «why» answers
    if (!d.whys[0] && !(d.dept && !d.deptInput && d.status !== 'مغلق')){ toast('أجيبي عن «لماذا» الأولى على الأقل'); $('#x_w0').focus(); return; }
    if (d.status === 'مغلق' && (!d.root || !d.solution)){ toast('اكتبي السبب الحقيقي والحل قبل الإغلاق'); (d.root ? $('#x_s') : $('#x_r')).focus(); return; }
    if (t === 'ملاحظة' && d.sourceId) d.capaId = d.capaId || d.sourceId;
    if (!d.capaId && $('#x_c')?.checked && t !== 'ملاحظة'){
      const src = t === 'شكوى' ? find('complaints', d.sourceId) : null;
      const cid = newId('a'), no = nextCapaNo();
      save('capa', cid, { no, hotel:d.hotel, dept: src?.dept || d.owner, observation:`السبب الجذري: ${d.root} — الحل: ${d.solution}`, source: t === 'شكوى' ? 'شكوى' : 'جولة',
        owner:d.owner, due:d.followUp, status:'مفتوحة', closedAt:'', rcaLinked:true }).catch(() => {});
      d.capaId = cid; toast(`أُنشئ الإجراء التصحيحي رقم ${no}`);
    }
    closeModal();
    // upload the new photos, then keep their ids on the analysis
    for (const [k, f] of [['b', 'photosBefore'], ['a', 'photosAfter']]) for (const data of newPh[k]){ try { const pid = newId('ph'); PHOTOS[pid] = data; await save('photos', pid, { data, hotel:d.hotel, rcaId:r.id || '', kind: k === 'b' ? 'before' : 'after', createdAt:new Date().toISOString() }); d[f] = [...(d[f] || ([] as any[])), pid]; } catch { toast('تعذّر رفع إحدى الصور'); } }
    await save('rca', r.id || newId('rc'), d); toast('حُفظ التحليل');
  });
}

/* ---------- AI help for root cause analysis: the complaint, the earlier complaints on the same room or type, and the earlier analyses ---------- */
export function rcaHistory(type?: any, id?: any, hotel?: any){
  const c = type === 'شكوى' ? find('complaints', id) : null, a = type === 'ملاحظة' ? find('capa', id) : null;
  const room = c ? cwRoomN(c).room : '', cat = c ? cwClassify(c)[1] : '', since = ymd(addDays(G.NOW, -180));
  const same = c ? S.complaints.filter((x?: any) => x.id !== c.id && x.hotel === c.hotel && (x.datetime || '') >= since && ((room && cwRoomN(x).room === room) || cwClassify(x)[1] === cat)).sort((p?: any, q?: any) => (q.datetime || '').localeCompare(p.datetime || '')).slice(0, 12) : [];
  const rcas = S.rca.filter((x?: any) => x.id && (x.hotel === hotel || !hotel) && (x.root || x.solution) && (!c || (x.problem || '').includes(room) || (cat && (x.problem || '').includes(cat.split(' ')[0])))).slice(0, 6);
  const lines: any[] = [...same.map((x?: any) => `- ${String(x.datetime || '').slice(0, 10)} غرفة ${cwRoomN(x).room}: ${x.description || ''}${x.action ? ' ← ' + x.action : ''}`), ...rcas.map((x?: any) => `- تحليل سابق: ${x.problem || ''} | السبب: ${x.root || ''} | الحل: ${x.solution || ''}${x.prevention ? ' | الوقاية: ' + x.prevention : ''}`)];
  const rr = room ? same.filter((x?: any) => cwRoomN(x).room === room).length : 0;
  return { c, a, room, cat, same, rcas, txt:lines.join('\n'), sum: lines.length ? `${rr ? `${rr} شكوى سابقة على الغرفة ${room}، ` : ''}${same.length - rr ? `${same.length - rr} شكوى من نفس النوع، ` : ''}${rcas.length ? `${rcas.length} تحليل سابق` : ''}`.replace(/، $/, '') : '' };
}
export async function rcaAi({ type, id, hotel, problem }: any){
  const h = rcaHistory(type, id, hotel), c = h.c;
  const prompt = `أنت خبير جودة في فندق. اكتب تحليل سبب جذري بأسلوب «لماذا؟ خمس مرات» بالعربية الفصحى المهنية الموجزة لهذه المشكلة.
المشكلة: ${problem || (c ? c.description : '') || h.a?.observation || ''}
${c ? `تفاصيل الشكوى: الغرفة ${h.room || c.room || '—'}، النوع ${h.cat}، القسم ${c.dept || '—'}، الإجراء المتخذ ${c.action || '—'}، رضا الضيف ${c.guestSat || '—'}.` : ''}
${h.txt ? `السجل السابق المرتبط (شكاوى وتحليلات سابقة على نفس الغرفة أو النوع):\n${h.txt}` : 'لا يوجد سجل سابق مرتبط.'}
استفد من السجل: إذا تكرر نفس السبب أو فشل حل سابق فاذكر ذلك، واقترح حلاً يعالج السبب لا العَرَض.
أعد JSON فقط:
{"whys":["لماذا 1","لماذا 2","لماذا 3","لماذا 4","لماذا 5"],"root":"السبب الجذري في جملة","corrective":"الإجراء التصحيحي العاجل لهذه الحالة","preventive":"الإجراء الوقائي حتى لا يتكرر (صيانة دورية، تدريب، تعديل إجراء…)","owner":"القسم المسؤول","pattern":"ملاحظة قصيرة عن التكرار إن وجد، وإلا فارغ"}
لا تخترع أرقاماً أو أسماء غير موجودة. كل حقل جملة أو جملتان.`;
  const raw = await aiGenerate([prompt]); try { return JSON.parse(raw); } catch { return JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)); }
}
// a complaint on a room that already had a complaint in the last 30 days opens a root cause analysis by itself (once per room while it is open)
// «نفس المشكلة»: the complaint's main problem (AC, plumbing, cleaning…) read from its description, else its own type
export const rcaProb = (c?: any) => { const [cat, sub] = cwClassify(c); return sub || (cat === 'أخرى' ? c.category || 'أخرى' : cat); };
export const rcaFor = (hid?: any, room?: any, prob?: any) => (S.rca || ([] as any[])).filter((x?: any) => x.hotel === hid && x.autoRoom === room && (!x.autoProb || x.autoProb === prob));
// the same problem twice or more on the same room within 30 days
export function rcaRepeats(days: any = 30){
  const since = ymd(addDays(G.NOW, -days)), g: Record<string, any> = {};
  (S.complaints || ([] as any[])).filter((c?: any) => c.room && (c.datetime || '').slice(0, 10) >= since).forEach((c?: any) => { const room = cwRoomN(c).room; if (!room) return; const prob = rcaProb(c), k = `${c.hotel}|${room}|${prob}`;
    (g[k] = g[k] || { hotel:c.hotel, room, prob, list:[] }).list.push(c); });
  return Object.values(g).filter((x?: any) => x.list.length >= 2).map((x?: any) => { x.list.sort((a?: any, b?: any) => (a.datetime || '').localeCompare(b.datetime || '')); const rs = rcaFor(x.hotel, x.room, x.prob);
    return { ...x, last:x.list.at(-1), rca:rs.find((r?: any) => r.status !== 'مغلق') || rs.sort((a?: any, b?: any) => (b.createdAt || '').localeCompare(a.createdAt || ''))[0] || null }; })
    .sort((a?: any, b?: any) => (b.last.datetime || '').localeCompare(a.last.datetime || ''));
}
export async function rcaAutoForRoom(c?: any, cid?: any, done?: any){
  try { if (!c || !c.room || ST.ROLE !== 'quality') return; // the analysis is the quality manager's: it opens under that account only
    const room = cwRoomN(c).room, prob = rcaProb(c), d = String(c.datetime || '').slice(0, 10), since = ymd(addDays(parseD(d || today()), -30));
    const prev = S.complaints.filter((x?: any) => x.id !== cid && x.hotel === c.hotel && cwRoomN(x).room === room && rcaProb(x) === prob && (x.datetime || '').slice(0, 10) >= since && (x.datetime || '').slice(0, 10) <= d);
    if (!prev.length) return;
    // one analysis per room and problem: none while one is open, and a closed one counts until the problem comes back after it
    const ex = rcaFor(c.hotel, room, prob), key = c.hotel + '|' + room + '|' + prob;
    if (ex.some((x?: any) => x.status !== 'مغلق' || (x.createdAt || '') >= String(c.createdAt || c.datetime || '')) || done?.has(key)) return; done?.add(key);
    const id = newId('rc'), p0 = prev.sort((a?: any, b?: any) => (b.datetime || '').localeCompare(a.datetime || ''))[0];
    await save('rca', id, { date:today(), hotel:c.hotel, sourceType:'شكوى', sourceId:cid || '', problem:`تكرار «${prob}» على الغرفة ${room}: ${c.description || c.category || ''}`, whys:['', '', '', '', ''], root:'', solution:'', prevention:'',
      owner:c.dept || '', dept:DEPTS.includes(c.dept) ? c.dept : '', followUp:ymd(addDays(G.NOW, 3)), status:'مفتوح', capaId:'', auto:true, autoRoom:room, autoProb:prob,
      autoWhy:`«${prob}» تكرر على الغرفة ${room}: ${prev.length + 1} شكاوى خلال 30 يوماً (آخرها قبل هذه: ${String(p0.datetime || '').slice(0, 10)} — ${p0.description || ''})`, createdAt:new Date().toISOString() });
    toast(`فُتح تحليل سبب جذري تلقائياً: «${prob}» تكرر على الغرفة ${room}`);
  } catch (e){ console.warn('auto rca', e); }
}
export async function rcaAutoScan(){
  if (!ST.loaded || ST.ROLE !== 'quality' || Date.now() - G.RCA_SCAN_AT < 60e3) return; G.RCA_SCAN_AT = Date.now();
  const done = new Set(); for (const g of rcaRepeats()) if (!g.rca || (g.rca.status === 'مغلق' && (g.rca.createdAt || '') < String(g.last.createdAt || g.last.datetime || ''))) await rcaAutoForRoom(g.last, g.last.id, done);
}
