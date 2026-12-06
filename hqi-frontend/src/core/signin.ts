/* eslint-disable @typescript-eslint/no-explicit-any */
/*
 * The sign-in forms: password, a code by phone or email, password recovery, the first system admin.
 *
 * Moved from the legacy app.legacy.js (tools/carve.cjs) and still loosely typed (tsconfig.core.json): parameters
 * are `any`, and `as any` marks the places that need a real type.
 */

import { PW_RULES, normPw, pwLive, pwMissing, pwMsg, signInPw } from './accounts';
import { normPhone, toast, worker } from './messaging';
import { state as ST } from '../data/session';
import { trText } from './base';
import { $, esc } from './format';
import { G } from './state';

/* ---------- sign in / first admin ---------- */
export const AUTH_MSG: Record<string, any> = {
  'auth/invalid-credential':'البريد أو كلمة المرور غير صحيحة. تأكد من الحروف الكبيرة والصغيرة، واضغط 👁 لرؤية ما كتبت. إن نسيتها اضغط «نسيت كلمة المرور؟».', 'auth/wrong-password':'البريد أو كلمة المرور غير صحيحة. تأكد من الحروف الكبيرة والصغيرة، واضغط 👁 لرؤية ما كتبت. إن نسيتها اضغط «نسيت كلمة المرور؟».', 'auth/user-not-found':'البريد أو كلمة المرور غير صحيحة. تأكد من الحروف الكبيرة والصغيرة، واضغط 👁 لرؤية ما كتبت. إن نسيتها اضغط «نسيت كلمة المرور؟».', 'auth/invalid-login-credentials':'البريد أو كلمة المرور غير صحيحة. تأكد من الحروف الكبيرة والصغيرة، واضغط 👁 لرؤية ما كتبت. إن نسيتها اضغط «نسيت كلمة المرور؟».',
  'auth/invalid-email':'صيغة البريد الإلكتروني غير صحيحة.', 'auth/too-many-requests':'محاولات كثيرة. انتظري قليلاً ثم حاولي مرة أخرى.',
  'auth/email-already-in-use':'هذا البريد مسجّل مسبقاً.', 'auth/weak-password':'كلمة المرور ضعيفة. لازم 8 أحرف على الأقل، فيها حرف إنجليزي كبير وحرف صغير ورقم. مثال: Grand2026', 'auth/password-does-not-meet-requirements':'كلمة المرور لا تطابق الشروط: 8 أحرف على الأقل، فيها حرف إنجليزي كبير وحرف صغير ورقم. مثال: Grand2026',
  'auth/network-request-failed':'لا يوجد اتصال بالإنترنت.', 'auth/requires-recent-login':'لأمان حسابك، سجّلي الخروج ثم الدخول مرة أخرى وأعيدي المحاولة.',
  'auth/user-disabled':'هذا الحساب موقوف.'
};
export const authMsg = (e?: any) => AUTH_MSG[e?.code] || (/referer|referrer|api-key|API_KEY|unauthorized-domain/i.test(String(e?.code || '') + String(e?.message || '')) ? 'هذا الرابط غير مسموح له بالدخول بعد في إعدادات Firebase. انتظري 5 دقائق ثم أعيدي المحاولة.' : 'حدث خطأ غير متوقع، حاولي مرة أخرى.') + (e?.code && !AUTH_MSG[e.code] ? ` (${String(e.code).replace('auth/', '').slice(0, 60)})` : '');
/* forgotten password, done by the employee alone: a code on the registered email (or phone) → new password → signed in.
   Without the messaging service it falls back to Firebase's reset link; asking the system admin is the last resort. */
