/* eslint-disable @typescript-eslint/no-explicit-any */
/*
 * The messaging service (Cloudflare worker): codes, emails, WhatsApp, creating accounts, backups.
 *
 * Moved from the legacy app.legacy.js (tools/carve.cjs) and still loosely typed (tsconfig.core.json): parameters
 * are `any`, and `as any` marks the places that need a real type.
 */

import { msgNum } from './guests';
import { RAW, S } from '../data/collections';
import { state as ST } from '../data/session';
import { ACC, ALL_P, PERMS, PERM_GROUPS, ROLE_DEF, ROLE_PILL, accHotelBar, accHotelName, accHotelOf, avatar, can, inHotel, logAct, noHotelWarn, normPw, permsOf, roleDefs, roleHides, roleName, rolePages, rolesDoc, viewOf } from './accounts';
import { LANG, appName, fDate, fDateY, fTime, isDark, isIOS, isStandalone, newId } from './base';
import { CATS, WEEKDAYS, cState, hName, hotels, roundDayOf, roundNoteOf } from './domain';
import { $, esc, icon, pad, today } from './format';
import { KPIS } from './kpi';
import { F, VIEWS, updateView } from './nav';
import { rcaProb } from './rca';
import { cwRoomN } from './reports';
import { countBy } from './reviews';
import { freshRun } from './rounds';
import { actingDeleg, delegIn, delegOut, save, saveFile } from './session';
import { FG, authMsg, forgotReset } from './signin';
import { G } from './state';
import { DEF_DEPTS, DEPTS } from './training';
import { kvRow } from './ui';

