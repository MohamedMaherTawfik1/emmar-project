/* eslint-disable @typescript-eslint/no-explicit-any */
/*
 * The AI calls (Gemini through Firebase AI Logic), entering reviews with AI, and reading any file for the AI.
 *
 * Moved from the legacy app.legacy.js (tools/carve.cjs) and still loosely typed (tsconfig.core.json): parameters
 * are `any`, and `as any` marks the places that need a real type.
 */

import { rcaAutoForRoom } from './rca';
import { addDays } from './tasks';
import { DEPTS } from './training';
import { PF_CATS, catName } from './reviews';
import { GUEST_SAT, REQ_TYPES, closeModal, opt, shiftOf, toast } from './messaging';
import { KI, blobB64, defScale, kiForm, mgForm, starsFrom } from './guests';
import { CI, CI_COLS, CI_REQ, ciMapForm, ciNorm, ciPickSheet, ciReady, ciRows } from './complaints';
import { can, logAct } from './accounts';
import { LIBS, cwNa, loadLib } from './reports';
import { RAW, S } from '../data/collections';
import { state as ST } from '../data/session';
import { fDate, newId } from './base';
import { PLATFORMS, hotels } from './domain';
import { $, esc, icon, pad, today, ymd } from './format';
import { F } from './nav';
import { save, toDataUrl } from './session';
import { G } from './state';

