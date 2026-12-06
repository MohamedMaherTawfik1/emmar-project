/* eslint-disable @typescript-eslint/no-explicit-any */
/*
 * The pages (VIEWS), who may open which, the menu counts, and redrawing the page (fullRender, updateView).
 *
 * Moved from the legacy app.legacy.js (tools/carve.cjs) and still loosely typed (tsconfig.core.json): parameters
 * are `any`, and `as any` marks the places that need a real type.
 */

import { AUR } from './audits';
import { glossify } from './glossary';
import { aiOn } from './ai';
import { renderNotice } from './reviews';
import { REQ_TYPES, closeModal, toast, worker } from './messaging';
import { capaAddPhotos, mrAuto, msgDue, msgPending, wkAuto } from './guests';
import { rcaState } from './rca';
import { fPct, schedCard, sopLate, vidPartDb, vidPlay } from './rounds';
import { tpLate } from './training';
import { seesPub } from './reports';
import { myDept, myDeptItems } from './dept';
import { MINE, alignForms, applyGates, audrOn, audrUse, can, canSee, loadUsage, migrateRoles3, migrateRoles4, migrateRoles5, roleDefs, roleHides, roleViews, rolesDoc, seedForms, soprOn, toReview } from './accounts';
import { RAW, S } from '../data/collections';
import { state as ST } from '../data/session';
import { fDateY, newId } from './base';
import { aState, cState, dayPlan, hName, openC, overdueA, overdueC, unreplied, verifyDue } from './domain';
import { $, GQ, esc, icon, ymd } from './format';
import { save } from './session';
import { G } from './state';