export const FG: Record<string, any> = { via:'email', sent:false };
export function forgotReset(){ FG.sent = false; FG.via = G.OTPCFG.mail || !G.OTPCFG.on ? 'email' : 'phone'; forgotPaint(); }
export function forgotPaint(){
  const ph = FG.via === 'phone', inp = $('#fgE'); if (!inp) return;
  inp.type = ph ? 'tel' : 'email'; inp.placeholder = trText(ph ? 'رقم الجوال 05xxxxxxxx' : 'البريد الإلكتروني'); inp.setAttribute('aria-label', inp.placeholder); inp.autocomplete = ph ? 'tel' : 'email';
  if (!ph && !inp.value) inp.value = ($('#lgE')?.value || '').trim();
  if (ph && /@/.test(inp.value)) inp.value = '';
  const codes = ph ? G.OTPCFG.on : G.OTPCFG.mail;
  $('#fgHint').textContent = trText(!codes ? 'اكتب بريدك المسجّل، وسيصلك رابط تختار منه كلمة مرور جديدة بنفسك.' : ph ? 'اكتب رقم جوالك المسجّل، وسيصلك رمز على واتساب أو برسالة نصية. بعدها تختار كلمة مرور جديدة وتدخل مباشرة.' : 'اكتب بريدك المسجّل، وسيصلك رمز من 6 أرقام. بعدها تختار كلمة مرور جديدة وتدخل مباشرة.');
  $('#fgStep2').hidden = !FG.sent; inp.readOnly = FG.sent;
  $('#fgBtn span').textContent = trText(FG.sent ? 'حفظ كلمة المرور والدخول' : codes ? 'إرسال الرمز' : 'إرسال الرابط');
  const v = $('#fgVia'); v.hidden = FG.sent || !(G.OTPCFG.on && G.OTPCFG.mail); v.textContent = trText(ph ? 'استلام الرمز على الإيميل بدل الجوال' : 'استلام الرمز على الجوال بدل الإيميل');
}
export async function forgotGo(){
  const err = $('#authErr'), ok = $('#authOk'), btn = $('#fgBtn'); err.textContent = ''; ok.textContent = '';
  const ph = FG.via === 'phone', raw = $('#fgE').value.trim(), email = raw.toLowerCase(), phone = ph ? normPhone(raw) : '', codes = ph ? G.OTPCFG.on : G.OTPCFG.mail;
  if (!ph && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){ err.textContent = 'اكتب بريدك الإلكتروني بشكل صحيح'; return; }
  if (ph && !phone){ err.textContent = 'اكتب رقم الجوال بهذا الشكل: 05xxxxxxxx'; return; }
  btn.disabled = true;
  try {
    if (!codes){ await ST.AUTH.sendPasswordResetEmail(email).catch((er?: any) => { if (er?.code === 'auth/invalid-email') throw er; });
      ok.innerHTML = 'إذا كان البريد مسجّلاً وصلك رابط خلال دقائق: افتحه واختر كلمة مرور جديدة (8 أحرف فيها حرف كبير وحرف صغير ورقم).<br><b>افحص أيضاً مجلد الرسائل غير المرغوب فيها (Junk / Spam).</b>'; return; }
    if (!FG.sent){ await worker(ph ? '/otp/send' : '/otp/email/send', ph ? { phone } : { email }); FG.sent = true; forgotPaint(); $('#fgC').focus();
      ok.textContent = ph ? 'إذا كان الرقم مسجّلاً سيصلك رمز خلال دقيقة على واتساب أو SMS.' : 'إذا كان البريد مسجّلاً سيصلك رمز خلال دقيقة. افحص أيضاً مجلد الرسائل غير المرغوب فيها (Junk).'; return; }
    const code = normPw($('#fgC').value), pw = normPw($('#fgP').value);
    if (!code){ err.textContent = 'اكتب الرمز الذي وصلك'; $('#fgC').focus(); return; }
    const miss = pwMissing(pw); if (miss.length){ err.textContent = pwMsg(miss); $('#fgP').focus(); return; }
    if (pw !== normPw($('#fgP2').value)){ err.textContent = 'كلمتا المرور غير متطابقتين.'; $('#fgP2').focus(); return; }
    const r = await worker(ph ? '/otp/verify' : '/otp/email/verify', ph ? { phone, code } : { email, code });
    G.OTP_LOGIN = true; await ST.AUTH.signInWithCustomToken(r.token);
    await ST.AUTH.currentUser.updatePassword(pw);
    try { await ST.DB.collection('members').doc(ST.AUTH.currentUser.uid).update({ mustChange:false }); } catch {}
    try { await ST.DB.collection('resetRequests').doc(String(ST.AUTH.currentUser.email || email).toLowerCase().replace(/[^a-z0-9]/g, '_')).delete(); } catch {}
    $('#forgotF').reset(); FG.sent = false; setTimeout(() => toast('تم تغيير كلمة المرور. استخدمي الجديدة في المرة القادمة'), 1500);
  } catch (er){ err.textContent = er?.message && /[؀-ۿ]/.test(er.message) ? er.message : er?.code === 'unavailable' ? 'تعذّر الاتصال بخدمة الرسائل، حاول مرة أخرى.' : String(er?.code || '').startsWith('auth/') ? authMsg(er) : 'تعذّر التحقق من الرمز، تأكد منه وحاول مرة أخرى.'; }
  finally { btn.disabled = false; }
}
export async function forgotAskAdmin(){
  const err = $('#authErr'), ok = $('#authOk'), em = ($('#fgE').value || $('#lgE')?.value || '').trim().toLowerCase(); err.textContent = ''; ok.textContent = '';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){ err.textContent = 'اكتب بريدك الإلكتروني أولاً ثم اضغط «اطلب المساعدة»'; FG.via = 'email'; FG.sent = false; forgotPaint(); $('#fgE').focus(); return; }
  try { await ST.DB.collection('resetRequests').doc(em.replace(/[^a-z0-9]/g, '_')).set({ email:em, at:new Date().toISOString() }); ok.textContent = 'وصل طلبك لمسؤول النظام، وسيعيّن لك كلمة مرور مؤقتة.'; }
  catch { err.textContent = 'تعذّر إرسال الطلب، حاول مرة أخرى.'; }
}
export function authMode(m?: any){
  const om = m === 'otp' || m === 'otpmail';
  window.__hqiShell.authMode(m); // [react-shell] src/shell/Shell.tsx: which form shows, and the words of the code form
  if (om){ G.OTP_VIA = m === 'otpmail' ? 'email' : 'phone';
    $('#otpCW').hidden = true; $('#otpC').value = ''; $('#otpBtn span').textContent = 'إرسال الرمز'; $('#otpP').value = ''; }
  if (m === 'forgot') forgotReset();
  $('#authErr').textContent = ''; $('#authOk').textContent = '';
  setTimeout(() => $('#auth form:not([hidden]) input')?.focus(), 0);
}
export function bindOtp(){
  const f = $('#otpF'); if (!f) return;
  f.addEventListener('submit', async (e?: any) => { e.preventDefault(); const btn = $('#otpBtn'); $('#authErr').textContent = ''; $('#authOk').textContent = '';
    const em = G.OTP_VIA === 'email', email = $('#otpP').value.trim().toLowerCase(), phone = em ? '' : normPhone($('#otpP').value);
    if (em && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){ $('#authErr').textContent = 'اكتب بريدك الإلكتروني بشكل صحيح'; return; }
    if (!em && !phone){ $('#authErr').textContent = 'اكتب رقم الجوال بهذا الشكل: 05xxxxxxxx'; return; }
    btn.disabled = true;
    try {
      if ($('#otpCW').hidden){
        await worker(em ? '/otp/email/send' : '/otp/send', em ? { email } : { phone });
        $('#otpCW').hidden = false; $('#otpBtn span').textContent = 'دخول'; $('#otpC').focus();
        $('#authOk').textContent = em ? 'إذا كان البريد مسجّلاً سيصلك رمز خلال دقيقة. افحص أيضاً مجلد الرسائل غير المرغوب فيها (Junk).' : 'إذا كان الرقم مسجّلاً سيصلك رمز خلال دقيقة على واتساب أو SMS.';
      } else {
        const r = await worker(em ? '/otp/email/verify' : '/otp/verify', em ? { email, code:normPw($('#otpC').value) } : { phone, code:normPw($('#otpC').value) });
        G.OTP_LOGIN = true; await ST.AUTH.signInWithCustomToken(r.token); f.reset();
      }
    } catch (er){ $('#authErr').textContent = er?.message && /[\u0600-\u06FF]/.test(er.message) ? er.message : er?.code === 'unavailable' ? 'تعذّر الاتصال بخدمة الرسائل، حاول مرة أخرى.' : String(er?.code || '').startsWith('auth/') ? authMsg(er) : 'تعذّر التحقق، حاول مرة أخرى.' + (er?.code ? ` (${String(er.code).slice(0, 60)})` : ''); console.warn('otp', er); }
    finally { btn.disabled = false; }
  });
}
export function bindAuth(){
  bindOtp();
  const busy = (f?: any, on?: any) => f.querySelectorAll('button,input').forEach((x?: any) => x.disabled = on);
  $('#loginF').addEventListener('submit', async (e?: any) => { e.preventDefault(); const f = e.target; busy(f, true); $('#authErr').textContent = '';
    try { await signInPw($('#lgE').value.trim(), $('#lgP').value); f.reset(); }
    catch (er){ $('#authErr').textContent = authMsg(er); } finally { busy(f, false); } });
  $('#forgotF').addEventListener('submit', async (e?: any) => { e.preventDefault(); await forgotGo(); });
  $('#fgRules').innerHTML = PW_RULES.map(([t]: any, i?: any) => `<li data-i="${i}">${esc(t)}</li>`).join(''); pwLive('#fgP', '#fgRules');
  $('#firstF').addEventListener('submit', async (e?: any) => { e.preventDefault(); const f = e.target;
    { const miss = pwMissing($('#ftP').value); if (miss.length){ $('#authErr').textContent = pwMsg(miss); return; } }
    if (normPw($('#ftP').value) !== normPw($('#ftP2').value)){ $('#authErr').textContent = 'كلمتا المرور غير متطابقتين.'; return; }
    busy(f, true); $('#authErr').textContent = '';
    try {
      const cred = await ST.AUTH.createUserWithEmailAndPassword($('#ftE').value.trim(), normPw($('#ftP').value));
      const name = $('#ftN').value.trim();
      try { await cred.user.updateProfile({ displayName:name }); } catch {}
      const b = ST.DB.batch();
      b.set(ST.DB.collection('settings').doc('owner'), { uid:cred.user.uid, at:new Date().toISOString() });
      b.set(ST.DB.collection('members').doc(cred.user.uid), { name, email:cred.user.email, role:'admin', hotels:[], active:true, addedAt:new Date().toISOString(), addedBy:'' });
      await b.commit();
    } catch (er){ $('#authErr').textContent = authMsg(er); } finally { busy(f, false); } });
}
