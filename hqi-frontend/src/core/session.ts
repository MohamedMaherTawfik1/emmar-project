/* eslint-disable @typescript-eslint/no-explicit-any */
/*
 * Opening the database, the demo, the session (sign-in to sign-out), the account and its role, loading each collection live, saving and deleting, photos and videos in the database.
 *
 * Moved from the legacy app.legacy.js (tools/carve.cjs) and still loosely typed (tsconfig.core.json): parameters
 * are `any`, and `as any` marks the places that need a real type.
 */

import { createD1Db, useD1FieldValues } from '../data/d1';
import { createDemoDb } from '../data/backend';
import { demoData as demoDataOf } from '../data/demoData';
import { aiqScan } from './ai';
import { rcaAutoScan } from './rca';
import { authMode } from './signin';
import { curAudit, freshRun, itemBody, itemMap, runCan, vidCompress, vidSize, vidStore } from './rounds';
import { airModel, airPaper, pubPack } from './reports';
import { F, VIEWS, firstView, fullRender, renderNav, renderSync, updateView, viewAllowed } from './nav';
import { XC_SRC } from './complaints';
import { ihCcSrc, msgFillL, msgTpl, pmAutoScan } from './guests';
import { DEPTS, WO_PRI, trnNorm } from './training';
import { BUILTIN_FORMS, can, canSee, logAct, migrateRoles, migrateRoles3, migrateRoles4, migrateRoles5, migrateRoles6, migrateRoles7, permsOf, roleDefs, viewOf } from './accounts';
import { r1 } from './kpi';
import { PLATFORMS, hName, hotels, loadPrefs } from './domain';
import { addDays } from './tasks';
import { applyLists, fixDept, loadOtpCfg, migrateDeptName, otpCfgFrom, toast, worker } from './messaging';
import { SVC_URL, d1Wanted, dbMainNow } from '../data/backend';
import { COLS, RAW, S, SCOPED, WIN_FIELDS, WIN_NOIDX, winAll, winFrom } from '../data/collections';
import { state as ST } from '../data/session';
import { BUILD_NOW, applyBranding, brandLogoTSync, dayDiff, dur, fDateY, idleCheck, newId, setBrandFromSettings } from './base';
import { $, esc, icon, pad, parseD, today, ymd } from './format';
import { G } from './state';

/* ---------- Firebase session & data ---------- */
/* moved to ST: AUTH, SUBS, MEM_UNSUB, SUB_SIG, OWNER_EXISTS */
export const PHOTOS: Record<string, any> = {}, PH_PENDING = new Set();
export const PIXEL = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
export const cfgOk = () => { const c = window.FIREBASE_CONFIG; return !!(window.firebase && c && c.apiKey && !/^ضع|YOUR/i.test(c.apiKey)); };

/* ---------- Demo mode: sample data in the browser only, nothing is read from or written to the database ---------- */
// the demo link works until the end of this day, then shows a closed message
export const DEMO_UNTIL = '2027-01-31';
export const DEMO_ASKED = /(^|[?&])demo(=|&|$)/.test(location.search.slice(1)) || !!window.HQI_FORCE_DEMO; // HQI_FORCE_DEMO: a hosted preview that can't pass «?demo»
/* moved to ST: DEMO */
// the account manager opens or locks the demo (settings → identity); without a saved choice it stays open until DEMO_UNTIL
export const demoCfg = (p?: any) => ({ on: p.demoOn !== false, until: p.demoUntil || DEMO_UNTIL });
export const demoOpen = (p?: any) => { const c = demoCfg(p); return c.on && ymd(new Date()) <= c.until; };
export async function demoGate(){
  let p: Record<string, any> = {};
  try { if (window.firebase && cfgOk()){ firebase.initializeApp(window.FIREBASE_CONFIG); const db = firebase.firestore(); if (window.FIREBASE_EMULATOR) db.useEmulator('127.0.0.1', 8080);
    const d = await Promise.race([db.collection('settings').doc('public').get(), new Promise((_?: any, r?: any) => setTimeout(() => r(new Error('slow')), 6000))]); p = d.data() || ({} as any); } } catch {}
  const ok = demoOpen(p);
  // count the visit (time, a random id kept on this device, phone or not): nothing personal
  if (ok){ try { let v = localStorage.getItem('qa-demo-v'); if (!v){ v = Math.random().toString(36).slice(2, 12); localStorage.setItem('qa-demo-v', v); }
    if (window.firebase && cfgOk()) firebase.firestore().collection('demoVisits').add({ at:new Date().toISOString(), v, m:matchMedia('(max-width:760px)').matches }).catch(() => {}); } catch {} }
  return ok;
}