export const otpCfgFrom = (x?: any) => ({ url:(x.otpUrl || '').replace(/\/+$/, ''), on:!!x.otpOn && !!x.otpUrl, mail:!!x.mailOn && !!x.otpUrl });
export function paintAuthLinks(){ window.__hqiShell.paint('auth'); /* [react-shell] the two code links */ if (!$('#forgotF')?.hidden && !FG.sent) forgotReset(); }
export function normPhone(p?: any){
  let d = String(p || '').replace(/[٠-٩]/g, ((x?: any) => x.charCodeAt(0) - 0x0660 as any)).replace(/[۰-۹]/g, ((x?: any) => x.charCodeAt(0) - 0x06F0 as any)).replace(/[^\d+]/g, '');
  if (d.startsWith('00')) d = '+' + d.slice(2); if (/^05\d{8}$/.test(d)) d = '+966' + d.slice(1); if (/^5\d{8}$/.test(d)) d = '+966' + d; if (/^9665\d{8}$/.test(d)) d = '+' + d;
  return /^\+\d{9,15}$/.test(d) ? d : '';
}
export async function loadOtpCfg(){
  try { const d = await ST.DB.collection('settings').doc('public').get(); G.OTPCFG = otpCfgFrom(d.data() || ({} as any)); } catch {}
  paintAuthLinks();
}
export async function worker(path?: any, body?: any, idTok?: any){
  if (!G.OTPCFG.url) throw { code:'not-enabled' };
  let r; try { r = await fetch(`${G.OTPCFG.url}${path}`, { method: body ? 'POST' : 'GET', headers:{ 'Content-Type':'application/json', ...(idTok ? { Authorization:'Bearer ' + idTok } : {}) }, body: body ? JSON.stringify(body) : undefined }); }
  catch { throw { code:'unavailable', message:'تعذّر الاتصال بخدمة الرسائل' }; }
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.ok === false) throw { code:j.code || 'error', message:j.message || 'error' };
  return j;
}
export function tempPass(){
  const A = 'abcdefghjkmnpqrstuvwxyz', B = 'ABCDEFGHJKLMNPQRSTUVWXYZ', D = '23456789', r = (n?: any) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
  const pick = (set?: any, n?: any) => Array.from({ length:n }, () => set[r(set.length)]).join('');
  return pick(B,1) + pick(A,3) + pick(D,4);
}
export function showCreds(name?: any, email?: any, pass?: any, title?: any){ window.__hqiModal.open('creds', { name, email, pass, title }); } // [react-modal] src/modals/AccountModals.tsx
export async function createUser(name?: any, email?: any, role?: any, hs?: any, pass?: any, sendMail?: any, phone: any = '', dept: any = ''){
  let sec = firebase.apps.find((a?: any) => a.name === 'invite');
  if (!sec){ sec = firebase.initializeApp(window.FIREBASE_CONFIG, 'invite'); if (window.FIREBASE_EMULATOR) sec.auth().useEmulator('http://127.0.0.1:9099'); }
  let cred;
  try { cred = await sec.auth().createUserWithEmailAndPassword(email, pass); }
  catch (er){
    if (er?.code !== 'auth/email-already-in-use') throw er;
    try { await adminCall('adminRestoreUser', { email, name, role, hotels:hs, password:pass, phone, dept }); return 'restored'; }
    catch (e2){
      if (e2?.code !== 'not-enabled') throw e2;
      const old = RAW.members.find((m?: any) => (m.email || '').toLowerCase() === email.toLowerCase());
      if (old){ await save('members', old.id, { ...old, phone, name, email, role, hotels:hs, dept, active:true, removed:false, mustChange:false, restoredAt:new Date().toISOString(), addedBy:ST.ME.id }); return 'reactivated'; }
      throw { code:'exists-no-tools' };
    }
  }
  const uid = cred.user.uid;
  try { await cred.user.updateProfile({ displayName:name }); } catch {}
  await sec.auth().signOut();
  await save('members', uid, { name, email, phone, role, hotels:hs, dept, active:true, mustChange:true, addedAt:new Date().toISOString(), addedBy:ST.ME.id });
  if (sendMail){ try { await ST.AUTH.sendPasswordResetEmail(email); } catch {} }
}
export async function adminCall(name?: any, data?: any){
  if (!G.OTPCFG.url && RAW.settings){ const p = (RAW.settings || ([] as any[])).find((x?: any) => x.id === 'public'); if (p?.otpUrl) G.OTPCFG = otpCfgFrom(p); }
  if (G.OTPCFG.url){
    try { return await worker('/admin/' + name, data, await ST.AUTH.currentUser.getIdToken()); }
    catch (e){ if (e.code === 'unavailable' && !firebase.functions) throw { code:'not-enabled' }; if (e.code !== 'unavailable') throw { ...e, message: e.code === 'already-exists' ? 'already exists' : e.message }; }
  }
  if (!firebase.functions) throw { code:'not-enabled' };
  if (!G.FN){ G.FN = firebase.app().functions('us-central1'); if (window.FIREBASE_EMULATOR) G.FN.useEmulator('127.0.0.1', 5001); }
  try { return (await G.FN.httpsCallable(name)(data)).data; }
  catch (e){
    const c = String(e?.code || ''), m = String(e?.message || '');
    if (/not-found|internal|unavailable/.test(c) && !/already|invalid|permission/i.test(m)) throw { code:'not-enabled' };
    throw e;
  }
}
export const ADMIN_TOOLS_MSG = 'تحتاج خدمة الرسائل: تأكّدي أنها تعمل من «الحساب ← الدخول والرسائل ← اختبار الاتصال».';
export function memberForm(m?: any){
  const isNew = !m, self = m && m.id === ST.ME.id, hs = hotels();
  ACC.fh = isNew ? (ACC.hotel && ACC.hotel !== '*' ? [ACC.hotel] : []) : (m.hotels || ([] as any[])).slice();
  window.__hqiModal.open('member', { m, pass:tempPass() }); // [react-modal] src/modals/AccountModals.tsx
  // the hotel chips are React (HotelChips), redrawn through ACC.paintFH
  // the department matters for roles that answer their department's findings; a built-in department role fills it in
  const dSync = () => { const r = $('#mR').value, rd = roleDefs()[r], has = (permsOf(r) || ([] as any[])).some((x?: any) => x === 'reply' || x === 'soprep'); $('#mDw').style.display = ''; if (has && !$('#mD').value && rd?.dept) $('#mD').value = rd.dept; };
  $('#mR').addEventListener('change', dSync); dSync();
  $('#mF').addEventListener('submit', async (e?: any) => { e.preventDefault(); const btn = e.target.querySelector('button[type=submit]');
    const name = $('#mN').value.trim(), email = $('#mE').value.trim().toLowerCase();
    if (RAW.members.some((x?: any) => !x.removed && (x.email||'').toLowerCase() === email && x.id !== m?.id)){ toast('هذا البريد مضاف مسبقاً'); return; }
    btn.disabled = true;
    try {
      if (isNew){
        const pass = normPw($('#mP').value);
        const ph = $('#mPh').value.trim() ? normPhone($('#mPh').value) : ''; if ($('#mPh').value.trim() && !ph){ toast('رقم الجوال غير صحيح. اكتبيه هكذا: 05xxxxxxxx'); btn.disabled = false; return; }
        const res = await createUser(name, email, $('#mR').value, ACC.fh.slice(), pass, $('#mM').checked, ph, $('#mD').value);
        if (res === 'reactivated') window.__hqiModal.open('memberReactivated');
        else showCreds(name, email, pass);
      } else {
        const active = self ? true : $('#mA').value === '1';
        const authChange = email !== (m.email || '').toLowerCase() || active !== (m.active !== false) || name !== (m.name || '');
        if (authChange){ try { await adminCall('adminUpdateUser', { uid:m.id, email, displayName:name, disabled:!active }); }
          catch (er){ if (er.code === 'not-enabled'){ if (email !== (m.email || '').toLowerCase()){ toast('تغيير البريد ' + ADMIN_TOOLS_MSG); btn.disabled = false; return; } }
            else { toast(er?.message?.includes('already') ? 'هذا البريد مستخدم لحساب آخر' : 'تعذّر تحديث الحساب'); btn.disabled = false; return; } } }
        const ph = $('#mPh').value.trim() ? normPhone($('#mPh').value) : ''; if ($('#mPh').value.trim() && !ph){ toast('رقم الجوال غير صحيح. اكتبيه هكذا: 05xxxxxxxx'); btn.disabled = false; return; }
        if (ph && RAW.members.some((x?: any) => !x.removed && x.id !== m.id && x.phone === ph)){ toast('هذا الرقم مسجّل لموظف آخر'); btn.disabled = false; return; }
        const r2 = self ? m.role : $('#mR').value, dp = self ? (m.dept || '') : $('#mD').value;
        // the department is written only when it changes: editing your own account may change only name, email and phone
        await save('members', m.id, { ...m, name, email, phone:ph, role:r2, hotels:ACC.fh.slice(), active, ...(dp !== (m.dept || '') ? { dept:dp } : {}) });
        closeModal(); toast('حُفظت بيانات المستخدم');
      }
    } catch (er){
      if (er?.code === 'permission-denied'){ btn.disabled = false; return; } // save() already explained it
      if (er?.code === 'exists-no-tools' || er?.code === 'auth/email-already-in-use') window.__hqiModal.open('memberExists', { email });
      else toast(authMsg(er)); btn.disabled = false; }
  });
}
export function passForm(m?: any){
  window.__hqiModal.open('pass', { m, pass:tempPass() }); // [react-modal] src/modals/AccountModals.tsx
}
export function accMe(){
  const perms = permsOf(ST.ROLE);
  const out = `<button class="btn danger" data-act="logout">${icon('logout')}تسجيل الخروج</button>`;
  if (ST.NOACCESS) return `<section class="card"><div class="prof">${avatar(ST.ME.name || ST.ME.email, 64)}<div><b style="font-size:18px">${esc(ST.ME.name || 'مستخدم')}</b><div class="note" dir="ltr" style="text-align:start">${esc(ST.ME.email || '')}</div></div></div>
    <div class="alert warn" style="margin-top:16px">${icon('lock')}<div><b>${ST.MEMBER && ST.MEMBER.active === false ? 'حسابك موقوف' : 'حسابك غير مفعّل في ' + appName()}</b>تواصلي مع مسؤول النظام لتفعيل حسابك وتحديد صلاحياتك.<small style="display:block;margin-top:6px;opacity:.7" dir="ltr">${esc((ST.MEMBER_ERR === 'missing' ? 'no member record' : ST.MEMBER_ERR === 'cache' ? 'offline' : ST.MEMBER_ERR) + ' · ' + (ST.ME.id || '').slice(0, 8))}</small></div></div>
    <div class="mfoot">${out}</div></section>`;
  const granted = PERMS.filter(([k]: any) => perms.includes(k)), all = granted.length === PERMS.length;
  const since = ST.MEMBER?.createdAt ? fDateY(String(ST.MEMBER.createdAt).slice(0, 10)) : '';
  return (ST.MEMBER?.mustChange ? `<div class="alert warn">${icon('lock')}<div><b>غيّر كلمة المرور المؤقتة أولاً</b>اكتب كلمة المرور المؤقتة التي وصلتك في خانة «كلمة المرور الحالية»، ثم اختر كلمة مرور جديدة. بعدها تظهر لك بقية الصفحات.</div></div>` : '') +
  `<section class="card me-hero"><div class="me-band" aria-hidden="true"></div>
    <div class="me-body">${avatar(ST.ME.name || ST.ME.email, 84)}
      <div class="me-id"><h3>${esc(ST.ME.name || 'مستخدم')}</h3>
        <div class="me-meta"><span dir="ltr">${esc(ST.ME.email || '')}</span>${ST.MEMBER?.phone ? `<span dir="ltr">${esc(ST.MEMBER.phone)}</span>` : ''}${since ? `<span>عضو منذ ${esc(since)}</span>` : ''}</div>
        <div class="me-tags"><span class="pill ${ROLE_PILL[ST.ROLE] || 'neu'}">${esc(roleName(ST.ROLE))}</span><span class="chip">${icon('rounds')}${ST.MYHOTELS.length ? esc(ST.MYHOTELS.map(hName).join('، ')) : 'كل الفنادق'}</span></div></div>
      <div class="me-out">${out}</div></div></section>${delegCard()}
  <section class="card"><h2>${icon('check')}ما يمكنك فعله<span class="meta num">${all ? 'كل الصلاحيات' : `${granted.length} صلاحية`}</span></h2>
    <div class="me-groups">${PERM_GROUPS.map(([t, ic, keys]: any) => { const have = keys.filter((k?: any) => all || granted.some((g?: any) => g[0] === k)); if (!have.length) return '';
      return `<details class="me-g ok"><summary><span class="me-gi">${icon(ic)}</span><b>${esc(t)}</b><span class="me-gn num">${have.length}</span></summary>
        <div class="me-gl">${have.map((k?: any) => `<span class="y">✓ ${esc((PERMS.find((p?: any) => p[0] === k) || ([] as any[]))[1] || k)}</span>`).join('')}</div></details>`; }).join('')}</div>
    </section>`;
}
export function delegCard(){
  if (ST.NOACCESS || !ST.MEMBER || ST.MEMBER.role === 'admin') return '';
  const d = delegIn(), o = delegOut();
  return `<section class="card"><h2>${icon('user')}التفويض أثناء الإجازة أو الغياب</h2>
    <p class="note" style="margin-top:0">تفوّضين مهامك وصلاحياتك وفنادقك لموظف آخر لفترة محددة. تعمل الصلاحيات من تاريخ البداية وتنتهي تلقائياً بعد تاريخ النهاية، ويصله إيميل بالتفويض.</p>
    ${o ? `<div class="alert ok">${icon('check')}<div style="flex:1"><b>مفوَّض إلى ${esc(o.toName || '')}</b>من ${esc(fDateY(o.from))} إلى ${esc(fDateY(o.until))}</div><button class="btn sm" data-act="deleg-new">تعديل</button><button class="btn sm danger" data-act="deleg-cancel">إلغاء التفويض</button></div>`
      : `<button class="btn pri" data-act="deleg-new">${icon('plus')}تفويض صلاحياتي</button>`}
    ${d ? `<div class="alert warn" style="margin-top:10px">${icon('user')}<div style="flex:1"><b>مفوَّض من ${esc(d.byName || '')}</b>${esc(roleName(d.role))} · من ${esc(fDateY(d.from))} إلى ${esc(fDateY(d.until))}</div><button class="btn sm" data-act="deleg-act">${actingDeleg() ? 'الرجوع لحسابي' : 'العمل بالتفويض'}</button><button class="btn sm ghost" data-act="deleg-cancel">إنهاء</button></div>` : ''}</section>`;
}
export async function delegForm(){
  if (ST.DEMO){ toast('التفويض غير متاح في النسخة التجريبية'); return; }
  let people: any[] = [];
  try { people = (await worker('/deleg/people', {}, await ST.AUTH.currentUser.getIdToken())).people || ([] as any[]); } catch (e){ toast(e?.message || 'تعذّر جلب قائمة الزملاء. تأكدي من لصق أحدث كود لخدمة الرسائل'); return; }
  const o = delegOut() || ({} as any);
  window.__hqiModal.open('deleg', { people }); // [react-modal] src/modals/AccountModals.tsx
  $('#frm').addEventListener('submit', async (e?: any) => { e.preventDefault(); const b = e.submitter || $('#frm button[type=submit]'); b.disabled = true;
    try { await worker('/deleg/set', { to:$('#dg_to').value, from:$('#dg_f').value, until:$('#dg_u').value }, await ST.AUTH.currentUser.getIdToken()); closeModal(); toast('حُفظ التفويض ووصل الزميل إيميل'); }
    catch (er){ $('#dg_e').textContent = er?.message || 'تعذّر حفظ التفويض'; b.disabled = false; } });
}
export async function delegCancel(){
  if (ST.DEMO){ toast('التفويض غير متاح في النسخة التجريبية'); return; }
  if (!confirm('إنهاء التفويض الآن؟')) return;
  try { await worker('/deleg/cancel', {}, await ST.AUTH.currentUser.getIdToken()); G.ACT_DELEG = false; try { localStorage.removeItem('hqi_actdeleg'); } catch {} toast('انتهى التفويض'); } catch (e){ toast(e?.message || 'تعذّر الإلغاء'); }
}
export function mePrefsRows(){
  const d = isDark(), seg = (act?: any, on?: any, a?: any, b?: any, ia?: any, ib?: any) => `<div class="seg" role="group">${[[a, ia, !on], [b, ib, on]].map(([t, ic, cur]: any) => `<button type="button" ${cur ? 'aria-pressed="true"' : `data-act="${act}" aria-pressed="false"`}>${icon(ic)}${t}</button>`).join('')}</div>`;
  return `<div class="set-row"><div><b>اللغة</b></div><div class="seg" role="group" data-notr><button type="button" ${LANG === 'ar' ? 'aria-pressed="true"' : 'data-act="lang" aria-pressed="false"'}>العربية</button><button type="button" ${LANG === 'en' ? 'aria-pressed="true"' : 'data-act="lang" aria-pressed="false"'}>English</button></div></div>
    <div class="set-row"><div><b>المظهر</b></div>${seg('theme', d, 'فاتح', 'داكن', 'sun', 'moon')}</div>`;
}
export function meInstallRow(){
  if (isStandalone()) return `<div class="set-row"><div><b>تطبيق الجوال</b></div><span class="pill ok">${icon('check')}مثبّت</span></div>`;
  return `<div class="set-row"><div><b>تطبيق الجوال</b>${isIOS() ? '<small>Safari ← زر المشاركة ⬆︎ ← «إضافة إلى الشاشة الرئيسية»</small>' : ''}</div>
    ${isIOS() ? '' : `<button class="btn sm pri" data-act="app-install" data-install ${G.INSTALL_EVT ? '' : 'hidden'}>${icon('download')}تثبيت</button>${G.INSTALL_EVT ? '' : '<span class="note" style="font-size:12.5px">من قائمة المتصفح ⋮ ← «تثبيت التطبيق»</span>'}`}</div>`;
}
export function toolsCard(){
  if (ACC.tools === undefined){ ACC.tools = 'checking'; adminCall('adminPing', {}).then(() => { ACC.tools = true; }).catch(() => { ACC.tools = false; }).finally(() => { if (ST.cur === 'account') updateView(); }); }
  const rr = (RAW.resetRequests || ([] as any[])).slice().sort((a?: any,b?: any) => (b.at||'').localeCompare(a.at||''));
  const tools = ACC.tools === false ? `<div class="alert warn">${icon('lock')}<div><b>أدوات المسؤول غير متصلة</b>لتعيين كلمة مرور لموظف نسيها أو حذف حساب نهائياً، تأكّدي أن خدمة الرسائل تعمل من «الحساب ← الدخول والرسائل ← اختبار الاتصال».</div></div>` : '';
  const reqs = rr.length ? `<section class="card"><h2>${icon('lock')}طلبات استعادة كلمة المرور<span class="meta num">${rr.length}</span></h2>${rr.map((r?: any) => { const mm = RAW.members.find((m?: any) => !m.removed && (m.email||'').toLowerCase() === (r.email||'').toLowerCase());
      return `<div class="arow" style="cursor:default"><span><b dir="ltr">${esc(r.email)}</b>${mm ? ` · ${esc(mm.name || '')}` : ' · <span class="note">غير مسجّل في القائمة</span>'}</span><span class="row-btns">${mm ? `<button class="btn sm pri" data-act="mem-pass" data-id="${mm.id}">تعيين كلمة مرور</button>` : ''}<button class="btn sm" data-act="rr-del" data-id="${r.id}">تم</button></span><small class="num">${esc(fDate(r.at))} ${esc(fTime(r.at))}</small></div>`; }).join('')}</section>` : '';
  return tools + reqs;
}
// users: a compact list beside the chosen person's details, like the roles page, so a long staff list stays short
export function accUsers(){
  const q = ACC.q.trim().toLowerCase(), h0 = accHotelOf(), all = RAW.members.filter((m?: any) => !m.removed && inHotel(m, h0)), rk = Object.keys(roleDefs());
  const rows = all.filter((m?: any) => (!ACC.role || m.role === ACC.role) && (!q || (m.name || '').toLowerCase().includes(q) || (m.email || '').toLowerCase().includes(q) || (m.phone || '').includes(q)))
    .sort((a?: any,b?: any) => (rk.indexOf(a.role) + 1 || 99) - (rk.indexOf(b.role) + 1 || 99) || (a.name || '').localeCompare(b.name || '', 'ar'));
  const sel = rows.find((m?: any) => m.id === ACC.usel) || rows[0];
  const st = (m?: any) => m.active === false ? ['bad', 'موقوف'] : m.mustChange ? ['warn', 'بانتظار أول دخول'] : ['ok', 'نشط'];
  const row = (k?: any, v?: any) => `<div class="ud-row"><span>${k}</span><b>${v}</b></div>`;
  return toolsCard() + `<section class="card"><h2>${icon('user')}مستخدمو ${esc(accHotelName(h0))}<span class="meta num">${rows.length} من ${all.length}</span></h2>${rows.length ? `<div class="rl-wrap">
    <aside class="rl-side"><div class="rl-list" role="listbox" aria-label="المستخدمون">${rows.map((m?: any, i?: any) => { const [c] = st(m); return `${i === 0 || rows[i - 1].role !== m.role ? `<div class="rl-gh">${esc(roleName(m.role))}<span class="num">${rows.filter((x?: any) => x.role === m.role).length}</span></div>` : ''}<button type="button" class="rl-item u-item${m.id === sel.id ? ' on' : ''}" role="option" aria-selected="${m.id === sel.id}" data-act="user-pick" data-id="${esc(m.id)}">
      ${avatar(m.name || m.email, 30)}<span class="rl-n"><span>${esc(m.name || m.email || 'مستخدم')}${m.id === ST.ME.id ? ' <em class="u-me">(أنتِ)</em>' : ''}</span><small>${esc(m.dept || roleName(m.role))}${(m.hotels || ([] as any[])).length > 1 ? ' · <span class="num">' + m.hotels.length + '</span> فنادق' : ''}${noHotelWarn(m) ? ' · <b style="color:#B26A00">بدون فندق</b>' : ''}</small></span><i class="rl-dot ${c}" title="${esc(st(m)[1])}"></i></button>`; }).join('')}</div></aside>
    <div class="rl-detail"><div class="ud-head">${avatar(sel.name || sel.email, 56)}<div><h3>${esc(sel.name || 'مستخدم')}${sel.id === ST.ME.id ? ' <span class="chip">أنتِ</span>' : ''}</h3><span class="pill ${ROLE_PILL[sel.role] || 'neu'}">${esc(roleName(sel.role))}</span> <span class="pill ${st(sel)[0]}">${st(sel)[1]}</span></div></div>
      <div class="ud-rows">${row('البريد', `<span dir="ltr">${esc(sel.email || '—')}</span>`)}${row('الجوال', sel.phone ? `<span dir="ltr">${esc(sel.phone)}</span>` : '—')}${row('الفنادق', (sel.hotels || ([] as any[])).length ? esc(sel.hotels.map(hName).join('، ')) : noHotelWarn(sel) ? '<span class="pill warn">كل الفنادق — اربطيه بفندقه من «تعديل»</span>' : 'كل الفنادق')}${sel.createdAt ? row('تاريخ الإضافة', esc(fDateY(String(sel.createdAt).slice(0, 10)))) : ''}</div>
      <div class="mfoot" style="justify-content:flex-start"><button class="btn sm pri" data-act="mem-edit" data-id="${esc(sel.id)}">${icon('edit')}تعديل</button><button class="btn sm" data-act="mem-pass" data-id="${esc(sel.id)}">${icon('lock')}كلمة المرور</button></div></div></div>`
    : `<div class="empty">${all.length ? 'لا يوجد مستخدمون مطابقون.' : `لا يوجد مستخدمون في ${esc(accHotelName(h0))} بعد. اضغطي «إضافة مستخدم».`}</div>`}</section>`;
}
// roles: a searchable list on one side and the chosen role's permissions on the other, so many roles never widen the page
export function accRoles(){
  const D = roleDefs(), roles = Object.keys(D), sel = D[ACC.rsel] ? ACC.rsel : roles[0], d = D[sel], mine = permsOf(sel), lock = sel === 'admin';
  const h0 = accHotelOf(), users = (r?: any) => RAW.members.filter((m?: any) => m.role === r && !m.removed && inHotel(m, h0));
  return accHotelBar() + `<p class="note" style="margin:0 0 10px">الأرقام والأسماء لـ<b>${esc(accHotelName(h0))}</b>. صلاحيات كل دور موحّدة في كل الفنادق، وكل موظف يرى فندقه فقط.</p><section class="card"><h2>${icon('lock')}الصلاحيات حسب الدور<span class="meta num">${roles.length} دور</span><button class="btn sm pri" data-act="role-new" style="margin-inline-start:auto">${icon('plus')}إضافة دور</button></h2>
    <div class="rl-wrap"><aside class="rl-side">${roles.length > 6 ? `<input id="rlQ" class="rl-q" type="search" placeholder="بحث عن دور" aria-label="بحث عن دور">` : ''}
      <div class="rl-list" role="listbox" aria-label="الأدوار">${roles.map((r?: any) => `<button type="button" class="rl-item${r === sel ? ' on' : ''}" role="option" aria-selected="${r === sel}" data-act="role-pick" data-r="${r}" data-name="${esc(D[r].name)}">
        <i class="rl-dot ${ROLE_PILL[r] || 'neu'}"></i><span class="rl-n">${esc(D[r].name)}${D[r].custom ? '<small>مخصص</small>' : ''}</span><span class="rl-c num" title="المستخدمون">${users(r).length}</span></button>`).join('')}</div></aside>
      <div class="rl-detail"><div class="rl-head"><span class="pill ${ROLE_PILL[sel] || 'neu'}">${esc(d.name)}</span><span class="note num">${users(sel).length} مستخدم · ${lock ? 'كل الصلاحيات' : mine.length + ' من ' + PERMS.length + ' صلاحية'}</span>
          <span style="margin-inline-start:auto;display:flex;gap:6px;flex-wrap:wrap"><button class="btn sm" data-act="${d.custom ? 'role-edit' : 'role-rename'}" data-r="${sel}">${icon('edit')}تعديل الاسم والوصف</button>${['admin', 'quality'].includes(sel) ? '' : `<button class="btn sm danger" data-act="role-del" data-r="${sel}">${icon('trash')}حذف الدور</button>`}</span></div>
        ${d.desc ? `<p class="note" style="margin:8px 0 12px">${esc(d.desc)}</p>` : ''}
        ${users(sel).length ? `<p class="rl-users">${users(sel).slice(0, 8).map((m?: any) => `<span class="chip">${esc(m.name || m.email || '')}</span>`).join('')}${users(sel).length > 8 ? `<span class="note">و${users(sel).length - 8} غيرهم</span>` : ''}</p>` : ''}
        <div class="rl-perms">${PERMS.map(([k, t]: any) => { const lv = lock || mine.includes(k) ? 'use' : viewOf(sel).includes(k) ? 'view' : '';
          return `<div class="rl-p rl-lv${lock ? ' lock' : ''}${lv ? ' on' : ''}"><span>${esc(t)}</span><span class="rl-seg" role="group" aria-label="${esc(t)}">${[['', 'لا'], ['view', 'عرض'], ['use', 'استخدام']].map(([v, l]: any) => `<button type="button" class="${lv === v ? 'on' : ''}" ${lock ? 'disabled' : ''} data-act="perm-lvl" data-r="${sel}" data-p="${k}" data-v="${v}" aria-pressed="${lv === v}">${l}</button>`).join('')}</span></div>`; }).join('')}</div>
        ${lock ? '<p class="note" style="margin:10px 0 0">صلاحيات مسؤول النظام ثابتة ولا تُعدّل.</p>' : ''}
        ${!lock && rolePages(sel).length ? `<h3 style="margin:16px 0 4px;font-size:15px">الصفحات الظاهرة لهذا الدور</h3><p class="note" style="margin:0 0 8px">اضغطي الصفحة لإخفائها من قائمة موظفي هذا الدور أو إظهارها. الصلاحيات نفسها لا تتغير.</p>
          <div style="display:flex;flex-wrap:wrap;gap:6px">${rolePages(sel).map((k?: any) => { const off = roleHides(sel).includes(k); return `<button type="button" class="btn sm ${off ? '' : 'pri'}" data-act="page-hide" data-r="${sel}" data-k="${k}" aria-pressed="${!off}" title="${off ? 'مخفية — اضغطي لإظهارها' : 'ظاهرة — اضغطي لإخفائها'}">${off ? '✕ ' : '✓ '}${esc(VIEWS[k].title)}</button>`; }).join('')}</div>` : ''}</div></div>
    <div class="mfoot"><button class="btn sm" data-act="perm-reset">استعادة الصلاحيات الافتراضية</button>${(rolesDoc().hidden || ([] as any[])).length ? `<button class="btn sm" data-act="role-unhide">استعادة الأدوار المحذوفة (<span class="num">${rolesDoc().hidden.length}</span>)</button>` : ''}</div>
    <p class="note">لكل صلاحية ثلاث درجات: <b>لا</b> (لا تظهر صفحاتها)، <b>عرض</b> (يرى الصفحات والتقارير بدون إضافة أو تعديل أو إغلاق)، <b>استخدام</b> (يرى ويعمل). يتغير ذلك لموظفي هذا الدور مباشرة.</p>
    <p class="note">الصلاحيات مطبّقة على الخادم وليس على الشاشة فقط: مدير الفندق لا يستطيع قراءة بيانات فندق آخر أو تعديلها حتى لو حاول من خارج التطبيق.</p></section>`;
}
// renaming a built-in role: only its name and description change (its key, permissions and pages stay)
export function roleRenameForm(r?: any){
  const D = roleDefs(), d = D[r], base = ROLE_DEF[r]; if (!d || !base) return;
  window.__hqiModal.open('roleRename', { r }); // [react-modal] src/modals/AccountModals.tsx
  const put = async (v?: any) => { const st: Record<string, any> = { ...rolesDoc() }; delete st.id; st.names = { ...(st.names || ({} as any)) }; if (v) st.names[r] = v; else delete st.names[r]; await save('settings', 'roles', st); closeModal(); toast('حُفظ المسمى'); };
  $('#rnR').addEventListener('click', () => put(null));
  $('#rnF').addEventListener('submit', async (e?: any) => { e.preventDefault(); const name = $('#rnN').value.trim(); if (!name) return;
    if (Object.entries(D).some(([k, v]: any) => k !== r && v.name === name)){ toast('يوجد دور بنفس الاسم'); return; }
    await put({ name, desc:$('#rnD').value.trim() }); });
}
export function roleForm(r?: any){
  const D = roleDefs(), d = r ? D[r] : null, cur0 = r ? permsOf(r) : ['complaints','reviews'];
  window.__hqiModal.open('role', { r }); // [react-modal] src/modals/AccountModals.tsx
  $('#rlF').addEventListener('submit', async (e?: any) => { e.preventDefault();
    const name = $('#rlN').value.trim(); if (!name) return;
    if (Object.entries(D).some(([k,v]: any) => k !== r && v.name === name)){ toast('يوجد دور بنفس الاسم'); return; }
    const perms = [...document.querySelectorAll('#rlF .pchk input:checked')].map((x?: any) => x.value);
    const id = r || ('r_' + Date.now().toString(36));
    const st: Record<string, any> = { ...rolesDoc() }; delete st.id;
    st.custom = { ...(st.custom || ({} as any)), [id]: { name, desc:$('#rlD').value.trim(), ...((perms.includes('reply') || perms.includes('soprep')) && $('#rlDp').value ? { dept:$('#rlDp').value } : {}) } }; st[id] = ALL_P.filter((x?: any) => perms.includes(x)); st.sopv = true;
    ACC.rsel = id; await save('settings', 'roles', st); closeModal(); toast(r ? 'حُفظ الدور' : 'أُضيف الدور'); });
}
export async function backupData(btn?: any){
  btn.disabled = true;
  try {
    const out: Record<string, any> = { exportedAt:new Date().toISOString(), site:location.origin };
    for (const c of ['hotels','checklists','complaints','reviews','reviewLog','capa','audits','auditItems','rca','trainings','tasks','priorities','dayclose','incidents','lostfound','suppliers','extcomplaints','courtesy','trplan','trreports','devreq']){
      const snap = await ST.DB.collection(c).get(); out[c] = {};
      snap.docs.forEach((d?: any) => { out[c][d.id] = d.data(); });
    }
    out.settings = {};
    for (const id of ['roles', 'branding']){ const d = await ST.DB.collection('settings').doc(id).get(); if (d.exists) out.settings[id] = d.data(); }
    await saveFile(`hqi-backup-${today()}.json`, new Blob([JSON.stringify(out)], { type:'application/json' }));
  } catch { toast('تعذّر تجهيز النسخة الاحتياطية'); }
  finally { btn.disabled = false; }
}
export async function purgeData(){
  if (ST.ROLE !== 'admin') return;
  if (($('#pgC')?.value || '').trim() !== 'مسح'){ toast('اكتبي كلمة «مسح» للتأكيد'); $('#pgC')?.focus(); return; }
  const on = (k?: any) => document.querySelector(`[data-pg="${k}"]`)?.checked;
  const cols: any[] = [...(on('records') ? ['complaints','reviews','capa','audits','auditItems','photos','rca','trainings'] : []),
    ...(on('day') ? ['tasks','priorities','dayclose'] : []), ...(on('hotels') ? ['hotels'] : []), ...(on('checklists') ? ['checklists'] : [])];
  if (!cols.length){ toast('اختاري شيئاً لمسحه'); return; }
  const st = $('#pgS'); let n = 0;
  try {
    if (G.RUN.unsub) G.RUN.unsub(); G.RUN = freshRun(); try { localStorage.removeItem('qa-open-audit'); } catch {}
    for (const c of cols){
      const snap = await ST.DB.collection(c).get();
      for (let i = 0; i < snap.docs.length; i += 400){
        const b = ST.DB.batch(); snap.docs.slice(i, i + 400).forEach((d?: any) => b.delete(d.ref)); await b.commit();
        n += Math.min(400, snap.docs.length - i); st.textContent = `جارٍ المسح… ${n} سجل`;
      }
    }
    $('#pgC').value = ''; st.textContent = `تم مسح ${n} سجل. يمكنك البدء من جديد.`; toast('تم المسح');
  } catch (e){ st.textContent = `توقف المسح بعد ${n} سجل. أعيدي المحاولة لإكمال الباقي.`; toast('تعذّر إكمال المسح'); }
}
export async function importData(){
  const f = $('#impF')?.files?.[0]; if (!f){ toast('اختاري ملف البيانات أولاً'); return; }
  const st = $('#impS');
  let j; try { const txt = /\.gz$/i.test(f.name) ? await new Response(f.stream().pipeThrough(new DecompressionStream('gzip'))).text() : await f.text(); j = JSON.parse(txt); } catch { toast('الملف غير صالح'); return; }
  const OK: any[] = ['hotels','checklists','complaints','reviews','reviewLog','capa','audits','auditItems','rca','trainings','tasks','priorities','dayclose','settings','incidents','lostfound','suppliers','extcomplaints','courtesy','walks','workorders','inhouse','surveys','schedules','docs','compliance'];
  const ops: any[] = [];
  if (j.kind === 'photos' && j.photos) Object.entries(j.photos).forEach(([id, d]: any) => ops.push(['photos', id, d]));
  OK.forEach((c?: any) => Object.entries(j[c] || ({} as any)).forEach(([id, d]: any) => { if (c === 'settings' && id !== 'roles' && id !== 'branding') return; ops.push([c, id, d]); }));
  if (!ops.length){ toast('لا توجد بيانات في الملف'); return; }
  let n = 0;
  try {
    // batches of up to 300 records and about 6 MB (photos are large)
    for (let i = 0; i < ops.length;){
      const b = ST.DB.batch(); let k = 0, sz = 0;
      while (i + k < ops.length && k < 300){ const [c, id, d] = ops[i + k], w = String(d?.data || '').length; if (k && sz + w > 6e6) break; b.set(ST.DB.collection(c).doc(id), d); sz += w; k++; }
      await b.commit(); i += k; n = i;
      st.textContent = `جارٍ الاستيراد… ${n} من ${ops.length}`;
    }
    st.textContent = `اكتمل استيراد ${ops.length} سجل.`; toast('اكتمل الاستيراد');
  } catch (e){ st.textContent = `توقف الاستيراد بعد ${n} سجل. أعيدي المحاولة، والسجلات المستوردة لن تتكرر.`; toast('تعذّر إكمال الاستيراد'); }
}
export function accHotels(){
  const all = [...S.hotels].sort((a?: any,b?: any) => (a.order||0)-(b.order||0));
  return `<section class="card"><h2>${icon('rounds')}الفنادق<span class="meta"><button class="btn sm pri" data-act="hotel-new">${icon('plus')}إضافة فندق</button></span></h2>
    <div class="gvh">${all.map((h?: any) => { const d = roundDayOf(h), n = RAW.complaints.filter((c?: any) => c.hotel === h.id).length + RAW.audits.filter((a?: any) => a.hotel === h.id).length;
      return `<div class="gvh-c${h.archived ? ' off' : ''}"><div class="gvh-t"><b>${esc(h.name)}</b>${h.archived ? '<span class="pill neu">متوقف</span>' : '<span class="pill ok">نشط</span>'}</div>
        <div class="ud-rows">${kvRow('يوم الجولة الأسبوعية', d == null ? 'بدون جولة ثابتة' : WEEKDAYS[d])}${kvRow('ملاحظة الجولة', esc(roundNoteOf(h)) || '—')}${kvRow('رقم واتساب الفندق (الرسائل)', h.waFrom ? `<span dir="ltr" class="num">${esc(h.waFrom)}</span>` : 'الرقم العام')}${kvRow('رقم مكالمات المجاملة', h.callFrom ? `<span dir="ltr" class="num">${esc(h.callFrom)}</span>` : '—')}${kvRow('السجلات', `<span class="num">${n}</span>`)}</div>
        <div class="mfoot ld-acts"><button class="btn sm" data-act="hotel-edit" data-id="${h.id}">${icon('edit')}تعديل</button><button class="btn sm" data-act="hotel-toggle" data-id="${h.id}">${h.archived ? 'تفعيل' : 'إيقاف'}</button></div></div>`; }).join('')}</div>
    <p class="note" style="margin:12px 0 0">الفندق الموقوف يختفي من القوائم والمؤشرات والتقارير، وتبقى سجلاته محفوظة. الفندق الجديد يظهر تلقائياً في المؤشرات والتقارير، وتظهر جولته في «يومي» في اليوم المحدد.</p></section>`;
}
export function hotelForm(h?: any){
  const isNew = !h;
  h = h || { name:'', roundDay:null, roundNote:'' };
  const d = isNew ? null : roundDayOf(h);
  window.__hqiModal.open('hotel', { h, isNew }); // [react-modal] src/modals/AccountModals.tsx
  $('#frm').addEventListener('submit', async (e?: any) => { e.preventDefault();
    const name = $('#h_n').value.trim(); if (!name) return;
    if (RAW.hotels.some((x?: any) => x.name === name && x.id !== h.id)){ toast('يوجد فندق بالاسم نفسه'); return; }
    const dv = $('#h_d').value, waRaw = $('#h_wa').value.trim(), wa = waRaw ? msgNum(waRaw) : '';
    if (waRaw && !wa){ toast('رقم الواتساب غير صحيح'); return; }
    const ems = $('#h_em').value.split(/[,;،\s]+/).map((x?: any) => x.trim().toLowerCase()).filter(Boolean);
    if (ems.some((x?: any) => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x))){ toast('تحقّقي من إيميل الفندق'); return; }
    const cc = $('#h_cc').value.replace(/[^\d+]/g, '').slice(0, 16);
    const body: Record<string, any> = { ...h, waFrom: wa ? '+' + wa : '', callFrom: cc, email:ems.slice(0, 5).join(', '), aliases:$('#h_al').value.trim().slice(0, 300), name, roundDay: dv === '' ? null : Number(dv), roundNote: $('#h_t').value.trim(), order: h.order ?? (Math.max(0, ...RAW.hotels.map((x?: any) => x.order||0)) + 1) };
    closeModal(); await save('hotels', h.id || newId('h'), body); toast(isNew ? 'أُضيف الفندق' : 'حُفظ الفندق'); });
}
export function closeModal(){ if (window.__hqiModal?.close()) return; $('#modalRoot').innerHTML = ''; } // a React dialog closes itself
export function toast(t?: any){ document.querySelectorAll('.toast').forEach((x?: any) => x.remove()); const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2600); }
export const opt = (list?: any, v?: any) => list.map((x?: any) => Array.isArray(x) ? `<option value="${esc(x[0])}" ${x[0]===v?'selected':''}>${esc(x[1])}</option>` : `<option ${x===v?'selected':''}>${esc(x)}</option>`).join('');
export const hOpts = (v?: any) => opt(hotels().map((h?: any) => [h.id, h.name]), v);
export const nowLocal = () => `${today()}T${pad(G.NOW.getHours())}:${pad(G.NOW.getMinutes())}`;
export const REQ_TYPES: any[] = [['نظافة','الإشراف الداخلي',60],['صيانة','الهندسة والصيانة',60],['تكييف','الهندسة والصيانة',45],['إفطار','الأغذية والمشروبات',45],['طعام وشراب','الأغذية والمشروبات',45],['تسجيل دخول','المكتب الأمامي',30],['ضوضاء','الأمن والسلامة',30],['إنترنت','الهندسة والصيانة',60],['أمتعة','المكتب الأمامي',30],['فاتورة','المكتب الأمامي',60],['أخرى','المكتب الأمامي',60]];
export const DEF_REQ_TYPES = REQ_TYPES.map((x?: any) => x.slice());
// Departments, request types (with responsible department and SLA) and KPI targets are editable in «القوائم والأهداف» (settings/lists).
// The arrays are updated in place so every screen keeps working with the same references.
/* the housekeeping department is called «الإشراف الداخلي» (was «التدبير الفندقي»): records saved with the old name read as the new one,
   and the quality manager's session updates them in the database once (lists, department emails, records; accounts when allowed) */
