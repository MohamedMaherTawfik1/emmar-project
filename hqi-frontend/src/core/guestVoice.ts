/* eslint-disable @typescript-eslint/no-explicit-any */
/*
 * Guest voice: QR complaints and surveys (NPS).
 *
 * Moved from the legacy app.legacy.js (tools/carve.cjs) and still loosely typed (tsconfig.core.json): parameters
 * are `any`, and `as any` marks the places that need a real type.
 */

import { S } from '../data/collections';
import { state as ST } from '../data/session';
import { appName, brandName, signTitle } from './base';
import { hName, hotels, monthName } from './domain';
import { $, esc, today } from './format';
import { blobB64 } from './guests';
import { shiftMonth } from './kpi';
import { closeModal, toast, worker } from './messaging';
import { LIBS, loadLib, nodesToPdf, withRepHotels } from './reports';
import { bossCfg } from './rounds';
import { G } from './state';

/* ---------- guest voice: QR complaints + survey/NPS ---------- */
export const npsOf = (l?: any) => { const n = l.length; if (!n) return null; const p = l.filter((s?: any) => s.nps >= 9).length, d = l.filter((s?: any) => s.nps <= 6).length; return Math.round((p - d) / n * 100); };
export const GV: Record<string, any> = { tab:'nps', m:null, src:'' };
export const SV_SRC: any[] = [['ota', 'مواقع الحجز'], ['corp', 'الشركات'], ['walkin', 'حضوري (Walk-in)'], ['direct', 'حجز مباشر'], ['other', 'أخرى'], ['', 'غير محدد']];
export const svSrc = (k?: any) => (SV_SRC.find((x?: any) => x[0] === (k || '')) || SV_SRC[5])[1];
// مصدر الحجز في التقارير: اختيار أكثر من مصدر (مفصولة بفاصلة)، والفارغ = كل النزلاء
export const SRC_KEYS: any[] = [...SV_SRC.filter((x?: any) => x[0]).map((x?: any) => x[0]), 'none'];
export const srcLbl = (k?: any) => k === 'none' ? 'غير محدد' : svSrc(k);
export const srcMatch = (src?: any, s?: any) => !src || src.split(',').includes(s.src || 'none');
export const srcName = (src?: any) => src ? src.split(',').map(srcLbl).join(' + ') : '';
export const srcToggle = (src?: any, k?: any) => { const a = src ? src.split(',') : []; const i = a.indexOf(k); if (i < 0) a.push(k); else a.splice(i, 1); return SRC_KEYS.filter((x?: any) => a.includes(x)).join(','); };
// booking source: a dropdown with checkboxes (one or more; none = all guests)
export const SRC_OPEN = new Set();
export const srcRead = (id?: any) => [...document.querySelectorAll(`#${id} input:checked`)].map((x?: any) => x.value).join(',');
// «تقرير صوت النزيل»: the month's post-stay surveys in the landscape report design, split by booking source
export function gvData(m?: any, src?: any){
  const ok = (s?: any) => (s.at || '').startsWith(m) && srcMatch(src, s), L = S.surveys.filter(ok);
  const P = S.surveys.filter((s?: any) => (s.at || '').startsWith(shiftMonth(m, -1)) && srcMatch(src, s));
  const avg = (l?: any, k?: any) => { const v = l.map((s?: any) => Number(s[k])).filter((x?: any) => x > 0); return v.length ? Math.round(v.reduce((a?: any, x?: any) => a + x, 0) / v.length * 10) / 10 : null; };
  const row = (l?: any) => ({ n:l.length, nps: l.length ? npsOf(l) : null, overall:avg(l, 'overall'), clean:avg(l, 'clean'), staff:avg(l, 'staff'), food:avg(l, 'food'), value:avg(l, 'value'),
    pro:l.filter((s?: any) => s.nps >= 9).length, pas:l.filter((s?: any) => s.nps >= 7 && s.nps <= 8).length, det:l.filter((s?: any) => s.nps <= 6).length });
  const all = S.surveys.filter((s?: any) => (s.at || '').startsWith(m));
  return { m, src, L, cur:row(L), prev:row(P), bySrc:SV_SRC.map(([k, t]: any) => [t, row(all.filter((s?: any) => (s.src || '') === k))]).filter((x?: any) => x[1].n),
    byHotel:hotels().map((h?: any) => [h.name, row(L.filter((s?: any) => s.hotel === h.id))]).filter((x?: any) => x[1].n),
    neg:L.filter((s?: any) => (s.comment || '').trim() && s.nps <= 6).sort((a?: any, b?: any) => (b.at || '').localeCompare(a.at || '')).slice(0, 6),
    pos:L.filter((s?: any) => (s.comment || '').trim() && s.nps >= 9).sort((a?: any, b?: any) => (b.at || '').localeCompare(a.at || '')).slice(0, 6) };
}
export function gvPapers(...a: any[]){ return withRepHotels(() => gvPapers0(...a)); }
export function gvPapers0(m?: any, src?: any){
  const d = gvData(m, src), c = d.cur, p = d.prev; let pg = 0; const pages: any[] = [], ttl = 'تقرير صوت النزيل' + (src ? ' · ' + srcName(src) : '');
  const page = (body?: any) => { pg++; pages.push(`<div class="paper wkl">${body}<div class="wkl-foot"><span class="wkl-pg num">${pg}</span><span class="mr-ft">${esc(appName())} · ${esc(brandName())} · ${esc(monthName(m))}</span></div></div>`); };
  const head = (t?: any) => `<div class="wkl-head"><h2>${esc(t)}</h2><span class="wkl-pill">${esc(monthName(m))}</span></div>`;
  const f = (v?: any) => v == null ? '—' : v, sg = (v?: any) => v == null ? '—' : (v > 0 ? '+' : '') + v;
  const dlt = (a?: any, b?: any, unit: any = '', good: any = 1) => a == null || b == null || a === b ? '<span class="mr-d">بدون تغيير</span>' : `<span class="mr-d ${(a > b) === (good > 0) ? 'ok' : 'bad'}">${a > b ? '▲' : '▼'} ${Math.round(Math.abs(a - b) * 10) / 10}${unit} عن الشهر السابق</span>`;
  const T: any[] = [['استبيانات مكتملة', c.n, p.n], ['مؤشر التوصية NPS', sg(c.nps), null, c.nps, p.nps], ['الرضا العام من 5', f(c.overall), null, c.overall, p.overall], ['المروّجون', c.n ? Math.round(c.pro / c.n * 100) + '%' : '—', null, c.n ? c.pro / c.n * 100 : null, p.n ? p.pro / p.n * 100 : null], ['المنتقدون', c.det, p.det]];
  const tn = c.pro + c.pas + c.det;
  page(head(ttl) + `<div class="mr-tiles mr-five">${T.map(([t, v, pv, a, bb]: any) => `<div class="mr-tile"><span>${t}</span><b class="num"><bdi dir="ltr">${v}</bdi></b>${dlt(a ?? (typeof v === 'number' ? v : null), bb ?? pv, t === 'المروّجون' ? ' نقطة' : '', t === 'المنتقدون' ? -1 : 1)}</div>`).join('')}</div>
    ${tn ? `<h3 class="wkl-h3">توزيع النزلاء حسب احتمال التوصية</h3><div class="mr-stack">${[[c.pro, '#2E7D32'], [c.pas, '#C9A227'], [c.det, '#C62828']].filter((x?: any) => x[0]).map(([n, col]: any) => `<i style="width:${n / tn * 100}%;background:${col}">${n / tn >= .08 ? Math.round(n / tn * 100) + '%' : ''}</i>`).join('')}</div>
    <div class="mr-legend"><span><i style="background:#2E7D32"></i>مروّجون (9–10) <b class="num">${c.pro}</b></span><span><i style="background:#C9A227"></i>محايدون (7–8) <b class="num">${c.pas}</b></span><span><i style="background:#C62828"></i>منتقدون (0–6) <b class="num">${c.det}</b></span></div>` : ''}
    <h3 class="wkl-h3">تقييم النزلاء لكل جانب (من 5)</h3><table class="wkl-tbl mr-tbl mr-mini"><thead><tr><th>الجانب</th><th>هذا الشهر</th><th>الشهر السابق</th></tr></thead><tbody>
    ${[['overall', 'الرضا العام'], ['clean', 'النظافة'], ['staff', 'الموظفون والخدمة'], ['food', 'الطعام والإفطار'], ['value', 'القيمة مقابل السعر']].map(([k, t]: any) => `<tr><td class="tx"><b>${t}</b></td><td class="num"><b>${f(c[k])}</b></td><td class="num">${f(p[k])}</td></tr>`).join('')}</tbody></table>`);
  const tbl = (rows?: any, first?: any) => `<table class="wkl-tbl mr-tbl mr-mini"><thead><tr><th>${first}</th><th>الاستبيانات</th><th>NPS</th><th>الرضا العام</th><th>النظافة</th><th>الموظفون</th><th>الطعام</th><th>القيمة</th><th>مروّجون</th><th>منتقدون</th></tr></thead><tbody>
    ${rows.map(([t, r]: any) => `<tr><td class="tx"><b>${esc(t)}</b></td><td class="num">${r.n}</td><td class="num"><b>${sg(r.nps)}</b></td><td class="num">${f(r.overall)}</td><td class="num">${f(r.clean)}</td><td class="num">${f(r.staff)}</td><td class="num">${f(r.food)}</td><td class="num">${f(r.value)}</td><td class="num">${r.pro}</td><td class="num">${r.det}</td></tr>`).join('')}</tbody></table>`;
  page(head('حسب مصدر الحجز والفندق') + (d.bySrc.length ? `<h3 class="wkl-h3">حسب مصدر الحجز</h3>${tbl(d.bySrc, 'مصدر الحجز')}` : '') + (d.byHotel.length > 1 ? `<h3 class="wkl-h3">حسب الفندق</h3>${tbl(d.byHotel, 'الفندق')}` : '')
    + `<p class="mr-qr">NPS = نسبة المروّجين (9–10) − نسبة المنتقدين (0–6). فوق +50 ممتاز، من 0 إلى 50 جيد، وتحت 0 يحتاج تدخّلاً.</p>`);
  if (d.neg.length || d.pos.length){ const q = (s?: any, neg?: any) => `<blockquote class="mr-q${neg ? ' neg' : ''}">«${esc(s.comment.trim().slice(0, 170))}»<small>${esc(hName(s.hotel))}${s.room ? ' · غرفة ' + esc(s.room) : ''} · ${esc(svSrc(s.src))} · <bdi>${s.nps}/10</bdi></small></blockquote>`;
    page(head('من تعليقات النزلاء') + `<div class="mr-cols">${d.neg.length ? `<div><h3 class="wkl-h3">ما يحتاج تحسين</h3>${d.neg.map((s?: any) => q(s, true)).join('')}</div>` : ''}${d.pos.length ? `<div><h3 class="wkl-h3">ما أعجب النزلاء</h3>${d.pos.map((s?: any) => q(s, false)).join('')}</div>` : ''}</div>`); }
  return pages.join('');
}
// the same report from the Reports page: pick the month and booking source, download it or email it to the head
export function gvrForm(){
  const ms = [...new Set(S.surveys.map((s?: any) => (s.at || '').slice(0, 7)).filter(Boolean).concat(today().slice(0, 7)))].sort().reverse(), b = bossCfg();
  window.__hqiModal.open('gvr'); // [react-modal] src/modals/MessageModals.tsx
}
export async function gvrSend(btn?: any){
  const to = $('#gr_be').value.trim().toLowerCase(), st = $('#gr_st');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)){ st.innerHTML = '<b class="bad">اكتبي إيميل الرئيس بشكل صحيح</b>'; return; }
  if (!G.OTPCFG.mail){ st.innerHTML = '<b class="bad">فعّلي الإرسال بالإيميل أولاً من «الحساب ← الدخول والرسائل»</b>'; return; }
  const m = GV.m, src = GV.src, d = gvData(m, src), c = d.cur, old = btn.innerHTML; btn.disabled = true; btn.textContent = 'جارٍ التجهيز والإرسال…';
  const host = document.createElement('div'); host.className = 'export-host'; host.innerHTML = gvPapers(m, src); document.body.appendChild(host);
  try { const blob = await nodesToPdf([...host.querySelectorAll('.paper')], '', true, true), boss = bossCfg(), lbl = src ? ' · ' + srcName(src) : '';
    try { await ST.DB.collection('settings').doc('lists').set({ boss:{ ...boss, email:to } }, ({ mergeFields:['boss'] } as any)); } catch {}
    await worker('/mail/send', { to:[to], subject:`تقرير صوت النزيل – ${monthName(m)}${lbl}`.slice(0, 200),
      text:`${boss.name ? 'سعادة ' + boss.name + ' المحترم،' : 'السلام عليكم،'}\n\nمرفق تقرير صوت النزيل لشهر ${monthName(m)}${lbl}.\n\n• استبيانات مكتملة: ${c.n}\n• مؤشر التوصية NPS: ${c.nps == null ? '—' : (c.nps > 0 ? '+' : '') + c.nps}\n• الرضا العام: ${c.overall ?? '—'} من 5\n• المروّجون: ${c.pro} · المنتقدون: ${c.det}\n\nمع التحية،\n${ST.ME.name || ''}${signTitle() ? '\n' + signTitle() : ''}`,
      attachment:{ name:`تقرير صوت النزيل ${m}.pdf`, b64:await blobB64(blob), type:'application/pdf' } }, await ST.AUTH.currentUser.getIdToken());
    closeModal(); toast('أُرسل تقرير صوت النزيل إلى ' + to); }
  catch (e){ st.innerHTML = `<b class="bad">${esc(e?.message && /[؀-ۿ]/.test(e.message) ? e.message : 'تعذّر الإرسال' + (e?.code ? ' (' + e.code + ')' : ''))}</b>`; }
  finally { host.remove(); btn.disabled = false; btn.innerHTML = old; }
}
export async function gvPdf(){
  const host = document.createElement('div'); host.className = 'export-host'; host.innerHTML = gvPapers(GV.m, GV.src); document.body.appendChild(host);
  try { await Promise.all([...host.querySelectorAll('img')].map((im?: any) => im.complete ? 0 : new Promise((r?: any) => { im.onload = im.onerror = r; })));
    await nodesToPdf([...host.querySelectorAll('.paper')], `تقرير صوت النزيل ${GV.m}${GV.src ? ' - ' + srcName(GV.src) : ''}`, true); }
  finally { host.remove(); }
}
export async function gvXlsx(){
  await loadLib(LIBS.xlsx); const X = window.XLSX, d = gvData(GV.m, GV.src);
  const rows: any[] = [['التاريخ', 'الفندق', 'الغرفة', 'مصدر الحجز', 'النزيل', 'الجوال', 'التوصية (0–10)', 'التصنيف', 'الرضا العام', 'النظافة', 'الموظفون', 'الطعام', 'القيمة', 'التعليق', 'اللغة'],
    ...d.L.slice().sort((a?: any, b?: any) => (a.at || '').localeCompare(b.at || '')).map((s?: any) => [(s.at || '').slice(0, 10), hName(s.hotel), s.room || '', svSrc(s.src), s.guestName || '', s.guestPhone || '', s.nps, s.nps >= 9 ? 'مروّج' : s.nps >= 7 ? 'محايد' : 'منتقد',
      s.overall || '', s.clean || '', s.staff || '', s.food || '', s.value || '', s.comment || '', (({ ar:'عربي', en:'إنجليزي', tr:'تركي', ur:'أردو' } as any))[s.lang] || ''])];
  const ws = X.utils.aoa_to_sheet(rows); ws['!cols'] = [{ wch:11 }, { wch:18 }, { wch:7 }, { wch:16 }, { wch:18 }, { wch:14 }, { wch:9 }, { wch:9 }, { wch:8 }, { wch:8 }, { wch:8 }, { wch:8 }, { wch:8 }, { wch:50 }, { wch:8 }]; ws['!views'] = [{ RTL:true }];
  const wb = X.utils.book_new(); wb.Workbook = { Views:[{ RTL:true }] }; X.utils.book_append_sheet(wb, ws, 'الاستبيانات');
  X.writeFile(wb, `صوت النزيل ${GV.m}${GV.src ? ' - ' + srcName(GV.src) : ''}.xlsx`);
}
// clicking a change in the platform card: the week's reviews for that platform, those about the category first
export const CAT_KW: any[] = [[/نظاف|Clean/i, /نظاف|وسخ|متسخ|غبار|رائح|حشر|clean|dirt/i], [/موقع|Location/i, /موقع|قريب|بعيد|الحرم|مشي|location/i], [/طاقم|خدمة|Service|Staff/i, /موظف|خدم|استقبال|تعامل|staff|service/i],
  [/قيمة|السعر|Value/i, /قيم|سعر|غالي|price|value/i], [/راحة|نوم|Sleep|Comfort/i, /راح|نوم|سرير|إزعاج|ازعاج|صوت|تكييف|مكيف|sleep|noise|bed/i], [/مرافق|Rooms|غرف/i, /مرافق|غرف|حمام|صيان|مصعد|مسبح|room|bath/i], [/واي|Wi/i, /واي|انترنت|إنترنت|wifi|wi-fi/i]];
export function pfWhy(pf?: any, cat?: any){ window.__hqiModal.open('pfWhy', { pf, cat }); } // [react-modal] src/modals/ReviewModals.tsx