/* ---------- navigation ---------- */
export const VIEWS: Record<string, any> = {
  home:{ title:'لوحتي', ic:'today' },
  today:{ title:'يومي', ic:'today' },
  aic:{ title:'مركز الذكاء الاصطناعي', short:'الذكاء', ic:'focus' },
  kpi:{ title:'مؤشرات الأداء', short:'المؤشرات', ic:'chart' },
  complaints:{ title:'الشكاوى', ic:'complaints' },
  ext:{ title:'الشكاوى الخارجية', short:'الخارجية', ic:'flag' },
  calls:{ title:'مكالمات المجاملة', short:'المكالمات', ic:'phone' },
  msgs:{ title:'رسائل النزلاء', short:'الرسائل', ic:'mail' },
  reviews:{ title:'التقييمات', ic:'reviews' },
  capa:{ title:'الإجراءات التصحيحية', short:'الإجراءات', ic:'capa' },
  audr:{ title:'جولات التدقيق', short:'التدقيق', ic:'check' },
  rounds:{ title:'الجولات الميدانية', short:'الجولات', ic:'rounds' },
  walks:{ title:'جولات الملاحظات', short:'الملاحظات', ic:'camera' },
  deptf:{ title:'ملاحظات قسمي', short:'قسمي', ic:'reply' },
  plan:{ title:'جدولة الجولات', short:'الجدولة', ic:'repeat' },
  sopf:{ title:'متابعة SOP', short:'SOP', ic:'check' },
  maint:{ title:'أوامر الصيانة', short:'الصيانة', ic:'focus' },
  incidents:{ title:'الحوادث والمفقودات', short:'الحوادث', ic:'alert' },
  suppliers:{ title:'تقييم الموردين', short:'الموردون', ic:'list' },
  guest:{ title:'صوت النزيل', short:'النزلاء', ic:'note' },
  rca:{ title:'تحليل السبب الجذري', ic:'rca' },
  training:{ title:'التدريب', ic:'training' },
  trrep:{ title:'تقارير التدريب وSOP', short:'تقارير التدريب', ic:'report' },
  sopr:{ title:'تقارير SOP للأقسام', short:'تقارير الأقسام', ic:'book' },
  trfile:{ title:'ملفات تدريب الموظفين', short:'ملفات الموظفين', ic:'user' },
  reports:{ title:'التقارير', ic:'report' },
  pubrep:{ title:'التقارير المعتمدة', short:'المعتمدة', ic:'check' },
  close:{ title:'إغلاق اليوم', short:'الإغلاق', ic:'close' },
  docs:{ title:'الوثائق والإجراءات', short:'الوثائق', ic:'book' },
  comp:{ title:'الامتثال والتراخيص والمخاطر', short:'الامتثال', ic:'flag' },
  gloss:{ title:'قاموس المصطلحات', short:'القاموس', ic:'book' },
  account:{ title:'الحساب والإعدادات', short:'حسابي', ic:'user' }
};
/* moved to ST: cur */
export const mobMain = () => ['home','today','deptf','complaints', hubOn() ? 'audr' : 'rounds','capa','kpi','reviews','rca','training','account'].filter((k?: any) => viewAllowed(k) && !navHidden(k)).slice(0, 4);
export const VIEW_PERM: Record<string, any> = { trrep:'training', comp:'docs', deptf:'reply', sopf:'sop', msgs:'complaints', calls:'complaints', ext:'complaints', walks:'capa', today:'day', close:'day', kpi:'kpi', reports:'reports', plan:'rounds', maint:'maint', guest:'guest', incidents:'incidents', suppliers:'suppliers' };
export function viewAllowed(k?: any){ if (ST.NOACCESS || ST.MEMBER?.mustChange) return k === 'account' || (ST.NOACCESS && k === 'gloss');
  // «لوحتي»: the home of every account that has no «يومي» (department heads, trainer, managers…), built from its own permissions and department
  // department SOP training reports: the training manager sees every department; a department head files and sees their own
  // the admin account has only the settings pages; these page checks come before the role's page list, so it is kept out of them here
  if (ST.ROLE === 'admin') return k === 'account';
  // pages the system admin hid for this role (الأدوار والصلاحيات ← الصفحات الظاهرة); its data permissions stay as they are
  if (k !== 'account' && roleHides(ST.ROLE).includes(k)) return false;
  // «متابعة SOP» is part of «جولات التدقيق» (SOP audits): old links open it there
  if (k === 'sopf') return false;
  // rating goals and «صوت النزيل» (surveys and NPS) are for the quality manager only
  if (k === 'guest' && ST.ROLE !== 'quality') return false;
  if (k === 'sopr') return canSee('training') || soprOn();
  // employees' training files: the training manager for every department, a department account for its own staff (view only)
  if (k === 'trfile') return canSee('training') || (soprOn() && !!myDept());
  // audit rounds: the quality team (rounds) and the training manager (SOP audits)
  if (k === 'audr') return audrOn();
  if (k === 'rounds' && !canSee('rounds') && canSee('sop') && !ST.NOACCESS) return true;
  // the front desk has no «لوحتي» (its department's training and notes are for the front office manager)
  if (k === 'home' && ST.ROLE === 'fodesk') return false;
  if (k === 'home') return !MINE() && !canSee('day') && !(roleViews() && roleViews().includes('today')); if (k === 'pubrep' && !seesPub()) return false; if (k === 'aic' && ST.ROLE !== 'quality' && !(roleDefs()[ST.ROLE]?.custom && can('reports'))) return false; const vs = roleViews(); if (vs && !vs.includes(k)) return false; if (vs && k === 'today') return true; return !VIEW_PERM[k] || canSee(VIEW_PERM[k]); }