export const DEPT_REN: Record<string, any> = { 'التدبير الفندقي':'الإشراف الداخلي', 'التدبير المنزلي':'الإشراف الداخلي' }, DEPT_FIX = new Map();
export const renD = (v?: any) => typeof v === 'string' && DEPT_REN[v.trim()] ? DEPT_REN[v.trim()] : v;
export const renKeys = (o?: any) => o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.entries(o).map(([k, v]: any) => [renD(k), v])) : o;
export function fixDept(o?: any, c?: any){
  const ch: Record<string, any> = {};
  for (const k of ['dept', 'owner', 'reqDept', 'deptMailDept']) if (renD(o[k]) !== o[k]){ o[k] = renD(o[k]); ch[k] = o[k]; }
  if (c === 'settings' && o.id === 'lists'){
    if (Array.isArray(o.depts) && o.depts.some((d?: any) => renD(d) !== d)){ o.depts = [...new Set(o.depts.map(renD))]; ch.depts = o.depts; }
    if (Array.isArray(o.types) && o.types.some((t?: any) => renD(t.d) !== t.d)){ o.types = o.types.map((t?: any) => ({ ...t, d:renD(t.d) })); ch.types = o.types; }
    if (o.deptEmails && Object.keys(o.deptEmails).some((k?: any) => renD(k) !== k)){ o.deptEmails = renKeys(o.deptEmails); ch.deptEmails = o.deptEmails; } }
  if (c === 'settings' && o.id === 'training' && o.mgr && Object.keys(o.mgr).some((k?: any) => renD(k) !== k)){ o.mgr = renKeys(o.mgr); ch.mgr = o.mgr; }
  if (Object.keys(ch).length) DEPT_FIX.set(`${c}/${o.id}`, [c, o.id, ch]); else DEPT_FIX.delete(`${c}/${o.id}`);
  return o;
}
export function migrateDeptName(){
  if (ST.DEMO || !DEPT_FIX.size || !(can('checklists') || can('users'))) return;
  clearTimeout(G.deptMigT); G.deptMigT = setTimeout(async () => { for (const [key, [c, id, ch]] of [...DEPT_FIX]){
    if (c === 'members' && !can('users')) continue;
    try { await ST.DB.collection(c).doc(id).set(ch, { merge:true }); DEPT_FIX.delete(key); } catch {} } }, 8000);
}
export function applyLists(){
  const l = (RAW.settings || ([] as any[])).find((x?: any) => x.id === 'lists') || ({} as any);
  const depts = Array.isArray(l.depts) && l.depts.length ? l.depts : DEF_DEPTS;
  DEPTS.splice(0, DEPTS.length, ...depts);
  const types = Array.isArray(l.types) && l.types.length ? l.types.map((t?: any) => [t.n, t.d, Number(t.s) || 60]) : DEF_REQ_TYPES;
  REQ_TYPES.splice(0, REQ_TYPES.length, ...types.map((x?: any) => x.slice()));
  const cats = types.map((x?: any) => x[0]); if (!cats.includes('أخرى')) cats.push('أخرى');
  CATS.splice(0, CATS.length, ...cats);
  const tg = l.targets || ({} as any);
  (typeof KPIS !== 'undefined' ? KPIS : []).forEach((k?: any) => { if (k.kind === 'rate'){ k.target0 = k.target0 ?? k.target; const v = Number(tg[k.id]); k.target = v > 0 && v <= 100 ? v : k.target0; k.tgtTxt = k.target + '% فأعلى'; } });
}
export const SHIFTS: any[] = ['صباحي','مسائي','ليلي'];
// any department dropdown in a form offers «＋ قسم جديد…»: the new department is added to the list for everyone and chosen at once
export const DEPT_SELS: any[] = ['mD', 'rlDp', 'wf_dp', 't_dp', 'd_d', 'm_dept'];
export const canAddDept = () => can('checklists') || can('users');
export const GUEST_SAT: any[] = ['غير مسجل','راضٍ','محايد','غير راضٍ'];
export const RC_COMP: any[] = ['ترقية الغرفة','وجبة أو مشروب مجاني','خصم على الفاتورة','هدية / ضيافة','نقاط ولاء','خروج متأخر مجاني','أخرى'];
export const shiftOf = (t?: any) => { const h = Number(String(t || '').slice(0, 2)); return h >= 7 && h < 15 ? 'صباحي' : h >= 15 && h < 23 ? 'مسائي' : 'ليلي'; };
// complaints log: days start folded; a day opens when clicked. Deleting is for whoever manages records (quality manager / admin)
export const C_OPEN = new Set(), C_TAL = new Set();// the department a complaint counts under: one of the departments in «القوائم والأهداف»; other spellings (old lists, imported sheets) are mapped to it, then the request type's department
export const C_DEPT_MAP: any[] = [[/أغذية|اغذية|مطعم|مشروبات|food|f\s*&\s*b|restaurant|خدمة\s*الغرف|room\s*service/i, /أغذية/], [/مطبخ|kitchen/i, /مطبخ/], [/صيان|هندس|maint|engineer|كهرب|سباك|تكييف/i, /صيان|هندس/],
  [/تدبير|إشراف|اشراف|نظاف|housekeep|\bhk\b/i, /تدبير/], [/أمامي|امامي|استقبال|front|reception|الحجوزات/i, /أمامي|استقبال/], [/أمن|امن|سلامة|security|safety/i, /أمن/], [/تقنية|معلومات|\bit\b/i, /تقنية/]];
