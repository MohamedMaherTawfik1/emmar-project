/* eslint-disable @typescript-eslint/no-explicit-any */
/*
 * «ملاحظات قسمي»: what a department head answers.
 *
 * Moved from the legacy app.legacy.js (tools/carve.cjs) and still loosely typed (tsconfig.core.json): parameters
 * are `any`, and `as any` marks the places that need a real type.
 */

import { cDept, closeModal, toast } from './messaging';
import { roleDefs } from './accounts';
import { S } from '../data/collections';
import { state as ST } from '../data/session';
import { newId } from './base';
import { $, today } from './format';
import { PHOTOS, actingDeleg, delegIn, patch, photoUrl, save } from './session';
import { DEPTS } from './training';

/* ---------- «ملاحظات قسمي»: a department head answers the findings and corrective actions of their department (hotel-scoped) ---------- */
export const myDept = () => String((actingDeleg() ? delegIn().dept : ST.MEMBER?.dept) || roleDefs()[ST.ROLE]?.dept || '').trim();
export const myDeptItems = () => { const d = myDept(); return d ? S.capa.filter((c?: any) => String(c.dept || '').trim() === d) : []; };
// the review items that belong to a department (a department not listed matches items that carry its name)
export const DEPT_REV: any[] = [[/صيان|هندس/, ['الصيانة', 'التكييف', 'الإنترنت', 'المرافق', 'صيانة']], [/تدبير|نظاف/, ['نظافة الغرف', 'النظافة']], [/أمامي|استقبال/, ['الاستقبال وتسجيل الدخول', 'تسجيل الدخول', 'الموظفون', 'الموظفون والخدمة']],
  [/أغذية|مطبخ|مطعم/, ['الإفطار', 'الطعام والمطعم', 'الطعام والإفطار']], [/أمن|سلامة/, ['الهدوء والإزعاج']]];