/* ---------- AI-assisted review entry (Firebase AI Logic · Gemini) ---------- */
export const AI_SDK = '11.10.0';
export const REV_ITEMS: any[] = ['نظافة الغرف','الإفطار','الطعام والمطعم','التكييف','الاستقبال وتسجيل الدخول','الموظفون','الموقع','المرافق','الصيانة','الهدوء والإزعاج','الإنترنت','القيمة مقابل السعر','خدمة الشركات','أخرى'];
export const withTimeout = (p?: any, ms?: any, label?: any) => Promise.race([p, new Promise((_?: any, rej?: any) => setTimeout(() => rej(new Error('timeout ' + label)), ms))]);
export async function aiGenerate(parts?: any, onStage?: any){
  G.AI_LOG = []; const say = (t?: any) => { G.AI_LOG.push(t); try { onStage?.(t); } catch {} };
  if (!G.AI_CTX){
    say('تحميل مكتبة الذكاء الاصطناعي');
    const appMod = await withTimeout(import(`https://www.gstatic.com/firebasejs/${AI_SDK}/firebase-app.js`), 30000, 'sdk');
    const aiMod = await withTimeout(import(`https://www.gstatic.com/firebasejs/${AI_SDK}/firebase-ai.js`), 30000, 'sdk');
    const app = appMod.getApps().find((a?: any) => a.name === 'ai') || appMod.initializeApp(window.FIREBASE_CONFIG, 'ai');
    // App Check (Fraud Defense / reCAPTCHA Enterprise; APPCHECK_CLASSIC = true for a classic v3 key): proves the AI calls come from this site, so the Gemini quota cannot be used from elsewhere. Off until APPCHECK_SITE_KEY is set in firebase-config.js
    if (window.APPCHECK_SITE_KEY && !app.__hqiAC){ try { say('التحقق من الموقع (App Check)'); const ac = await withTimeout(import(`https://www.gstatic.com/firebasejs/${AI_SDK}/firebase-app-check.js`), 30000, 'sdk');
      ac.initializeAppCheck(app, { provider:window.APPCHECK_CLASSIC ? new ac.ReCaptchaV3Provider(window.APPCHECK_SITE_KEY) : new ac.ReCaptchaEnterpriseProvider(window.APPCHECK_SITE_KEY), isTokenAutoRefreshEnabled:true }); app.__hqiAC = true; } catch (e){ say('App Check: ' + String(e?.message || e).slice(0, 80)); } }
    G.AI_CTX = { aiMod, ai: aiMod.getAI(app, { backend: new aiMod.GoogleAIBackend() }) };
  }
  // Google retires model names over time; a retired one answers 404 and names its replacement, which is then tried next and remembered
  let saved = ''; try { saved = localStorage.getItem('qa-ai-model') || ''; } catch {}
  const names: any[] = [...new Set([window.GEMINI_MODEL, saved, 'gemini-3.8-flash', 'gemini-flash-lite-latest', 'gemini-3.8-flash-lite', 'gemini-flash-latest'].filter(Boolean))];
  let last;
  for (let i = 0; i < names.length && i < 8; i++){ const n = names[i];
    // little or no thinking: these are extraction jobs, and it makes answers several times faster (retried without the setting if a model rejects it)
    const lowThink = /gemini-[3-9]|latest/.test(n) ? { thinkingConfig:{ thinkingLevel:'low' } } : { thinkingConfig:{ thinkingBudget:0 } };
    const gen = async (think?: any) => { const m = G.AI_CTX.aiMod.getGenerativeModel(G.AI_CTX.ai, { model:n, generationConfig:{ responseMimeType:'application/json', temperature:0.1, maxOutputTokens:16384, ...(think ? {} : lowThink) } });
      const t = (await withTimeout(m.generateContent(parts), 90000, n)).response.text(); try { localStorage.setItem('qa-ai-model', n); } catch {} return t; };
    // a busy model («high demand», 500/503/429) is asked again after a short wait before moving on
    const busy = (e?: any) => /high demand|overloaded|UNAVAILABLE|\[50[03]|\[429|RESOURCE_EXHAUSTED|try again/i.test(aiErrText(e));
    const genRetry = async (think?: any) => { for (let k = 0; ; k++){ try { return await gen(think); } catch (e1){ if (k < 2 && busy(e1)){ say(`${n}: ضغط على الخدمة، إعادة المحاولة ${k + 1}`); await new Promise((r?: any) => setTimeout(r, k ? 8000 : 3000)); continue; } throw e1; } } };
    try {
      say('النموذج ' + n);
      try { const t = await genRetry(false); say(n + ': تم'); return t; }
      catch (e0){ if (/thinking|budget|Unknown name|invalid argument|\[400/i.test(aiErrText(e0))){ say(n + ': بدون إيقاف التفكير'); const t = await genRetry(true); say(n + ': تم'); return t; } throw e0; }
    } catch (e){ last = e; const m = aiErrText(e); say(n + ': ' + m.slice(0, 80));
      const nx = (m.match(/use\s+models\/([\w.-]+)/i) || ([] as any[]))[1]; if (nx && !names.includes(nx)) names.splice(i + 1, 0, nx);
      if (saved === n) try { localStorage.removeItem('qa-ai-model'); } catch {}
      if (!/not found|404|is not supported|unsupported model|timeout|503|500|overloaded|UNAVAILABLE/i.test(m)) throw e; }
  }
  throw last;
}
// the request URL itself contains «firebasevertexai», so it is removed before looking at the error text
export const aiErrText = (e?: any) => String(e?.message || e).replace(/https?:\/\/\S+/g, '').replace(/\s+/g, ' ').trim();
export function aiErrMsg(e?: any){ const base = aiErrMsg0(e), m = aiErrText(e), why = ((m.match(/\[\d{3}[^\]]*\]/) || [''])[0] + ' ' + ((m.match(/(API_KEY[A-Z_]*|SERVICE_DISABLED|API_NOT_ACTIVATED|PERMISSION_DENIED|RESOURCE_EXHAUSTED|NOT_FOUND|not found|blocked|referer)/i) || [''])[0])).trim() || m.slice(0, 90); return why ? `${base} (${why})` : base; }
export function aiErrMsg0(e?: any){
  const m = aiErrText(e);
  if (/API_KEY_SERVICE_BLOCKED|blocked/i.test(m)) return 'مفتاح الموقع لا يسمح بخدمة الذكاء الاصطناعي بعد. من Google Cloud ← Credentials ← Browser key ← API restrictions أضيفي «Firebase AI Logic API» ثم Save.';
  if (/firebaseml|has not been used|API_NOT_ACTIVATED|SERVICE_DISABLED|PERMISSION_DENIED|\[403/i.test(m)) return 'خدمة الذكاء الاصطناعي غير مفعّلة في Firebase بعد. فعّليها من لوحة Firebase: AI services ← AI Logic ← Get started ← Gemini Developer API.';
  if (/high demand|overloaded|UNAVAILABLE|\[50[03]/i.test(m)) return 'خدمة الذكاء الاصطناعي عليها ضغط كبير الآن من Google. أعيدي المحاولة بعد دقائق.';
  if (/quota|429|RESOURCE_EXHAUSTED/i.test(m)) return 'تجاوزتِ الحد المجاني المؤقت للذكاء الاصطناعي. انتظري دقيقة ثم أعيدي المحاولة.';
  if (/Failed to fetch|NetworkError|import/i.test(m)) return 'تعذّر الاتصال بخدمة الذكاء الاصطناعي. تحققي من الإنترنت ثم أعيدي المحاولة.';
  return 'تعذّرت القراءة بالذكاء الاصطناعي: ' + m.slice(0, 160);
}
export const AI: Record<string, any> = { imgs:[], rows:[], sum:null, extra:[] };

/* ---------- «قراءة ملف» on every page: any file (Excel, Word, PowerPoint, PDF, picture) → the AI says what it holds → it opens the right importer with it ---------- */
export const DOC_KINDS: Record<string, any> = { complaints:['شكاوى نزلاء', 'complaints'], reviews:['تقييمات منصات', 'reviews'], courtesy:['مكالمات مجاملة', 'complaints'], guests:['قائمة وصول ومغادرة النزلاء (لجدولة الرسائل)', 'complaints'] };
export function aiDocForm(){
  window.__hqiModal.open('aiDoc'); // [react-modal] src/modals/SopModals.tsx
  $('#ad_f').addEventListener('change', async (e?: any) => { const f = e.target.files[0]; if (!f) return; const st = $('#ad_s'); st.textContent = 'جارٍ القراءة والتعرّف على المحتوى…';
    try { const part = await aiFilePart(f);
      const raw = await aiGenerate([`حدّد نوع محتوى هذا الملف من فندق، واختر واحداً فقط:
complaints = سجل شكاوى أو مشاكل النزلاء من الاستقبال (غرفة ووصف مشكلة وإجراء)
reviews = تقييمات النزلاء من منصات الحجز (Google أو Booking أو Agoda أو Tripadvisor)
courtesy = مكالمات المجاملة Courtesy calls (اتصال بالنزلاء المقيمين وتعليقاتهم)
guests = قائمة نزلاء فيها أرقام جوالات وتواريخ وصول أو مغادرة (لجدولة رسائل لهم)
other = غير ذلك
واذكر اسم الفندق إن ظهر، وجملة قصيرة تصف المحتوى. أعد JSON فقط: {"kind":"","hotel":"","summary":"","rows":0}`, part]);
      let j; try { j = JSON.parse(raw); } catch { j = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)); }
      const k = DOC_KINDS[j.kind], hid = (hotels().find((h?: any) => j.hotel && (cwNa(h.name).includes(cwNa(j.hotel)) || cwNa(j.hotel).includes(cwNa(h.name).replace(/^فندق /, '')))) || ({} as any)).id || '';
      if (!k){ st.innerHTML = `<b class="bad">لم أتعرف على محتوى يُدخل في الموقع.</b> ${esc(j.summary || '')}`; return; }
      if (!can(k[1])){ st.innerHTML = `<b class="bad">المحتوى «${esc(k[0])}» ليس من صلاحياتك.</b>`; return; }
      st.innerHTML = `<b class="ok-t">${esc(k[0])}</b> — ${esc(j.summary || '')}. يُفتح القسم المناسب…`;
      setTimeout(() => aiDocRoute(j.kind, f, hid, part), 700);
    } catch (er){ st.innerHTML = `<b class="bad">${esc(er?.message && /[؀-ۿ]/.test(er.message) ? er.message : aiErrMsg(er))}</b>`; } });
}
// opens the section's own importer and hands it the file, as if it had been chosen there
export function aiDocRoute(kind?: any, file?: any, hid?: any, part?: any){
  const feed = (sel?: any) => { const el = $(sel); if (!el) return; const dt = new DataTransfer(); dt.items.add(file); el.files = dt.files; el.dispatchEvent(new Event('change', { bubbles:true })); };
  if (kind === 'complaints'){ ciForm(); if (hid && $('#ci_h')){ $('#ci_h').value = hid; CI.hotel = hid; } feed('#ci_f'); }
  else if (kind === 'courtesy'){ kiForm(); if (hid && $('#ki_h')){ $('#ki_h').value = hid; KI.hotel = hid; } feed('#ki_f'); }
  else if (kind === 'reviews'){ aiRevForm(hid); AI.extra = [part]; $('#ai_s').innerHTML = `<b>الملف «${esc(file.name)}» جاهز.</b> اضغطي «استخراج التقييمات».`; }
  else if (kind === 'guests'){ mgForm(hid); feed('#mg_f'); }
}
export const NO_TXT = 'تقييم بدون تعليق';
export const normTxt = (t?: any) => String(t || '').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 80);
export function aiRevForm(hid?: any){
  AI.imgs = []; AI.rows = []; AI.sum = null; AI.extra = [];
  const hs = hotels();
  window.__hqiModal.open('aiRev', { hid }); // [react-modal] src/modals/ReviewModals.tsx
  const addImg = async (f?: any) => { try { const d = await toDataUrl(f, 1600, 0.8); AI.imgs.push(d); $('#ai_th').innerHTML = AI.imgs.map((x?: any, i?: any) => `<span class="thumb" style="cursor:default"><img src="${x}" alt="صورة ${i+1}"></span>`).join(''); } catch { toast('تعذّر قراءة الصورة'); } };
  $('#ai_f').addEventListener('change', (e?: any) => { [...e.target.files].forEach(addImg); e.target.value = ''; });
  $('#ai_t').addEventListener('paste', (e?: any) => { const its = [...(e.clipboardData?.items || ([] as any[]))].filter((i?: any) => i.type.startsWith('image/')); if (its.length){ e.preventDefault(); its.forEach((i?: any) => addImg(i.getAsFile())); } });
}
export async function aiRun(btn?: any){
  const txt = $('#ai_t').value.trim();
  if (!txt && !AI.imgs.length && !(AI.extra || ([] as any[])).length){ toast('الصقي نص التقييمات أو أرفقي صورة شاشة'); return; }
  const hid = $('#ai_h').value, pf = $('#ai_p').value;
  btn.disabled = true; $('#ai_s').textContent = 'جارٍ القراءة… قد يستغرق ذلك حتى 30 ثانية.';
  const prompt = `أنت مساعد لإدارة الجودة في فندق. استخرج كل تقييم ضيف موجود في المحتوى التالي (نص أو صور شاشة من منصات الحجز).
الآن ${today()} الساعة ${pad(G.NOW.getHours())}:${pad(G.NOW.getMinutes())}. قوقل يكتب الوقت نسبياً بالساعات والأيام: حوّل «منذ 5 ساعات» أو «5 hours ago» أو «منذ يومين» أو «2 days ago» أو «منذ أسبوع» إلى تاريخ بصيغة YYYY-MM-DD بالحساب من الآن (الساعات قد ترجع لأمس إذا تجاوزت ساعات اليوم)، وإن لم يظهر وقت أو تاريخ اترك الحقل فارغاً.
${pf ? `المنصة هي ${pf}.` : 'حدد المنصة من الشكل والمحتوى: Google أو Booking أو Agoda أو Tripadvisor، وإن لم تتأكد اختر الأقرب.'}
النجوم من 1 إلى 5. إن كان التقييم من 10 (مثل Booking وAgoda) فاقسمه على 2 وقرّبه لأقرب عدد صحيح، ولا يقل عن 1.
اختر "item" بنداً واحداً يمثل الموضوع الأساسي للتقييم من هذه القائمة فقط: ${REV_ITEMS.join('، ')}.
"note" ملخص عربي قصير وواضح لما قاله الضيف (جملة أو جملتان)، و"original" نص التقييم الأصلي كما هو.
"bookingNo" رقم الحجز إذا ظهر بجانب التقييم (Booking number / Reservation ID / Confirmation / رقم الحجز) كما هو بالأرقام، و"room" رقم الغرفة إذا ظهر؛ وإلا اتركهما فارغين ولا تخمّن.
لا تخترع تقييمات غير موجودة. تجاهل ردود الإدارة والإعلانات.
"score" هي درجة النزيل كما تظهر على المنصة (مثل 8.6 أو 4)، و"scoreMax" هي أقصى درجة على المنصة (10 أو 5).
إذا كان المحتوى رسماً بيانياً أو جدولاً للتقييمات اليومية (أعمدة لكل يوم فيها درجات بدون نص تعليق): أضف عنصراً في reviews لكل درجة ظاهرة بتاريخ يومها، واترك note وoriginal فارغين وitem "أخرى". إذا ظهر عدد الأشخاص لدرجة وكان أكثر من 1 فكرّر العنصر بعدده. تجاهل عمود المتوسط (AVERAGE) والأيام التي قيمتها 0. التاريخ مثل 03-Nov-26 يعني 2026-11-03.
إذا ظهر ملخص المنصة (التقييم العام، وعدد التقييمات الكلي، ودرجات الفئات) فضعه في "summary"، وأسماء الفئات بالعربية كما يلي حسب المنصة: Booking: ${PF_CATS.Booking.join('، ')}؛ Agoda: ${PF_CATS.Agoda.join('، ')}؛ Tripadvisor: ${PF_CATS.Tripadvisor.join('، ')} (Location=الموقع، Rooms=الغرف، Value=القيمة، Cleanliness=النظافة، Service=الخدمة، Sleep Quality=جودة النوم). وإن لم يظهر ملخص اترك summary فارغاً.
أعد JSON فقط بهذا الشكل: {"reviews":[{"platform":"","date":"","score":0,"scoreMax":10,"stars":0,"guest":"","bookingNo":"","room":"","note":"","original":"","item":""}],"summary":{"platform":"","score":0,"scoreMax":10,"count":0,"cats":{}}}`;
  const parts: any[] = [prompt, ...(txt ? ['المحتوى النصي:\n' + txt.slice(0, 20000)] : []), ...AI.imgs.map((d?: any) => ({ inlineData:{ mimeType:'image/jpeg', data:d.split(',')[1] } })), ...(AI.extra || ([] as any[]))];
  try {
    const raw = await aiGenerate(parts);
    let j; try { j = JSON.parse(raw); } catch { j = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)); }
    const list = Array.isArray(j) ? j : (j.reviews || ([] as any[]));
    const existing = new Set(S.reviews.filter((r?: any) => r.hotel === hid && (r.original || r.note) && r.note !== NO_TXT).map((r?: any) => normTxt(r.original || r.note)));
    // reviews read from a daily chart have no text: a review already saved for the same platform, day and score counts as a copy
    const seen: Record<string, any> = {}; S.reviews.filter((r?: any) => r.hotel === hid && (!r.original && (!r.note || r.note === NO_TXT))).forEach((r?: any) => { const k = `${r.platform}|${r.date}|${r.score}`; seen[k] = (seen[k] || 0) + 1; });
    AI.sum = j.summary && Number(j.summary.score) > 0 ? j.summary : null;
    AI.rows = list.filter((r?: any) => r && (r.note || r.original || Number(r.score) > 0)).map((r?: any) => {
      const smx = Number(r.scoreMax) === 5 ? 5 : Number(r.scoreMax) === 10 ? 10 : 0, sc = Number(r.score);
      const stars = sc > 0 && smx ? starsFrom(sc, smx) : Math.min(5, Math.max(1, Math.round(Number(r.stars) || 3)));
      const platform = PLATFORMS.includes(r.platform) ? r.platform : (pf || PLATFORMS.find((p?: any) => String(r.platform || '').toLowerCase().includes(p.toLowerCase())) || 'Google');
      const bare = !r.note && !r.original, dkey = `${platform}|${/^\d{4}-\d{2}-\d{2}$/.test(r.date || '') ? r.date : today()}|${sc > 0 ? sc : ''}`;
      const dup = bare ? (seen[dkey] > 0 ? (seen[dkey]--, true) : false) : existing.has(normTxt(r.original || r.note)) || existing.has(normTxt(r.note));
      return { platform, date: /^\d{4}-\d{2}-\d{2}$/.test(r.date || '') ? r.date : today(), stars, score: sc > 0 ? sc : '', scoreMax: smx || defScale(platform), guest:String(r.guest || '').slice(0, 60), bookingNo:String(r.bookingNo || '').replace(/\.0$/, '').replace(/[^\w-]/g, '').slice(0, 30), room:String(r.room || '').trim().slice(0, 10), note:String(r.note || r.original || NO_TXT).slice(0, 600),
        original:String(r.original || '').slice(0, 2000), item: REV_ITEMS.includes(r.item) ? r.item : 'أخرى', dup, on: !dup };
    });
    $('#ai_s').textContent = AI.rows.length || AI.sum ? [AI.rows.length ? `وُجد ${AI.rows.length} تقييم. راجعيها ثم اضغطي «حفظ المحدد».` : '', AI.sum ? 'ووُجد ملخص المنصة: احفظيه في المؤشرات اليومية من الأسفل.' : ''].filter(Boolean).join(' ') : 'لم يُعثر على تقييمات في المحتوى. تأكدي أن النص أو الصورة يحتويان التقييمات نفسها.';
    paintAiRows();
  } catch (e){ console.warn(e); $('#ai_s').textContent = aiErrMsg(e); }
  finally { btn.disabled = false; }
}
export function paintAiRows(){
  const el = $('#ai_r'); if (!el) return;
  const sm = AI.sum, spf = sm ? (PLATFORMS.find((p?: any) => String(sm.platform || '').toLowerCase().includes(p.toLowerCase())) || $('#ai_p').value || 'Booking') : '';
  const sumBox = sm ? `<div class="ai-sum"><div class="ai-sum-h"><b>${icon('chart')}ملخص ${esc(spf)}</b><span class="num"><b>${sm.score}</b>/${Number(sm.scoreMax) === 5 ? 5 : defScale(spf)}${sm.count ? ` · ${Number(sm.count).toLocaleString('en')} تقييم` : ''}</span></div>
    ${Object.keys(sm.cats || ({} as any)).length ? `<div class="ai-sum-c">${Object.entries(sm.cats).map(([k, v]: any) => `<span>${esc(k)} <b class="num">${esc(v)}</b></span>`).join('')}</div>` : ''}
    <div class="ai-sum-a"><label class="fld">تاريخ القراءة<input type="date" id="ai_sd" value="${today()}" max="${today()}"></label><button class="btn sm gold" data-act="ai-snap" data-pf="${esc(spf)}">${icon('check')}حفظ في المؤشرات اليومية</button></div></div>` : '';
  if (!AI.rows.length){ el.innerHTML = sumBox; return; }
  el.innerHTML = sumBox + `<div class="alist" style="margin-top:12px">${AI.rows.map((r?: any, i?: any) => `<div class="arow" style="cursor:default;grid-template-columns:auto minmax(0,1fr);align-items:start;gap:10px">
      <input type="checkbox" data-ai-on="${i}" ${r.on ? 'checked' : ''} style="width:20px;height:20px;margin-top:4px;accent-color:var(--navy)" aria-label="تضمين التقييم ${i+1}">
      <div style="display:grid;gap:6px;min-width:0">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span class="chip">${esc(r.platform)}</span><span class="note num">${esc(r.date)}</span>${r.guest ? `<span class="note">${esc(r.guest)}</span>` : ''}<input class="ai-bk" data-aibk="${i}" value="${esc(r.bookingNo || '')}" placeholder="رقم الحجز" dir="ltr" style="width:120px;padding:4px 8px;min-height:30px" aria-label="رقم الحجز">${r.dup ? '<span class="pill warn">مُدخل سابقاً</span>' : ''}
          <span class="note">الدرجة</span><input data-ai-sc="${i}" type="number" step="0.1" min="0" value="${esc(r.score)}" aria-label="درجة النزيل" style="width:70px;padding:3px 6px;border-radius:8px;border:1px solid var(--line);background:var(--surface)"><span class="note num">/${r.scoreMax}</span>
          <select data-ai-st="${i}" aria-label="النجوم" style="padding:3px 6px;border-radius:8px;border:1px solid var(--line);background:var(--surface)">${[5,4,3,2,1].map((n?: any) => `<option value="${n}" ${n === r.stars ? 'selected' : ''}>${'★'.repeat(n)}</option>`).join('')}</select>
          <select data-ai-it="${i}" aria-label="البند" style="padding:3px 6px;border-radius:8px;border:1px solid var(--line);background:var(--surface)">${opt(REV_ITEMS, r.item)}</select></div>
        <div>${esc(r.note)}</div>${r.original && r.original !== r.note ? `<div class="note" dir="auto" style="font-size:12.5px">${esc(r.original.slice(0, 300))}</div>` : ''}</div></div>`).join('')}</div>
    <div class="mfoot"><button class="btn pri" data-act="ai-save">${icon('check')}حفظ المحدد</button></div>`;
  el.querySelectorAll('[data-ai-on]').forEach((c?: any) => c.addEventListener('change', () => { AI.rows[+c.dataset.aiOn].on = c.checked; }));
  el.querySelectorAll('[data-aibk]').forEach((c?: any) => c.addEventListener('input', () => { AI.rows[+c.dataset.aibk].bookingNo = c.value.trim().slice(0, 30); }));
  el.querySelectorAll('[data-ai-sc]').forEach((c?: any) => c.addEventListener('input', () => { const r = AI.rows[+c.dataset.aiSc], v = parseFloat(c.value); r.score = v > 0 ? v : ''; if (v > 0){ r.stars = starsFrom(v, r.scoreMax); const ss = el.querySelector(`[data-ai-st="${c.dataset.aiSc}"]`); if (ss) ss.value = String(r.stars); } }));
  el.querySelectorAll('[data-ai-st]').forEach((c?: any) => c.addEventListener('change', () => { AI.rows[+c.dataset.aiSt].stars = Number(c.value); }));
  el.querySelectorAll('[data-ai-it]').forEach((c?: any) => c.addEventListener('change', () => { AI.rows[+c.dataset.aiIt].item = c.value; }));
}
// the platform summary read from the screenshot goes into the day's platform readings (merged with what is already there)
export async function aiSnapSave(btn?: any){
  const sm = AI.sum, hid = $('#ai_h').value, d = $('#ai_sd').value || today(), pf = btn.dataset.pf; if (!sm || !pf) return;
  const sc = defScale(pf), num = (v?: any) => { const x = parseFloat(String(v).replace(',', '.')); return x >= 0 && x <= sc ? x : null; };
  const cats: Record<string, any> = {}; Object.entries(sm.cats || ({} as any)).forEach(([k, v]: any) => { const name = catName(pf, k); const x = num(v); if (name && x != null) cats[name] = x; });
  const id = `snap_${d}_${hid}`, old = (S.reviewLog || ([] as any[])).find((x?: any) => x.id === id);
  btn.disabled = true;
  try { await save('reviewLog', id, { kind:'snap', date:d, hotel:hid, pf:{ ...(old?.pf || ({} as any)), [pf]:{ score:num(sm.score), count: Number(sm.count) > 0 ? Math.round(Number(sm.count)) : (old?.pf?.[pf]?.count ?? null), cats:{ ...(old?.pf?.[pf]?.cats || ({} as any)), ...cats } } },
      by:ST.ME.id || '', byName:ST.ME.name || '', at:new Date().toISOString() });
    toast(`حُفظت مؤشرات ${pf} ليوم ${fDate(d)}`); btn.textContent = 'حُفظت ✓'; }
  catch { btn.disabled = false; toast('تعذّر الحفظ'); }
}
export async function aiSave(btn?: any){
  const hid = $('#ai_h').value, sel = AI.rows.filter((r?: any) => r.on);
  if (!sel.length){ toast('اختاري تقييماً واحداً على الأقل'); return; }
  btn.disabled = true;
  try {
    for (const r of sel){
      await save('reviews', newId('r'), { platform:r.platform, hotel:hid, date:r.date, stars:r.stars, score:r.score, scoreMax:r.scoreMax, note:r.note, original:r.original, guest:r.guest, item:r.item, ...(r.bookingNo ? { bookingNo:r.bookingNo } : {}), ...(r.room ? { room:r.room } : {}),
        replied:false, responder:'', enteredOn:today(), enteredBy:ST.ME.id || '', enteredByName:ST.ME.name || '', source:'ai' });
    }
    closeModal(); toast(`حُفظ ${sel.length} ${sel.length === 1 ? 'تقييم' : 'تقييمات'}`);
  } catch { btn.disabled = false; }
}