export const firstView = () => (ST.NOACCESS || ST.MEMBER?.mustChange) ? 'account' : (Object.keys(VIEWS).find(viewAllowed) || 'account');
export const navCounts = () => ({ sopr: can('training') || (soprOn() && myDept()) ? tpLate(can('training') ? '' : myDept()).length : 0, deptf: can('reply') ? myDeptItems().filter((c?: any) => c.status !== 'مغلقة' && c.deptStatus !== 'تم').length : 0, sopf: can('sop') ? sopLate() : 0, walks: S.capa.filter((c?: any) => c.walkId && c.status !== 'مغلقة' && c.deptStatus === 'تم').length, complaints: overdueC().length, reviews: unreplied().length, capa: overdueA().length + S.capa.filter(verifyDue).length, rca: S.rca.filter((r?: any) => rcaState(r).k === 'overdue').length, rounds: toReview().length, msgs: G.MSG_WA ? (S.msgjobs || ([] as any[])).filter((j?: any) => (j.numbers || ([] as any[])).some((x?: any) => x.st === 'failed')).length : (S.msgjobs || ([] as any[])).filter((j?: any) => msgDue(j) && msgPending(j)).length });
export function moreSheet(){ window.__hqiModal.open('more'); } // [react-modal] src/modals/SystemModals.tsx
// the green rail in groups, so related pages sit together under a short heading
export const NAV_GROUPS: any[] = [['', ['home', 'today', 'deptf', 'aic', 'kpi', 'reports', 'pubrep']], ['آراء وشكاوى النزلاء', ['complaints', 'calls', 'msgs', 'reviews', 'guest']], ['التدقيق والجولات الميدانية', ['audr', 'rounds', 'walks', 'plan']],
  ['التشغيل ومتابعة البلاغات', ['capa', 'maint', 'incidents', 'rca']], ['التدريب وإجراءات التشغيل', ['training', 'sopf', 'trrep', 'sopr', 'trfile', 'docs']], ['الامتثال وجهات التقييم', ['ext', 'comp', 'suppliers', 'gloss']], ['', ['account']]];
// pages reached from inside another page instead of the menu: «إغلاق اليوم» from «يومي», «التقارير المعتمدة» from «التقارير» (when the account has it),
// the AI assistants from «الحساب ← الذكاء الاصطناعي», the glossary from the ؟ button, and «ملاحظات قسمي» only for an account with a department
// the SOP audit page is reached from «بدء جولة الآن» in «جولات التدقيق» for an account that may start audits there, so it is not listed twice
export const navHidden = (k?: any) => hubHidden(k) || (k === 'rounds' && !canSee('rounds') && canSee('sop') && audrUse()) || k === 'close' || k === 'aic' || k === 'gloss' || (k === 'pubrep' && viewAllowed('reports')) || (k === 'deptf' && !myDept() && !['maintlead', 'hklead'].includes(ST.ROLE));
/* the menu (navGrouped, renderNav) is React: src/shell/Rail.tsx */
export function renderNav(){ window.__hqiShell.paint('nav'); } // [react-shell] src/shell/Rail.tsx (Nav, Who)
export function renderSync(){ window.__hqiShell.paint('sync'); } // [react-shell] src/shell/Rail.tsx (Sync)
export function tickClock(){ window.__hqiShell.paint('clock'); } // [react-shell] src/shell/Rail.tsx (Clock)
export async function openAuditVideo(itemId?: any, vid?: any){ try { const d = (await ST.DB.collection('auditItems').doc(itemId).get()).data(); const v = ((d?.videos || ([] as any[])) as any).find((x?: any) => x.id === vid) || d?.videos?.[0];
  if (v) vidPlay(v, vidPartDb, `فيديو البند ${((d as any).idx ?? 0) + 1}${d.item ? ' · ' + (d.item as any).slice(0, 40) : ''}`); else toast('لم يُعثر على الفيديو'); } catch { toast('تعذّر فتح الفيديو'); } }
export const AVL: Record<string, any> = {};
export async function avLinkFor(a?: any){ if (AVL[a.id]) return AVL[a.id]; if (!G.OTPCFG.url || !ST.AUTH?.currentUser) return '';
  try { const r = await worker('/av/link', { auditId:a.id }, await ST.AUTH.currentUser.getIdToken()); return AVL[a.id] = r.token || ''; } catch { return ''; } }
export async function openCapaVideo(id?: any, vid?: any){ try { const d = (await ST.DB.collection('capa').doc(id).get()).data(); const v = ((d?.afterVideos || ([] as any[])) as any).find((x?: any) => x.id === vid) || d?.afterVideos?.[0];
  if (v) vidPlay(v, vidPartDb, `فيديو بعد الإصلاح · إجراء رقم ${d.no || ''}`); else toast('لم يُعثر على الفيديو'); } catch { toast('تعذّر فتح الفيديو'); } }