// a short technical report to the messaging service (which database, what loaded, the last warnings) so a problem on one device can be traced
export const DIAG: Record<string, any> = { w:[], t0:Date.now() };
export async function diagSend(tag?: any){
  try { if (ST.DEMO || !ST.AUTH?.currentUser) return; const u = G.OTPCFG.url || localStorage.getItem('hqi_otp') || SVC_URL;
    const n = (c?: any) => (RAW[c] || ([] as any[])).length, ns = (c?: any) => (S[c] || ([] as any[])).length;
    const rep: Record<string, any> = { tag, build:BUILD_NOW, host:location.host, d1:!!ST.DB?.d1, dbm:localStorage.getItem('hqi_dbm') || '', ov:sessionStorage.getItem('hqi_db') || '', role:ST.ROLE, hotels:ST.MYHOTELS, memberErr:ST.MEMBER_ERR || '',
      raw:{ reviews:n('reviews'), reviewLog:n('reviewLog'), complaints:n('complaints'), hotels:n('hotels'), settings:n('settings') }, shown:{ reviews:ns('reviews'), reviewLog:ns('reviewLog') },
      since:((Date.now() - DIAG.t0) / 1000) | 0, online:navigator.onLine, mobile:matchMedia('(max-width:760px)').matches, warn:DIAG.w.slice(-20) };
    await fetch(u + '/diag', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer ' + await ST.AUTH.currentUser.getIdToken() }, body:JSON.stringify(rep) });
  } catch {}
}
export function dbFollow(p?: any){
  try { if (sessionStorage.getItem('hqi_db') || ST.DEMO) return; const want = p.db === 'd1' ? 'd1' : 'firebase', on = ST.DB?.d1 ? 'd1' : 'firebase';
    if (want === on){ localStorage.setItem('hqi_dbm', want); return; }
    if (G.DB_FOLLOW) return; G.DB_FOLLOW = true;
    // the messaging service confirms the switch first, so a wrong value saved in Firebase's settings never moves the devices
    const u = G.OTPCFG.url || localStorage.getItem('hqi_otp') || '';
    dbMainNow(u, want, 4).then((m?: any) => {
      if (m !== want){ G.DB_FOLLOW = false; return; }
      localStorage.setItem('hqi_dbm', want);
      toast(want === 'd1' ? 'انتقلت المنصة إلى قاعدة البيانات الجديدة، جارٍ إعادة الفتح…' : 'عادت المنصة إلى Firebase، جارٍ إعادة الفتح…');
      Promise.race([ST.DB?.waitForPendingWrites?.() || 0, new Promise((r?: any) => setTimeout(r, 4000))]).finally(() => setTimeout(() => location.reload(), 1200));
    }).catch(() => { G.DB_FOLLOW = false; });
  } catch {}
}
// Firebase's daily allowance is used up on this device: if the platform has moved to D1, follow now (a slow start may have missed the switch)
export function dbQuotaFollow(){
  if (ST.DB?.d1 || G.DB_FOLLOW) return; G.DB_FOLLOW = true;
  let u = SVC_URL; try { u = G.OTPCFG.url || localStorage.getItem('hqi_otp') || SVC_URL; } catch {}
  dbMainNow(u, 'd1', 3).then((m?: any) => { if (m === 'd1'){ try { localStorage.setItem('hqi_dbm', 'd1'); } catch {} location.reload(); } else G.DB_FOLLOW = false; });
}
export function guestDB(){
  return G.GDB || (G.GDB = (async () => {
    if (!ST.DB) return ST.DB; let p: Record<string, any> = {}, u0 = SVC_URL;
    try { u0 = localStorage.getItem('hqi_otp') || SVC_URL; } catch {}
    // the messaging service answers first (no Firebase read); Firebase's settings only when it can't be reached
    const m0 = await dbMainNow(u0, 'd1');
    if (m0 === 'd1'){ d1FieldValues(); return d1DB(() => u0); }
    if (m0 === 'firebase') return ST.DB;
    try { p = ((await Promise.race([ST.DB.collection('settings').doc('public').get(), new Promise((_?: any, r?: any) => setTimeout(() => r(0), 6000))])) as any).data() || ({} as any); } catch {}
    let u = String(p.otpUrl || '').replace(/\/+$/, ''), m = p.db;
    try { if (!u) u = localStorage.getItem('hqi_otp') || ''; if (!m) m = localStorage.getItem('hqi_dbm'); } catch {}
    // the service has the last word; if it can't be reached, the saved choice stands
    if (m === 'd1' && u && await dbMainNow(u, 'd1') !== 'firebase'){ d1FieldValues(); return d1DB(() => u); }
    return ST.DB;
  })());
}
export const d1DB = (urlOf?: any) => createD1Db({ urlOf, user:() => ST.AUTH?.currentUser, newId });
export const d1FieldValues = () => useD1FieldValues(firebase);
export const demoDB = () => createDemoDb();
export const demoData = () => demoDataOf({ ymd, NOW:G.NOW, addDays: addDays, PLATFORMS: PLATFORMS, r1: r1, BUILTIN_FORMS: BUILTIN_FORMS, DEPTS: DEPTS, msgTpl: msgTpl, today: today, msgFillL: msgFillL, WO_PRI: WO_PRI, ihCcSrc: ihCcSrc, dayDiff, pad, XC_SRC: XC_SRC, trnNorm: trnNorm });
export function startDemo(){
  ST.ME = { id:'demo', name:'حساب تجريبي', email:'demo@hqi', isOwner:false };
  ST.MEMBER = { id:'demo', name:'حساب تجريبي', role:'quality', hotels:[], active:true };
  computeAuth();
  const D = demoData(); COLS.forEach((c?: any) => { RAW[c] = D[c] || ([] as any[]); S[c] = scoped(c, RAW[c]); });
  try { applyLists(); } catch {}
  G.BRAND = { name:'مجموعة فنادق تجريبية', logo:'/brand/hqi-green-stack.png', app:'', title:'قسم الجودة' }; try { applyBranding(); } catch {}
  ST.loaded = true; ST.mode = 'demo'; ST.SUB_SIG = authSig(); try { renderSync(); } catch {}
  const h = location.hash.slice(1); ST.cur = VIEWS[h] && viewAllowed(h) ? h : firstView();
  showScreen('app'); document.body.classList.add('demo'); fullRender();
  setTimeout(() => { try { const t = today(), f = ymd(addDays(G.NOW, -29)), H0 = hotels()[0], AT = (d?: any, h?: any) => new Date(G.NOW.getTime() - d * 864e5).toISOString();
    [['ai-monthly', 'monthly', '', f], ['ai-daily', 'daily', H0?.id || '', t], ['ai-rankkpi', 'rankkpi', '', f]].forEach(([kind, k, hid, from]: any, i?: any) => { const M = airModel(k, from, t, hid);
      RAW.pubreports.push({ id:'dpr' + i, kind, title:M.title, period:`${fDateY(from)} — ${fDateY(t)}`, hotel:hid, html:pubPack(airPaper(M)), audience:['manager', 'opsmgr', 'roomsmgr'], note:i ? '' : 'نرجو التركيز على الإجراءات المتأخرة هذا الشهر', approvedBy:'demo', approvedByName:'حساب تجريبي', approvedAt:AT(i + 1, 12) }); });
    S.pubreports = scoped('pubreports', RAW.pubreports); scheduleUpdate(); } catch (e){ console.warn('demo pub', e); } }, 300);
  const bar = document.createElement('div'); bar.className = 'demo-bar';
  bar.innerHTML = `<b>نسخة تجريبية</b><span>البيانات هنا تجريبية للعرض فقط، ولا يُحفظ أي تعديل</span><a href="${location.pathname}">خروج</a>`;
  document.body.prepend(bar);
}
// in the demo, edits change the page only
export function demoSave(col?: any, id?: any, data?: any){ const body: Record<string, any> = { ...data, id }; RAW[col] = [...(RAW[col] || ([] as any[])).filter((x?: any) => x.id !== id), body]; S[col] = scoped(col, RAW[col]); scheduleUpdate(); }
export function demoDel(col?: any, id?: any){ RAW[col] = (RAW[col] || ([] as any[])).filter((x?: any) => x.id !== id); S[col] = scoped(col, RAW[col]); scheduleUpdate(); }
export async function initStore(){
  if (DEMO_ASKED){ ST.DEMO = await demoGate();
    if (!ST.DEMO){ const bt = document.getElementById('boot'); if (bt) bt.innerHTML = `<div class="auth-card" style="text-align:center"><h2>النسخة التجريبية غير متاحة حالياً</h2><p>للاطلاع على المنصة تواصلوا مع قسم الجودة.</p></div>`; return; } }
  if (ST.DEMO){ ST.DB = demoDB(); ST.AUTH = { currentUser:null, onAuthStateChanged(){}, signOut:async () => { location.href = location.pathname; } }; startDemo(); return; }
  if (!window.firebase){ window.__bootFail?.('تعذّر تحميل مكونات الموقع. تأكدي من الاتصال بالإنترنت ثم أعيدي المحاولة.'); return; }
  if (!cfgOk()){ showScreen('setup'); return; }
  firebase.initializeApp(window.FIREBASE_CONFIG);
  ST.AUTH = firebase.auth(); ST.DB = firebase.firestore();
  // which database is the main one: the messaging service answers (a fast Cloudflare request, no Firebase read, so a new device finds D1 even
  // when Firebase's daily allowance is used up); this device's saved choice stands if the service doesn't answer in time
  try { if (!sessionStorage.getItem('hqi_db')){ const u0 = (localStorage.getItem('hqi_otp') || SVC_URL).replace(/\/+$/, '');
    const h = await Promise.race([fetch(u0 + '/health', { cache:'no-store' }).then((r?: any) => r.json()), new Promise((_?: any, r?: any) => setTimeout(r, 7000))]);
    if (h && 'dbMain' in h){ localStorage.setItem('hqi_dbm', h.dbMain ? 'd1' : 'firebase'); if (!localStorage.getItem('hqi_otp')) localStorage.setItem('hqi_otp', u0); } } } catch {}
  // the D1 alternative: the messaging service's link comes from the site settings (read once from Firestore, else remembered on this device)
  if (d1Wanted()){
    let u = ''; try { u = localStorage.getItem('hqi_otp') || ''; } catch {}
    ST.DB = d1DB(() => (G.OTPCFG.url || u)); d1FieldValues();
    window.__hqiShell.ver(null, true); // [react-shell] src/shell
    if (!u) try { const s = await firebase.firestore().collection('settings').doc('public').get(); u = (s.data()?.otpUrl || '').replace(/\/+$/, ''); localStorage.setItem('hqi_otp', u); } catch {}
  }
  // The site moved to hqi-app.pages.dev: anything still waiting to sync from an old link is sent first, then the visitor is taken to the same page on the new link
  const MOVE_TO_NEW_LINK = true, NEW_HOST = 'hqi-app.pages.dev', OLD_HOSTS: any[] = ['emaar-quality.pages.dev', 'hospiq.pages.dev'];
  if (MOVE_TO_NEW_LINK && OLD_HOSTS.includes(location.hostname)) setTimeout(async () => {
    try { await Promise.race([ST.DB.waitForPendingWrites(), new Promise((r?: any) => setTimeout(r, 8000))]); } catch {}
    location.replace('https://' + NEW_HOST + location.pathname + location.search + location.hash);
  }, 2500);
  if (window.FIREBASE_EMULATOR){ ST.AUTH.useEmulator('http://127.0.0.1:9099'); ST.DB.useEmulator('127.0.0.1', 8080); }
  // Offline: keep a local copy of the data and queue changes (rounds, photos, complaints) until the connection is back
  try { ST.DB.enablePersistence({ synchronizeTabs:true }).catch((e?: any) => console.warn('offline storage', e.code)); } catch {}
  try { ST.DB.settings({ ignoreUndefinedProperties:true, merge:true }); } catch {}
  try { await Promise.race([ST.DB.enablePersistence({ synchronizeTabs:true }), new Promise((r?: any) => setTimeout(r, 3000))]); } catch {}
  ST.mode = navigator.onLine ? 'db' : 'offline';
  addEventListener('online', () => { ST.mode = ST.DEMO ? 'demo' : ST.loaded ? 'db' : 'loading'; renderSync(); });
  addEventListener('offline', () => { ST.mode = 'offline'; renderSync(); });
  ST.AUTH.onAuthStateChanged((u?: any) => u ? startSession(u) : endSession());
}
export function showScreen(which?: any){
  document.body.dataset.screen = which;
  window.__hqiShell.screen(which); // [react-shell] src/shell/Shell.tsx
}
export function unsubAll(){ ST.SUBS.forEach((u?: any) => { try { u(); } catch {} }); ST.SUBS = []; }
export function resetData(){ COLS.forEach((c?: any) => { RAW[c] = []; S[c] = []; }); S.auditItems = []; ST.loaded = false; ST.SUB_SIG = ''; }
export async function endSession(){
  unsubAll(); if (ST.MEM_UNSUB){ ST.MEM_UNSUB(); ST.MEM_UNSUB = null; }
  if (G.RUN.unsub) G.RUN.unsub(); G.RUN = freshRun();
  resetData(); ST.MEMBER = null; ST.ME = { id:null, name:'', email:null, isOwner:false };
  // the next account must not inherit this one's role, hotels or open page
  ST.ROLE = 'none'; ST.NOACCESS = true; ST.MYHOTELS = []; ST.MEM_READY = false; ST.LAST_MC = null; ST.cur = 'today'; try { $('#nav').innerHTML = ''; } catch {}
  showScreen('login');
  try { ST.OWNER_EXISTS = (await ST.DB.collection('settings').doc('owner').get()).exists; } catch { ST.OWNER_EXISTS = true; }
  authMode(ST.OWNER_EXISTS ? 'login' : 'first'); loadOtpCfg();
}
export function startSession(u?: any){
  ST.ROLE = 'none'; ST.NOACCESS = true; ST.MYHOTELS = []; ST.MEMBER = null; ST.MEM_READY = false;
  const h = location.hash.slice(1); if (VIEWS[h]) ST.cur = h;
  ST.ME = { id:u.uid, name:u.displayName || '', email:u.email, isOwner:false };
  showScreen('app'); ST.loaded = false; renderNav(); fullRender();
  if (ST.MEM_UNSUB) ST.MEM_UNSUB();
  if (!DIAG.sent){ DIAG.sent = true; setTimeout(() => diagSend('25s'), 25000); setTimeout(() => diagSend('3m'), 180000); }
  ST.MEM_UNSUB = ST.DB.collection('members').doc(u.uid).onSnapshot({ includeMetadataChanges:true }, (s?: any) => {
    if (s.metadata.hasPendingWrites) return;
    ST.MEMBER = s.exists ? fixDept({ id:s.id, ...s.data() }, 'members') : null; ST.MEMBER_ERR = s.exists ? '' : (s.metadata.fromCache ? 'cache' : 'missing'); ST.MEM_READY = true;
    if (ST.MEMBER?.name) ST.ME.name = ST.MEMBER.name;
    authChanged(true);
  }, (e?: any) => { if (e?.code === 'resource-exhausted') dbQuotaFollow(); ST.MEMBER = null; ST.MEMBER_ERR = e?.code || 'error'; console.warn('members', e?.code); authChanged(true); });
}
/* delegation (written by the messaging service): members/{me}.deleg = { by, byName, role, hotels, dept, from, until } while a colleague delegated to me,
   members/{me}.delegOut = { to, toName, from, until } while I delegated. The database rules grant the delegated permissions only within the dates;
   «العمل بالتفويض» switches this account to the colleague's role, hotels and department, and back. */
export const delegIn = () => { const d = ST.MEMBER?.deleg, t = today(); return d && d.role && d.role !== 'admin' && (d.from || '') <= t && (d.until || '') >= t ? d : null; };
export const delegOut = () => { const d = ST.MEMBER?.delegOut; return d && (d.until || '') >= today() ? d : null; };
export const actingDeleg = () => G.ACT_DELEG && !!delegIn() && !!roleDefs()[delegIn().role];
export function computeAuth(){
  if (!ST.MEMBER || ST.MEMBER.active === false){ ST.NOACCESS = true; ST.ROLE = 'none'; ST.MYHOTELS = []; return; }
  ST.NOACCESS = false; ST.ROLE = roleDefs()[ST.MEMBER.role] ? ST.MEMBER.role : 'viewer'; ST.MYHOTELS = ST.MEMBER.hotels || ([] as any[]);
  if (actingDeleg()){ const d = delegIn(); ST.ROLE = d.role; ST.MYHOTELS = d.hotels || ([] as any[]); }
  // an account that audits SOPs without the quality rounds (the training manager) sees the rounds page as «تنفيذ تدقيق SOP»
  const sopOnlyRounds = !canSee('rounds') && canSee('sop');
  Object.assign(VIEWS.rounds, sopOnlyRounds ? { title:'تنفيذ تدقيق SOP', short:'تدقيق SOP' } : { title:'الجولات الميدانية', short:'الجولات' });
  // the quality manager's merged pages carry the hub's name in the menu
  const hq = ST.ROLE === 'quality';
  Object.assign(VIEWS.audr, hq ? { title:'الجولات', short:'الجولات' } : { title:'جولات التدقيق', short:'التدقيق' });
  Object.assign(VIEWS.calls, hq ? { title:'التواصل مع النزلاء', short:'التواصل' } : { title:'مكالمات المجاملة', short:'المكالمات' });
}
export const authSig = () => [ST.ROLE, ST.MYHOTELS.join(), ST.NOACCESS, permsOf(ST.ROLE).join(), viewOf(ST.ROLE).join()].join('|');
/* moved to ST: MEM_READY, LAST_MC */
export function authChanged(force?: any){
  computeAuth(); idleCheck();
  // the menu follows the account's role at once, without waiting for the data
  if (document.body.dataset.screen === 'app'){ if (!viewAllowed(ST.cur)) ST.cur = firstView(); renderNav(); }
  const mc = !!ST.MEMBER?.mustChange; if (ST.LAST_MC !== null && mc !== ST.LAST_MC && ST.loaded && !force){ ST.LAST_MC = mc; ST.cur = mc ? 'account' : firstView(); fullRender(); return; } ST.LAST_MC = mc;
  if (force || authSig() !== ST.SUB_SIG) subscribeData();
  else if (ST.loaded){ COLS.forEach((c?: any) => S[c] = scoped(c, RAW[c])); if (!viewAllowed(ST.cur)) ST.cur = firstView(); fullRender(); }
}
export function readable(c?: any){
  if (ST.NOACCESS) return false;
  if (c === 'members' || c === 'resetRequests') return can('users');
  if (['tasks','priorities','dayclose'].includes(c)) return can('day');
  // large logs are loaded only by the accounts whose pages use them (fewer database reads); the quality and system admin load everything
  if (['quality', 'admin'].includes(ST.ROLE)) return true;
  const any = (...ps: any[]) => ps.some(canSee) || canSee('kpi') || canSee('reports');
  if (c === 'ailog') return false;
  if (['reviews', 'reviewLog'].includes(c)) return any('reviews', 'complaints');
  if (['courtesy', 'inhouse', 'msgjobs', 'msgtpl'].includes(c)) return any('complaints', 'reviews');
  if (c === 'surveys') return any('guest');
  if (c === 'suppliers') return any('suppliers');
  if (['incidents', 'lostfound'].includes(c)) return any('incidents');
  if (c === 'extcomplaints') return any('complaints');
  return true;
}
export function subscribeData(){
  unsubAll(); ST.SUB_SIG = authSig(); ST.loaded = false; ST.MYPREFS = {}; if (ST.ME?.id) loadPrefs();
  // which collections this account reads is decided before the data is cleared: a custom role's permissions live in settings/roles,
  // and with the settings cleared it would read nothing (on D1 the settings come back over the network, after this choice)
  const list0 = COLS.filter(readable);
  COLS.forEach((c?: any) => { if (c !== 'settings'){ RAW[c] = []; S[c] = []; } });
  if (ST.NOACCESS){ ST.loaded = true; ST.mode = navigator.onLine === false ? 'offline' : 'db'; renderSync(); ST.cur = 'account'; fullRender(); return; }
  const list = list0; let got = 0; const seen = new Set();
  const done = (c?: any) => { if (!seen.has(c)){ seen.add(c); got++; } if (got === list.length && !ST.loaded){ setTimeout(rcaAutoScan, 4000); setTimeout(pmAutoScan, 7000); setTimeout(aiqScan, 9000); setTimeout(migrateDeptName, 3000); setTimeout(brandLogoTSync, 5000); setTimeout(() => { migrateRoles6(); migrateRoles7(); }, 2500); if (!window.__aiq) window.__aiq = setInterval(aiqScan, 60000); ST.loaded = true; ST.mode = navigator.onLine === false ? 'offline' : 'db'; G.prioDraft = null; const h = location.hash.slice(1); ST.cur = VIEWS[h] && viewAllowed(h) ? h : (viewAllowed(ST.cur) && ST.cur !== 'account' ? ST.cur : firstView()); renderSync(); fullRender(); return true; } return false; };
  const sub = (c?: any, tries?: any) => {
    if (c === 'settings'){
      ST.SUBS.push(ST.DB.collection('settings').doc('branding').onSnapshot((d?: any) => {
        RAW.settings = S.settings = [...(RAW.settings || ([] as any[])).filter((x?: any) => x.id !== 'branding'), ...(d.exists ? [{ id:'branding', ...d.data() }] : [])];
        setBrandFromSettings(); scheduleUpdate();
      }, () => {}));
      ST.SUBS.push(ST.DB.collection('settings').doc('lists').onSnapshot((d?: any) => {
        RAW.settings = S.settings = [...(RAW.settings || ([] as any[])).filter((x?: any) => x.id !== 'lists'), ...(d.exists ? [{ id:'lists', ...d.data() }] : [])];
        applyLists(); scheduleUpdate();
      }, () => {}));
      ST.SUBS.push(ST.DB.collection('settings').doc('notify').onSnapshot((d?: any) => {
        RAW.settings = S.settings = [...(RAW.settings || ([] as any[])).filter((x?: any) => x.id !== 'notify'), ...(d.exists ? [{ id:'notify', ...d.data() }] : [])];
        scheduleUpdate();
      }, () => {}));
      ST.SUBS.push(ST.DB.collection('settings').doc('training').onSnapshot((d?: any) => {
        RAW.settings = S.settings = [...(RAW.settings || ([] as any[])).filter((x?: any) => x.id !== 'training'), ...(d.exists ? [{ id:'training', ...d.data() }] : [])];
        scheduleUpdate();
      }, () => {}));
      ST.SUBS.push(ST.DB.collection('settings').doc('ministry').onSnapshot((d?: any) => {
        RAW.settings = S.settings = [...(RAW.settings || ([] as any[])).filter((x?: any) => x.id !== 'ministry'), ...(d.exists ? [{ id:'ministry', ...d.data() }] : [])];
        scheduleUpdate();
      }, () => {}));
      ST.SUBS.push(ST.DB.collection('settings').doc('public').onSnapshot((d?: any) => {
        RAW.settings = S.settings = [...(RAW.settings || ([] as any[])).filter((x?: any) => x.id !== 'public'), ...(d.exists ? [{ id:'public', ...d.data() }] : [])];
        G.OTPCFG = otpCfgFrom(d.data() || ({} as any)); try { if (G.OTPCFG.url) localStorage.setItem('hqi_otp', G.OTPCFG.url); } catch {} if (d.exists) dbFollow(d.data()); scheduleUpdate();
      }, () => {}));
      ST.SUBS.push(ST.DB.collection('settings').doc('roles').onSnapshot((d?: any) => {
        RAW.settings = S.settings = [...(RAW.settings || ([] as any[])).filter((x?: any) => x.id !== 'roles'), ...(d.exists ? [{ id:'roles', ...d.data() }] : [])];
        // a custom role is known only once this list arrives: until then the account was treated as «اطّلاع فقط»; switch to its real role now
        if (ST.MEMBER?.role && ST.MEMBER.role !== ST.ROLE && roleDefs()[ST.MEMBER.role]){ authChanged(true); return; }
        if (done(c)) return;
        if (ST.loaded && authSig() !== ST.SUB_SIG){ authChanged(); return; }
        scheduleUpdate();
      }, (err?: any) => { console.warn(c, err.code); if (err.code === 'permission-denied' && tries < 2 && sig === ST.SUB_SIG) setTimeout(() => { if (sig === ST.SUB_SIG) sub(c, tries + 1); }, 1500 * (tries + 1)); else done(c); }));
      return;
    }
    let q = ST.DB.collection(c);
    if (c === 'mytasks') q = q.where('owner', '==', ST.ME.id || '-');
    if (SCOPED.includes(c) && ST.MYHOTELS.length) q = q.where('hotel', 'in', ST.MYHOTELS.slice(0, 30));
    // the large logs load only their recent records (fewer database reads); «تحميل كل السجلات» in Reports loads everything for this session
    const wf = winField(c); if (wf && !WIN_NOIDX[c]) q = q.where(wf, '>=', winFrom(c));
    ST.SUBS.push(q.onSnapshot((snap?: any) => {
      slowArrived(c);
      RAW[c] = snap.docs.map((d?: any) => fixDept({ id:d.id, ...d.data() }, c));
      S[c] = scoped(c, RAW[c]);
      if (done(c)) return;
      if (ST.loaded) migrateDeptName();
      if (c === 'settings'){ migrateRoles(); migrateRoles3(); migrateRoles4(); migrateRoles5(); migrateRoles6(); migrateRoles7(); }
      if (c === 'settings' && ST.loaded){ computeAuth(); if (authSig() !== ST.SUB_SIG){ authChanged(); return; } }
      scheduleUpdate();
    }, (err?: any) => {
      console.warn(c, err.code);
      if (err.code === 'resource-exhausted') dbQuotaFollow();
      if (err.code === 'resource-exhausted' && !SLOW.quota){ SLOW.quota = true; toast('انتهت الحصة اليومية المجانية لقاعدة البيانات، وتتجدد قرابة الساعة 11 صباحاً. البيانات محفوظة.'); }
      // a hotel-limited account needs a combined index for the date filter: without it, load the collection as before
      if (err.code === 'failed-precondition' && wf && !WIN_NOIDX[c] && sig === ST.SUB_SIG){ WIN_NOIDX[c] = true; sub(c, tries); return; }
      if (err.code === 'permission-denied' && tries < 2 && sig === ST.SUB_SIG) setTimeout(() => { if (sig === ST.SUB_SIG) sub(c, tries + 1); }, 1500 * (tries + 1));
      else { done(c); scheduleUpdate(); }
    }));
  };
  const sig = ST.SUB_SIG;
  list.forEach((c?: any) => sub(c, 0));
  if (!list.length){ ST.loaded = true; fullRender(); }
  // a section that never answers (weak network, or the database's daily allowance used up) must not leave the site on «جارٍ الاتصال…»:
  // after 20 seconds the site opens with what arrived and says the connection is slow; the late sections fill in when they come
  setTimeout(() => { if (sig !== ST.SUB_SIG || ST.loaded) return; const miss = list.filter((c?: any) => !seen.has(c)); if (!miss.length) return;
    console.warn('slow sections', miss); SLOW.left = new Set(miss); miss.forEach((c?: any) => done(c)); ST.mode = navigator.onLine === false ? 'offline' : 'slow'; renderSync(); }, 20000);
}
// sections still missing after the wait; when the last one arrives the label goes back to «متصل»
export const SLOW: Record<string, any> = { left:new Set(), quota:false };
export function slowArrived(c?: any){ if (!SLOW.left.delete(c) || SLOW.left.size || ST.mode !== 'slow') return; ST.mode = 'db'; renderSync(); }
export function winField(c?: any){ return !ST.DEMO && !winAll() && WIN_FIELDS[c] || ''; }
export const foSees = () => ST.ROLE === 'fodesk' || can('fo');
export const foOut = (c?: any) => !!c.fo && (c.status === 'مغلقة' || !!c.foSentAt || (Number(c.guestNo) || 0) > 0);   // a front-desk complaint the quality team sees: closed, or sent by the front office manager
/* the front office manager sends the day's front-desk complaints to the quality team (open ones too); the quality team sees each day's batch with its closing times */
export function foCard(){
  const L = S.complaints.filter((c?: any) => c.fo && (!F.c?.hotel || c.hotel === F.c.hotel));
  if (can('fo')){
    const wait = L.filter((c?: any) => !c.foSentAt), cl = wait.filter((c?: any) => c.status === 'مغلقة').length; if (!wait.length && !L.length) return '';
    return `<section class="card"><h2>${icon('mail')}إرسال شكاوى الاستقبال لإدارة الجودة<span class="meta num">${wait.length} لم تُرسل</span></h2>
      ${wait.length ? `<p class="note" style="margin-top:0"><b class="num">${wait.length}</b> شكوى أدخلها الاستقبال ولم تُرسل بعد · <span class="ok-t"><span class="num">${cl}</span> مغلقة</span>${wait.length - cl ? ` · <span class="bad-t"><span class="num">${wait.length - cl}</span> مفتوحة</span>` : ''}. بعد الإرسال تظهر كلها لإدارة الجودة، المغلقة مع مدة إقفالها.</p>
        <div class="mfoot" style="justify-content:flex-start"><button class="btn pri" data-act="fo-send">${icon('mail')}إرسال شكاوى اليوم لإدارة الجودة</button></div>` : '<p class="note" style="margin:0">كل شكاوى الاستقبال أُرسلت لإدارة الجودة.</p>'}</section>`;
  }
  if (foSees()) return '';
  // the quality team: the batches sent, by day and hotel
  const G: Record<string, any> = {}; L.filter((c?: any) => c.foSentAt).forEach((c?: any) => { const k = c.foSentAt.slice(0, 10) + '|' + c.hotel; (G[k] = G[k] || { d:c.foSentAt.slice(0, 10), h:c.hotel, by:c.foSentByName || '', l:[] }).l.push(c); });
  const rows = Object.values(G).sort((a?: any, b?: any) => b.d.localeCompare(a.d)).slice(0, 10); if (!rows.length) return '';
  const avg = (l?: any) => { const t = l.filter((c?: any) => c.status === 'مغلقة' && c.closedAt).map((c?: any) => (new Date(c.closedAt) as any) - (parseD(c.datetime) as any)).filter((x?: any) => x >= 0); return t.length ? dur(t.reduce((a?: any, x?: any) => a + x, 0) / t.length) : '—'; };
  return `<section class="card"><h2>${icon('mail')}شكاوى الاستقبال المرسلة من مدير المكاتب الأمامية</h2><div class="tbl-wrap"><table class="sla-t"><thead><tr><th>اليوم</th>${hotels().length > 1 ? '<th>الفندق</th>' : ''}<th class="n">الشكاوى</th><th class="n">مغلقة</th><th class="n">مفتوحة</th><th>متوسط مدة الإقفال</th><th>أرسلها</th></tr></thead><tbody>
    ${rows.map((g?: any) => { const cl = g.l.filter((c?: any) => c.status === 'مغلقة').length; return `<tr><td class="num">${esc(fDateY(g.d))}</td>${hotels().length > 1 ? `<td>${esc(hName(g.h))}</td>` : ''}<td class="n num">${g.l.length}</td><td class="n num ok-t">${cl}</td><td class="n num ${g.l.length - cl ? 'bad-t' : ''}">${g.l.length - cl}</td><td class="num">${avg(g.l)}</td><td>${esc(g.by)}</td></tr>`; }).join('')}</tbody></table></div></section>`;
}
// complaints the guest said were not resolved after staff closed them: open ones first, and a count per employee who closed them (last 30 days)
export function guestNoCard(){
  if (!(can('fo') || ST.ROLE === 'quality' || ST.ROLE === 'admin' || can('complaints')) || ST.ROLE === 'fodesk') return '';
  const since = new Date(Date.now() - 30 * 864e5).toISOString(), L = S.complaints.filter((c?: any) => (Number(c.guestNo) || 0) > 0 && (c.guestNoAt || '') >= since && (!F.c?.hotel || c.hotel === F.c.hotel)); if (!L.length) return '';
  const open = L.filter((c?: any) => c.status !== 'مغلقة'), by: Record<string, any> = {}; L.forEach((c?: any) => (c.guestNoLog || ([] as any[])).forEach((g?: any) => { if ((g.at || '') >= since) by[g.by || '—'] = (by[g.by || '—'] || 0) + 1; }));
  return `<section class="card" style="border-color:var(--bad)"><h2>${icon('alert')}النزيل قال «لم يُحل» بعد الإقفال<span class="meta num">${L.length} · آخر 30 يوماً</span></h2>
    ${open.length ? open.map((c?: any) => `<button class="arow" data-act="edit-c" data-id="${c.id}"><span><b>${esc(hName(c.hotel))} · غرفة <span class="num">${esc(c.room || '')}</span> · ${esc(c.category || '')}</b></span><span class="pill bad">أُعيد فتحها${(c.guestNo || 0) > 1 ? ` · ${c.guestNo} مرات` : ''}</span><small>قفلها: ${esc(c.guestNoBy || '—')} · ${esc((c.description || '').slice(0, 80))}</small></button>`).join('') : '<p class="note" style="margin:0 0 8px">كلها أُقفلت من جديد.</p>'}
    <p class="note" style="margin:8px 0 0"><b>حسب الموظف الذي أقفلها:</b> ${Object.entries(by).sort((a?: any, b?: any) => b[1] - a[1]).map(([k, n]: any) => `${esc(k)} <b class="num">${n}</b>`).join(' · ')}</p></section>`;
}
export async function foSend(){
  const wait = S.complaints.filter((c?: any) => c.fo && !c.foSentAt && (!F.c?.hotel || c.hotel === F.c.hotel)); if (!wait.length) return;
  if (!confirm(`إرسال ${wait.length} شكوى لإدارة الجودة؟`)) return;
  const at = new Date().toISOString(); let n = 0;
  for (const c of wait){ try { await patch('complaints', c.id, { foSentAt:at, foSentBy:ST.ME.id || '', foSentByName:ST.ME.name || '' }); n++; } catch {} }
  toast(`أُرسلت ${n} شكوى لإدارة الجودة`);
}
export function scoped(c?: any, list?: any){
  // an authority complaint whose hotel is not known yet stays with the quality team until it is forwarded to a hotel
  if (c === 'extcomplaints' && !['quality', 'admin'].includes(ST.ROLE)) list = list.filter((x?: any) => x.hotel);
  // a complaint entered by the front desk stays with the front office (the desk and «fo» holders) until it is closed; then everyone sees it with its closing time
  if (c === 'complaints' && !foSees()) list = list.filter((x?: any) => !x.fo || foOut(x) || x.enteredBy === ST.ME.id);
  if (!ST.MYHOTELS.length) return list;
  if (c === 'hotels') return list.filter((h?: any) => ST.MYHOTELS.includes(h.id));
  return SCOPED.includes(c) ? list.filter((x?: any) => ST.MYHOTELS.includes(x.hotel)) : list;
}
export function persistLocal(){}
export function usageBump(bytes?: any, n?: any){
  try { const inc = firebase.firestore.FieldValue.increment; ST.DB.collection('usage').doc('totals').set({ photoBytes:inc(bytes), photoCount:inc(n), updatedAt:new Date().toISOString() }, { merge:true }).catch(() => {}); } catch {}
}
export async function save(col?: any, id?: any, data?: any){
  const body: Record<string, any> = { ...data }; delete body.id;
  if (ST.DEMO) return demoSave(col, id, body);
  const existed = !!(RAW[col] || ([] as any[])).find((x?: any) => x.id === id);
  // a new corrective action always carries its creation time (the department is emailed about it from the messaging service)
  if ((col === 'capa' || col === 'rca') && !existed && !body.createdAt) body.createdAt = new Date().toISOString();
  // photos and video parts go to the file store when it is set up; if it can't be reached the photo is kept in the database as before, so nothing is lost
  if (col === 'photos' && typeof body.data === 'string' && body.data.length > 200 && await filesOn()){
    try { await fileRawPut(id, body.hotel || '', body.data); body.sz = body.data.length; body.r2 = true; delete body.data; }
    catch (e){ console.warn('file store', e); }
  }
  if (col === 'photos' && typeof body.data === 'string') usageBump(body.data.length, 1);
  try { await ST.DB.collection(col).doc(id).set(body); }
  catch (e){ toast(e?.code === 'permission-denied' ? 'لا تملكين صلاحية حفظ هذا السجل' : 'تعذّر الحفظ، حاولي مرة أخرى'); throw e; }
  logAct(col, id, existed ? 'update' : 'create', body);
}
export async function del(col?: any, id?: any){
  if (ST.DEMO) return demoDel(col, id);
  const old = (RAW[col] || ([] as any[])).find((x?: any) => x.id === id);
  if (col === 'photos' && typeof PHOTOS[id] === 'string' && PHOTOS[id].length > 100) usageBump(-PHOTOS[id].length, -1);
  try { await ST.DB.collection(col).doc(id).delete(); logAct(col, id, 'delete', old); if (col === 'photos') fileDel(id); } catch (e){ toast(e?.code === 'permission-denied' ? 'لا تملكين صلاحية الحذف' : 'تعذّر الحذف، حاولي مرة أخرى'); }
}
export async function patch(col?: any, id?: any, part?: any){
  const cur0 = (RAW[col] || S[col] || ([] as any[])).find((x?: any) => x.id === id) || ({} as any);
  return save(col, id, { ...cur0, ...part });
}
export function scheduleUpdate(){ if (G.updQueued) return; G.updQueued = true; requestAnimationFrame(() => { G.updQueued = false; if (document.body.dataset.screen === 'app'){ updateView(); renderNav(); } }); }
export function filesOn(){
  if (ST.DEMO || !G.OTPCFG.url) return Promise.resolve(false);
  if (!G.FILES_ON){ const p = fetch(G.OTPCFG.url + '/health', { cache:'no-store' }).then((r?: any) => r.json()).then((j?: any) => !!j.files).catch(() => { if (G.FILES_ON === p) G.FILES_ON = null; return false; }); G.FILES_ON = p; }
  return G.FILES_ON;
}
// each file goes on its own, as plain text (several at once, at most 6): bundling many photos or a video's parts in one
// request went over the messaging service's few milliseconds of work per request, and the photos came back empty
export async function fileRawPut(id?: any, hotel?: any, data?: any){
  const r = await fetch(`${G.OTPCFG.url}/file/raw?id=${encodeURIComponent(id)}&hotel=${encodeURIComponent(hotel)}`, { method:'POST', headers:{ 'Content-Type':'text/plain', Authorization:'Bearer ' + await ST.AUTH.currentUser.getIdToken() }, body:data });
  if (!r.ok){ const j = await r.json().catch(() => ({})); throw { code:j.code || 'error', message:j.message || 'error' }; }
}
export const FQ: Record<string, any> = { run:0, q:[], memo:{} };
export function fileGet(id?: any){
  if (FQ.memo[id]) return FQ.memo[id];
  const p = new Promise((res?: any) => { FQ.q.push([id, res]); fileNext(); });
  FQ.memo[id] = p; p.then((d?: any) => { if (!d) delete FQ.memo[id]; });
  return p;
}
export async function fileNext(){
  while (FQ.run < 6 && FQ.q.length){
    const [id, res] = FQ.q.shift(); FQ.run++;
    (async () => { let d = '';
      try { const r = await fetch(`${G.OTPCFG.url}/file/raw?id=${encodeURIComponent(id)}`, { headers:{ Authorization:'Bearer ' + await ST.AUTH.currentUser.getIdToken() } });
        if (r.ok) d = await r.text();
        // a messaging service not yet updated has no «/file/raw»: ask it the older way, one file at a time
        if (!r.ok && r.status !== 403){ try { d = ((await worker('/file/get', { ids:[id] }, await ST.AUTH.currentUser.getIdToken())).files || ({} as any))[id] || ''; } catch {} }
        if (!r.ok && !d){ const j = await r.json().catch(() => ({})); if (!FQ.warned && r.status !== 404){ FQ.warned = true; toast(`تعذّر تحميل بعض الصور من مخزن الصور${j.message && j.message !== 'error' ? ': ' + j.message : ''}`); } } }
      catch (e){ if (!FQ.warned){ FQ.warned = true; toast('تعذّر تحميل بعض الصور من مخزن الصور: تأكدي من الاتصال'); } }
      res(d); FQ.run--; fileNext(); })();
  }
}
export async function phData(id?: any){
  const d = (await ST.DB.collection('photos').doc(id).get()).data() || ({} as any);
  return typeof d.data === 'string' && d.data ? d.data : d.r2 ? fileGet(id) : '';
}
export function fileDel(id?: any){ filesOn().then((on?: any) => on && ST.AUTH.currentUser && ST.AUTH.currentUser.getIdToken().then((t?: any) => worker('/file/del', { id }, t))).catch(() => {}); }
export function photoSrc(id?: any){
  if (PHOTOS[id]) return PHOTOS[id];
  if (!PH_PENDING.has(id)){
    PH_PENDING.add(id);
    phData(id).then((d?: any) => { PHOTOS[id] = d || PIXEL; scheduleUpdate(); }).catch(() => { PHOTOS[id] = PIXEL; });
  }
  return PIXEL;
}
export function webpOk(){ if (G.WEBP_OK === null){ try { const c = document.createElement('canvas'); c.width = c.height = 2; G.WEBP_OK = c.toDataURL('image/webp', 0.8).startsWith('data:image/webp'); } catch { G.WEBP_OK = false; } } return G.WEBP_OK; }
export async function photoUrl(file?: any){
  const bmp = await createImageBitmap(file);
  const enc = (max?: any, q?: any) => { const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width*s); c.height = Math.round(bmp.height*s);
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(bmp, 0, 0, c.width, c.height);
    return webpOk() ? c.toDataURL('image/webp', q) : c.toDataURL('image/jpeg', q - 0.05); };
  let d = enc(1600, 0.8);
  if (d.length > 420000) d = enc(1600, 0.7);
  if (d.length > 420000) d = enc(1280, 0.68);
  try { bmp.close?.(); } catch {}
  return d;
}
export async function toDataUrl(file?: any, max?: any, q?: any){
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width*s); c.height = Math.round(bmp.height*s);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', q);
}
export async function uploadPhoto(i?: any, file?: any){
  const a = curAudit(); if (!a || !runCan(a)) return;
  G.RUN.uploading[i] = (G.RUN.uploading[i]||0) + 1; scheduleUpdate();
  try {
    const data = await photoUrl(file);
    const pid = newId('ph'); PHOTOS[pid] = data;
    await save('photos', pid, { data, hotel:a.hotel, auditId:a.id, createdAt:new Date().toISOString() });
    const it = itemMap()[i] || ({} as any);
    await save('auditItems', `${a.id}_${i}`, itemBody(a, i, it, { photos:[...(it.photos||[]), pid] }));
    toast('أُرفقت الصورة');
  } catch { toast('تعذّر حفظ الصورة، حاولي مرة أخرى'); }
  finally { G.RUN.uploading[i]--; scheduleUpdate(); }
}
// a video on a checklist item: shrunk on the device like the walk videos, then kept with the item
export async function uploadVideo(i?: any, file?: any){
  const a = curAudit(); if (!a || !runCan(a)) return;
  G.RUN.vprog = G.RUN.vprog || ({} as any); G.RUN.vprog[i] = '0%'; scheduleUpdate();
  try {
    const r = await vidCompress(file, (p?: any) => { G.RUN.vprog[i] = Math.round(p * 100) + '%'; scheduleUpdate(); });
    G.RUN.vprog[i] = 'جارٍ الرفع'; scheduleUpdate();
    const v = await vidStore(r, { hotel:a.hotel, auditId:a.id });
    const it = itemMap()[i] || ({} as any);
    await save('auditItems', `${a.id}_${i}`, itemBody(a, i, it, { videos:[...(it.videos || ([] as any[])), v] }));
    toast((r as any).kept ? `أُرفق الفيديو · ${vidSize(r.blob.size)}` : `أُرفق الفيديو · ${vidSize((r as any).from)} ← ${vidSize(r.blob.size)}`);
  } catch (er){ toast(er?.message && /[\u0600-\u06FF]/.test(er.message) ? er.message : 'تعذّر حفظ الفيديو، حاولي مرة أخرى'); }
  finally { delete G.RUN.vprog[i]; scheduleUpdate(); }
}
export async function saveFile(name?: any, data?: any){
  const blob = data instanceof Blob ? data : new Blob([data]);
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  toast('بدأ تنزيل الملف');
}