/* ---------- reading any file for the AI: PDF and pictures as they are, Excel/Word/PowerPoint as their text (tables kept as rows) ---------- */
export const xmlText = (x?: any) => x.replace(/<w:tc[\s>][\s\S]*?<\/w:tc>/g, (m?: any) => m.replace(/<\/w:p>/g, ' ')).replace(/<w:tab\/>/g, '\t').replace(/<\/w:tc>/g, ' | ').replace(/<\/w:tr>|<\/w:p>|<\/a:p>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n');
export async function aiFileText(file?: any){
  const n = file.name || '';
  if (/\.(xlsx|xlsm|xls|csv)$/i.test(n)){ await loadLib(LIBS.xlsx); const wb = window.XLSX.read(await file.arrayBuffer(), { type:'array', cellDates:true });
    return wb.SheetNames.map((sn?: any) => `### ورقة: ${sn}\n` + window.XLSX.utils.sheet_to_csv(wb.Sheets[sn], { blankrows:false, dateNF:'yyyy-mm-dd' })).join('\n\n'); }
  if (/\.(docx|pptx)$/i.test(n)){ await loadLib(LIBS.jszip); const J = window.JSZip, buf = await file.arrayBuffer();
    // JSZip 3 reads asynchronously; an older JSZip 2 (if another library brought one) reads at once
    const z = J.loadAsync ? await J.loadAsync(buf) : new J(buf), read = async (k?: any) => { const f = z.file(k); return !f ? '' : f.async ? f.async('string') : f.asText(); };
    if (/\.docx$/i.test(n)) return xmlText(await read('word/document.xml'));
    const slides = Object.keys(z.files).filter((k?: any) => /^ppt\/slides\/slide\d+\.xml$/.test(k)).sort((a?: any, b?: any) => Number(a.match(/\d+/)) - Number(b.match(/\d+/)));
    const out: any[] = []; for (const k of slides) out.push(`### شريحة ${k.match(/\d+/)[0]}\n` + xmlText(await read(k))); return out.join('\n\n'); }
  if (/\.(doc|ppt)$/i.test(n)) throw new Error('هذه صيغة Word/PowerPoint القديمة. احفظي الملف بصيغة .docx أو .pptx أو PDF ثم ارفعيه');
  return null;
}
export async function aiFilePart(file?: any){
  const t = await aiFileText(file);
  if (t != null){ if (!t.trim()) throw new Error('الملف فارغ'); return `محتوى الملف «${file.name}» (نص مستخرج):\n${t.slice(0, 120000)}`; }
  const mime = file.type || (/\.pdf$/i.test(file.name) ? 'application/pdf' : 'image/jpeg');
  if (/^image\//.test(mime)) return { inlineData:{ mimeType:'image/jpeg', data:(await toDataUrl(file, 1800, 0.9)).split(',')[1] } };
  return { inlineData:{ mimeType:mime, data:await blobB64(file) } };
}
export async function ciFromAi(file?: any){
  const keys = CI_COLS.map((c?: any) => c[0]).join(', ');
  const raw = await aiGenerate([`هذا ملف «متابعة مشاكل النزلاء» من استقبال فندق. استخرج كل صف فيه شكوى في جدول، واترك الصفوف الفارغة.
أعد JSON فقط بهذا الشكل: {"rows":[{...}]} وكل صف كائن بهذه المفاتيح (اكتب القيمة كما هي في الملف، ونصاً فارغاً إن لم توجد): ${keys}
قيمة sat عادةً «راضٍ» أو «غير راضٍ» أو «محايد»، وقيمة score رقم من 1 إلى 5. انتبه: description هو نص وصف المشكلة الطويل، وليس عمود «هل تمت معالجة المشكلة؟» (نعم/لا) فهذا هو solved.
المعاني: ticketNo رقم البلاغ، date التاريخ، shift الشفت، tower البرج، time وقت البلاغ، guestName اسم النزيل، room رقم الغرفة، bookingSource مصدر الحجز، type نوع المشكلة، description وصف المشكلة، recvDept القسم الذي استلم الطلب، receivedBy اسم الموظف المستلم، action الإجراء المتخذ، solved هل تمت معالجة المشكلة، closedOn تاريخ المعالجة، handoverTo سُلّمت للشفت التالي إلى، contacted تم التواصل مع النزيل، sat هل الضيف راضي، score درجة الرضا، notes ملاحظات إضافية.`,
    await aiFilePart(file)], (t?: any) => { CI.stage = t; });
  let j; try { j = JSON.parse(raw); } catch { j = null; }
  const rows = Array.isArray(j) ? j : j?.rows; if (!Array.isArray(rows)) throw new Error('تعذّرت قراءة الجدول من الملف');
  return rows.filter((o?: any) => String(o.description || '').trim() || String(o.room || '').trim()).map(ciNorm);
}
export function ciDup(r?: any){
  return S.complaints.some((c?: any) => c.hotel === CI.hotel && ((r.ticketNo && c.ticketNo === r.ticketNo) || (c.room === r.room && (c.datetime || '').slice(0, 10) === r.date && (c.description || '').slice(0, 40) === r.description.slice(0, 40))));
}
export function ciForm(){
  CI.rows = []; CI.file = ''; const hs = hotels(); CI.hotel = F.c?.hotel || hs[0]?.id || '';
  window.__hqiModal.open('ci', { hotel:CI.hotel }); // [react-modal] src/modals/SopModals.tsx
  $('#ci_h').addEventListener('change', (e?: any) => { CI.hotel = e.target.value; if (CI.rows.length) ciPaint(); });
  $('#ci_f').addEventListener('change', async (e?: any) => { const f = e.target.files[0]; if (!f) return; const st = $('#ci_s'); CI.file = f.name; $('#ci_r').innerHTML = '';
    try {
      if (/\.(xlsx|xls|csv)$/i.test(f.name)){ st.textContent = 'جارٍ قراءة الملف…'; await loadLib(LIBS.xlsx);
        const wb = window.XLSX.read(await f.arrayBuffer(), { type:'array', cellDates:true }), best = ciPickSheet(wb);
        if (best.score < 0) throw new Error('الملف فارغ أو لا يحتوي جدولاً');
        CI.sheet = best; const used = Object.values(best.map);
        if (used.length >= 3 && (used.includes('description') || used.includes('room'))){ CI.rows = ciRows(best.aoa, best.hr, best.map); if (CI.rows.length){ ciReady(); return; } }
        ciMapForm(); return; }
      CI.sheet = null;
      { if (!navigator.onLine) throw new Error('قراءة PDF والصور تحتاج اتصالاً بالإنترنت');
        const t0 = Date.now(), tick = () => { st.textContent = `جارٍ قراءة الملف بالذكاء الاصطناعي… ${Math.round((Date.now() - t0) / 1000)} ثانية${CI.stage ? ' · ' + CI.stage : ''}`; }; CI.stage = ''; tick(); const iv = setInterval(tick, 1000);
        try { CI.rows = await Promise.race([ciFromAi(f), new Promise((_?: any, rej?: any) => setTimeout(() => rej(new Error('استغرقت القراءة أكثر من 4 دقائق. جرّب ملف Excel، أو صورة أوضح للجدول.')), 240000))]); }
        finally { clearInterval(iv); } }
      ciReady();
    } catch (er){ st.innerHTML = `<b class="bad">${esc(er?.message && /[؀-ۿ]/.test(er.message) ? er.message : aiErrMsg(er))}</b>${G.AI_LOG.length ? `<small style="display:block;margin-top:4px" dir="auto">${esc(G.AI_LOG.slice(-5).join(' / '))}</small>` : ''}`; }
  });
}
export const ciNm = (t?: any) => String(t || '').replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim().toLowerCase();
export function ciMember(name?: any){ const n = ciNm(name); if (!n) return null; return RAW.members.find((m?: any) => !m.removed && ciNm(m.name) === n) || RAW.members.find((m?: any) => !m.removed && ciNm(m.name).split(' ')[0] === n.split(' ')[0] && n.split(' ').length === 1) || null; }
export function ciMiss(r?: any){ return CI_REQ.filter(([k]: any) => !String(r[k] ?? '').trim()).map(([, t]: any) => t); }
export function ciPaint(){
  const n = CI.rows.length, sel = CI.rows.filter((r?: any) => r.on).length, miss = CI.rows.filter((r?: any) => r.on && ciMiss(r).length).length, dups = CI.rows.filter((r?: any) => r.dup).length;
  $('#ci_s').innerHTML = `وُجدت <b class="num">${n}</b> شكوى${dups ? ` · <span class="warn"><b class="num">${dups}</b> موجودة مسبقاً (غير محددة)</span>` : ''}${miss ? ` · <span class="bad"><b class="num">${miss}</b> فيها خانات ناقصة باللون الأحمر</span>` : ''}`;
  const types = REQ_TYPES.map((r?: any) => r[0]), cell = (r?: any, i?: any, k?: any, inner?: any) => `<td class="${['date','room','type','dept','description'].includes(k) && !String(r[k] ?? '').trim() ? 'ci-miss' : ''}">${inner}</td>`;
  $('#ci_r').innerHTML = `<div class="tbl-wrap ci-wrap"><table class="ci-t"><thead><tr><th><input type="checkbox" id="ci_all" ${sel === n ? 'checked' : ''} aria-label="تحديد الكل"></th><th>التاريخ</th><th>الوقت</th><th>الغرفة</th><th>نوع الطلب</th><th>القسم</th><th style="min-width:220px">الوصف</th><th style="min-width:180px">الإجراء</th><th>الحالة</th><th>الرضا</th><th>المستلم</th></tr></thead><tbody>
    ${CI.rows.map((r?: any, i?: any) => `<tr class="${r.on ? '' : 'off'}"><td><input type="checkbox" data-ci-on="${i}" ${r.on ? 'checked' : ''}>${r.dup ? '<small class="warn">مكرر</small>' : ''}</td>
      ${cell(r, i, 'date', `<input type="date" data-ci="${i}" data-k="date" value="${esc(r.date)}">`)}
      ${cell(r, i, 'time', `<input type="time" data-ci="${i}" data-k="time" value="${esc(r.time)}">`)}
      ${cell(r, i, 'room', `<input data-ci="${i}" data-k="room" value="${esc(r.room)}" style="width:72px">${r.tower ? `<small>برج ${esc(r.tower)}</small>` : ''}`)}
      ${cell(r, i, 'type', `<select data-ci="${i}" data-k="type"><option value="">اختر…</option>${opt(types, r.type)}</select>${r.typeRaw && r.typeRaw !== r.type ? `<small>في الملف: ${esc(r.typeRaw)}</small>` : ''}`)}
      ${cell(r, i, 'dept', `<select data-ci="${i}" data-k="dept"><option value="">اختر…</option>${opt([...new Set([...DEPTS, ...(r.dept && !DEPTS.includes(r.dept) ? [r.dept] : [])])], r.dept)}</select>`)}
      ${cell(r, i, 'description', `<textarea data-ci="${i}" data-k="description" rows="2">${esc(r.description)}</textarea>`)}
      <td><textarea data-ci="${i}" data-k="action" rows="2">${esc(r.action)}</textarea></td>
      <td><select data-ci="${i}" data-k="closed">${opt([['1','مغلقة'],['','مفتوحة']], r.closed ? '1' : '')}</select></td>
      <td><select data-ci="${i}" data-k="sat">${opt(GUEST_SAT.map((x?: any) => [x, x]), r.sat)}</select>${r.score ? `<small class="num">${r.score}/5</small>` : ''}</td>
      <td><input data-ci="${i}" data-k="receivedBy" value="${esc(r.receivedBy)}" style="width:110px"></td></tr>`).join('')}</tbody></table></div>
    ${CI.sheet ? `<p class="note" style="margin:8px 0 0"><a href="#" data-act="ci-map">تعديل مطابقة الأعمدة</a></p>` : ''}<p class="note" style="margin:8px 0 0">الشكاوى الناقصة تُحفظ أيضاً وتظهر لك في صفحة الشكاوى بعلامة «تحتاج إكمال» لتكملها لاحقاً.</p>
    <div class="mfoot"><button class="btn pri" data-act="ci-save">${icon('check')}استيراد <span class="num">${sel}</span> شكوى</button><button class="btn" data-act="x">إلغاء</button></div>`;
  $('#ci_r').querySelectorAll('[data-ci]').forEach((el?: any) => el.addEventListener('change', () => { const r = CI.rows[+el.dataset.ci], k = el.dataset.k;
    if (k === 'closed') r.closed = !!el.value; else r[k] = el.value;
    if (k === 'type'){ const rt = REQ_TYPES.find((x?: any) => x[0] === el.value); if (rt){ r.dept = rt[1]; r.sla = rt[2]; } }
    if (k === 'time') r.shift = shiftOf(el.value);
    ciPaint(); }));
  $('#ci_r').querySelectorAll('[data-ci-on]').forEach((el?: any) => el.addEventListener('change', () => { CI.rows[+el.dataset.ciOn].on = el.checked; ciPaint(); }));
  $('#ci_all').addEventListener('change', (e?: any) => { CI.rows.forEach((r?: any) => { r.on = e.target.checked; }); ciPaint(); });
}
export async function ciSave(btn?: any){
  const list = CI.rows.filter((r?: any) => r.on); if (!list.length){ toast('حدّد شكوى واحدة على الأقل'); return; }
  btn.disabled = true; const now = new Date().toISOString(); let n = 0;
  try {
    for (let i = 0; i < list.length; i += 400){ const batch = ST.DB.batch();
      list.slice(i, i + 400).forEach((r?: any) => { const miss = ciMiss(r), d = r.date || today();
        batch.set(ST.DB.collection('complaints').doc((r._id = newId('c'))), { datetime:`${d}T${r.time || '00:00'}`, shift:r.shift || '', hotel:CI.hotel, room:r.room, ticketNo:r.ticketNo, tower:r.tower,
          guestName:r.guestName, bookingSource:r.bookingSource, category:r.type, dept:r.dept, sla:r.sla || 60, description:r.description, action:r.action, receivedBy:r.receivedBy,
          status: r.closed ? 'مغلقة' : 'مفتوحة', closedAt: r.closed ? (r.closedOn ? `${r.closedOn}T12:00:00.000Z` : now) : '', closedEst: !!r.closed, guestSat:r.sat, score:r.score, rcCall:r.contacted, handoverTo:r.handoverTo, notes:r.notes,
          source:'import', importFile:CI.file.slice(0, 80), needsInfo:miss.length > 0, enteredOn:d,
          // the employee named in the sheet is the one who logged it (linked to their account when the name matches); who imported it is kept separately
          enteredBy:ciMember(r.receivedBy)?.id || ST.ME.id || '', enteredByName:r.receivedBy || ST.ME.name || '', importedBy:ST.ME.id || '', importedByName:ST.ME.name || '', createdAt:now }); n++; });
      await batch.commit(); }
    closeModal(); toast(`استُوردت ${n} شكوى`); logAct('import', 'complaints', 'create', { n, file:CI.file });
    // repeated rooms in recent imported complaints open a root cause analysis by themselves (after the new complaints arrive)
    const recent = list.filter((r?: any) => (r.date || today()) >= ymd(addDays(G.NOW, -7))), hid = CI.hotel;
    if (recent.length) setTimeout(async () => { const done = new Set(); for (const r of recent) await rcaAutoForRoom({ hotel:hid, room:r.room, tower:r.tower, datetime:`${r.date || today()}T${r.time || '00:00'}`, description:r.description, category:r.type, dept:r.dept }, r._id, done); }, 2500);
  } catch (e){ $('#ci_s').innerHTML = `<b class="bad">تعذّر الحفظ${e?.code ? ' (' + esc(e.code) + ')' : ''}</b>`; btn.disabled = false; }
}