export function fullRender(){ if (!viewAllowed(ST.cur)) ST.cur = firstView(); renderNav(); V[ST.cur].shell(); updateView(); seedForms(); if (ST.ROLE === 'admin' && ST.loaded && !G.USAGE.loaded) loadUsage(); setupWizard(); migrateRoles3(); migrateRoles4(); migrateRoles5(); alignForms(); if (ST.loaded && !G.MR_AUTO_TRIED) setTimeout(mrAuto, 8000); if (ST.loaded && !G.WK_AUTO_TRIED) setTimeout(wkAuto, 20000); if (ST.loaded && GQ.get('av') && !G.AV_DONE){ G.AV_DONE = true; openAuditVideo(GQ.get('av'), GQ.get('vi')); } if (ST.loaded && GQ.get('acv') && !G.AV_DONE){ G.AV_DONE = true; openCapaVideo(GQ.get('acv'), GQ.get('vi')); } }
export function setupWizard(){
  if (G.WIZ_SHOWN || ST.ROLE !== 'admin' || !ST.loaded || (RAW.hotels || ([] as any[])).length || rolesDoc().setupDone || $('#modalRoot')?.innerHTML) return;
  G.WIZ_SHOWN = true;
  window.__hqiModal.open('setup'); // [react-modal] src/modals/SystemModals.tsx
  $('#wzSkip').addEventListener('click', async () => { closeModal(); try { await ST.DB.collection('settings').doc('roles').set({ setupDone:true }, { merge:true }); } catch {} });
  $('#wzF').addEventListener('submit', async (e?: any) => { e.preventDefault();
    const co = $('#wzCo').value.trim(), hs = $('#wzH').value.split('\n').map((x?: any) => x.trim()).filter(Boolean), ds = $('#wzD').value.split('\n').map((x?: any) => x.trim()).filter(Boolean);
    if (!co || !hs.length){ $('#wzS').innerHTML = '<b class="bad">اكتبي اسم الشركة وفندقاً واحداً على الأقل</b>'; return; }
    try {
      await save('settings', 'branding', { name:co, logo:G.BRAND.logo || '', app:$('#wzApp').value.trim(), title:$('#wzTitle').value.trim() });
      for (let i = 0; i < hs.length; i++) await save('hotels', newId('h'), { name:hs[i], roundDay:null, roundNote:'', order:i + 1 });
      if (ds.length) await save('settings', 'lists', { depts:[...new Set(ds)], types:REQ_TYPES.map(([n, d, s2]: any) => ({ n, d: ds.includes(d) ? d : ds[0], s:s2 })), targets:{} });
      await ST.DB.collection('settings').doc('roles').set({ setupDone:true }, { merge:true });
      closeModal(); toast('جاهزة! أضيفي الموظفين من «الحساب ← المستخدمون»');
    } catch { $('#wzS').innerHTML = '<b class="bad">تعذّر الحفظ، حاولي مرة أخرى</b>'; }
  });
}
export function aiFab(){ let f = $('#aiFab'); const show = ST.ROLE === 'quality' && ST.loaded && !ST.NOACCESS && aiOn() && !$('#aiDrawer');
  if (!show){ f?.remove(); return; } if (!f){ f = document.createElement('button'); f.id = 'aiFab'; f.className = 'ai-fab'; f.type = 'button'; f.dataset.act = 'ai-chat'; f.innerHTML = `${icon('focus')}<span>اسألي الذكاء الاصطناعي</span>`; document.body.appendChild(f); } }
