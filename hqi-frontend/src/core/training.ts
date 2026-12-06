/* eslint-disable @typescript-eslint/no-explicit-any */
/*
 * Training: sessions, the monthly plan, development paths and requests, department SOP training reports, staff training files.
 *
 * Moved from the legacy app.legacy.js (tools/carve.cjs) and still loosely typed (tsconfig.core.json): parameters
 * are `any`, and `as any` marks the places that need a real type.
 */

import { xcState } from './complaints';
import { cmpState, woState } from './operations';
import { myDept, myDeptItems } from './dept';
import { blobB64 } from './guests';
import { LIBS, loadLib, nodesToPdf, paperHead, weekSun } from './reports';
import { can, canSee, soprOn } from './accounts';
import { inM, r1, shiftMonth } from './kpi';
import { closeModal, toast, worker } from './messaging';
import { FREQ, MT, addDays, isWork, mtDue, mtPeriod, mtRow, mtState, myTasks } from './tasks';
import { RAW, S } from '../data/collections';
import { state as ST } from '../data/session';
import { brandName, fDate, fDateY, logoImg, newId } from './base';
import { aState, blocksFor, cState, hName, hotels, monthName, openC, unreplied } from './domain';
import { $, esc, icon, pad, parseD, today, ymd } from './format';
import { F, NAV_GROUPS, VIEWS, navHidden, updateView, viewAllowed } from './nav';
import { deptEmails, loadPhotoData, sopLate, toJpeg, urlData } from './rounds';
import { PHOTOS, PIXEL, del, patch, save, saveFile } from './session';
import { G } from './state';

/* ---------- training log ---------- */
export const DEPTS: any[] = ['المكتب الأمامي','الإشراف الداخلي','الأغذية والمشروبات','المطبخ','الهندسة والصيانة','الأمن والسلامة'];
export const DEF_DEPTS = DEPTS.slice();
export function improvement(t?: any){
  const b = Number(t.before), a = Number(t.after);
  if (!isFinite(b) || !isFinite(a) || t.before === '' || t.after === '') return null;
  const pts = Math.round((a - b)*10)/10;
  return { pts, rel: b > 0 ? Math.round((a - b)/b*1000)/10 : null, cls: pts > 0 ? 'up' : pts < 0 ? 'down' : 'flat' };
}
export const signed = (n?: any) => (n > 0 ? '+' : '') + n;
export function lastSopAudit(hotel?: any, dept?: any){
  return S.audits.filter((a?: any) => a.kind === 'sop' && a.hotel === hotel && a.dept === dept && a.pct != null).sort((x?: any,y?: any) => y.date.localeCompare(x.date))[0];
}

/* ---------- «التدريب»: sessions with their trainees (engagement, teamwork, test), the training agreement emailed to each department's
   direct manager after the session, an employee training profile (courses, hours, points, level, engagement, new-employee path),
   and the training settings kept by the training manager (settings/training: { eng:[5 labels], path:[{t,d}], mgr:{dept:email} }).
   trainings/{id}: { date, hotel, dept, sop (course), trainer, method, people:[{ n, d, e (1–5), tm, q }], attendees, duration, before, after, agreement:{ dept:{ at, to } } } */