export function cDept(c?: any){
  const d = String(c?.dept || '').trim(); if (DEPTS.includes(d)) return d;
  if (d){ const hit = C_DEPT_MAP.find(([re]: any) => re.test(d)), to = hit && DEPTS.find((x?: any) => hit[1].test(x)); if (to) return to; }
  const rt = REQ_TYPES.find((r?: any) => r[0] === c?.category); if (rt && DEPTS.includes(rt[1])) return rt[1];
  return d || 'غير محدد';
}
// «الحصر» and repeated rooms on the complaints page: same filters as the log (hotel, source, dates), all statuses
export function cTallyBase(){ const f = F.c; return S.complaints.filter((c?: any) => (!f.hotel || c.hotel === f.hotel) && (!f.src || (f.src === 'qr') === (c.source === 'qr')) && (!f.from || c.datetime.slice(0,10) >= f.from) && (!f.to || c.datetime.slice(0,10) <= f.to)); }
export function cTallyHtml(){
  const C = cTallyBase(); if (!C.length) return '';
  const f = F.c, sh = (l?: any, k?: any) => l.filter((c?: any) => (c.shift || shiftOf(c.datetime.slice(11, 16))) === k).length, bad = (l?: any) => l.filter((c?: any) => ['غير راضٍ', 'محايد'].includes(c.guestSat)).length, op = (l?: any) => l.filter((c?: any) => c.status !== 'مغلقة').length;
  const row = (lbl?: any, l?: any, cls: any = '') => `<tr class="${cls}"><td class="lbl">${esc(lbl)}</td><td>${l.length}</td><td>${sh(l, 'صباحي')}</td><td>${sh(l, 'مسائي')}</td><td>${sh(l, 'ليلي')}</td><td>${op(l)}</td><td>${bad(l)}</td></tr>`;
  const per = f.from || f.to ? `${f.from ? fDateY(f.from) : 'البداية'} – ${f.to ? fDateY(f.to) : 'اليوم'}` : 'كل الفترات';
  const depts = countBy(C, (c?: any) => cDept(c));
  const tiles = depts.map(([dp, n]: any) => { const l = C.filter((c?: any) => cDept(c) === dp), o = op(l), b = bad(l), on = C_TAL.has(dp);
    return `<button type="button" class="ct-tile${on ? ' on' : ''}" data-act="c-tal" data-d="${esc(dp)}" aria-expanded="${on}"><b>${esc(dp)}</b><span class="ct-n num">${n}</span><small>${o ? `<span class="warn-t"><span class="num">${o}</span> مفتوحة</span>` : '<span class="ok-t">كلها مغلقة</span>'}${b ? ` · <span class="bad-t"><span class="num">${b}</span> غير راضٍ/محايد</span>` : ''}</small></button>`; }).join('');
  const openD = depts.map((x?: any) => x[0]).filter((dp?: any) => C_TAL.has(dp));
  const tbl = openD.length ? openD.map((dp?: any) => { const l = C.filter((c?: any) => cDept(c) === dp);
    return `<table class="cw-t ct-t"><thead><tr><th class="dh">${esc(dp)}</th><th>العدد</th><th>الشفت الصباحي</th><th>الشفت المسائي</th><th>الشفت الليلي</th><th>مفتوحة</th><th>غير راضٍ / محايد</th></tr></thead><tbody>${countBy(l, (c?: any) => c.category || 'أخرى').map(([cat]: any) => row(cat, l.filter((c?: any) => (c.category || 'أخرى') === cat))).join('')}${row('الإجمالي', l, 'tot')}</tbody></table>`; }).join('')
    + `<table class="cw-t ct-t"><tbody>${row('إجمالي البلاغات', C, 'grand')}</tbody></table>` : '';
  // rooms with two complaints or more in the period, with the walk findings on the same room
  // a room counts as repeated only when the SAME problem came back to it (same rule as the root-cause analysis)
  const rmOf = (c?: any) => cwRoomN(c).room || String(c.room).trim();
  const rooms = countBy(C.filter((c?: any) => c.room), (c?: any) => (hotels().length > 1 && !f.hotel ? c.hotel : '') + '|' + rmOf(c) + '|' + rcaProb(c)).filter((x?: any) => x[1] >= 2).slice(0, 24);
  const rt = rooms.map(([k, n]: any) => { const [hid, rm, prob] = k.split('|'), l = C.filter((c?: any) => rmOf(c) === rm && rcaProb(c) === prob && (!hid || c.hotel === hid));
    const wf = S.capa.filter((a?: any) => a.walkId && String(a.room || '').trim() === rm && (!hid || a.hotel === hid)).length, on = f.room === rm && (f.roomH || '') === (hid || '');
    return `<button type="button" class="ct-room${on ? ' on' : ''}" data-act="c-room" data-r="${esc(rm)}" data-h="${esc(hid || '')}" title="عرض شكاوى الغرفة ${esc(rm)}"><span class="ct-rn num">${esc(rm)}</span><span><b>${esc(prob)}</b> · <b class="num">${n}</b> مرات${op(l) ? ` · <span class="warn-t">${op(l)} مفتوحة</span>` : ''}${wf ? ` · <span class="note">${wf} ملاحظة جولات</span>` : ''}<small>${hid && hotels().length > 1 ? esc(hName(hid)) : ''}</small></span></button>`; }).join('');
  return `<section class="card ct-card"><h2>${icon('chart')}حصر بلاغات النزلاء حسب القسم<span class="meta">${esc(per)} · <span class="num">${C.length}</span> بلاغ</span></h2>
    <div class="ct-tiles">${tiles}</div>${tbl ? `<div class="ct-open">${tbl}</div>` : '<p class="note" style="margin:8px 0 0">اضغطي على أي قسم ليفتح حصره حسب نوع الطلب والشفت.</p>'}</section>
    `;
}
export const canDelC = () => ['admin','quality'].includes(ST.ROLE) || roleDefs()[ST.ROLE]?.custom && can('users');
// room numbers compared without spaces and with Arabic-Indic digits read as Latin (٦٤٠ = 640)
export const roomN = (v?: any) => String(v ?? '').replace(/[٠-٩]/g, ((d?: any) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d) as any)).replace(/[۰-۹]/g, ((d?: any) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d) as any)).replace(/\s+/g, '').toLowerCase();
export function cFiltered(){ const f = F.c; return S.complaints.filter((c?: any) => (!f.room || (roomN(c.room) === roomN(f.room) && (!f.roomH || c.hotel === f.roomH))) && (!f.hotel || c.hotel === f.hotel) && (!f.st || (f.st === 'active' ? cState(c).k !== 'closed' : cState(c).k === f.st)) && (!f.from || c.datetime.slice(0,10) >= f.from) && (!f.to || c.datetime.slice(0,10) <= f.to)); }
export async function cDeleteMany(list?: any, label?: any, col: any = 'complaints'){
  if (!list.length) return;
  const typed = prompt(`سيُحذف ${list.length} ${list.length === 1 ? 'سجل' : 'سجلات'} (${label}) نهائياً ولا يمكن استرجاعها إلا من نسخة احتياطية.\nللتأكيد اكتب: حذف`);
  if ((typed || '').trim() !== 'حذف'){ if (typed != null) toast('لم يُحذف شيء'); return; }
  try { for (let i = 0; i < list.length; i += 400){ const b = ST.DB.batch(); list.slice(i, i + 400).forEach((c?: any) => b.delete(ST.DB.collection(col).doc(c.id))); await b.commit(); }
    logAct('delete', col, 'delete', { n:list.length, what:label }); toast(`حُذف ${list.length} ${list.length === 1 ? 'سجل' : 'سجلات'}`); }
  catch (e){ toast('تعذّر الحذف' + (e?.code ? ' (' + e.code + ')' : '')); }
}