export function updateView(){ if (!ST.loaded){ const b = $('#body'); if (b) b.innerHTML = `<div class="card empty">جارٍ تحميل البيانات…</div>`; return; } V[ST.cur].update(); renderNotice(); applyGates($('#view')); glossify($('#view')); try { aiFab(); } catch {} }
/* the quality manager's related pages shown as one page with tabs: one menu item each («الجولات», «التواصل مع النزلاء»).
   Each tab is the existing page, so nothing is lost; «audr:s» / «audr:r» open «جولات التدقيق» on its schedule or results tab. */
export const HUBS: Record<string, any> = {
  rounds:{ title:'الجولات', home:'audr', tabs:[['audr:s', 'الجدول', 'repeat'], ['plan', 'التقويم', 'today'], ['rounds', 'جولة بقائمة تحقق', 'rounds'], ['walks', 'جولة ملاحظات حرّة', 'focus'], ['audr:r', 'النتائج والتحليل', 'chart']] },
  guests:{ title:'التواصل مع النزلاء', home:'calls', tabs:[['calls', 'مكالمات المجاملة', 'phone'], ['msgs', 'رسائل النزلاء', 'mail']] },
  capa:{ title:'الإجراءات التصحيحية', home:'capa', tabs:[['capa', 'الإجراءات التصحيحية', 'capa'], ['rca', 'تحليل السبب الجذري', 'rca']] },
  reports:{ title:'التقارير', home:'reports', tabs:[['reports', 'الأسبوعي والشهري', 'report'], ['trrep', 'التدريب وSOP', 'training']] },
  training:{ title:'التدريب', home:'training', tabs:[['training', 'التدريب', 'training'], ['sopr', 'تقارير SOP للأقسام', 'book'], ['trfile', 'ملفات تدريب الموظفين', 'user']] }
};
export const hubOn = () => ST.ROLE === 'quality' && !ST.NOACCESS;
export const hubOf = (k?: any) => hubOn() ? Object.keys(HUBS).find((h?: any) => HUBS[h].tabs.some((t?: any) => t[0].split(':')[0] === k)) || '' : '';
// the other pages of a hub are reached from its tabs, not from the menu
export const hubHidden = (k?: any) => { const h = hubOf(k); return !!h && HUBS[h].home !== k; };
export function hubBar(k?: any){
  const h = hubOf(k); if (!h) return '';
  const tabs = HUBS[h].tabs.filter((t?: any) => viewAllowed(t[0].split(':')[0])); if (tabs.length < 2) return '';
  const on = k === 'audr' ? 'audr:' + (AUR.tab === 'r' ? 'r' : 's') : k;
  return `<nav class="aic-tabs hub-tabs" role="tablist" aria-label="${esc(HUBS[h].title)}">${tabs.map(([key, t, ic]: any) => `<a role="tab" href="#${key.split(':')[0]}" data-hub="${key}" class="${key === on ? 'on' : ''}" aria-selected="${key === on}">${icon(ic)}${esc(t)}</a>`).join('')}</nav>`;
}
export function header(title?: any, sub?: any, acts: any=''){
  if (hubOf(ST.cur)) title = HUBS[hubOf(ST.cur)].title;
  // the front desk works on complaints only: no import, export, file reading, checked rooms or booking file
  if (ST.ROLE === 'fodesk') return `<header class="top"><div><h1>${title}</h1>${sub ? `<div class="sub">${sub}</div>` : ""}</div><div class="acts">${acts}</div></header>${hubBar(ST.cur)}`;
  const ex = ST.cur !== 'account' && ST.cur !== 'reports' && ST.cur !== 'walks' && ST.cur !== 'deptf' && !(MINE() && ST.cur === 'today') ? `<button class="btn ibtn" data-act="exp-menu" title="تصدير الصفحة: PDF أو Word أو طباعة" aria-label="تصدير الصفحة">${icon('download')}</button>` : '';
  const rd = !ST.NOACCESS && ['complaints', 'reviews', 'capa'].some(can) && ST.cur !== 'account' ? `<button class="btn ibtn" data-act="aidoc-open" title="قراءة ملف: ارفعي Excel أو Word أو PowerPoint أو PDF أو صورة، ويحدد الذكاء الاصطناعي محتواه ويُدخله في القسم المناسب" aria-label="قراءة ملف بالذكاء الاصطناعي">${icon('focus')}</button>` : '';
  const gl = !ST.NOACCESS && ST.cur !== 'gloss' && ST.cur !== 'account' && viewAllowed('gloss') ? `<a class="btn ibtn" href="#gloss" title="قاموس المصطلحات" aria-label="قاموس المصطلحات"><b style="font-size:16px;line-height:1">؟</b></a>` : '';
  const pfb = !ST.NOACCESS && ['today', 'complaints', 'reviews', 'calls'].includes(ST.cur) && !viewAllowed('rounds') && !MINE() ? `<button class="btn" data-act="pf-list" title="الغرف اللي انفحصت لحجوزات Booking و Agoda وغيرها">${icon('book')}غرف المنصات المفحوصة</button>` : '';
  const bf = !ST.NOACCESS && ['complaints', 'reviews', 'calls', 'ext'].includes(ST.cur) ? `<button class="btn" data-act="bk-file" title="كل ما سُجّل عن رقم حجز: الشكاوى والتقييمات ومكالمات المجاملة وشكاوى الجهات وفحص الغرف">${icon('list')}ملف الحجز</button>` : '';
  return `<header class="top"><div><h1>${title}</h1>${sub ? `<div class="sub">${sub}</div>` : ""}</div><div class="acts">${acts}${pfb}${bf}${rd}${ex}${gl}</div></header>${hubBar(ST.cur)}`;
}