export const TRN_ENG_DEF: any[] = ['لم يشارك', 'ضعيفة', 'متوسطة', 'فعالة', 'ممتازة'];
export const TRN_TEAM: any[] = ['متعاون', 'محايد', 'يحتاج تحسين'];
export const TRN_PATH_DEF: any[] = [{ t:'البرنامج التعريفي', d:14 }, { t:'الخدمة الرائعة', d:30 }, { t:'التفاعل مع الضيف', d:30 }, { t:'حل المشاكل', d:60 }];
export const TRN_METHODS: any[] = ['نظري', 'عملي', 'نظري وعملي'];
export const trnCfg = () => (RAW.settings || ([] as any[])).find((x?: any) => x.id === 'training') || ({} as any);
export const trnEng = () => { const l = trnCfg().eng; return Array.isArray(l) && l.length === 5 && l.every(Boolean) ? l : TRN_ENG_DEF; };
export const trnPath = () => { const l = trnCfg().path; return Array.isArray(l) && l.length ? l.filter((x?: any) => x && x.t) : TRN_PATH_DEF; };
// progress kept by the training manager (settings/training.prog): { pathId: { personKey: { name, hotel, dept, start, st:{ stageIndex:{ done, note } } } } }
// pathId «new» is the new employee path; development paths are settings/training.dpaths [{ id, t, dept, desc, stages:[{ t, d }] }]
export const trnProg = (pid?: any, key?: any) => ((trnCfg().prog || ({} as any))[pid] || ({} as any))[key] || ({} as any);
export const trnDPaths = () => (Array.isArray(trnCfg().dpaths) ? trnCfg().dpaths : []).filter((x?: any) => x && x.id && x.t);
export const trnPathOf = (pid?: any) => pid === 'new' ? { id:'new', t:'مسار الموظف الجديد', stages:trnPath() } : trnDPaths().find((x?: any) => x.id === pid);
// one stage is done when a session with the stage name was attended, or the training manager marked it done
export function trnStages(pid?: any, key?: any, rec?: any){
  const P = trnPathOf(pid), pr = trnProg(pid, key).st || ({} as any);
  return (P?.stages || ([] as any[])).map((st?: any, i?: any) => { const r = (rec || ([] as any[])).find((r?: any) => trnNorm(r.t.sop).includes(trnNorm(st.t))), m = pr[i] || ({} as any);
    return { ...st, i, done:!!(r || m.done), date:r?.t.date || m.done || '', auto:!!r, note:m.note || '' }; });
}
export async function trnCfgSave(part?: any){ await save('settings', 'training', { ...trnCfg(), ...part }); }
export const trnMgr = (d?: any) => String((trnCfg().mgr || ({} as any))[d] || (typeof deptEmails === 'function' ? deptEmails()[d] : '') || '');
export const trnNorm = (v?: any) => String(v || '').replace(/[ً-ْ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim().toLowerCase();
export const trnPts = (p?: any) => 10 + Math.max(0, (Number(p.e) || 3) - 1) * 2.5 + (Number(p.q) >= 80 ? 10 : 0);
export const TRN_LV: any[] = [['لم يبدأ', 'neu'], ['مبتدئ', 'warn'], ['متوسط', 'warn'], ['متمكّن', 'ok'], ['خبير', 'ok']];
export const TRN: Record<string, any> = { tab:'s', q:'' };
// «الموظفون» moved to its own page «ملفات تدريب الموظفين»
// one profile per employee and hotel, built from every session that lists them
export function trnPeople(){
  const m: Record<string, any> = {}, d30 = ymd(addDays(G.NOW, -29));
  S.trainings.forEach((t?: any) => (t.people || ([] as any[])).forEach((p?: any) => { if (!String(p.n || '').trim()) return; const k = trnNorm(p.n) + '|' + t.hotel;
    (m[k] = m[k] || { key:k, name:String(p.n).trim(), dept:p.d || t.dept, hotel:t.hotel, rec:[] }).rec.push({ t, p }); }));
  return Object.values(m).map((x?: any) => {
    const rec = x.rec.sort((a?: any, b?: any) => String(a.t.date || '').localeCompare(String(b.t.date || ''))), n = rec.length;
    const eng = rec.map((r?: any) => Number(r.p.e)).filter((v?: any) => v > 0), engAvg = eng.length ? eng.reduce((a?: any, b?: any) => a + b, 0) / eng.length : null;
    const qz = rec.filter((r?: any) => r.p.q !== '' && r.p.q != null && Number(r.p.q) >= 0).map((r?: any) => Number(r.p.q));
    const path = trnStages('new', x.key, rec);
    const pathDone = path.filter((p?: any) => p.done).length;
    let lv = n === 0 ? 0 : n <= 2 ? 1 : n <= 5 ? 2 : 3; if (n >= 10 && (engAvg || 0) >= 4) lv = 4; if (path.length && pathDone === path.length) lv = Math.max(lv, 3);
    return { ...x, rec, n, hours:Math.round(rec.reduce((a?: any, r?: any) => a + (Number(r.t.duration) || 0), 0) / 6) / 10, engAvg, engPct:engAvg == null ? null : Math.round(engAvg / 5 * 100),
      q0:qz.length ? qz[0] : null, q1:qz.length ? qz[qz.length - 1] : null, pts:Math.round(rec.reduce((a?: any, r?: any) => a + trnPts(r.p), 0)), pts30:Math.round(rec.filter((r?: any) => (r.t.date || '') >= d30).reduce((a?: any, r?: any) => a + trnPts(r.p), 0)),
      coop:rec.filter((r?: any) => r.p.tm === 'متعاون').length, need:rec.filter((r?: any) => r.p.tm === 'يحتاج تحسين' || Number(r.p.e) <= 2).length, path, pathDone, lv, last:rec.length ? rec[rec.length - 1].t.date : '' };
  });
}
export const trnCertCell = (p?: any) => p.c === 'yes' ? `<span class="pill ok">يستحق${p.certNo ? ` · <b class="num" dir="ltr">${esc(p.certNo)}</b>` : ''}</span>${p.cert ? ` <button type="button" class="btn sm ghost" data-act="tr-cert" data-pid="${esc(p.cert)}">${icon('note')}الشهادة</button>` : ' <small class="muted">لم تُرفق</small>'}`
  : p.c === 'no' ? '<span class="pill bad">لا يستحق</span>' : '—';
export async function trnCertView(pid?: any){
  const d = await loadPhotoData(pid); if (!d || d === PIXEL){ toast('تعذّر فتح الشهادة'); return; }
  const pdf = /^data:application\/pdf/i.test(d); let url = d;
  if (pdf){ try { url = URL.createObjectURL(await (await fetch(d)).blob()); } catch {} }
  window.__hqiModal.open('trnCert', { url, pdf, d }); // [react-modal] src/modals/TrainingModals.tsx
}
export const trnGauge = (v?: any, l?: any) => `<div class="tg" style="--p:${v == null ? 0 : Math.max(0, Math.min(100, v))}"><div class="tg-a"></div><b class="num">${v == null ? '—' : v + '%'}</b><small>${esc(l)}</small></div>`;
export function trnProfile(x?: any){
  const E = trnEng(), lvl = TRN_LV[x.lv];
  return `<div class="tp-head"><span class="tp-av">${esc(x.name.trim().split(/\s+/).map((w?: any) => w.replace(/^ال(?=..)/, '')[0]).slice(0, 2).join(' '))}</span><div><b>${esc(x.name)}</b><small>${esc(x.dept || '')} · ${esc(hName(x.hotel))}</small></div><span class="pill ${lvl[1]}" style="margin-inline-start:auto">${esc(lvl[0])}</span></div>
    <div class="tp-stats"><div><b class="num">${x.n}</b><small>دورة حضرها · <span class="num">${x.hours}</span> ساعة</small></div><div><b class="num">${x.last ? esc(fDate(x.last)) : '—'}</b><small>آخر تدريب</small></div><div><b class="num">${x.pts30}</b><small>نقاط آخر 30 يوماً · المجموع <span class="num">${x.pts}</span></small></div></div>
    <div class="tp-sec"><h4>${icon('book')}ملف المعرفة</h4><div class="tp-row">${trnGauge(x.q0, 'أول اختبار')}${trnGauge(x.q1, 'آخر اختبار')}
      <div class="tp-lv">${TRN_LV.map(([l]: any, i?: any) => `<div class="${i === x.lv ? 'on' : i < x.lv ? 'past' : ''}"><i></i><span>${esc(l)}</span></div>`).join('')}</div></div></div>
    <div class="tp-sec"><h4>${icon('user')}ملف التفاعل</h4><div class="tp-row">${trnGauge(x.engPct, 'متوسط درجة التفاعل')}
      <div class="tp-beh"><div class="ok-t">${icon('check')}<b class="num">${x.coop}</b> متعاون في العمل الجماعي</div><div class="bad-t">${icon('alert')}<b class="num">${x.need}</b> يحتاج تحسين</div>
        <div class="note">${x.engAvg == null ? 'لا توجد درجات تفاعل بعد' : `المتوسط: ${esc(E[Math.round(x.engAvg) - 1] || '')} (<span class="num">${r1(x.engAvg)}</span> من 5)`}</div></div></div></div>
    <div class="tp-sec"><h4>${icon('flag')}مسار الموظف الجديد<span class="meta num">${x.pathDone} من ${x.path.length}</span></h4><div class="tp-bar"><i style="width:${x.path.length ? Math.round(x.pathDone / x.path.length * 100) : 0}%"></i></div>
      <ol class="tp-path">${x.path.map((st?: any, i?: any) => `<li class="${st.done ? 'done' : ''}"><span class="num">${pad(i + 1)}</span><div><b>${esc(st.t)}</b><small>${st.done ? `أُنجز ${esc(fDate(st.date))}` : `خلال <span class="num">${esc(st.d)}</span> يوماً من التعيين`}</small></div>${st.done ? icon('check') : ''}</li>`).join('')}</ol></div>
    <div class="tp-sec"><h4>${icon('training')}الدورات</h4><div class="tbl-wrap"><table class="sla-t"><thead><tr><th>التاريخ</th><th>الدورة</th><th>درجة التفاعل</th><th>العمل الجماعي</th><th>الاختبار</th><th>الشهادة</th></tr></thead><tbody>
      ${x.rec.slice().reverse().map(({ t, p }: any) => `<tr><td class="num">${esc(fDate(t.date))}</td><td>${esc(t.sop || '')}</td><td>${p.e ? esc(E[Number(p.e) - 1] || '') : '—'}</td><td>${esc(p.tm || '—')}</td><td class="num">${p.q !== '' && p.q != null ? esc(p.q) + '%' : '—'}</td><td>${trnCertCell(p)}</td></tr>`).join('')}</tbody></table></div></div>`;
}
// the department's SOP report for this training (filed from the plan) marks it done
export const tpRep = (x?: any) => (S.trreports || ([] as any[])).find((r?: any) => r.planId === x.id);
export const tpIsDone = (x?: any) => x.status === 'منفذة' || !!tpRep(x);
export const tpState = (x?: any) => x.status === 'ملغاة' ? ['neu', 'ملغاة'] : tpIsDone(x) ? ['ok', 'منفذة'] : (x.date || '') < today() ? ['bad', 'متأخر: بلا تقرير']
  : x.date === today() ? ['warn', 'اليوم'] : (x.date || '') <= ymd(addDays(G.NOW, 3)) ? ['warn', 'قريباً'] : ['warn', 'مجدولة'];
// trainings of the last 60 days that passed their date with no report (all departments for the training manager, the account's own for a department)
// a plan the training manager has not sent yet («مسودة») stays with them; the department sees it after «إرسال للقسم»
export const tpSent = (x?: any) => !x.draft;
export const tpLate = (dept?: any) => (S.trplan || ([] as any[])).filter((x?: any) => (!dept || tpSent(x)) && x.status !== 'ملغاة' && !tpIsDone(x) && (x.date || '') < today() && (x.date || '') >= ymd(addDays(G.NOW, -60)) && (!dept || x.dept === dept));
export function tpRows(m?: any, opts: any = {}){ return (S.trplan || ([] as any[])).filter((x?: any) => (!m || (x.date || '').slice(0, 7) === m) && (!opts.dept || x.dept === opts.dept) && (!F.t?.hotel || opts.all || x.hotel === F.t.hotel) && (!F.t?.dept || opts.all || x.dept === F.t.dept))
  .sort((a?: any, b?: any) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)); }
export function tpItem(x?: any, ed?: any){
  const [cls, lbl] = tpState(x), rp = tpRep(x), dep = ed === 'dept';
  return `<div class="tp-it ${cls}"><div class="tp-d"><b class="num">${esc(String(x.date || '').slice(8, 10))}</b><small>${esc(fDate(x.date).replace(/^\d+\s*/, ''))}</small></div>
    <div class="tp-b"><b>${esc(x.topic || '')}${x.ref ? ` <span class="mut num">(${esc(x.ref)})</span>` : ''}</b><small>${esc(x.dept || '')} · ${esc(hName(x.hotel))}${x.method ? ' · ' + esc(x.method) : ''}${x.time ? ` · <span class="num">${esc(x.time)}</span>` : ''}${x.duration ? ` · <span class="num">${esc(x.duration)}</span> دقيقة` : ''}${x.trainer ? ` · المدرب: ${esc(x.trainer)}` : ''}${x.place ? ` · ${esc(x.place)}` : ''}</small>${x.note ? `<small class="note">${esc(x.note)}</small>` : ''}</div>
    <span class="pill ${cls}">${esc(lbl)}</span>${x.draft && !dep ? '<span class="pill neu">مسودة: لم تُرسل</span>' : ''}${rp ? `<span class="row-btns"><button class="btn sm" data-act="sopr-ppt" data-id="${rp.id}">${icon('download')}تقرير القسم</button></span>` : ''}
    ${dep && !rp && x.status !== 'ملغاة' && !tpIsDone(x) ? `<span class="row-btns"><button class="btn sm pri" data-act="tp-rep" data-id="${x.id}">${icon('book')}كتابة تقرير التدريب</button></span>` : ''}
    ${ed && !dep ? `<span class="row-btns">${x.status === 'مجدولة' && !rp ? `<button class="btn sm pri" data-act="tp-done" data-id="${x.id}">${icon('check')}تسجيل التنفيذ</button>` : ''}${x.sessionId || rp ? '' : `<button class="btn sm ghost" data-act="tp-edit" data-id="${x.id}" aria-label="تعديل">${icon('edit')}</button>`}</span>` : ''}</div>`;
}
export function trplanHtml(){
  const ed = can('training'); TRN.m = TRN.m || today().slice(0, 7);
  const ms = [...new Set([shiftMonth(today().slice(0, 7), -1), today().slice(0, 7), shiftMonth(today().slice(0, 7), 1), shiftMonth(today().slice(0, 7), 2), ...(S.trplan || ([] as any[])).map((x?: any) => String(x.date || '').slice(0, 7)).filter(Boolean)])].sort();
  const L = tpRows(TRN.m), done = L.filter(tpIsDone).length, late = L.filter((x?: any) => tpState(x)[0] === 'bad').length, due = L.filter((x?: any) => x.status !== 'ملغاة' && !tpIsDone(x) && (x.date || '') >= today()).length;
  const ds: any[] = [...new Set(L.map((x?: any) => x.dept || ''))];
  const grp = (d?: any) => { const l = L.filter((x?: any) => (x.dept || '') === d), dn = l.filter(tpIsDone).length, lt = l.filter((x?: any) => tpState(x)[0] === 'bad').length, td = l.filter((x?: any) => x.date === today() && !tpIsDone(x)).length;
    const dr = l.filter((x?: any) => x.draft).length, sentAt = l.map((x?: any) => x.sentAt || '').sort().pop();
    return `<details class="tp-g" ${ds.length === 1 ? 'open' : ''}><summary><b>${esc(d || 'بدون قسم')}</b>${dr ? `<span class="pill neu">${dr} مسودة لم تُرسل</span>` : sentAt ? `<span class="pill ok">أُرسلت ${esc(fDate(sentAt.slice(0, 10)))}</span>` : ''}<span class="pill ok">${dn}/${l.length} منفذ</span>${td ? `<span class="pill warn">${td} اليوم</span>` : ''}${lt ? `<span class="pill bad">${lt} متأخر</span>` : ''}
      ${ed && d ? `<button class="btn sm ${dr ? 'pri' : ''}" data-act="tp-send" data-d="${esc(d)}">${icon('mail')}${dr ? 'إرسال للقسم' : 'إعادة الإرسال'}</button>` : ''}</summary><div class="tp-list">${l.map((x?: any) => tpItem(x, ed)).join('')}</div></details>`; };
  return `<section class="card"><h2>${icon('today')}جدول التدريب الشهري<span class="meta"><label class="fld" style="margin:0"><select id="tpM" aria-label="الشهر">${ms.map((m?: any) => `<option value="${m}" ${m === TRN.m ? 'selected' : ''}>${esc(monthName(m))}</option>`).join('')}</select></label></span>
    ${ed ? `<button class="btn sm pri" data-act="tp-new" style="margin-inline-start:8px">${icon('plus')}جدولة تدريب</button><button class="btn sm" data-act="tp-imp">${icon('list')}استيراد خطة من Excel</button>${L.some((x?: any) => x.draft) ? `<button class="btn sm" data-act="tp-send" data-d="">${icon('mail')}إرسال كل الخطط</button>` : ''}` : ''}</h2>
    <p class="note" style="margin-top:0">يُعدّه مدير التدريب لكل قسم (أو يستورد ملف خطة القسم) ويبقى «مسودة» عنده، ثم «إرسال للقسم» فيظهر للقسم في «لوحتي» و«تقارير SOP» ويوصله إيميل بجدول الشهر (Excel)، ويصل إيميل تذكير للقسم قبل الموعد بيوم، وإيميل إذا فات الموعد بلا تقرير. القسم يكتب «تقرير التدريب» من الخطة فيصير التدريب «منفذ» ويظهر التقرير هنا.
      · <span class="num">${L.length}</span> تدريب · <span class="num">${done}</span> منفذ · <span class="num">${due}</span> قادم${late ? ` · <b class="bad-t num">${late}</b> <b class="bad-t">متأخر</b>` : ''}</p>
    ${L.length ? ds.map(grp).join('') : `<div class="empty">لا يوجد تدريب مجدول في ${esc(monthName(TRN.m))}.${ed ? ' اضغطي «استيراد خطة من Excel» لرفع ملفات خطط الأقسام.' : ''}</div>`}</section>`;
}
export function tpForm(x?: any){
  x = x || { date:today(), time:'10:00', duration:60, hotel:hotels()[0]?.id, dept:F.t?.dept || DEPTS[0], topic:'', trainer:ST.ME.name || '', place:'', note:'', status:'مجدولة' };
  const sopNames: any[] = [...new Set([...trnPath().map((p?: any) => p.t), ...trnDPaths().flatMap((p?: any) => p.stages.map((s?: any) => s.t)), ...S.trainings.map((t?: any) => t.sop).filter(Boolean)])];
  window.__hqiModal.open('tp', { x, sopNames }); // [react-modal] src/modals/TrainingModals.tsx
  $('#frm').addEventListener('submit', async (e?: any) => { e.preventDefault();
    const d: Record<string, any> = { ...x, topic:$('#tp_t').value.trim(), ref:$('#tp_ref').value.trim(), method:$('#tp_me').value, dept:$('#tp_d').value, hotel:$('#tp_h').value, date:$('#tp_dt').value, time:$('#tp_tm').value, trainer:$('#tp_tr').value.trim(), duration:Number($('#tp_du').value) || 60,
      place:$('#tp_pl').value.trim(), note:$('#tp_n').value.trim(), status:$('#tp_st')?.value || x.status || 'مجدولة', ...(x.id ? {} : { draft:true }), by:x.by || ST.ME.id || '', byName:x.byName || ST.ME.name || '', createdAt:x.createdAt || new Date().toISOString() };
    if (x.id && (d.date !== x.date || d.time !== x.time)) delete d.remindedAt;
    const dates: any[] = [d.date]; if ($('#tp_rep')?.checked){ for (let w = addDays(parseD(d.date), 7); ymd(w).slice(0, 7) === d.date.slice(0, 7); w = addDays(w, 7)) dates.push(ymd(w)); }
    closeModal();
    try { for (const dt of dates){ const { id:_i, ...body } = d; await save('trplan', x.id || newId('tp'), { ...body, date:dt }); } toast(dates.length > 1 ? `جُدول ${dates.length} تدريبات` : 'حُفظ التدريب'); TRN.m = d.date.slice(0, 7); }
    catch { toast('تعذّر الحفظ'); } });
  $('#tp_rm')?.addEventListener('click', async () => { if (!confirm('حذف هذا التدريب من الجدول؟')) return; closeModal(); await del('trplan', x.id); toast('حُذف'); });
}
/* the departments' monthly plan files (Excel): «خطة التدريب الشهرية لمعايير التشغيل» — one row per training: topic, SOP reference, date, time, duration, method, trainer.
   The department name is read from the «إدارة : …» line above the table and matched to the site's departments. */
export const tpNorm = (s?: any) => String(s || '').replace(/[\u064B-\u0652]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();
export const TP_ALIAS: any[] = [[/اشراف|تدبير|هاوس/, 'الإشراف الداخلي'], [/صيانه|هندسه/, 'الهندسة والصيانة'], [/مطبخ/, 'المطبخ'], [/اغذيه|مشروبات|مطعم/, 'الأغذية والمشروبات'], [/استقبال|مكتب امامي|مكاتب امامي|امامي|حجوزات/, 'المكتب الأمامي'], [/امن|سلامه/, 'الأمن والسلامة']];
export function tpDeptOf(raw?: any){ raw = String(raw || '').trim(); if (!raw) return ''; const n = tpNorm(raw);
  const ex = DEPTS.find((d?: any) => tpNorm(d) === n) || DEPTS.find((d?: any) => n.includes(tpNorm(d)) || tpNorm(d).includes(n)); if (ex) return ex;
  const a = TP_ALIAS.find(([re, d]: any) => re.test(n) && DEPTS.includes(d)); return a ? a[1] : raw.slice(0, 40); }
export const enDig = (s?: any) => String(s ?? '').replace(/[٠-٩]/g, ((d?: any) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d) as any));
export function xlDay(v?: any){ if (typeof v === 'number' && v > 20000) return new Date(Math.round((v - 25569) * 864e5)).toISOString().slice(0, 10);
  const t = enDig(v).trim(); let m = t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/); if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = t.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : ''; }