export const deptRevItems = (d?: any) => (DEPT_REV.find(([re]: any) => re.test(d)) || [, []])[1];
export const myDeptComplaints = () => { const d = myDept(); return d ? S.complaints.filter((c?: any) => cDept(c) === d) : []; };
export const myDeptReviews = () => { const d = myDept(), its = deptRevItems(d); return d ? S.reviews.filter((r?: any) => { const it = String(r.item || '').trim(); return it && (its.includes(it) || it.includes(d) || d.includes(it)); }) : []; };
export const DF: Record<string, any> = { tab:'open', sec:'f', id:null, fold:'' };
// the department's findings in folders: one per walk or round they came from, the rest together
export const dfFoldKey = (c?: any) => c.walkId ? 'w:' + c.walkId : c.auditId ? 'a:' + c.auditId : 'x';
export function dfFolders(all?: any){
  const G: Record<string, any> = {}; all.forEach((c?: any) => (G[dfFoldKey(c)] = G[dfFoldKey(c)] || ([] as any[])).push(c));
  return Object.entries(G).map(([k, l]: any) => { const w = k[0] === 'w' ? (S.walks || ([] as any[])).find((x?: any) => x.id === k.slice(2)) : null, a = k[0] === 'a' ? (S.audits || ([] as any[])).find((x?: any) => x.id === k.slice(2)) : null;
    const closed = l.filter((c?: any) => c.status === 'مغلقة').length, replied = l.filter((c?: any) => c.status !== 'مغلقة' && c.deptStatus === 'تم').length, wait = l.filter((c?: any) => c.status !== 'مغلقة' && c.deptStatus !== 'تم').length;
    const late = l.filter((c?: any) => c.status !== 'مغلقة' && c.due && c.due < today()).length, date = w?.date || a?.date || l.map((c?: any) => String(c.createdAt || c.due || '').slice(0, 10)).sort().pop() || '';
    return { k, l, title:w ? (w.title || 'جولة ملاحظات') : a ? (a.title || 'جولة') : 'إجراءات أخرى', hotel:(w || a || l[0]).hotel, date, by:w?.byName || a?.byName || '', kind:w ? 'جولة ملاحظات' : a ? 'جولة ميدانية' : '',
      closed, replied, wait, late, pct:Math.round((closed + replied) / l.length * 100) }; })
    .sort((x?: any, y?: any) => ((y.wait > 0) as any) - ((x.wait > 0) as any) || String(y.date).localeCompare(String(x.date)));
}
// the department taking part in a root-cause analysis: chosen in the form, or the owner when it is a department name
export const rcaDept = (r?: any) => String(r.dept || (DEPTS.includes(String(r.owner || '').trim()) ? String(r.owner).trim() : '')).trim();
export const myDeptRca = () => { const d = myDept(); return d ? S.rca.filter((r?: any) => rcaDept(r) === d) : []; };
export function rcaDeptForm(id?: any){
  const r = S.rca.find((x?: any) => x.id === id); if (!r) return; const x = r.deptInput || ({} as any);
  window.__hqiModal.open('rcaDept', { r }); // [react-modal] src/modals/CapaModals.tsx
}
export async function rcaDeptSave(btn?: any){
  const r = S.rca.find((x?: any) => x.id === btn.dataset.id); if (!r) return;
  const v: Record<string, any> = { what:$('#rd_w').value.trim().slice(0, 800), causes:$('#rd_c').value.trim().slice(0, 800), proposal:$('#rd_p').value.trim().slice(0, 800) };
  if (!v.what && !v.causes){ $('#rd_st').innerHTML = '<b class="bad">اكتب ما حدث أو الأسباب على الأقل</b>'; return; }
  btn.disabled = true;
  try { await patch('rca', r.id, { deptInput:{ ...v, by:ST.ME.id || '', byName:ST.ME.name || '', at:new Date().toISOString() } }); closeModal(); toast('أُرسلت مشاركة القسم لإدارة الجودة'); }
  catch { btn.disabled = false; }
}
export function deptReplyForm(id?: any){
  const c = S.capa.find((x?: any) => x.id === id); if (!c) return;
  window.__hqiModal.open('deptReply', { c }); // [react-modal] src/modals/CapaModals.tsx
  const sync = () => { $('#dr_ew').style.display = $('#dr_s').value === 'جاري' ? '' : 'none'; }; $('#dr_s').addEventListener('change', sync); sync();
}
export async function deptReplySave(btn?: any){
  const id = btn.dataset.id, c = S.capa.find((x?: any) => x.id === id); if (!c) return;
  const st = $('#dr_s').value, eta = $('#dr_e').value, note = $('#dr_n').value.trim().slice(0, 300), f = $('#dr_p').files[0];
  if (st === 'جاري' && !eta){ $('#dr_st').innerHTML = '<b class="bad">حدّد موعد الإنجاز المتوقع</b>'; return; }
  btn.disabled = true;
  try {
    const now = new Date().toISOString(), upd: Record<string, any> = { deptStatus:st, deptNote:note, deptEta: st === 'جاري' ? eta : '', deptAt:now, deptBy:ST.ME.name || '' };
    if (f){ const data = await photoUrl(f), pid = newId('ph'); PHOTOS[pid] = data;
      await save('photos', pid, { data, hotel:c.hotel, capaId:id, kind:'after', createdAt:now });
      Object.assign(upd, { afterPhotos:[...(c.afterPhotos || ([] as any[])), pid], afterAt:now, afterBy:ST.ME.id || '', afterByName:ST.ME.name || '' }); }
    await patch('capa', id, upd); closeModal(); toast(st === 'تم' ? 'أُرسل الرد، وسيتحقق فريق الجودة ويغلق' : 'حُفظ الموعد');
  } catch (e){ console.warn(e); btn.disabled = false; $('#dr_st').innerHTML = '<b class="bad">تعذّر الحفظ' + (e?.code ? ' (' + e.code + ')' : '') + '</b>'; }
}