/* ---------- views ---------- */
export const F: Record<string, any> = { c:{ hotel:'', st:'', from:'', to:'', by:'day' }, r:{ hotel:'', pf:'', rep:'' }, a:{ hotel:'', st:'active', src:'' }, x:{ hotel:'', st:'active' }, t:{ hotel:'', dept:'' } };
export const V: Record<string, any> = {};
// cards of «يومي» that start folded: a click on the heading opens or closes them, and the choice is remembered on this device
export const tFolded = (k?: any) => { try { return !(JSON.parse(localStorage.getItem('hqi_tfold') || '{}')[k]); } catch { return true; } };
/* Field staff home (reception, housekeeping…): only what they act on — start a round, finish open rounds, add after-repair photos, log a complaint */
export const FIELD: Record<string, any> = { up:{} };
export function fieldNotes(){
  const mine = new Set(S.audits.filter((a?: any) => a.by === ST.ME.id).map((a?: any) => a.id));
  return S.capa.filter((c?: any) => c.status !== 'مغلقة' && ((c.auditId && mine.has(c.auditId)) || c.by === ST.ME.id))
    .sort((a?: any, b?: any) => (a.afterPhotos?.length ? 1 : 0) - (b.afterPhotos?.length ? 1 : 0) || (a.due || '').localeCompare(b.due || ''));
}
export function fieldToday(){
  const notes = fieldNotes(), waiting = notes.filter((c?: any) => !(c.afterPhotos || ([] as any[])).length).length;
  $('#fNotes').innerHTML = `<h2>${icon('capa')}ملاحظاتي المفتوحة<span class="meta num">${notes.length}</span></h2>` +
    (notes.length ? `<p class="note" style="margin:0 0 10px">${waiting ? `<b class="num">${waiting}</b> بانتظار صورة بعد الإصلاح. صوّر المكان بعد إصلاحه ليراجعه فريق الجودة ويغلق الملاحظة.` : 'أضفت صور كل الملاحظات، وفريق الجودة يراجعها الآن.'}</p>` + notes.slice(0, 20).map((c?: any) => {
      const st = aState(c), n = (c.afterPhotos || ([] as any[])).length, up = FIELD.up[c.id];
      return `<div class="fnote"><div><b>${esc(c.observation || '')}</b><small>${esc(hName(c.hotel))}${c.dept ? ' · ' + esc(c.dept) : ''} · <span class="pill ${st.cls}">${st.label}</span></small></div>
        <div class="fnote-act">${n ? `<span class="pill ok">${icon('check')}<span class="num">${n}</span> صورة بعد</span>` : ''}
          <label class="btn sm ${n ? '' : 'pri'}">${icon('camera')}${up ? 'جارٍ الرفع…' : (n ? 'صورة أخرى' : 'صورة بعد الإصلاح')}<input type="file" accept="image/*" capture="environment" multiple data-ffp="${esc(c.id)}" ${up ? 'disabled' : ''} style="position:absolute;opacity:0;width:1px;height:1px;pointer-events:none"></label></div></div>`;
    }).join('') : `<div class="empty">لا توجد ملاحظات مفتوحة عليك. عمل ممتاز 👏</div>`);
  const runs = S.audits.filter((a?: any) => a.by === ST.ME.id && a.status !== 'مكتملة' && a.kind !== 'sop').sort((a?: any, b?: any) => (b.startedAt || b.date || '').localeCompare(a.startedAt || a.date || ''));
  const done = S.audits.filter((a?: any) => a.by === ST.ME.id && a.status === 'مكتملة' && a.kind !== 'sop').sort((a?: any, b?: any) => (b.finishedAt || b.date || '').localeCompare(a.finishedAt || a.date || '')).slice(0, 4);
  const row = (a?: any) => `<button class="arow" data-act="open-audit" data-id="${a.id}"><span><b>${esc(a.title)}${a.room ? ` · غرفة <span class="num">${esc(a.room)}</span>` : ''}${a.bookingNo ? ` · حجز <span class="num" dir="ltr">${esc(a.bookingNo)}</span>` : ''}</b></span><span class="pill ${a.status === 'مكتملة' ? 'ok' : 'warn'}">${a.status === 'مكتملة' ? fPct(a.pct) : 'أكمل الجولة'}</span><small>${esc(fDateY(a.date))} · ${esc(hName(a.hotel))}</small></button>`;
  $('#fRuns').innerHTML = `<h2>${icon('rounds')}جولاتي</h2>` + (runs.length ? `<div class="lbl">لم تكتمل</div>${runs.map(row).join('')}` : '') +
    (done.length ? `<div class="lbl" style="margin-top:${runs.length ? 10 : 0}px">آخر جولات مكتملة</div>${done.map(row).join('')}` : '') +
    (!runs.length && !done.length ? `<p class="note" style="margin:0">لم تبدأ أي جولة بعد. <a href="#rounds">ابدأ جولة</a></p>` : '');
  const ol = can('complaints') ? openC().map((c?: any) => ({ c, s:cState(c) })).sort((a?: any, b?: any) => (a.s.rem ?? 0) - (b.s.rem ?? 0)) : [];
  $('#myC').hidden = !can('complaints');
  if (can('complaints')) $('#myC').innerHTML = `<h2>${icon('complaints')}الشكاوى والطلبات المفتوحة<span class="meta num">${ol.length}</span></h2>` + (ol.length ? ol.slice(0, 10).map(({ c, s }: any) =>
    `<div class="fnote"><div><b>${esc(c.category || '')}${c.room ? ` · غرفة <span class="num">${esc(c.room)}</span>` : ''}</b><small>${esc((c.description || '').slice(0, 90))}</small><small>${esc(hName(c.hotel))} · <span class="pill ${s.cls}">${s.label}</span></small></div>
      <div class="fnote-act"><button class="btn sm pri" data-act="close-c" data-id="${c.id}">${icon('check')}إقفال</button><button class="btn sm" data-act="edit-c" data-id="${c.id}">${icon('edit')}تعديل</button></div></div>`).join('') + (ol.length > 10 ? `<p class="note" style="margin:8px 0 0"><a href="#complaints">عرض كل الشكاوى (${ol.length})</a></p>` : '')
    : `<div class="empty">لا توجد شكاوى مفتوحة.</div>`);
  $('#schd').hidden = !can('rounds'); if (can('rounds')) $('#schd').innerHTML = schedCard();
  $('#fNotes').querySelectorAll('[data-ffp]').forEach((inp?: any) => inp.addEventListener('change', async () => {
    const files: any[] = [...inp.files], id = inp.dataset.ffp; inp.value = ''; if (!files.length) return;
    FIELD.up[id] = true; fieldToday();
    try { await capaAddPhotos(id, files); } finally { delete FIELD.up[id]; if (location.hash.slice(1) === 'today' || !location.hash) fieldToday(); }
  }));
}
export function focusCard(){
  const d = G.NOW.getDay(), p = dayPlan(d);
  if (!p) return `<h2>${icon('focus')}محور اليوم</h2><p class="note" style="margin:0">عطلة نهاية الأسبوع. يبدأ الجدول من جديد يوم الأحد.</p>`;
  let body = '';
  if (d === 0){
    const since = ymd(new Date(G.NOW.getTime() - 30*864e5)), cnt: Record<string, any> = {};
    S.complaints.filter((c?: any) => c.datetime.slice(0,10) >= since).forEach((c?: any) => cnt[c.category] = (cnt[c.category]||0)+1);
    const top = Object.entries(cnt).sort((a?: any,b?: any) => b[1]-a[1]).slice(0,3);
    body = `<p class="note" style="margin:0 0 10px">أكثر تصنيفات الشكاوى تكراراً خلال آخر 30 يوماً، كمدخل للتحليل:</p><ul class="focus-list">${top.map(([c,n]: any) => `<li><span>${esc(c)}</span><b class="num">${n} شكوى</b></li>`).join('') || '<li>لا توجد شكاوى مسجلة</li>'}</ul>`;
  } else if (p.hotel){
    const hc = S.capa.filter((a?: any) => a.hotel === p.hotel && aState(a).k !== 'closed');
    const ho = S.complaints.filter((c?: any) => c.hotel === p.hotel && cState(c).k !== 'closed');
    body = `<p class="note" style="margin:0 0 10px">ما يجب التحقق منه أثناء جولة ${esc(hName(p.hotel))}:</p><ul class="focus-list">
      <li><span>إجراءات تصحيحية مفتوحة</span><b class="num">${hc.length}</b></li>
      <li><span>منها متأخرة</span><b class="num" style="color:var(--bad)">${hc.filter((a?: any) => aState(a).k==='overdue').length}</b></li>
      <li><span>شكاوى مفتوحة الآن</span><b class="num">${ho.length}</b></li></ul>`;
    if (d === 3){ const g = S.reviews.filter((r?: any) => r.platform === 'Google' && !r.replied).length; body += `<p class="note" style="margin:10px 0 0">تقييمات Google بلا رد: <b class="num">${g}</b></p>`; }
    body += `<button class="btn pri" style="margin-top:14px" data-act="go-round" data-h="${p.hotel}">${icon('rounds')}بدء جولة ${esc(hName(p.hotel))}</button>`;
  } else {
    const wk = ymd(new Date(G.NOW.getTime() - 7*864e5));
    const closedC = S.complaints.filter((c?: any) => c.datetime.slice(0,10) >= wk);
    const rv = S.reviews.filter((r?: any) => r.date >= wk), avg = rv.length ? (rv.reduce((s?: any,r?: any) => s+Number(r.stars),0)/rv.length).toFixed(1) : '—';
    body = `<p class="note" style="margin:0 0 10px">مؤشرات آخر 7 أيام للمراجعة الأسبوعية:</p><ul class="focus-list">
      <li><span>شكاوى مسجلة</span><b class="num">${closedC.length}</b></li>
      <li><span>متوسط التقييم</span><b class="num">${avg}</b></li>
      <li><span>إجراءات تصحيحية متأخرة</span><b class="num">${overdueA().length}</b></li></ul>`;
  }
  return `<h2>${icon('focus')}محور اليوم</h2><p style="margin:0 0 4px;font-weight:600">${esc(p.field)}</p><p class="note" style="margin:0 0 12px">ثم: ${esc((p as any).ana)}</p>${body}`;
}