export function xlTime(v?: any){ if (typeof v === 'number'){ const mn = Math.round((v % 1) * 1440); return mn ? `${String(Math.floor(mn / 60) % 24).padStart(2, '0')}:${String(mn % 60).padStart(2, '0')}` : ''; }
  const t = enDig(v), m = t.match(/(\d{1,2}):(\d{2})/); if (!m) return ''; let h = +m[1]; if (/pm|م(?!\S)|مساء/i.test(t) && h < 12) h += 12; return `${String(h).padStart(2, '0')}:${m[2]}`; }
export const xlMin = (v?: any) => { const n = parseFloat(enDig(v)); return n > 0 ? Math.round(/ساع|hour/i.test(String(v)) ? n * 60 : n) : 0; };
export function tpParse(rows?: any){
  const hi = rows.findIndex((r?: any) => r.some((c?: any) => /الموضوع/.test(tpNorm(c))) && r.some((c?: any) => /التاريخ/.test(tpNorm(c)))); if (hi < 0) return null;
  const H = rows[hi].map(tpNorm), col = (re?: any) => H.findIndex((h?: any) => re.test(h));
  const ct = col(/الموضوع/), cr = col(/مرجع|sop/i), cd = col(/التاريخ/), cm = col(/الوقت/), cu = col(/المده/), cw = col(/طريقه/), cn = col(/مدرب/);
  let dept = '', period = '';
  rows.slice(0, hi).forEach((r?: any) => r.forEach((c?: any) => { const t = String(c ?? ''), m = tpNorm(t).match(/(?:اداره|القسم|قسم)\s*:\s*([^|]+)/); if (m && !dept) dept = t.split(/[:：]/)[1]?.split('|')[0].trim() || m[1].trim(); if (/الفتره/.test(tpNorm(t))) period = t.replace(/\s+/g, ' ').trim(); }));
  const items = rows.slice(hi + 1).map((r?: any) => ({ topic:String(r[ct] ?? '').replace(/\s+/g, ' ').trim().slice(0, 100), ref:cr >= 0 ? String(r[cr] ?? '').trim().slice(0, 30) : '', date:xlDay(r[cd]),
    time:cm >= 0 ? xlTime(r[cm]) : '', duration:cu >= 0 ? xlMin(r[cu]) : 0, method:cw >= 0 ? String(r[cw] ?? '').trim().slice(0, 30) : '', trainer:cn >= 0 ? String(r[cn] ?? '').trim().slice(0, 60) : '' }))
    .filter((x?: any) => x.topic && x.date);
  return { dept, period, items };
}
export function tpImport(){
  const st: Record<string, any> = { G:[] }; // what was read from the files: drawn by the React dialog (st.paint), saved from here
  window.__hqiModal.open('tpImport', { st, hotel:F.t?.hotel || hotels()[0]?.id }); // [react-modal] src/modals/TrainingModals.tsx
  $('#tpi_f').addEventListener('change', async (e?: any) => { st.G = []; $('#tpi_e').textContent = 'جارٍ قراءة الملفات…';
    try { await loadLib(LIBS.xlsx); } catch { $('#tpi_e').textContent = 'تعذّر تحميل قارئ Excel، تأكدي من الاتصال'; return; }
    for (const f of [...e.target.files].slice(0, 20)){
      try { const wb = window.XLSX.read(await f.arrayBuffer(), { type:'array' });
        const res = wb.SheetNames.map((n?: any) => tpParse(window.XLSX.utils.sheet_to_json(wb.Sheets[n], { header:1, raw:true, defval:'' }))).filter((x?: any) => x && x.items.length);
        if (!res.length){ st.G.push({ name:f.name, err:'ما لقيت جدول فيه «الموضوع» و«التاريخ»' }); continue; }
        res.forEach((r?: any) => st.G.push({ name:f.name + (res.length > 1 ? ' · ' + r.dept : ''), raw:r.dept, dept:tpDeptOf(r.dept), period:r.period, items:r.items.sort((a?: any, b?: any) => a.date.localeCompare(b.date)) }));
      } catch { st.G.push({ name:f.name, err:'تعذّرت قراءة الملف' }); } }
    $('#tpi_e').textContent = ''; st.paint(); });
  $('#frm').addEventListener('submit', async (e?: any) => { e.preventDefault(); const hotel = $('#tpi_h').value, ok = st.G.filter((g?: any) => !g.err);
    if (ok.some((g?: any) => !g.dept || g.dept === '__new')){ $('#tpi_e').textContent = 'اختاري القسم لكل ملف'; return; }
    $('#tpi_s').disabled = true; $('#tpi_e').textContent = 'جارٍ الحفظ…'; let n = 0, skip = 0;
    try {
      for (const g of ok){ const ms: any[] = [...new Set(g.items.map((x?: any) => x.date.slice(0, 7)))];
        if ($('#tpi_r').checked) for (const x of (S.trplan || ([] as any[])).filter((x?: any) => x.hotel === hotel && x.dept === g.dept && ms.includes((x.date || '').slice(0, 7)) && !tpIsDone(x) && !x.sessionId)) await del('trplan', x.id);
        const have = new Set((S.trplan || ([] as any[])).filter((x?: any) => x.hotel === hotel && x.dept === g.dept).map((x?: any) => `${x.date}|${tpNorm(x.topic)}|${x.ref || ''}`));
        const todo = g.items.filter((x?: any) => { const k = `${x.date}|${tpNorm(x.topic)}|${x.ref || ''}`; if (have.has(k)){ skip++; return false; } have.add(k); return true; });
        for (let i = 0; i < todo.length; i += 15) await Promise.all(todo.slice(i, i + 15).map((x?: any) => save('trplan', newId('tp'), { hotel, dept:g.dept, topic:x.topic, ref:x.ref, method:x.method || 'نظري', date:x.date, time:x.time || '10:00', duration:x.duration || 30,
          trainer:x.trainer, place:'', note:'', status:'مجدولة', src:'excel', draft:true, by:ST.ME.id || '', byName:ST.ME.name || '', createdAt:new Date().toISOString() })));
        n += todo.length; }
      closeModal(); TRN.m = ok[0].items[0].date.slice(0, 7); toast(`أُضيف ${n} تدريب إلى الجدول${skip ? ` · ${skip} موجود مسبقاً` : ''}`); updateView();
    } catch (er){ $('#tpi_e').textContent = 'تعذّر الحفظ: ' + (er?.message || ''); $('#tpi_s').disabled = false; } });
}
/* «إرسال للقسم»: the month's plan of a department (or of every department with drafts) becomes visible to it, and its people get an email
   with the plan as an Excel file in the company's layout (department heads of that hotel, the department email in the lists, the training settings) */
export function tpPlanXlsx(dept?: any, m?: any, L?: any){
  const X = window.XLSX, rows: any[] = [['خطة التدريب الشهرية لمعايير التشغيل القياسية'], [`إدارة : ${dept}`, '', '', '', '', `الفترة: ${monthName(m)}`], ['الرقم', 'الموضوع', 'رقم المرجع /SOP', 'التاريخ', 'الوقت', 'المدة', 'طريقة التدريب', 'اسم المُدرب'],
    ...L.map((x?: any, i?: any) => [i + 1, x.topic || '', x.ref || '', x.date || '', x.time || '', x.duration ? `${x.duration} دقيقة` : '', x.method || '', x.trainer || '']), [], ['اسم مدير الإدارة / القسم و توقيعه', '', '', '', '', 'التاريخ']];
  const ws = X.utils.aoa_to_sheet(rows); ws['!cols'] = [6, 40, 16, 12, 8, 10, 14, 20].map((w?: any) => ({ wch:w })); ws['!merges'] = [{ s:{ r:0, c:0 }, e:{ r:0, c:7 } }];
  const wb = X.utils.book_new(); wb.Workbook = { Views:[{ RTL:true }] }; X.utils.book_append_sheet(wb, ws, String(dept).slice(0, 31).replace(/[\\/?*[\]:]/g, ' '));
  return new Blob([X.write(wb, { bookType:'xlsx', type:'array' })], { type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
export function tpSendTo(dept?: any, hotel?: any){ const em: any[] = [...(RAW.members || ([] as any[])).filter((m?: any) => m.active !== false && !m.removed && String(m.dept || '').trim() === dept && (!(m.hotels || ([] as any[])).length || !hotel || m.hotels.includes(hotel))).map((m?: any) => m.email), ...String(deptEmails()[dept] || '').split(/[,;،\s]+/), ...String(trnMgr(dept) || '').split(/[,;،\s]+/)];
  return [...new Set(em.map((x?: any) => String(x || '').trim().toLowerCase()).filter((x?: any) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x)))].slice(0, 10); }
export function tpSend(dept?: any){
  const m = TRN.m, all = tpRows(m).filter((x?: any) => x.status !== 'ملغاة'), ds = dept ? [dept] : [...new Set(all.filter((x?: any) => x.draft).map((x?: any) => x.dept))].filter(Boolean);
  if (!ds.length){ toast('لا توجد خطة لإرسالها في هذا الشهر'); return; }
  window.__hqiModal.open('tpSend', { month:monthName(m), rows:ds.map((d?: any) => { const l = all.filter((x?: any) => x.dept === d); return { d, n:l.length, drafts:l.filter((x?: any) => x.draft).length, to:tpSendTo(d, l[0]?.hotel || '').join(', ') }; }) }); // [react-modal] src/modals/TrainingModals.tsx
  $('#frm').addEventListener('submit', async (e?: any) => { e.preventDefault(); const btn = e.submitter; btn.disabled = true; $('#tps_er').textContent = 'جارٍ الإرسال…';
    let mailed = 0, noMail: any[] = [];
    try {
      const at = new Date().toISOString(), mail = $('#tps_m').checked && !ST.DEMO && G.OTPCFG.url;
      if (mail) await loadLib(LIBS.xlsx);
      for (const [i, d] of ds.entries()){
        const l = all.filter((x?: any) => x.dept === d).sort((a?: any, b?: any) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
        for (const x of l.filter((x?: any) => x.draft)) await patch('trplan', x.id, { draft:false, sentAt:at, sentBy:ST.ME.name || '' });
        if (!l.some((x?: any) => x.sentAt)) for (const x of l) await patch('trplan', x.id, { sentAt:at, sentBy:ST.ME.name || '' }).catch(() => {});
        const to = $('#tps_e' + i).value.split(/[,;،\s]+/).map((x?: any) => x.trim().toLowerCase()).filter((x?: any) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x)).slice(0, 10);
        if (!mail) continue; if (!to.length){ noMail.push(d); continue; }
        const hn = [...new Set(l.map((x?: any) => hName(x.hotel)))].join('، ');
        await worker('/mail/send', { to, subject:`خطة التدريب الشهرية — ${d} — ${monthName(m)}${hn ? ' — ' + hn : ''}`.slice(0, 200),
          text:`السلام عليكم،\n\nمرفق خطة التدريب على إجراءات التشغيل القياسية (SOP) لقسم ${d} لشهر ${monthName(m)}${hn ? ` في ${hn}` : ''}: ${l.length} تدريب.\n\n${l.slice(0, 40).map((x?: any) => `- ${fDate(x.date)}${x.time ? ' ' + x.time : ''}: ${x.topic}${x.ref ? ' (' + x.ref + ')' : ''}`).join('\n')}${l.length > 40 ? `\n… و${l.length - 40} تدريب آخر في الملف المرفق` : ''}\n\nبعد كل تدريب: افتحوا «تقارير SOP» في المنصة واضغطوا «كتابة تقرير التدريب» وأضيفوا الصور. التدريب اللي يفوت موعده بلا تقرير يظهر «متأخر».`,
          attachment:{ name:`خطة التدريب - ${d} - ${m}.xlsx`.replace(/[\\/:*?"<>|]/g, ' '), b64:await blobB64(tpPlanXlsx(d, m, l)) } }, await ST.AUTH.currentUser.getIdToken());
        mailed++;
      }
      closeModal(); toast(`أُرسلت الخطة لـ${ds.length === 1 ? 'القسم' : ds.length + ' أقسام'}${mailed ? ` · ${mailed} إيميل` : ''}${noMail.length ? ` · بدون إيميل: ${noMail.join('، ')}` : ''}${ST.DEMO ? ' (النسخة التجريبية لا ترسل إيميلات)' : ''}`); updateView();
    } catch (er){ $('#tps_er').textContent = 'تعذّر الإرسال: ' + (er?.message || ''); btn.disabled = false; } });
}
// the department writes the SOP training report straight from its plan: topic, date and trainer filled in; saving marks the training done
export function tpReport(x?: any){ soprForm(null, x); }
// «تسجيل التنفيذ»: the session form opens with the plan's details; saving it marks the plan as done
export function tpDone(x?: any){ trainingForm({ date:x.date, hotel:x.hotel, dept:x.dept, sop:x.topic, trainer:x.trainer || '', method:'نظري', attendees:'', duration:Number(x.duration) || 60, before:'', after:'', people:[], planId:x.id }); }
// one table for a path: employees × stages, with the date done and the note of each stage
export function trnPathTable(pid?: any, L?: any){
  const P = trnPathOf(pid), ed = can('training');
  return `<div class="tbl-wrap"><table class="sla-t trn-path"><thead><tr><th>الموظف</th><th>القسم</th><th>الفندق</th>${(P?.stages || ([] as any[])).map((st?: any, i?: any) => `<th>${pad(i + 1)} ${esc(st.t)}</th>`).join('')}<th>التقدم</th></tr></thead><tbody>
    ${L.map((x?: any) => { const n = x.st.filter((s?: any) => s.done).length;
      return `<tr><td>${ed ? `<button class="linkish" data-act="tr-st" data-p="${esc(pid)}" data-k="${esc(x.key)}"><b>${esc(x.name)}</b></button>` : `<b>${esc(x.name)}</b>`}</td><td>${esc(x.dept || '')}</td><td>${esc(hName(x.hotel))}</td>
        ${x.st.map((st?: any) => `<td>${st.done ? `<span class="pill ok">${icon('check')}${esc(fDate(st.date))}</span>` : '<span class="note">—</span>'}${st.note ? `<small class="trn-note" title="${esc(st.note)}">${icon('note')}${esc(st.note.slice(0, 60))}${st.note.length > 60 ? '…' : ''}</small>` : ''}</td>`).join('')}
        <td><div class="tp-bar sm"><i style="width:${x.st.length ? Math.round(n / x.st.length * 100) : 0}%"></i></div><small class="num">${n}/${x.st.length}</small></td></tr>`; }).join('')}</tbody></table></div>`;
}
// record each stage of one employee: done date (when not taken from a session) and a note
export function trnStageForm(pid?: any, key?: any){
  const P = trnPathOf(pid); if (!P) return;
  const pe = trnPeople().find((x?: any) => x.key === key), pr = trnProg(pid, key), st = trnStages(pid, key, pe?.rec), name = pr.name || pe?.name || key.split('|')[0];
  window.__hqiModal.open('trnStage', { pid, title:P.t, name, sub:`${pr.dept || pe?.dept || ''} · ${hName(pr.hotel || pe?.hotel)}${pr.start ? ` · بداية المسار ${fDateY(pr.start)}` : ''}`, st }); // [react-modal] src/modals/TrainingModals.tsx
  const all = () => ({ ...(trnCfg().prog || ({} as any)) });
  $('#frm').addEventListener('submit', async (e?: any) => { e.preventDefault();
    const o: Record<string, any> = {}; st.forEach((x?: any) => { const d = document.querySelector(`[data-sd="${x.i}"]`)?.value || '', n = document.querySelector(`[data-sn="${x.i}"]`).value.trim().slice(0, 500); if (d || n) o[x.i] = { ...(d ? { done:d } : {}), ...(n ? { note:n } : {}) }; });
    const g = all(); g[pid] = { ...(g[pid] || ({} as any)), [key]:{ ...pr, name, hotel:pr.hotel || pe?.hotel || '', dept:pr.dept || pe?.dept || '', st:o } };
    closeModal(); try { await trnCfgSave({ prog:g }); toast('حُفظ تقدم الموظف'); } catch { toast('تعذّر الحفظ'); } });
  $('#st_rm')?.addEventListener('click', async () => { if (!confirm(`إزالة ${name} من «${P.t}»؟`)) return; const g = all(); g[pid] = { ...(g[pid] || ({} as any)) }; delete g[pid][key]; closeModal(); await trnCfgSave({ prog:g }); toast('أُزيل من المسار'); });
}

// development paths: created by the training manager, with stages; employees are added to a path and their progress is followed
/* ---------- development path requests (devreq/{id}: { hotel, dept, emp, job, pathId, pathName, goal, note, status:'جديد'|'مقبول'|'مرفوض', by, byName, createdAt, reply, decidedBy, decidedAt })
   a department manager asks for a path for one of their employees; the training manager hears by email and accepts (the employee joins the path) or answers ---------- */
export const DR_CLS: Record<string, any> = { 'جديد':'warn', 'مقبول':'ok', 'مرفوض':'bad' };
export const drList = (d?: any) => (S.devreq || ([] as any[])).filter((x?: any) => !d || x.dept === d).sort((a?: any, b?: any) => (((a.status === 'جديد') as any) - ((b.status === 'جديد') as any)) * -1 || String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
export function drHtml(mine?: any){
  const L = drList(mine ? myDept() : (F.t?.dept || '')), tr = can('training'), nw = L.filter((x?: any) => x.status === 'جديد').length;
  if (!mine && !L.length) return '';
  return `<section class="card"><h2>${icon('repeat')}${mine ? 'طلبات مسار التطوير لموظفي قسمي' : 'طلبات مسارات التطوير من الأقسام'}<span class="meta num">${nw ? nw + ' جديد' : L.length}</span>${mine ? `<button class="btn sm pri" data-act="dr-new" style="margin-inline-start:auto">${icon('plus')}طلب مسار تطوير لموظف</button>` : ''}</h2>
    ${mine ? '<p class="note" style="margin-top:0">رشّحي موظفاً لمسار تطوير (مثل: من موظف إلى مشرف)، ويصل الطلب لمدير التدريب بالإيميل ليقبله ويضيفه للمسار.</p>' : ''}
    ${L.length ? L.map((x?: any) => `<div class="sr-row"><div class="sr-b"><b>${esc(x.emp || '')}${x.job ? ` <small class="note">${esc(x.job)}</small>` : ''}</b>
      <small>${esc(x.pathName || 'مسار غير محدد')} · ${esc(x.dept || '')} · ${esc(hName(x.hotel))} · ${esc(fDate((x.createdAt || '').slice(0, 10)))}${x.byName ? ' · طلبه ' + esc(x.byName) : ''}</small>
      ${x.goal ? `<small>الهدف: ${esc(x.goal)}</small>` : ''}${x.reply ? `<small>رد مدير التدريب: ${esc(x.reply)}</small>` : ''}</div>
      <span class="row-btns"><span class="pill ${DR_CLS[x.status] || 'neu'}">${esc(x.status || '')}</span>${x.status === 'جديد' && tr ? `<button class="btn sm pri" data-act="dr-ok" data-id="${x.id}">${icon('check')}قبول</button><button class="btn sm" data-act="dr-no" data-id="${x.id}">رد</button>` : ''}${x.status === 'جديد' && (tr || (mine && x.dept === myDept())) ? `<button class="btn sm ghost" data-act="dr-edit" data-id="${x.id}" aria-label="تعديل">${icon('edit')}</button>` : ''}</span></div>`).join('')
      : '<div class="empty">لا توجد طلبات بعد.</div>'}</section>`;
}
export function drForm(x?: any){
  const mine = !can('training'), d0 = x?.dept || (mine ? myDept() : DEPTS[0]), P = trnDPaths().filter((p?: any) => !p.dept || p.dept === d0);
  x = x || { hotel:hotels()[0]?.id, dept:d0, emp:'', job:'', pathId:'', pathName:'', goal:'', note:'' };
  window.__hqiModal.open('dr', { x, mine, d0, paths:P }); // [react-modal] src/modals/TrainingModals.tsx
  const pv = () => { $('#dr_nw').hidden = !!$('#dr_p').value; }; $('#dr_p').addEventListener('change', pv); pv();
  $('#frm').addEventListener('submit', async (e?: any) => { e.preventDefault();
    const pid = $('#dr_p').value, pn = pid ? (trnDPaths().find((p?: any) => p.id === pid)?.t || '') : $('#dr_n').value.trim();
    if (!pn){ $('#dr_x').textContent = 'اختاري المسار أو اكتبي اسمه'; return; }
    const id = x.id || newId('dr'), d: Record<string, any> = { hotel:$('#dr_h').value, dept:mine ? d0 : $('#dr_d').value, emp:$('#dr_e').value.trim().slice(0, 60), job:$('#dr_j').value.trim().slice(0, 60), pathId:pid, pathName:pn.slice(0, 80),
      goal:$('#dr_g').value.trim().slice(0, 200), note:$('#dr_o').value.trim().slice(0, 500), status:'جديد', by:x.by || ST.ME.id || '', byName:x.byName || ST.ME.name || '', createdAt:x.createdAt || new Date().toISOString() };
    $('#dr_x').textContent = 'جارٍ الإرسال…';
    try { await save('devreq', id, d); closeModal(); toast(x.id ? 'حُفظ الطلب' : 'أُرسل الطلب لمدير التدريب');
      if (!x.id && mine && G.OTPCFG.url) ST.AUTH.currentUser?.getIdToken().then((t?: any) => worker('/notify/trainer', { kind:'devreq', id }, t)).catch(() => {}); }
    catch (er){ $('#dr_x').textContent = 'تعذّر الحفظ' + (er?.code ? ' (' + er.code + ')' : ''); } });
  $('#dr_rm')?.addEventListener('click', async () => { if (!confirm('حذف هذا الطلب؟')) return; closeModal(); await del('devreq', x.id); toast('حُذف الطلب'); });
}
// the training manager accepts: the employee joins the chosen path from the start date; or answers without accepting
export function drDecide(x?: any, ok?: any){
  if (!ok){ window.__hqiModal.open('drReject', { emp:x.emp }); // [react-modal] src/modals/TrainingModals.tsx
    $('#frm').addEventListener('submit', async (e?: any) => { e.preventDefault(); const reply = $('#dr_r').value.trim().slice(0, 500); closeModal();
      try { await patch('devreq', x.id, { status:'مرفوض', reply, decidedBy:ST.ME.name || '', decidedAt:new Date().toISOString() }); toast('أُرسل الرد'); } catch { toast('تعذّر الحفظ'); } }); return; }
  const P = trnDPaths();
  if (!P.length){ toast('أنشئي مسار التطوير أولاً من «مسارات التطوير»'); return; }
  window.__hqiModal.open('drAccept', { x, paths:P }); // [react-modal] src/modals/TrainingModals.tsx
  $('#frm').addEventListener('submit', async (e?: any) => { e.preventDefault(); const pid = $('#dr_p').value, P1 = P.find((p?: any) => p.id === pid), all: Record<string, any> = { ...(trnCfg().prog || ({} as any)) }, k = trnNorm(x.emp) + '|' + x.hotel, reply = $('#dr_r').value.trim().slice(0, 300);
    all[pid] = { ...(all[pid] || ({} as any)), [k]:{ name:x.emp, hotel:x.hotel, dept:x.dept || '', start:$('#dr_s').value || today(), st:{} } }; closeModal();
    try { await trnCfgSave({ prog:all }); await patch('devreq', x.id, { status:'مقبول', pathId:pid, pathName:P1?.t || x.pathName, reply, decidedBy:ST.ME.name || '', decidedAt:new Date().toISOString() });
      (TRN.dpOpen = TRN.dpOpen || new Set()).add(pid); toast(`أُضيف ${x.emp} إلى «${P1?.t || ''}»`); } catch { toast('تعذّر الحفظ'); } });
}
export function trnDevHtml(){
  const ed = can('training'), L = trnDPaths().filter((x?: any) => !F.t.dept || !x.dept || x.dept === F.t.dept), all = trnPeople();
  return drHtml(false) + `<section class="card"><h2>${icon('repeat')}مسارات تطوير الموظفين<span class="meta num">${L.length}</span>${ed ? `<button class="btn sm pri" data-act="dp-new" style="margin-inline-start:auto">${icon('plus')}مسار جديد</button>` : ''}</h2>
    <p class="note" style="margin-top:0">مسار لكل وظيفة أو مستوى (مثل: من موظف استقبال إلى مشرف). المرحلة تُحتسب منجزة بحضور جلسة باسمها أو بتسجيل مدير التدريب.</p>
    ${L.length ? L.map((P?: any) => { const g = (trnCfg().prog || ({} as any))[P.id] || ({} as any), q = trnNorm(TRN.q);
      const rows = Object.entries(g).filter(([k, v]: any) => (!F.t.hotel || v.hotel === F.t.hotel) && (!q || trnNorm(v.name).includes(q))).map(([k, v]: any) => ({ key:k, name:v.name, dept:v.dept, hotel:v.hotel, st:trnStages(P.id, k, all.find((x?: any) => x.key === k)?.rec) }));
      const avg = rows.length ? Math.round(rows.reduce((a?: any, r?: any) => a + r.st.filter((s?: any) => s.done).length / Math.max(1, r.st.length), 0) / rows.length * 100) : null;
      return `<details class="dp-card" data-dp="${esc(P.id)}" ${L.length === 1 || TRN.dpOpen?.has(P.id) ? 'open' : ''}><summary><b>${esc(P.t)}</b><span class="note">${esc(P.dept || 'كل الأقسام')} · <span class="num">${P.stages.length}</span> مراحل · <span class="num">${rows.length}</span> موظف${avg != null ? ` · التقدم <span class="num">${avg}%</span>` : ''}</span></summary>
        ${P.desc ? `<p class="note">${esc(P.desc)}</p>` : ''}<div class="dp-st">${P.stages.map((st?: any, i?: any) => `<span class="chip">${pad(i + 1)} ${esc(st.t)} · <span class="num">${esc(st.d)}</span> يوم</span>`).join('')}</div>
        ${rows.length ? trnPathTable(P.id, rows) : '<p class="note">لم يُضف موظفون لهذا المسار بعد.</p>'}
        ${ed ? `<div class="mfoot" style="justify-content:flex-start"><button class="btn sm pri" data-act="dp-add" data-id="${esc(P.id)}">${icon('plus')}إضافة موظفين</button><button class="btn sm" data-act="dp-edit" data-id="${esc(P.id)}">${icon('edit')}تعديل المسار</button></div>` : ''}</details>`; }).join('')
      : `<div class="empty">لا توجد مسارات تطوير بعد.${ed ? ' أنشئي أول مسار بزر «مسار جديد».' : ''}</div>`}</section>`;
}
export function dpForm(id?: any){
  const P = trnDPaths().find((x?: any) => x.id === id) || { t:'', dept:'', desc:'', stages:[] };
  window.__hqiModal.open('dp', { id, P }); // [react-modal] src/modals/TrainingModals.tsx
  $('#frm').addEventListener('submit', async (e?: any) => { e.preventDefault();
    const stages = $('#dp_st').value.split(/\n+/).map((l?: any) => { const [t, d] = l.split('|').map((x?: any) => (x || '').trim()); return t ? { t:t.slice(0, 80), d:Math.max(1, Math.min(365, parseInt(d, 10) || 30)) } : null; }).filter(Boolean).slice(0, 15);
    if (!stages.length){ $('#dp_e').textContent = 'أضيفي مرحلة واحدة على الأقل'; return; }
    const x: Record<string, any> = { id:id || newId('dp'), t:$('#dp_t').value.trim(), dept:$('#dp_d').value, desc:$('#dp_s').value.trim(), stages };
    const L = trnDPaths().filter((y?: any) => y.id !== x.id); L.push(x); closeModal(); (TRN.dpOpen = TRN.dpOpen || new Set()).add(x.id);
    try { await trnCfgSave({ dpaths:L }); toast('حُفظ المسار'); } catch { toast('تعذّر الحفظ'); } });
  $('#dp_rm')?.addEventListener('click', async () => { if (!confirm(`حذف مسار «${P.t}» وتقدم موظفيه؟`)) return; const g: Record<string, any> = { ...(trnCfg().prog || ({} as any)) }; delete g[id];
    closeModal(); await trnCfgSave({ dpaths:trnDPaths().filter((y?: any) => y.id !== id), prog:g }); toast('حُذف المسار'); });
}
export function dpAddForm(id?: any){
  const P = trnDPaths().find((x?: any) => x.id === id); if (!P) return;
  const g = (trnCfg().prog || ({} as any))[id] || ({} as any), L = trnPeople().filter((x?: any) => !g[x.key] && (!P.dept || x.dept === P.dept)).sort((a?: any, b?: any) => a.name.localeCompare(b.name, 'ar'));
  window.__hqiModal.open('dpAdd', { P, L }); // [react-modal] src/modals/TrainingModals.tsx
  $('#frm').addEventListener('submit', async (e?: any) => { e.preventDefault();
    const start = $('#dpa_s').value || today(), add: Record<string, any> = {};
    document.querySelectorAll('[data-pk]:checked').forEach((i?: any) => { const x = L.find((y?: any) => y.key === i.dataset.pk); if (x) add[x.key] = { name:x.name, hotel:x.hotel, dept:x.dept || '', start, st:{} }; });
    const n = $('#dpa_n').value.trim(); if (n){ const k = trnNorm(n) + '|' + $('#dpa_h').value; add[k] = { name:n.slice(0, 60), hotel:$('#dpa_h').value, dept:$('#dpa_d').value, start, st:{} }; }
    if (!Object.keys(add).length){ toast('اختاري موظفاً أو اكتبي اسماً'); return; }
    const all: Record<string, any> = { ...(trnCfg().prog || ({} as any)) }; all[id] = { ...(all[id] || ({} as any)), ...add }; closeModal();
    try { await trnCfgSave({ prog:all }); toast(`أُضيف ${Object.keys(add).length} للمسار`); } catch { toast('تعذّر الحفظ'); } });
}
// the agreement of one trainee, in the layout of the company's form
export function trnAgreePaper(t?: any, p?: any){
  const ln = (n?: any) => `<div class="ag-ln"></div>`.repeat(n), E = trnEng();
  return `<div class="paper">${paperHead('اتفاقية التدريب والتطوير', `${esc(t.sop || '')} · ${esc(fDateY(t.date))}`).replace('إدارة الجودة وخبرة العملاء', 'التدريب والتطوير')}
    <table class="info"><tbody><tr><th>اسم المتدرب</th><td>${esc(p.n)}</td><th>الوظيفة / القسم</th><td>${esc(p.d || t.dept || '')} · ${esc(hName(t.hotel))}</td></tr>
      <tr><th>المدير المباشر</th><td></td><th>اسم الدورة</th><td>${esc(t.sop || '')}</td></tr>
      <tr><th>تاريخ انعقاد الدورة</th><td class="num">${esc(fDateY(t.date))}</td><th>اسم المدرب</th><td>${esc(t.trainer || '')}</td></tr>
      <tr><th>درجة التفاعل في الدورة</th><td>${p.e ? esc(E[Number(p.e) - 1] || '') : '—'}</td><th>العمل الجماعي</th><td>${esc(p.tm || '—')}</td></tr></tbody></table>
    <h2>القسم الأول: الأهداف المتوقعة</h2><p class="mut">يضعها المتدرب بعد التشاور مع المدير المباشر لتطبيقها بعد التدريب.</p>
    <p><b>سيساعد التدريب على تحقيق الأهداف التالية:</b></p>${ln(3)}<p><b>النتائج المتوقعة من تحقيق هذه الأهداف:</b></p>${ln(2)}
    <h2>القسم الثاني: خطة تحقيق الأهداف</h2>
    <table class="info"><tbody>${['الأول', 'الثاني', 'الثالث'].map((x?: any) => `<tr><th>الهدف ${x}</th><td style="height:34px"></td><th style="width:16%">التاريخ لتحقيقه</th><td style="width:18%"></td></tr>`).join('')}</tbody></table>
    <h2>القسم الثالث: مراجعة التطبيق مع المدير المباشر</h2><p class="mut">ثلاثة مواعيد مختلفة لمراجعة تطبيق الأهداف.</p>
    <table class="info"><tbody>${['الأول', 'الثاني', 'الثالث'].map((x?: any) => `<tr><th>الموعد ${x}</th><td style="width:20%">&nbsp;&nbsp;/&nbsp;&nbsp;/</td><th>توقيع المتدرب</th><td></td><th>توقيع المدير المباشر</th><td></td></tr>`).join('')}</tbody></table></div>`;
}
export async function trnAgreeBlob(t?: any, people?: any){
  const host = document.createElement('div'); host.className = 'export-host'; host.innerHTML = people.map((p?: any) => trnAgreePaper(t, p)).join(''); document.body.appendChild(host);
  try { return await nodesToPdf([...host.querySelectorAll('.paper')], '', false, true); } finally { host.remove(); }
}
// emails each department's direct manager the agreements of their staff who attended (one PDF per department)
export async function trnSendAgreements(t?: any, to?: any, quiet?: any){
  if (ST.DEMO){ if (!quiet) toast('النسخة التجريبية لا ترسل إيميلات'); return 0; }
  if (!G.OTPCFG.url){ toast('فعّلي خدمة الرسائل أولاً لإرسال الاتفاقيات'); return 0; }
  const groups: Record<string, any> = {}; (t.people || ([] as any[])).forEach((p?: any) => { const d = p.d || t.dept || 'غير محدد'; (groups[d] = groups[d] || ([] as any[])).push(p); });
  const sent: Record<string, any> = { ...(t.agreement || ({} as any)) }; let n = 0;
  for (const [d, L] of Object.entries(groups)){
    const em = String((to || ({} as any))[d] || trnMgr(d)).split(/[,;،\s]+/).map((x?: any) => x.trim().toLowerCase()).filter((x?: any) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x)).slice(0, 5); if (!em.length) continue;
    const blob = await trnAgreeBlob(t, L);
    await worker('/mail/send', { to:em, subject:`اتفاقية التدريب — ${t.sop || ''} — ${d} — ${hName(t.hotel)}`.slice(0, 200),
      text:`السلام عليكم،\n\nأنهى ${L.length === 1 ? 'الموظف' : `${L.length} من موظفي قسم ${d}`} دورة «${t.sop || ''}» بتاريخ ${fDateY(t.date)}${t.trainer ? ` مع المدرب ${t.trainer}` : ''}:\n${L.map((p?: any) => `- ${p.n}${p.e ? ` (درجة التفاعل: ${trnEng()[Number(p.e) - 1] || ''})` : ''}`).join('\n')}\n\nمرفق اتفاقية التدريب والتطوير لكل موظف. نرجو تحديد الأهداف معه، وتحديد 3 مواعيد لمراجعة تطبيقها، ثم توقيعها.\n\nمع التحية،\nالتدريب والتطوير — ${brandName()}`,
      attachment:{ name:`اتفاقية التدريب - ${t.sop || ''} - ${d}.pdf`.replace(/[\\/:*?"<>|]/g, ' '), b64:await blobB64(blob) } }, await ST.AUTH.currentUser.getIdToken());
    sent[d] = { at:new Date().toISOString(), to:em.join(', ') }; n++;
  }
  if (n) await patch('trainings', t.id, { agreement:sent });
  return n;
}
export const TRF: Record<string, any> = { rows:[] };
export function trainingForm(t?: any){
  const isNew = !t || !t.id, E = trnEng();
  t = { ...(t?.id ? {} : { date:today(), hotel:hotels()[0]?.id, dept:DEPTS[0], sop:'', trainer:ST.ME.name || '', method:'نظري', attendees:'', duration:30, before:'', after:'', people:[] }), ...(t || ({} as any)) };
  TRF.rows = (t.people || ([] as any[])).map((p?: any) => ({ ...p })); TRF.up = {}; TRF.sid = t.id || newId('tr');
  const sopNames: any[] = [...new Set([...S.checklists.filter((c?: any) => c.kind === 'sop').flatMap((c?: any) => [...new Set((c.items||[]).map((i?: any) => i.g).filter(Boolean))].map((g?: any) => `${c.title} · ${g}`)), ...trnPath().map((p?: any) => p.t), ...S.trainings.map((x?: any) => x.sop).filter(Boolean)])];
  window.__hqiModal.open('training', { t, isNew, sopNames }); // [react-modal] src/modals/TrainingModals.tsx
  // the trainees table, the managers' e-mails and the measure are React (TrnPeople); the rows stay in TRF.rows
  $('#frm').addEventListener('submit', async (e?: any) => {
    e.preventDefault();
    const people = TRF.rows.filter((r?: any) => String(r.n || '').trim()).map((r?: any) => ({ n:String(r.n).trim().slice(0, 60), d:r.d || '', e:r.e ? Number(r.e) : '', tm:r.tm || '', q:r.q === '' || r.q == null ? '' : Math.max(0, Math.min(100, Number(r.q))),
      c:r.c || '', ...(r.c === 'yes' && r.cert ? { cert:r.cert, certType:r.certType || 'img' } : {}), ...(r.c === 'yes' && r.certNo ? { certNo:r.certNo } : {}) }));
    // each certificate gets the next number (001, 002…) across all the sessions
    { let mx = Math.max(0, ...S.trainings.flatMap((x?: any) => (x.people || ([] as any[])).map((p?: any) => parseInt(p.certNo, 10) || 0)));
      people.forEach((p?: any) => { if (p.c === 'yes' && !p.certNo) p.certNo = String(++mx).padStart(3, '0'); }); }
    const d: Record<string, any> = { ...t, date:$('#t_d').value, hotel:$('#t_h').value, dept:$('#t_dp').value, sop:$('#t_s').value.trim(), trainer:$('#t_tr').value.trim(), method:$('#t_me').value, people,
      attendees:people.length || Number(t.attendees) || 0, duration:Number($('#t_m').value), before:$('#t_b').value === '' ? '' : Number($('#t_b').value), after:$('#t_af').value === '' ? '' : Number($('#t_af').value) };
    const to: Record<string, any> = {}; document.querySelectorAll('[data-mg]').forEach((i?: any) => { to[i.dataset.mg] = i.value.trim(); });
    const send = $('#t_agr').checked && people.length, id = TRF.sid;
    if (send){ const miss = Object.entries(to).filter(([, v]: any) => !/^[^@\s]+@[^@\s]+\.[^@\s]+/.test(v)).map(([k]: any) => k); if (miss.length){ $('#t_err').textContent = `اكتبي إيميل مدير: ${miss.join('، ')}، أو ألغي إرسال الاتفاقية`; return; } }
    closeModal(); await save('trainings', id, d); toast('حُفظت الجلسة');
    if (t.planId) patch('trplan', t.planId, { status:'منفذة', sessionId:id, doneAt:new Date().toISOString(), doneBy:ST.ME.name || '' }).catch(() => {});
    // the managers' emails are remembered for next time (training settings)
    if (Object.keys(to).length){ const mg: Record<string, any> = { ...(trnCfg().mgr || ({} as any)) }; let ch = false; Object.entries(to).forEach(([k, v]: any) => { if (v && mg[k] !== v){ mg[k] = v; ch = true; } }); if (ch) save('settings', 'training', { ...trnCfg(), mgr:mg }).catch(() => {}); }
    if (send){ try { const n = await trnSendAgreements({ ...d, id }, to); if (n) toast(`أُرسلت اتفاقية التدريب إلى ${n === 1 ? 'المدير المباشر' : n + ' مدراء'}`); } catch (er){ toast('تعذّر إرسال الاتفاقية: ' + (er?.message || '')); } }
  });
}
// settings kept by the training manager: the engagement labels, the new-employee path, the managers' emails
export function trnCfgForm(){
  const c = trnCfg(), E = trnEng(), P = trnPath(), M: Record<string, any> = { ...(c.mgr || ({} as any)) };
  const rows = P.map((p?: any) => ({ ...p })); // edited in place by the React dialog
  window.__hqiModal.open('trnCfg', { rows }); // [react-modal] src/modals/TrainingModals.tsx
  $('#cf_go').addEventListener('click', async () => {
    const eng = [0, 1, 2, 3, 4].map((k?: any) => (document.querySelector(`[data-ce="${k}"]`)?.value || '').trim() || TRN_ENG_DEF[k]);
    const mgr: Record<string, any> = {}; document.querySelectorAll('[data-cm]').forEach((i?: any) => { if (i.value.trim()) mgr[i.dataset.cm] = i.value.trim(); });
    try { await save('settings', 'training', { ...c, eng, path:rows.filter((r?: any) => r.t), mgr }); closeModal(); toast('حُفظت إعدادات التدريب'); } catch {}
  });
}

/* ---------- department SOP training reports (trreports/{id}: { hotel, dept, date, items:[{ title, trainer, job, ph:{ tr, at, sp } }], by, byName, createdAt })
   Each department files its SOP training with three photos (the training, the attendance sheet, the SOP material); the site makes the PowerPoint
   in the company's layout. The training manager sees a folder per department; the department sees its own file. Photos are kept in «photos». ---------- */
export const SOPR: Record<string, any> = { dept:'', hotel:'', m:'' };
export const SOPR_PH: any[] = [['tr', 'صورة التدريب'], ['at', 'صورة ورقة الحضور'], ['sp', 'صورة ورقة مادة SOP']];
export const soprMine = () => !canSee('training');
export function soprList(){ const d = soprMine() ? myDept() : SOPR.dept;
  return (S.trreports || ([] as any[])).filter((r?: any) => (!d || r.dept === d) && (!SOPR.hotel || r.hotel === SOPR.hotel) && (!SOPR.m || (r.date || '').slice(0, 7) === SOPR.m)).sort((a?: any, b?: any) => String(b.date || '').localeCompare(String(a.date || ''))); }
// the month's plan as a drop-down list: what needs a report now (late, today) stays in sight, the rest of the month folds away
export function tpFold(PL?: any){
  const td = today(), now = PL.filter((x?: any) => !tpIsDone(x) && (x.date || '') <= td), rest = PL.filter((x?: any) => !now.includes(x)), nx = rest.find((x?: any) => !tpIsDone(x));
  const open = (() => { try { return localStorage.getItem('qa-tp-fold') === '1'; } catch { return false; } })();
  return (now.length ? `<div class="tp-list">${now.map((x?: any) => tpItem(x, 'dept')).join('')}</div>` : '<p class="note">لا يوجد تدريب يحتاج تقرير اليوم.</p>')
    + (rest.length ? `<details class="tp-fold" ${open ? 'open' : ''} ontoggle="try{localStorage.setItem('qa-tp-fold',this.open?'1':'0')}catch(e){}"><summary>${icon('today')}<b>باقي تدريبات الشهر</b><span class="num">${rest.length}</span>${nx ? `<small class="note">التالي: ${esc(fDate(nx.date))} · ${esc(tpTitle(nx))}</small>` : ''}</summary><div class="tp-list">${rest.map((x?: any) => tpItem(x, 'dept')).join('')}</div></details>` : '');
}
export const tpTitle = (x?: any) => `${x.topic || ''}${x.ref ? ` (${x.ref})` : ''}`;
export function soprForm(r?: any, plan?: any){
  const mine = soprMine(), d0 = mine ? myDept() : (plan?.dept || SOPR.dept || DEPTS[0]);
  r = r || (plan ? { hotel:plan.hotel, dept:plan.dept, date:plan.date > today() ? today() : plan.date, planId:plan.id, items:[{ title:tpTitle(plan), trainer:plan.trainer || '', job:'', ph:{} }] }
    : { hotel:SOPR.hotel || hotels()[0]?.id, dept:d0, date:today(), items:[{ title:'', trainer:'', job:'', ph:{} }] });
  // the department's trainings still without a report (from 30 days back to a week ahead), to link this report to one of them
  const openP = r.id ? [] : (S.trplan || ([] as any[])).filter((x?: any) => x.status !== 'ملغاة' && !tpIsDone(x) && (!mine || (x.dept === d0 && tpSent(x))) && (x.date || '') >= ymd(addDays(G.NOW, -30)) && (x.date || '') <= ymd(addDays(G.NOW, 7)))
    .sort((a?: any, b?: any) => String(a.date).localeCompare(String(b.date)));
  const id = r.id || newId('sr'), items = (r.items || ([] as any[])).map((x?: any) => ({ ...x, ph:{ ...(x.ph || ({} as any)) } })), fresh: Record<string, any> = {};
  const st: Record<string, any> = { items, fresh }; // drawn and edited by the React dialog (st.paint)
  window.__hqiModal.open('sopr', { r, mine, d0, openP, canDel:!!(r.id && canSee('training')), st }); // [react-modal] src/modals/SopModals.tsx
  $('#sr_pl')?.addEventListener('change', (e?: any) => { const x = openP.find((y?: any) => y.id === e.target.value); r.planId = x ? x.id : ''; if (!x) return;
    items[0].title = tpTitle(x); if (x.trainer) items[0].trainer = x.trainer; $('#sr_dt').value = x.date > today() ? today() : x.date; $('#sr_h').value = x.hotel; if ($('#sr_d')) $('#sr_d').value = x.dept; st.paint(); });
  $('#frm').addEventListener('submit', async (e?: any) => { e.preventDefault(); const dl = !!e.submitter?.dataset.dl, btns: any[] = [...$('#frm').querySelectorAll('button')];
    if (items.some((x?: any) => !String(x.title || '').trim())){ $('#sr_e').textContent = 'اكتبي عنوان كل تدريب'; return; }
    btns.forEach((b?: any) => b.disabled = true); $('#sr_e').textContent = 'جارٍ الحفظ…';
    try {
      const hotel = $('#sr_h').value, dept = mine ? d0 : $('#sr_d').value;
      for (const x of items) for (const [k] of SOPR_PH){ const v = x.ph[k]; if (v && fresh[v]){ const pid = newId('ph'); PHOTOS[pid] = fresh[v]; await save('photos', pid, { data:fresh[v], hotel, refId:id, kind:'trrep', createdAt:new Date().toISOString() }); x.ph[k] = pid; } }
      const d: Record<string, any> = { ...r, hotel, dept, date:$('#sr_dt').value, items:items.map((x?: any) => ({ title:String(x.title).trim().slice(0, 120), trainer:String(x.trainer || '').trim().slice(0, 60), job:String(x.job || '').trim().slice(0, 60), ph:x.ph })),
        by:r.by || ST.ME.id || '', byName:r.byName || ST.ME.name || '', createdAt:r.createdAt || new Date().toISOString(), updatedAt:new Date().toISOString() };
      if (!d.planId) delete d.planId;
      delete d.id; await save('trreports', id, d); closeModal(); toast('حُفظ التقرير في ملف القسم');
      // a new report from a department: the training manager hears by email
      if (!r.id && !canSee('training') && G.OTPCFG.url) ST.AUTH.currentUser?.getIdToken().then((t?: any) => worker('/notify/trainer', { kind:'sopr', id }, t)).catch(() => {});
      // the training in the plan becomes «منفذة», for the training manager and the quality manager
      if (d.planId) patch('trplan', d.planId, { status:'منفذة', reportId:id, doneAt:new Date().toISOString(), doneBy:ST.ME.name || '' }).catch(() => {});
      if (dl) await soprPptx({ id, ...d });
    } catch (er){ $('#sr_e').textContent = 'تعذّر الحفظ: ' + (er?.message || ''); btns.forEach((b?: any) => b.disabled = false); } });
  $('#sr_rm')?.addEventListener('click', async () => { if (!confirm('حذف هذا التقرير؟')) return; closeModal(); await del('trreports', r.id); toast('حُذف التقرير'); });
}
// the background of the company's slides: a soft gradient from light cream to sand
export function soprBg(){ const c = document.createElement('canvas'); c.width = 1600; c.height = 800; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 800);
  gr.addColorStop(0, '#F6F1EA'); gr.addColorStop(0.07, '#DEC8B0'); gr.addColorStop(0.41, '#C7A47D'); gr.addColorStop(0.97, '#E9DCCB'); gr.addColorStop(1, '#F6F1EA'); g.fillStyle = gr; g.fillRect(0, 0, 1600, 800); return c.toDataURL('image/jpeg', 0.9); }
export const imgSize = (src?: any) => new Promise((res?: any) => { const im = new Image(); im.onload = () => res({ w:im.width, h:im.height }); im.onerror = () => res(null); im.src = src; });
export async function soprPptx(r?: any){
  await loadLib(LIBS.pptx);
  const P = new window.PptxGenJS(); P.defineLayout({ name:'SR', width:20, height:10 }); P.layout = 'SR'; P.rtlMode = true; P.title = 'تقرير تدريب SOP';
  const F = 'Dubai', DK = '3B2918', MID = '6E5A45', BR = '7A5530', CR = 'F1E7D9', GOLD = 'C29A66', in_ = (px?: any) => px / 96;
  const T = (o?: any) => ({ fontFace:F, rtlMode:true, lang:'ar-SA', align:'right', valign:'middle', color:DK, margin:0, ...o });
  const bg = soprBg(), logoSrc = ((await logoImg(1200)) as any)?.data, lz = logoSrc ? await imgSize(logoSrc) : null, thanks = await urlData('brand/thanks.png');
  let pg = 0;
  const foot = (s?: any) => { s.addShape(P.shapes.LINE, { x:in_(78), y:in_(879), w:in_(1762), h:0, line:{ color:GOLD, width:1 } });
    if (logoSrc){ const r0 = lz ? (lz as any).w / (lz as any).h : 1, h = in_(62), w = h * r0; s.addImage({ data:logoSrc, x:in_(1840) - w, y:in_(888), w, h }); }
    s.addText(brandName(), T({ x:in_(1100), y:in_(890), w:in_(668), h:in_(58), fontSize:12, bold:true }));
    if (G.BRAND.web) s.addText(G.BRAND.web, T({ x:in_(750), y:in_(890), w:in_(419), h:in_(58), fontSize:10, color:MID, align:'center' }));
    if (pg > 1){ s.addShape(P.shapes.OVAL, { x:in_(78), y:in_(892), w:in_(54), h:in_(54), fill:{ color:BR }, line:{ color:BR } }); s.addText(String(pg), T({ x:in_(78), y:in_(892), w:in_(54), h:in_(54), fontSize:12, bold:true, color:'FFFFFF', align:'center' })); } };
  const slide = () => { const s = P.addSlide(); pg++; s.background = { data:bg }; return s; };
  // 1) cover
  let s = slide();
  s.addShape(P.shapes.OVAL, { x:in_(182), y:in_(184), w:in_(641), h:in_(612), fill:{ color:'D9BE9C', transparency:35 }, line:{ color:'D9BE9C', transparency:100 } });
  if (logoSrc){ const w = in_(460), h = w * (lz ? (lz as any).h / (lz as any).w : 1); s.addImage({ data:logoSrc, x:in_(182) + (in_(641) - w) / 2, y:in_(184) + (in_(612) - h) / 2, w, h });
    { const h = in_(150), w = h * (lz ? (lz as any).w / (lz as any).h : 1); s.addImage({ data:logoSrc, x:in_(1840) - w, y:in_(14), w, h }); } }
  s.addText([{ text:'تقرير تدريب تشغيل', options:{ breakLine:true } }, { text:'الإجراءات القياسية SOP', options:{ breakLine:true } }, { text:r.date.split('-').reverse().join('/'), options:{ fontSize:30 } }],
    T({ x:in_(900), y:in_(300), w:in_(880), h:in_(270), fontSize:40, bold:true, color:'FFFFFF', align:'center', lineSpacingMultiple:1.1 }));
  s.addText(`${r.dept} · ${hName(r.hotel)}`, T({ x:in_(900), y:in_(580), w:in_(880), h:in_(50), fontSize:20, color:'FFFFFF', align:'center' }));
  foot(s);
  // 2) one slide per training: title, trainer, the three photos
  const fr: any[] = [[1320, 1360, 'tr'], [684, 723, 'at'], [40, 78, 'sp']];
  for (const x of r.items || ([] as any[])){
    s = slide();
    s.addText('تدريب الإجراءات التشغيلية القياسية SOP', T({ x:in_(520), y:in_(47), w:in_(1320), h:in_(50), fontSize:30, bold:true }));
    s.addShape(P.shapes.ROUNDED_RECTANGLE, { x:in_(78), y:in_(45), w:in_(346), h:in_(52), rectRadius:0.27, fill:{ color:BR }, line:{ color:BR } });
    s.addText(r.dept, T({ x:in_(78), y:in_(45), w:in_(346), h:in_(52), fontSize:14, bold:true, color:'FFFFFF', align:'center' }));
    s.addShape(P.shapes.ROUNDED_RECTANGLE, { x:in_(665), y:in_(117), w:in_(855), h:in_(125), rectRadius:0.12, fill:{ color:'FFFFFF', transparency:15 }, line:{ color:'FFFFFF', transparency:100 }, shadow:{ type:'outer', blur:4, offset:2, angle:90, color:'000000', opacity:0.12 } });
    s.addShape(P.shapes.OVAL, { x:in_(1438), y:in_(153), w:in_(58), h:in_(58), fill:{ color:BR }, line:{ color:BR } });
    s.addText([{ text:`عنوان التدريب: ${x.title}`, options:{ bold:true, fontSize:16, breakLine:true } }, { text:[x.trainer && `المدرب: ${x.trainer}`, x.job && `المسمى الوظيفي: ${x.job}`].filter(Boolean).join('     ') || ' ', options:{ fontSize:13, color:MID } }],
      T({ x:in_(690), y:in_(128), w:in_(730), h:in_(104) }));
    for (const [fx, ix, k] of fr){
      s.addShape(P.shapes.ROUNDED_RECTANGLE, { x:in_(fx), y:in_(265), w:in_(575), h:in_(601), rectRadius:0.15, fill:{ color:CR }, line:{ color:'E8DAC6' }, shadow:{ type:'outer', blur:6, offset:3, angle:90, color:'000000', opacity:0.15 } });
      s.addShape(P.shapes.RECTANGLE, { x:in_(ix), y:in_(322), w:in_(496), h:in_(434), fill:{ color:'FFFFFF' }, line:{ color:'000000', width:1.5 } });
      const pid = x.ph?.[k], data = pid ? await loadPhotoData(pid) : null, im = data && data !== PIXEL ? await toJpeg(data, 1400) : null;
      if (im){ const bw = in_(476), bh = in_(414), sc = Math.min(bw / (im as any).w, bh / (im as any).h), w = (im as any).w * sc, h = (im as any).h * sc; s.addImage({ data:(im as any).data, x:in_(ix + 10) + (bw - w) / 2, y:in_(332) + (bh - h) / 2, w, h }); }
      else s.addText('أدرج الصورة هنا', T({ x:in_(ix), y:in_(322), w:in_(496), h:in_(434), fontSize:14, color:'A89882', align:'center' }));
      s.addText(SOPR_PH.find((p?: any) => p[0] === k)[1], T({ x:in_(fx), y:in_(775), w:in_(575), h:in_(60), fontSize:24, bold:true, align:'center' }));
    }
    foot(s);
  }
  // 3) thanks
  s = slide();
  if (thanks){ const z = await imgSize(thanks), h = in_(640), w = h * (z ? (z as any).w / (z as any).h : 0.95); s.addImage({ data:thanks, x:(20 - w) / 2, y:in_(150), w, h }); }
  else s.addText('شكراً', T({ x:0, y:3.5, w:20, h:2, fontSize:80, align:'center' }));
  foot(s);
  await saveFile(`تقرير تدريب SOP - ${r.dept} - ${r.date}.pptx`, await P.write({ outputType:'blob' }));
}

/* ---------- «تقارير التدريب وSOP»: one monthly A4 report from the sessions, the training schedule, the paths and the SOP audits ---------- */
export const TRR: Record<string, any> = { m:'', hotel:'' };
export function trrPaper(){ return window.__hqiDocs.trrPaper(); } // [react-docs] src/reports/

/* ---------- «ملفات تدريب الموظفين»: each department's staff with their training file (sessions, hours, the new-employee path, certificates, level);
   the training manager sees every department, a department account its own staff ---------- */
export const TFL: Record<string, any> = { dept:'', hotel:'', q:'' };
export const trfMine = () => !canSee('training');
export const trfCerts = (x?: any) => x.rec.filter((r?: any) => r.p.c === 'yes').length;
/* «لوحتي» follows the menu: one card per menu section, with the pages this account can open, each with its key figure and a link.
   A department account (its department set in the account) sees its own department's figures where the records carry a department. */
export function homeStats(k?: any, d?: any){
  const mo = today().slice(0, 7), D = (x?: any) => !d || String(x.dept || '').trim() === d, td = today();
  const v = (n?: any, l?: any, cls: any = '') => ({ n, l, cls });
  switch (k){
    case 'deptf': { const l = myDeptItems().filter((c?: any) => c.status !== 'مغلقة' && c.deptStatus !== 'تم'); return v(l.length, 'ملاحظة مفتوحة', l.length ? 'warn' : 'ok'); }
    case 'complaints': { const l = openC().filter(D), od = l.filter((c?: any) => cState(c).k === 'overdue').length; return v(l.length, `مفتوحة${od ? ` · ${od} متأخرة` : ''}`, od ? 'bad' : l.length ? 'warn' : 'ok'); }
    case 'calls': { const l = (S.courtesy || ([] as any[])).filter((x?: any) => inM(x.date, mo)); return v(l.length, 'مكالمة هذا الشهر'); }
    case 'reviews': { const l = unreplied(); return v(l.length, 'تقييم سيئ بلا تواصل', l.length ? 'warn' : 'ok'); }
    case 'guest': { const l = (S.surveys || ([] as any[])).filter((x?: any) => inM(x.at, mo)); return v(l.length, 'استبيان هذا الشهر'); }
    case 'audr': { const l = (S.schedules || ([] as any[])).filter((x?: any) => D(x) && !x.auditId && (x.date || '') < td && (x.date || '') >= ymd(addDays(G.NOW, -30))); return v(l.length, 'جولة فات موعدها', l.length ? 'bad' : 'ok'); }
    case 'rounds': { const l = S.audits.filter((a?: any) => D(a) && a.status === 'مكتملة' && inM(a.date, mo)); return v(l.length, 'جولة مكتملة هذا الشهر'); }
    case 'walks': { const l = S.capa.filter((c?: any) => c.walkId && D(c) && c.status !== 'مغلقة'); return v(l.length, 'ملاحظة جولة مفتوحة', l.length ? 'warn' : 'ok'); }
    case 'plan': { const l = (S.schedules || ([] as any[])).filter((x?: any) => D(x) && !x.auditId && (x.date || '') >= td && (x.date || '') <= ymd(addDays(G.NOW, 7))); return v(l.length, 'جولة خلال 7 أيام'); }
    case 'capa': { const l = S.capa.filter((c?: any) => !c.walkId && D(c) && c.status !== 'مغلقة'), od = l.filter((c?: any) => aState(c).k === 'overdue').length; return v(l.length, `مفتوح${od ? ` · ${od} متأخر` : ''}`, od ? 'bad' : l.length ? 'warn' : 'ok'); }
    case 'maint': { const l = (S.workorders || ([] as any[])).filter((x?: any) => D(x) && woState(x).k !== 'done'), lt = l.filter((x?: any) => woState(x).k === 'late').length; return v(l.length, `أمر مفتوح${lt ? ` · ${lt} متأخر` : ''}`, lt ? 'bad' : ''); }
    case 'incidents': { const l = (S.incidents || ([] as any[])).filter((x?: any) => D(x) && inM(x.date || x.at || x.createdAt, mo)); return v(l.length, 'حادث هذا الشهر'); }
    case 'rca': { const l = S.rca.filter((x?: any) => D(x) && x.status !== 'مغلق'); return v(l.length, 'تحليل مفتوح', l.length ? 'warn' : 'ok'); }
    case 'training': { const l = S.trainings.filter((t?: any) => D(t) && inM(t.date, mo)); return v(l.length, 'جلسة هذا الشهر'); }
    case 'sopf': { const n = can('sop') ? sopLate() : 0; return v(n, 'تدقيق SOP متأخر', n ? 'bad' : 'ok'); }
    case 'trrep': { const l = (S.trreports || ([] as any[])).filter((r?: any) => D(r) && inM(r.date, mo)); return v(l.length, 'تقرير SOP هذا الشهر'); }
    case 'sopr': { const l = (S.trplan || ([] as any[])).filter((x?: any) => (!d || (x.dept === d && tpSent(x))) && x.status !== 'ملغاة' && inM(x.date, mo)), lt = l.filter((x?: any) => tpState(x)[0] === 'bad').length;
      return v(`${l.filter(tpIsDone).length}/${l.length}`, `تدريب منفذ هذا الشهر${lt ? ` · ${lt} متأخر` : ''}`, lt ? 'bad' : ''); }
    case 'trfile': { const l = trnPeople().filter((x?: any) => !d || x.dept === d); return v(l.length, `موظف له ملف تدريب${l.length ? ` · ${l.filter((x?: any) => x.rec.some((r?: any) => inM(r.t.date, mo))).length} تدرّبوا هذا الشهر` : ''}`); }
    case 'docs': return v((S.docs || ([] as any[])).length, 'وثيقة وإجراء');
    case 'ext': { const l = (S.extcomplaints || ([] as any[])).filter((x?: any) => !['closed', 'dismissed', 'replied'].includes(xcState(x).k)), lt = l.filter((x?: any) => xcState(x).k === 'late').length; return v(l.length, `قيد المعالجة${lt ? ` · ${lt} متأخرة` : ''}`, lt ? 'bad' : ''); }
    case 'comp': { const n = (S.compliance || ([] as any[])).filter((x?: any) => cmpState(x).cls === 'bad').length; return v(n, 'ترخيص أو فحص منتهٍ', n ? 'bad' : 'ok'); }
    case 'suppliers': return v((S.suppliers || ([] as any[])).length, 'مورد');
    case 'reports': return v('', 'الأسبوعي والشهري والتقارير الذكية');
    case 'kpi': return v('', 'مؤشرات الأداء وأهدافها');
    case 'pubrep': return v('', 'التقارير المعتمدة');
    default: return v('', '');
  }
}
export function homeGroups(){
  // only a department account (one that answers or reports for its department) sees its own department's figures; the training manager and managers see all
  const d = !can('training') && (can('reply') || soprOn()) ? myDept() : '', skip: any[] = ['home', 'today', 'account', 'gloss', 'aic', 'close'];
  return NAV_GROUPS.map(([t, keys]: any, gi?: any) => { const ks = keys.filter((k?: any) => !skip.includes(k) && VIEWS[k] && viewAllowed(k) && !navHidden(k)); if (!ks.length) return '';
    return `<section class="card hg"><h2>${icon(VIEWS[ks[0]].ic)}${esc(t || 'الأساسيات')}</h2>${ks.map((k?: any) => { let st; try { st = homeStats(k, d); } catch { st = { n:'', l:'' }; }
      return `<a class="hg-row" href="#${k}"><span class="hg-ic">${icon(VIEWS[k].ic)}</span><span class="hg-t"><b>${esc(VIEWS[k].title)}</b>${st.l ? `<small>${esc(st.l)}</small>` : ''}</span>${st.n !== '' && st.n != null ? `<b class="hg-n num ${st.cls || ''}">${esc(String(st.n))}</b>` : '<span class="hg-go">فتح</span>'}</a>`; }).join('')}</section>`; }).join('');
}
export function myTasksCard(){
  const all = myTasks(), byTime = (a?: any, b?: any) => (a.time || '99').localeCompare(b.time || '99') || (a.title || '').localeCompare(b.title || '', 'ar');
  const now = all.filter((t?: any) => { const s = mtState(t); return t.freq === 'daily' || s.k === 'today' || s.k === 'late' || (s.k === 'done' && s.due === today()); }).sort(byTime);
  const lists: Record<string, any> = { today:now, weekly:all.filter((t?: any) => t.freq === 'weekly'), monthly:all.filter((t?: any) => t.freq === 'monthly'), yearly:all.filter((t?: any) => t.freq === 'yearly' || t.freq === 'once') };
  const tabs: any[] = [['today','اليوم', now.filter((t?: any) => mtState(t).k !== 'done').length],['weekly','الأسبوع'],['monthly','الشهر'],['yearly','السنة'],['all','إدارة الكل']];
  const doneN = now.filter((t?: any) => mtState(t).k === 'done').length;
  let body;
  if (MT.tab === 'all'){
    body = Object.keys(FREQ).map((f?: any) => { const l = all.filter((t?: any) => t.freq === f).sort(byTime); return l.length ? `<div class="lbl">${FREQ[f]} · <span class="num">${l.length}</span></div><ul class="mt-list">${l.map((t?: any) => mtRow(t, true)).join('')}</ul>` : ''; }).join('') || '';
  } else {
    const l = (lists[MT.tab] || ([] as any[])).slice().sort((a?: any, b?: any) => (MT.tab === 'today' ? 0 : mtDue(a).localeCompare(mtDue(b))) || byTime(a, b));
    body = l.length ? `<ul class="mt-list">${l.map((t?: any) => mtRow(t)).join('')}</ul>` : '';
  }
  const empty = !all.length;
  return `<h2>${icon('flag')}مهامي${MT.tab === 'today' && now.length ? `<span class="meta num">أُنجز ${doneN} من ${now.length}</span>` : ''}<button class="btn sm pri" data-act="mt-new" style="margin-inline-start:auto">${icon('plus')}مهمة</button></h2>
    <div class="mt-tabs" role="tablist">${tabs.map(([k, t, n]: any) => `<button role="tab" aria-selected="${MT.tab === k}" data-act="mt-tab" data-t="${k}">${t}${n ? ` <span class="cnt num">${n}</span>` : ''}</button>`).join('')}</div>
    ${body || `<p class="note" style="margin:8px 0 0">${empty ? 'أضف مهامك اليومية والأسبوعية والشهرية والسنوية، وكل مهمة تظهر لك في موعدها مع تذكير إذا تأخرت.' : 'لا توجد مهام هنا.'}</p>`}
    ${empty && can('day') ? `<div class="mfoot" style="justify-content:flex-start"><button class="btn sm gold" data-act="mt-import">${icon('repeat')}نقل جدولي الحالي ومهامي الدورية إلى «مهامي» لتعديلها</button></div>` : ''}`;
}
export function mtForm(t?: any){
  const isNew = !t; t = t || { title:'', freq:'daily', time:'', end:'', wd:G.NOW.getDay(), md:G.NOW.getDate(), ym:G.NOW.getMonth() + 1, yd:G.NOW.getDate(), date:today(), note:'', go:'' };
  window.__hqiModal.open('mt', { t, isNew }); // [react-modal] src/modals/PlanModals.tsx
  const sync = () => { const f = $('#t_f').value; document.querySelectorAll('#mtF [data-f]').forEach((el?: any) => el.hidden = el.dataset.f !== f); };
  $('#t_f').addEventListener('change', sync); sync();
  $('#mtF').addEventListener('submit', async (e?: any) => { e.preventDefault();
    const d: Record<string, any> = { ...t, owner:ST.ME.id, title:$('#t_t').value.trim(), freq:$('#t_f').value, wd:Number($('#t_wd').value), md:$('#t_md').value === 'last' ? 'last' : Number($('#t_md').value),
      ym:Number($('#t_ym').value), yd:Math.min(31, Math.max(1, Number($('#t_yd').value) || 1)), date:$('#t_dt').value, time:$('#t_tm').value, end:$('#t_te').value, go:$('#t_go').value, note:$('#t_n').value.trim(), done:t.done || ({} as any) };
    if (!d.title) return;
    if (isNew) d.createdAt = new Date().toISOString();
    closeModal(); await save('mytasks', t.id || newId('mt'), d); toast(isNew ? 'أُضيفت المهمة' : 'حُفظت المهمة'); });
}
export async function mtToggle(id?: any){
  const t = myTasks().find((x?: any) => x.id === id); if (!t) return;
  const k = mtPeriod(t), done: Record<string, any> = { ...(t.done || ({} as any)) };
  if (done[k]) delete done[k]; else done[k] = new Date().toISOString();
  const keep = Object.keys(done).sort().slice(-60), nd: Record<string, any> = {}; keep.forEach((x?: any) => nd[x] = done[x]);
  await patch('mytasks', id, { done:nd });
}
export async function mtImport(btn?: any){
  btn.disabled = true;
  const base: Record<string, any> = { owner:ST.ME.id, done:{}, createdAt:new Date().toISOString(), note:'' }, out: any[] = [];
  const sun = weekSun(G.NOW);
  blocksFor(G.NOW).filter((b?: any) => !b.day && !b.brk).forEach((b?: any) => out.push({ ...base, title:b.title, freq:'daily', time:b.s, end:b.e, go:b.go || '', note:b.out ? 'المخرج: ' + b.out : '' }));
  for (let wd = 0; wd < 7; wd++){
    const d = addDays(sun, wd); if (!isWork(d)) continue;
    blocksFor(d).filter((b?: any) => b.day && b.title && !/^لا /.test(b.title)).forEach((b?: any) => out.push({ ...base, title:b.title, freq:'weekly', wd, time:b.s, end:b.e, go:b.go || '', note:b.out && b.out !== '—' ? 'المخرج: ' + b.out : '' }));
  }
  out.push({ ...base, title:'إعداد التقرير الشهري وإرساله', freq:'monthly', md:5, go:'reports', note:'تقرير شهري لكل فندق (PDF)' });
  out.push({ ...base, title:'تحديد الاحتياجات التدريبية للشهر القادم', freq:'monthly', md:15, go:'training', note:'خطة تدريب الشهر القادم' });
  out.push({ ...base, title:'اجتماع مديري الفنادق الشهري', freq:'monthly', md:25, go:'kpi', note:'محضر الاجتماع وقرارات المتابعة' });
  out.push({ ...base, title:'تحديث مؤشرات الأداء الشهرية', freq:'monthly', md:'last', go:'kpi', note:'مؤشرات الشهر محدّثة' });
  [[1,'الرابع'],[4,'الأول'],[7,'الثاني'],[10,'الثالث']].forEach(([ym, q]: any) => out.push({ ...base, title:`إعداد التقرير الربع سنوي (الربع ${q})`, freq:'yearly', ym, yd:7, go:'reports', note:'تقرير الربع للإدارة' }));
  try { const bt = ST.DB.batch(); out.forEach((t?: any) => bt.set(ST.DB.collection('mytasks').doc(newId('mt')), t)); await bt.commit(); toast(`نُقلت ${out.length} مهمة إلى «مهامي». عدّلي أو احذفي ما تريدين.`); MT.tab = 'all'; }
  catch { toast('تعذّر النقل، حاولي مرة أخرى'); btn.disabled = false; }
}
export const CAT_DEPT: Record<string, any> = { 'نظافة':'الإشراف الداخلي', 'تكييف':'الهندسة والصيانة', 'صيانة':'الهندسة والصيانة', 'إفطار':'الأغذية والمشروبات', 'تسجيل دخول':'المكتب الأمامي', 'أخرى':'المكتب الأمامي' };
export const WO_PRI: Record<string, any> = { 'عاجل':4, 'عالي':24, 'عادي':72 };
export const WO_CATS: any[] = ['كهرباء','سباكة','تكييف','نجارة','أجهزة','دهان','أخرى'];
export const WO_ST: any[] = ['جديد','قيد التنفيذ','مكتمل'];
export const DOC_ST: any[] = ['ساري','مسودة','ملغى'];
