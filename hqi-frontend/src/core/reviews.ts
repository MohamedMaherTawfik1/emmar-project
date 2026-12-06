/* eslint-disable @typescript-eslint/no-explicit-any */
/*
 * Reviews: the daily entry per hotel, the impact of each review, platform readings, sentiment, rating goals, and the weekly and daily review reports.
 *
 * Moved from the legacy app.legacy.js (tools/carve.cjs) and still loosely typed (tsconfig.core.json): parameters
 * are `any`, and `as any` marks the places that need a real type.
 */

import { CAT_DEPT } from './training';
import { ciDate } from './complaints';
import { closeModal, opt, toast } from './messaging';
import { can } from './accounts';
import { LIBS, cwDay, cwLabel, grBody, grData, loadLib, nodesToPdf, paperHead } from './reports';
import { cwSat, toJpeg, urlData } from './rounds';
import { addDays } from './tasks';
import { r1, shiftMonth } from './kpi';
import { blobB64, ccGeneric, ccReq, ccState, defScale, pfEach, scoreTxt } from './guests';
import { SVC_URL } from '../data/backend';
import { RAW, S } from '../data/collections';
import { state as ST } from '../data/session';
import { aiErrMsg, aiGenerate } from './aiFiles';
import { L, appName, brandName, dayDiff, fDate, fDateY, fTime, logoImg, newId, repLogo } from './base';
import { PLATFORMS, hName, hotels, isNeg } from './domain';
import { $, GQ, esc, icon, pad, parseD, today, ymd } from './format';
import { F, fullRender, updateView } from './nav';
import { cfgOk, guestDB, photoSrc, save, toDataUrl } from './session';
import { G } from './state';

/* ---------- daily review entry per hotel ---------- */
export function trackStart(){
  const ds: any[] = [...S.reviews.map((r?: any) => r.enteredOn).filter(Boolean), ...(S.reviewLog || ([] as any[])).filter((x?: any) => x.kind !== 'snap').map((x?: any) => x.date)];
  return ds.length ? ds.sort()[0] : today();
}
export function revEntry(hid?: any, d?: any){
  if (d < trackStart()) return { k:'na', cls:'neu', sym:'·', label:'قبل بدء المتابعة' };
  const n = S.reviews.filter((r?: any) => r.hotel === hid && r.enteredOn === d).length;
  const log = (S.reviewLog || ([] as any[])).find((x?: any) => x.id === `${d}_${hid}`);
  if (n) return { k:'ok', cls:'ok', sym:'✓', label:`أُدخل ${n} ${n === 1 ? 'تقييم' : 'تقييمات'}` };
  if (log?.none) return { k:'none', cls:'ok', sym:'—', label:'لا تقييمات جديدة', by:log.byName };
  if (d < today()) return { k:'miss', cls:'bad', sym:'✗', label:'لم يُدخل' };
  return { k:'pending', cls:'warn', sym:'•', label:'لم يُدخل بعد' };
}
export const pendingHotels = () => hotels().filter((h?: any) => revEntry(h.id, today()).k === 'pending');
export function renderNotice(){ window.__hqiShell.paint('notice'); } // [react-shell] src/shell/Rail.tsx (Notice)
/* Rating goals per hotel and platform: current score and review count, target and deadline → how many new reviews are needed.
   Stored in settings/lists.ratingGoals = { hotelId: { platform: { cur, n, target, by, since } } }.
   Reviews logged in the site after «since» move the estimate forward automatically. */
export const ratingGoals = () => ((RAW.settings || ([] as any[])).find((x?: any) => x.id === 'lists') || ({} as any)).ratingGoals || ({} as any);
// how each platform turns reviews into its score (shown under the platform in «أهداف التقييم»)
export const PF_RULE: Record<string, any> = { Google:'متوسط كل التقييمات منذ البداية، ويُعرض مقرّباً لخانة عشرية واحدة',
  Booking:'منذ 2025 التقييمات الأحدث تأخذ وزناً أكبر والأقدم وزناً أقل، فالعدد هنا أقصى تقدير وقد يكفي أقل منه',
  Agoda:'متوسط التقييمات التي يحسبها الموقع (العدد الظاهر بجانب الدرجة)، والحساب تقديري',
  Tripadvisor:'يعطي وزناً أكبر للتقييمات الحديثة وعددها، فالحساب تقريبي' };
export function rgCalc(g?: any, pf?: any, hid?: any){
  const S = defScale(pf), R = Number(g.cur), T = Number(g.target);
  if (!(R > 0) || !(T > 0)) return null;
  // the review count when the goal was set: the saved one, unless the first daily reading after the goal shows it was entered wrong (e.g. 200 when the platform had 11,000)
  const fcSn = snapsOf(hid).filter((x?: any) => x.date >= (g.since || '9999') && Number(x.pf?.[pf]?.count) > 0)[0], fc = fcSn ? Number(fcSn.pf[pf].count) : 0, N0 = Number(g.n) || 0;
  const N = fc && (!(N0 > 0) || Math.abs(fc - N0) > Math.max(50, fc * 0.05)) ? fc : N0;
  // a review's score on the platform's scale (the score as entered, or the stars when only stars were entered)
  const rv = (r?: any) => Number(r.score) > 0 ? Number(r.score) * S / (Number(r.scoreMax) || S) : Number(r.stars) * S / 5;
  const nw = (RAW.reviews || ([] as any[])).filter((r?: any) => r.hotel === hid && r.platform === pf && (r.date || '') >= (g.since || '9999') && (Number(r.score) > 0 || Number(r.stars) > 0));
  const sum = nw.reduce((a?: any, r?: any) => a + rv(r), 0);
  let est = N > 0 ? (R * N + sum) / (N + nw.length) : R, tot = N + nw.length;
  // the daily platform readings since the goal was set: the latest reading's rating and total replace the estimate
  const since = g.since || '9999', snaps = snapsOf(hid).filter((x?: any) => x.date >= since && x.pf?.[pf]);
  let lastSn = snaps.filter((x?: any) => Number(x.pf[pf].score) > 0).slice(-1)[0];
  // the platforms show one decimal, so a reading that still shows the starting score tells nothing new: the reviews entered keep the estimate then
  if (lastSn && Number(lastSn.pf[pf].score) === R) lastSn = null;
  if (lastSn){ est = Number(lastSn.pf[pf].score); if (Number(lastSn.pf[pf].count) > 0) tot = Number(lastSn.pf[pf].count);
    // reviews entered after the latest reading move the estimate on from it (the reading's own day is already inside its score)
    const after = nw.filter((r?: any) => (r.date || '') > lastSn.date); if (after.length && tot > 0){ est = (est * tot + after.reduce((a?: any, r?: any) => a + rv(r), 0)) / (tot + after.length); tot += after.length; } }
  // a platform may show only a few new reviews a day (Google shows 5): the rise in the platform's total count since the goal counts too, whichever is larger
  const lastCnt = snaps.filter((x?: any) => Number(x.pf[pf].count) > 0).slice(-1)[0], platGain = lastCnt && N > 0 ? Math.max(0, Number(lastCnt.pf[pf].count) - N) : null;
  const gained = nw.length;   // the reviews entered by hand in the reviews log
  // the platforms show one decimal: the target appears once the real average reaches it minus half a step (4.45 shows as 4.5)
  const Te = T - 0.05, done = est >= Te - 1e-9, impossible = !done && Te >= S;
  const needAt = (v?: any) => (!done && N > 0 && v > Te) ? Math.max(1, Math.ceil((Te - est) * tot / (v - Te) - 1e-6)) : null;
  const need0 = !impossible && N > 0 && T > R ? Math.max(1, Math.ceil((Te - R) * N / (S - Te) - 1e-6)) : null;   // needed when the goal was set
  // a newer reading of the score shows what is really left (reviews below the top score pull the average down); without one, the new reviews are counted
  const scoreSince = !!lastSn && lastSn.date > (g.since || '');
  const remaining = done ? 0 : scoreSince || nw.length ? needAt(S) : need0 != null ? Math.max(0, need0 - gained) : null;
  const need = needAt(S), avgNew = S === 5 ? 4.5 : 9.2, need2 = avgNew > T ? needAt(avgNew) : null;
  const days = null, perWeek = null;   // goals have no deadline
  const raw = done ? 100 : need0 ? Math.max(0, Math.min(99, ((scoreSince || nw.length) && remaining != null ? need0 - remaining : gained) / need0 * 100)) : T > R ? Math.max(0, Math.min(100, (est - R) / (T - R) * 100)) : 0;
  const pct = raw > 0 && raw < 10 ? Math.round(raw * 10) / 10 : Math.round(raw);   // a small step still shows (0.3%)
  // the reviews entered in the reviews log since the goal: how many at the top score, and how much they move the score on their own
  const logTop = nw.filter((r?: any) => rv(r) >= S - 1e-9).length, logEff = N > 0 && nw.length ? (R * N + sum) / (N + nw.length) - R : 0, logAvg = nw.length ? sum / nw.length : null;
  return { S, R, N, T, est, scoreSince, added:nw.length, nwList:nw, logTop, logEff, logAvg, done, impossible, need, need2, avgNew, days, perWeek, pct, need0, gained, platGain, remaining, since:g.since || '', lastSn:lastSn?.date || '', tot };
}
// rating goals as plain rows for the weekly and monthly reports
export function rgRows(hotel?: any){ const G = ratingGoals(), out: any[] = [];
  hotels().filter((h?: any) => !hotel || h.id === hotel).forEach((h?: any) => PLATFORMS.forEach((pf?: any) => { const g = G[h.id]?.[pf], c = g && rgCalc(g, pf, h.id); if (!c) return;
    const need = c.done ? 'تحقق الهدف ✓' : c.impossible ? `الهدف أعلى من أقصى درجة (${c.S})` : !c.N ? '—' : c.need0 ? `باقي ${c.remaining} من ${c.need0} تقييم بدرجة ${c.S}/${c.S} (أُضيف ${c.gained})` : `يلزم ${c.need} تقييم بدرجة ${c.S}/${c.S}${c.need2 ? ` أو ${c.need2} بمتوسط ${c.avgNew}` : ''}`;
    out.push({ hotel:h.name, pf, cur:r1(c.est), S:c.S, n:c.tot, target:c.T,  need, perWeek:c.done ? null : c.perWeek, pct:c.pct, done:c.done }); }));
  return out; }

/* ---------- «أثر التقييمات»: how much each review moves a platform's score, how many top reviews undo a bad one, and how long the goal takes ---------- */
export const PF_BAD = (pf?: any) => defScale(pf) === 10 ? 6 : 3;           // a score at or below this is a bad review
export const PF_TYPICAL = (pf?: any) => defScale(pf) === 10 ? 9 : 4.5;     // a realistic good new review
// the new reviews of a platform between two days: the scores entered with the daily readings, else the reviews entered one by one
export function pfNewReviews(hid?: any, pf?: any, from?: any, to?: any){
  // the reviews entered by hand in the reviews log are the only source (old daily counts and scores are no longer used)
  const S = defScale(pf), all = (RAW.reviews || ([] as any[])).filter((r?: any) => r.hotel === hid && r.platform === pf && (r.date || '') >= from && (r.date || '') <= to), list: any[] = [];
  all.forEach((r?: any) => { const v = Number(r.score) > 0 ? Number(r.score) * S / (Number(r.scoreMax) || S) : Number(r.stars) * S / 5; if (v > 0) list.push({ s:Math.round(v * 10) / 10, d:r.date, r }); });
  return { list, count:all.length, days:snapsOf(hid).filter((x?: any) => x.date >= from && x.date <= to && x.pf?.[pf]).length };
}
// reviews of score v cancelled by k reviews of score w, around the average a: k = (a − v) / (w − a)
export const pfUndo = (a?: any, v?: any, w?: any) => w > a && a > v ? Math.ceil((a - v) / (w - a) - 1e-9) : 0;
export function pfImpact(hid?: any, pf?: any){
  const S = defScale(pf), all = snapsOf(hid).filter((x?: any) => x.pf?.[pf]), last = all.filter((x?: any) => Number(x.pf[pf].score) > 0).slice(-1)[0];
  if (!last) return null;
  const est = Number(last.pf[pf].score), tot = Number(all.filter((x?: any) => Number(x.pf[pf].count) > 0).slice(-1)[0]?.pf[pf].count) || 0;
  const t = today(), d7 = ymd(addDays(G.NOW, -6)), d30 = ymd(addDays(G.NOW, -29)), first = all[0].date;
  const w7 = pfNewReviews(hid, pf, d7, t), w30 = pfNewReviews(hid, pf, d30, t);
  const span = Math.max(1, Math.min(30, dayDiff(t, first > d30 ? first : d30) + 1)), rate = w30.count / span;
  const avg = (l?: any) => l.length ? Math.round(l.reduce((a?: any, x?: any) => a + x.s, 0) / l.length * 100) / 100 : null;
  const bal = (l?: any) => Math.round(l.reduce((a?: any, x?: any) => a + (x.s - est), 0) * 10) / 10;
  const bad = w30.list.filter((x?: any) => x.s <= PF_BAD(pf)).sort((a?: any, b?: any) => b.d.localeCompare(a.d));
  const goal = ratingGoals()[hid]?.[pf], T = Number(goal?.target) > 0 ? Number(goal.target) : null, Te = T != null ? T - 0.05 : null, newAvg = avg(w30.list);
  let eta = null;
  if (T != null && tot){
    if (est >= Te) eta = { k:'done' };
    else if (newAvg == null) eta = { k:'nodata' };
    else if (newAvg <= est) eta = { k:'down', newAvg };
    else if (newAvg <= Te) eta = { k:'never', newAvg, needAvg90: Math.round((Te + (Te - est) * tot / Math.max(1, rate * 90)) * 10) / 10 };
    else { const n = Math.ceil((Te - est) * tot / (newAvg - Te)); eta = { k:'ok', n, days: rate > 0 ? Math.ceil(n / rate) : null, newAvg }; }
  }
  return { pf, S, est, tot, last:last.date, rate:Math.round(rate * 10) / 10, w7, w30, avg7:avg(w7.list), avg30:newAvg, bal7:bal(w7.list), bal30:bal(w30.list), bad, T, eta,
    undo: (v?: any) => ({ top:pfUndo(est, v, S), typ:pfUndo(est, v, PF_TYPICAL(pf)) }) };
}
export const pfEtaTxt = (x?: any, fmtDays?: any) => !x.eta ? '' : x.eta.k === 'done' ? '✅ تحقق الهدف'
  : x.eta.k === 'nodata' ? 'أدخلي درجات التقييمات اليومية ليُحسب الوقت'
  : x.eta.k === 'down' ? `🔻 متوسط التقييمات الجديدة ${x.eta.newAvg} أقل من الدرجة الحالية ${x.est}: التقييم ينزل مع الوقت`
  : x.eta.k === 'never' ? `⚠️ بالمعدل الحالي لن يصل الهدف (متوسط الجديدة ${x.eta.newAvg}). يلزم متوسط ${x.eta.needAvg90} على الأقل للوصول خلال 3 أشهر`
  : `✓ بالمعدل الحالي: ${x.eta.n} تقييم${x.eta.days != null ? ` · تقريباً ${fmtDays(x.eta.days)}` : ''}`;
export const fmtDays = (d?: any) => d <= 1 ? 'يوم' : d < 14 ? `${d} أيام` : d < 60 ? `${Math.round(d / 7)} أسابيع` : `${Math.round(d / 30)} أشهر`;
// rows for the reports: one per hotel and platform with a reading
export function impactRows(hotel?: any){ const out: any[] = [];
  hotels().filter((h?: any) => !hotel || h.id === hotel).forEach((h?: any) => PLATFORMS.forEach((pf?: any) => { const x = pfImpact(h.id, pf); if (!x) return; const u = x.undo(1);
    out.push({ hotel:h.name, pf, cur:x.est, S:x.S, n:x.w30.count, rate:x.rate, avg:x.avg30, bal7:x.bal7, bal30:x.bal30, known:x.w30.list.length, undo1:u.top, undoT:u.typ, typ:PF_TYPICAL(pf), bad:x.bad.length, eta:x.T != null ? pfEtaTxt(x, fmtDays) : '' }); }));
  return out; }
export function rgTabs(){
  const tabs = `<div class="seg wk-tabs rg-tabs" role="tablist">${[['goals', 'أهداف التقييم'], ['impact', 'أثر التقييمات']].map(([k, t]: any) => `<button type="button" ${G.RGT === k ? 'aria-pressed="true"' : `data-act="rg-tab" data-t="${k}" aria-pressed="false"`}>${t}</button>`).join('')}</div>`;
  return tabs + (G.RGT === 'impact' ? impactCard() : rgCard());
}
export function impactCard(){
  const hs = hotels().filter((h?: any) => !F.r.hotel || h.id === F.r.hotel), pfs = PLATFORMS.filter((p?: any) => !F.r.pf || p === F.r.pf);
  const blocks = hs.map((h?: any) => { const rows = pfs.map((pf?: any) => pfImpact(h.id, pf)).filter(Boolean); if (!rows.length) return '';
    return `<div class="rg-h"><b>${esc(h.name)}</b></div><div class="tbl-wrap"><table class="rg-t"><thead><tr><th>المنصة</th><th>التقييمات الجديدة (30 يوماً)</th><th>رصيد النقاط</th><th>تعويض تقييم سيئ</th><th>الوصول للهدف</th></tr></thead><tbody>${rows.map((x?: any) => {
      const v1 = x.S === 10 ? 1 : 1, vm = x.S === 10 ? 5 : 3, u1 = x.undo(v1), um = x.undo(vm), pc = (v?: any) => v > 0 ? 'ok-t' : v < 0 ? 'bad-t' : '';
      return `<tr><td><b>${esc(x.pf)}</b><small class="num">الحالي ${x.est} من ${x.S}${x.tot ? ` · ${x.tot} تقييم` : ''}</small></td>
        <td><b class="num">${x.w30.count}</b> تقييم · <span class="num">${x.rate}</span> يومياً${x.avg30 != null ? `<small>متوسط درجتها <b class="num ${x.avg30 >= x.est ? 'ok-t' : 'bad-t'}">${x.avg30}</b> (من ${x.w30.list.length} درجة معروفة)</small>` : '<small>أضيفي التقييمات في سجل التقييمات ليُحسب متوسطها</small>'}</td>
        <td>${x.w30.list.length ? `<bdi dir="ltr" class="num ${pc(x.bal7)}">${x.bal7 > 0 ? '+' : ''}${x.bal7}</bdi> هذا الأسبوع<small class="${pc(x.bal30)}"><bdi dir="ltr" class="num">${x.bal30 > 0 ? '+' : ''}${x.bal30}</bdi> خلال 30 يوماً</small>` : '—'}</td>
        <td>${u1.top ? `تقييم <b class="num">${v1}/${x.S}</b> يحتاج <b class="num">${u1.top}</b> تقييم ${x.S}/${x.S}${u1.typ ? ` أو <span class="num">${u1.typ}</span> بدرجة ${PF_TYPICAL(x.pf)}` : ''}<small>تقييم ${vm}/${x.S} يحتاج <span class="num">${um.top}</span> تقييم ${x.S}/${x.S}</small>` : '—'}</td>
        <td>${x.T != null ? `<small>الهدف ${x.T}</small>${esc(pfEtaTxt(x, fmtDays))}` : '<small class="note">حدّدي هدفاً لهذه المنصة</small>'}</td></tr>`; }).join('')}</tbody></table></div>`; }).join('');
  return `<h2>${icon('chart')}أثر التقييمات<span class="meta">من القراءات اليومية</span></h2>` + (blocks
    ? blocks + `<p class="note" style="margin:8px 0 0">رصيد النقاط: كل تقييم يضيف أو يخصم بقدر بُعده عن الدرجة الحالية (في Booking عند 7.2: تقييم 10 = +2.8، وتقييم 1 = −6.2). الموجب يعني أن التقييم يرتفع. في Booking وTripadvisor تأخذ التقييمات الأحدث وزناً أكبر، فالأرقام تقديرية؛ Google متوسط عادي فحسابها دقيق.</p>`
    : `<div class="empty">أدخلي المؤشرات اليومية للمنصات (التقييم العام وعدد التقييمات) وأضيفي التقييمات في سجل التقييمات ليظهر أثرها هنا.</div>`);
}
// recent bad reviews and what it takes to undo each (last 7 days)
export function badImpactAlerts(){
  const out: any[] = [], since = ymd(addDays(G.NOW, -6));
  hotels().filter((h?: any) => !F.r.hotel || h.id === F.r.hotel).forEach((h?: any) => PLATFORMS.filter((p?: any) => !F.r.pf || p === F.r.pf).forEach((pf?: any) => { const x = pfImpact(h.id, pf); if (!x) return;
    const g: Record<string, any> = {}; x.bad.filter((b?: any) => b.d >= since).forEach((b?: any) => { const k = b.d + '|' + b.s; g[k] = (g[k] || 0) + 1; });
    Object.entries(g).forEach(([k, n]: any) => { const [d, v] = k.split('|'), u = x.undo(Number(v));
      out.push({ d, pf, hotel:h.id, v:Number(v), S:x.S, n, top:u.top * n, typ:u.typ * n, typS:PF_TYPICAL(pf), rate:x.rate }); }); }));
  return out.sort((a?: any, b?: any) => b.d.localeCompare(a.d));
}
// a score effect: three decimals, and a tiny one reads «أقل من 0.001» instead of «-0.000»
export const effTxt = (e?: any) => Math.abs(e) < 0.0005 ? (e >= 0 ? '+' : '−') + 'أقل من 0.001' : (e > 0 ? '+' : '') + e.toFixed(3);
// a week runs Saturday to Friday, like the weekly complaints report
export const rvWeeks = () => Array.from({ length:12 }, (_?: any, i?: any) => ymd(addDays(cwSat(G.NOW), -7 * i)));
export const wkLabel = (w?: any, i?: any) => i === 0 ? 'هذا الأسبوع' : i === 1 ? 'الأسبوع الماضي' : `${cwDay(w)} – ${cwDay(ymd(addDays(parseD(w), 6)))}`;
export const wkRange = (w?: any) => { if (!w) return null; const t = ymd(addDays(parseD(w), 6)); return { from:w, to:t > today() ? today() : t }; };
// one platform's reviews in a period and how they move its score: count, top score, below, average, effect
export function rvStat(hid?: any, pf?: any, from?: any, to?: any, c?: any){
  const S = defScale(pf), rv = (r?: any) => Number(r.score) > 0 ? Number(r.score) * S / (Number(r.scoreMax) || S) : Number(r.stars) * S / 5;
  const list = (RAW.reviews || ([] as any[])).filter((r?: any) => r.hotel === hid && r.platform === pf && (r.date || '') >= from && (r.date || '') <= to);
  const sc = list.filter((r?: any) => rv(r) > 0), sum = sc.reduce((a?: any, r?: any) => a + rv(r), 0), avg = sc.length ? sum / sc.length : null;
  const base = c ? c.est : null, tot = c ? c.tot : 0, eff = base != null && tot > 0 && sc.length ? (base * tot + sum) / (tot + sc.length) - base : 0;
  return { S, list, n:list.length, top:sc.filter((r?: any) => rv(r) >= S - 1e-9).length, below:sc.filter((r?: any) => rv(r) < S - 1e-9).length, neg:list.filter(isNeg).length, avg, eff };
}
export function rgLogBox(c?: any, pf?: any, hid?: any){
  const wr = wkRange(F.r.wk);
  if (wr){ const w = rvStat(hid, pf, wr.from, wr.to, c), lbl = `${esc(fDate(wr.from))} – ${esc(fDate(wr.to))}`;
    return `<details class="rg-log"><summary>${w.n ? `في الأسبوع (${lbl}): <b class="num">${w.n}</b> تقييم (<span class="num">${w.top}</span> بدرجة ${w.S}/${w.S}${w.below ? ` · <span class="num">${w.below}</span> أقل` : ''}) · متوسطها <span class="num">${w.avg == null ? '—' : r1(w.avg)}</span> · أثرها <span class="num ${w.eff >= 0 ? 'ok-t' : 'bad-t'}">${effTxt(w.eff)}</span>` : `لا توجد تقييمات ${esc(pf)} في الأسبوع ${lbl}`} <u>عرض التقييمات</u></summary>${w.n ? rgTbl(w.list) : '<p class="note">لم تُدخل تقييمات لهذه المنصة في هذا الأسبوع.</p>'}</details>`; }
  return `<details class="rg-log"><summary>${c.added ? `من سجل التقييمات: <b class="num">${c.added}</b> تقييم (<span class="num">${c.logTop}</span> بدرجة ${c.S}/${c.S}${c.added - c.logTop ? ` · <span class="num">${c.added - c.logTop}</span> أقل` : ''}) · متوسطها <span class="num">${r1(c.logAvg)}</span> · أثرها <span class="num ${c.logEff >= 0 ? 'ok-t' : 'bad-t'}">${effTxt(c.logEff)}</span>` : `لا توجد تقييمات ${esc(pf)} في السجل منذ ${esc(fDate(c.since || today()))}`} <u>عرض التقييمات</u></summary>${rgLogList(c, pf, hid)}</details>`;
}
export const rgTbl = (list?: any, n?: any) => `<div class="tbl-wrap"><table class="sla-t"><thead><tr><th>التاريخ</th><th>المنصة</th><th>التقييم</th><th>الملاحظة</th></tr></thead><tbody>${list.slice().sort((a?: any, b?: any) => (b.date || '').localeCompare(a.date || '')).slice(0, n || 999).map((r?: any) => `<tr><td class="num">${esc(fDate(r.date))}</td><td>${esc(r.platform || '')}</td><td class="num">${esc(scoreTxt(r))}</td><td>${esc((r.note || '').slice(0, 120))}</td></tr>`).join('')}</tbody></table></div>`;
// the reviews behind a goal row; when none match, show what is in the log for this hotel so the reason (date or platform name) is visible
export function rgLogList(c?: any, pf?: any, hid?: any){
  const row = (r?: any) => `<tr><td class="num">${esc(fDate(r.date))}</td><td>${esc(r.platform || '')}</td><td class="num">${esc(scoreTxt(r))}</td><td>${esc((r.note || '').slice(0, 120))}</td></tr>`;
  const tbl = (list?: any, n?: any) => `<div class="tbl-wrap"><table class="sla-t"><thead><tr><th>التاريخ</th><th>المنصة</th><th>التقييم</th><th>الملاحظة</th></tr></thead><tbody>${list.slice().sort((a?: any, b?: any) => (b.date || '').localeCompare(a.date || '')).slice(0, n || 999).map(row).join('')}</tbody></table></div>`;
  if (c.nwList.length) return tbl(c.nwList);
  const all = (RAW.reviews || ([] as any[])).filter((r?: any) => r.hotel === hid), same = all.filter((r?: any) => r.platform === pf), since = c.since || today();
  if (!all.length) return '<p class="note">لا توجد أي تقييمات مسجلة لهذا الفندق في سجل التقييمات.</p>';
  if (same.length) return `<p class="note">توجد <span class="num">${same.length}</span> تقييمات ${esc(pf)} لكن تاريخها قبل بداية الهدف (${esc(fDate(since))})${same.some((r?: any) => !(Number(r.score) > 0 || Number(r.stars) > 0)) ? ' أو بدون درجة' : ''}. عدّلي «بداية الهدف» في نموذج الهدف لتاريخ أقدم لتُحسب.</p>` + tbl(same, 10);
  return `<p class="note">لا توجد أي تقييمات ${esc(pf)} مسجلة لهذا الفندق في سجل التقييمات.</p>`;
}
export function rgCard(){
  const G = ratingGoals(), hs = hotels().filter((h?: any) => !F.r.hotel || h.id === F.r.hotel), edit = can('checklists');
  const blocks = hs.map((h?: any) => {
    const rows = PLATFORMS.map((pf?: any) => { const g = G[h.id]?.[pf]; const c = g && rgCalc(g, pf, h.id); return c ? [pf, g, c] : null; }).filter(Boolean);
    if (!rows.length) return '';
    return `<div class="rg-h"><b>${esc(h.name)}</b></div><div class="tbl-wrap"><table class="rg-t"><thead><tr><th>المنصة</th><th>الحالي</th><th>الهدف</th><th>المطلوب للوصول</th><th style="width:22%">التقدم</th></tr></thead><tbody>${rows.map(([pf, g, c]: any) => {
      const st = c.done ? `<span class="pill ok">${icon('check')}تحقق الهدف</span>` : c.impossible ? `<span class="pill bad">الهدف أعلى من أقصى درجة (${c.S})</span>` : !c.N ? '<span class="note">أدخل عدد التقييمات الحالي</span>'
        : c.need0 ? `باقي <b class="num">${c.remaining}</b> من <span class="num">${c.need0}</span> تقييم بدرجة ${c.S}/${c.S}${c.perWeek ? ` · <span class="num">${c.perWeek}</span> أسبوعياً` : ''}<small>أُدخل <span class="num">${c.gained}</span> تقييم في السجل منذ ${esc(fDate(c.since || today()))}${c.platGain != null && c.platGain !== c.gained ? ` · زاد عددها في المنصة <span class="num">${c.platGain}</span>` : ''}${c.scoreSince ? ' · الباقي محسوب من آخر قراءة للدرجة' : ''}</small>${c.need2 ? `<small>أو <span class="num">${c.need2}</span> تقييم بمتوسط ${c.avgNew}</small>` : ''}`
        : `<b class="num">${c.need}</b> تقييم بدرجة ${c.S}/${c.S}${c.perWeek ? ` · <span class="num">${c.perWeek}</span> أسبوعياً` : ''}${c.need2 ? `<small>أو <span class="num">${c.need2}</span> تقييم بمتوسط ${c.avgNew}</small>` : ''}`;
      return `<tr><td><button type="button" class="rg-pf" data-rgpf="${esc(pf)}" data-rgh="${esc(h.id)}" title="عرض تقييمات ${esc(pf)} فقط">${esc(pf)}</button><small class="note" style="display:block;max-width:220px;white-space:normal">${esc(PF_RULE[pf] || '')}</small></td><td><b class="num">${r1(c.est)}</b><small class="num">من ${c.S} · ${c.tot} تقييم${c.tot > c.N ? ` (+${c.tot - c.N})` : ''}</small></td><td><b class="num">${c.T}</b></td><td>${st}</td>
        <td><div class="rg-bar"><i style="width:${c.pct}%"></i></div><small class="num">${c.pct}% · بدأ من ${c.R}${c.lastSn ? ` · آخر قراءة ${esc(fDate(c.lastSn))}` : ''}</small>
          ${rgLogBox(c, pf, h.id)}</td></tr>`; }).join('')}</tbody></table></div>`;
  }).join('');
  return `<h2>${icon('flag')}أهداف التقييم${edit ? `<button class="btn sm pri" data-act="rg-edit" style="margin-inline-start:auto">${icon('edit')}تحديد الأهداف</button>` : ''}</h2>` +
    (blocks || `<div class="empty">لم تُحدَّد أهداف بعد.${edit ? ' اضغط «تحديد الأهداف» وأدخل تقييم كل فندق الحالي على كل منصة والهدف والمدة.' : ''}</div>`);
}
export function rgForm(hid?: any){
  const hs = hotels(); hid = hid || F.r.hotel || hs[0]?.id; const G = ratingGoals()[hid] || ({} as any);
  window.__hqiModal.open('rg', { hid }); // [react-modal] src/modals/ReviewModals.tsx
  $('#rg_h').addEventListener('change', (e?: any) => rgForm(e.target.value));
}
export async function rgSave(){
  const hid = $('#rg_h').value, all = JSON.parse(JSON.stringify(ratingGoals())), old = all[hid] || ({} as any), nx: Record<string, any> = {};
  for (const pf of PLATFORMS){
    const v = (k?: any) => $(`[data-rg="${pf}"][data-k="${k}"]`).value.trim(), S = defScale(pf);
    const g: Record<string, any> = { cur:v('cur') === '' ? '' : Number(v('cur')), n:v('n') === '' ? '' : Math.round(Number(v('n'))), target:v('target') === '' ? '' : Number(v('target')) };
    if (g.cur === '' && g.target === '') continue;
    if (!(g.cur > 0 && g.cur <= S) || !(g.target > 0 && g.target <= S)){ $('#rg_s').textContent = `${pf}: التقييم الحالي والهدف بين 0 و ${S}`; $('#rg_s').style.color = 'var(--bad)'; return; }
    const o = old[pf] || ({} as any);
    g.since = $('#rg_since')?.value || ((o.since && o.cur === g.cur && o.n === g.n) ? o.since : today());
    nx[pf] = g;
  }
  if (Object.keys(nx).length) all[hid] = nx; else delete all[hid];
  try { await ST.DB.collection('settings').doc('lists').set({ ratingGoals:all }, ({ mergeFields:['ratingGoals'] } as any)); closeModal(); toast('حُفظت أهداف التقييم'); }
  catch (e){ $('#rg_s').textContent = 'تعذّر الحفظ: ' + (e.code || e.message || ''); $('#rg_s').style.color = 'var(--bad)'; }
}

/* ---------- daily platform readings: overall score, total reviews and category scores, like the «Daily Fluctuation Report» ----------
   stored in reviewLog as { kind:'snap', date, hotel, pf:{ Booking:{ score, count, cats:{ النظافة:8.3 … } } } }, id snap_<date>_<hotel> */
export const PF_CATS: Record<string, any> = { Google:[], Booking:['النظافة', 'الراحة', 'المرافق', 'الموقع', 'طاقم العمل', 'القيمة مقابل المال', 'واي فاي مجاني'],
  Agoda:['النظافة', 'المرافق', 'الموقع', 'الخدمة', 'الجودة مقابل السعر'], Tripadvisor:['الموقع', 'الغرف', 'القيمة', 'النظافة', 'الخدمة', 'جودة النوم'] };
export const CAT_EN: Record<string, any> = { location:'الموقع', rooms:'الغرف', value:'القيمة', cleanliness:'النظافة', service:'الخدمة', 'sleep quality':'جودة النوم', staff:'طاقم العمل', facilities:'المرافق', comfort:'الراحة', 'value for money':'القيمة مقابل المال', 'free wifi':'واي فاي مجاني', wifi:'واي فاي مجاني' };
// a category name read from a screenshot (Arabic or English) → the name used in the form
export function catName(pf?: any, k?: any){ const t = String(k || '').trim(), en = CAT_EN[t.toLowerCase()], cats = PF_CATS[pf] || ([] as any[]);
  if (pf === 'Booking' && /^value$/i.test(t)) return 'القيمة مقابل المال'; if (pf === 'Agoda' && /value/i.test(t)) return 'الجودة مقابل السعر'; if (pf === 'Agoda' && /staff|service/i.test(t)) return 'الخدمة';
  return cats.find((c?: any) => c === t || c === en) || cats.find((c?: any) => t.includes(c) || c.includes(t)) || ''; }
export const snapsOf = (hid?: any) => (S.reviewLog || ([] as any[])).filter((x?: any) => x.kind === 'snap' && x.pf && (!hid || x.hotel === hid)).sort((a?: any, b?: any) => a.date.localeCompare(b.date));
export const snapAt = (hid?: any, d?: any) => { const l = snapsOf(hid).filter((x?: any) => x.date <= d); return l[l.length - 1] || null; };
export const pctS = (v?: any, sc?: any) => v == null ? null : Math.round(v / sc * 1000) / 10;
export function snapForm(hid?: any, date?: any){
  const hs = hotels(); hid = hid || F.r.hotel || hs[0]?.id; date = date || today();
  const base = snapAt(hid, date), own = base && base.date === date;
  window.__hqiModal.open('snap', { hid, date }); // [react-modal] src/modals/MessageModals.tsx
  const re = () => snapForm($('#sn_h').value, $('#sn_d').value);
  $('#sn_h').addEventListener('change', re); $('#sn_d').addEventListener('change', re);
  SNAI.imgs = []; SNAI.pdfs = []; SNAI.days = null;
  const thumbs = () => { $('#sn_th').innerHTML = SNAI.imgs.map((x?: any, i?: any) => `<span class="thumb" style="cursor:default"><img src="${x}" alt="صورة ${i + 1}"></span>`).join('') + SNAI.pdfs.map((p?: any) => `<span class="chip">${icon('note')}${esc(p.name)}</span>`).join(''); $('#sn_go').disabled = !(SNAI.imgs.length || SNAI.pdfs.length); };
  const addImg = async (file?: any) => { try {
      if (/pdf$/i.test(file.type) || /\.pdf$/i.test(file.name || '')){ if (file.size > 15e6){ toast('ملف PDF أكبر من 15 ميغا'); return; } SNAI.pdfs.push({ name:file.name || 'PDF', b64:await blobB64(file) }); }
      else SNAI.imgs.push(await toDataUrl(file, 1600, 0.82));
      thumbs(); } catch { toast('تعذّر قراءة الملف'); } };
  $('#sn_f').addEventListener('change', (e?: any) => { [...e.target.files].forEach(addImg); e.target.value = ''; });
  $('#modalRoot').onpaste = (e?: any) => { if (!$('#sn_th')) return; const its = [...(e.clipboardData?.items || ([] as any[]))].filter((i?: any) => i.type.startsWith('image/')); if (its.length){ e.preventDefault(); its.forEach((i?: any) => addImg(i.getAsFile())); } };
}
// the scores given on a day: [{ s:score, n:people }] ⇄ text «10×1، 9×6، 1»
export const scTxt = (l?: any) => (l || ([] as any[])).map((x?: any) => x.n > 1 ? `${x.s}×${x.n}` : `${x.s}`).join('، ');
export function scParse(t?: any, S?: any){ const out: any[] = [];
  String(t || '').replace(/[٠-٩]/g, ((d?: any) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d) as any)).split(/[,،;\s]+/).filter(Boolean).forEach((tok?: any) => { const m = tok.match(/^(\d+(?:\.\d+)?)(?:\s*[x×*]\s*(\d+))?$/i); if (!m) return;
    const sc = Number(m[1]), n = m[2] ? Number(m[2]) : 1; if (sc >= 0 && sc <= S && n > 0 && n < 1000) out.push({ s:sc, n:Math.round(n) }); });
  return out; }
// screenshots of the platforms → the numbers in the form (reviewed before saving)
export const SNAI: Record<string, any> = { imgs:[], pdfs:[], days:null };
export async function snapAi(btn?: any){
  if (!SNAI.imgs.length && !SNAI.pdfs.length){ toast('الصقي صورة شاشة أو أرفقي صورة أو ملف PDF أولاً'); return; }
  const st = $('#sn_as'); btn.disabled = true; const t0 = Date.now(), big = SNAI.pdfs.length > 0; let stage = ''; const tick = () => { if (st.isConnected) st.textContent = `جارٍ القراءة${big ? ' (ملف PDF: عادةً من نصف دقيقة إلى دقيقتين)' : ''}… ${Math.round((Date.now() - t0) / 1000)} ثانية${stage ? ' · ' + stage : ''}`; }; tick(); const iv = setInterval(tick, 1000);
  const prompt = `أنت تقرأ صور شاشة لصفحات تقييم فندق على منصات الحجز. لكل منصة تظهر في الصور استخرج: اسم المنصة (Google أو Booking أو Agoda أو Tripadvisor)، والتقييم العام كما يظهر، وأقصى درجة (10 لـ Booking وAgoda، و5 لـ Google وTripadvisor)، وعدد التقييمات الكلي (مثل 5,098 أو 11,284 reviews أو "حسب 4,432 تقييم")، ودرجات الفئات.
أسماء الفئات بالعربية كما يلي: Booking: ${PF_CATS.Booking.join('، ')}. Agoda: ${PF_CATS.Agoda.join('، ')}. Tripadvisor: ${PF_CATS.Tripadvisor.join('، ')} (Location=الموقع، Rooms=الغرف، Value=القيمة، Cleanliness=النظافة، Service=الخدمة، Sleep Quality=جودة النوم). Google ليس له فئات.
لا تخترع أرقاماً غير ظاهرة، واترك الحقل فارغاً إن لم يظهر.
إذا ظهر رسم بياني يومي لمنصة (مثل «تقييمات Booking اليومية» بتواريخ أسفله)، فاستخرج لكل يوم ظاهر: التاريخ بصيغة YYYY-MM-DD، وعدد التقييمات الجديدة في ذلك اليوم (today). في هذه الرسوم يأتي لكل تقييم عمودان متجاوران: عمود قيمته الدرجة (لا تتجاوز أقصى درجة للمنصة) وعمود قيمته عدد الأشخاص الذين أعطوا هذه الدرجة؛ فعدد التقييمات الجديدة لليوم = مجموع أعداد الأشخاص، واذكر الدرجات في scores بصيغة [{"score":9,"people":6}]. اليوم الذي قيمته 0 فقط معناه لا تقييمات (today = 0). تجاهل عمود AVERAGE.
وإن ظهر تاريخ التقرير (مثل 11 November 2026 في الصفحة الأولى) فأعده في reportDate بصيغة YYYY-MM-DD.
أعد JSON فقط: {"reportDate":"","platforms":[{"platform":"","score":0,"scoreMax":10,"count":0,"cats":{},"days":[{"date":"YYYY-MM-DD","today":0,"scores":[]}]}]}`;
  try {
    const raw = await aiGenerate([prompt, ...SNAI.imgs.map((d?: any) => ({ inlineData:{ mimeType:'image/jpeg', data:d.split(',')[1] } })), ...SNAI.pdfs.map((p?: any) => ({ inlineData:{ mimeType:'application/pdf', data:p.b64 } }))], (t?: any) => { stage = t; tick(); });
    let j; try { j = JSON.parse(raw); } catch { j = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)); }
    const done: any[] = [], days: Record<string, any> = {}; SNAI.sc = {};
    (j.platforms || ([] as any[])).forEach((x?: any) => { const pf = PLATFORMS.find((p?: any) => String(x.platform || '').toLowerCase().replace(/\.com/, '').includes(p.toLowerCase())); if (!pf) return;
      const sc = defScale(pf), ok = (v?: any) => { const n = parseFloat(String(v ?? '').replace(/,/g, '')); return n >= 0 && n <= sc ? n : null; };
      const put = (sel?: any, v?: any) => { const el = document.querySelector(sel); if (el && v != null && v !== ''){ el.value = v; el.classList.add('ai-filled'); } };
      put(`[data-sn="${pf}"][data-k="score"]`, ok(x.score));
      const cnt = parseInt(String(x.count ?? '').replace(/[^\d]/g, ''), 10); if (cnt > 0) put(`[data-sn="${pf}"][data-k="count"]`, cnt);
      Object.entries(x.cats || ({} as any)).forEach(([k, v]: any) => { const name = catName(pf, k); if (name) put(`[data-sn="${pf}"][data-c="${name}"]`, ok(v)); });
      (Array.isArray(x.days) ? x.days : []).forEach((dd?: any) => { const d = /^\d{4}-\d{2}-\d{2}$/.test(dd?.date || '') ? dd.date : ciDate(dd?.date); const n = Math.round(Number(dd?.today));
        if (!d || d > today() || !(n >= 0) || n > 5000) return; (days[d] = days[d] || ({} as any))[pf] = n;
        const scs = (Array.isArray(dd.scores) ? dd.scores : []).map((z?: any) => ({ s:Number(z.score ?? z.s), n:Math.round(Number(z.people ?? z.n ?? 1)) })).filter((z?: any) => z.s >= 0 && z.s <= sc && z.n > 0 && z.n < 1000);
        if (scs.length) ((SNAI.sc = SNAI.sc || ({} as any))[d] = SNAI.sc[d] || ({} as any))[pf] = scs; });
      done.push(pf); });
    // the day open in the form takes its own count; the other days can be saved together
    // the report's own date: the platform figures at its top belong to that day
    const rd = /^\d{4}-\d{2}-\d{2}$/.test(j.reportDate || '') ? j.reportDate : ciDate(j.reportDate || ''); if (rd && rd <= today() && $('#sn_d')) $('#sn_d').value = rd;
    const fd = $('#sn_d').value; PLATFORMS.forEach((p?: any) => { const el = document.querySelector(`[data-sn="${p}"][data-k="today"]`); if (el && days[fd]?.[p] != null){ el.value = days[fd][p]; el.classList.add('ai-filled'); }
      const es = document.querySelector(`[data-sn="${p}"][data-k="scores"]`), sv = SNAI.sc?.[fd]?.[p]; if (es && sv?.length){ es.value = scTxt(sv); es.classList.add('ai-filled'); } });
    SNAI.days = Object.keys(days).length ? days : null; snapDaysPaint();
    st.innerHTML = done.length ? `عُبّئت أرقام: <b>${esc(done.join('، '))}</b>${rd ? ` ليوم <b>${esc(fDate(rd))}</b>` : ''}. راجعيها (الخانات المعبّأة ملوّنة) ثم اضغطي «حفظ».${SNAI.days ? ' الجدول تحت يقارن تقييمات كل يوم في التقرير بما أدخلتِه يدوياً في سجل التقييمات.' : ''}` : 'لم أجد أرقام منصات في الصور. تأكدي أن الصورة تُظهر التقييم العام وعدد التقييمات.';
  } catch (e){ console.warn(e); st.textContent = aiErrMsg(e); }
  finally { btn.disabled = false; clearInterval(iv); }
}
export function snapDaysPaint(){
  const el = $('#sn_days'); if (!el) return; const D = SNAI.days, hid = $('#sn_h').value, fd = $('#sn_d').value;
  if (!D){ el.innerHTML = ''; return; }
  const ds = Object.keys(D).sort(), other = ds.filter((d?: any) => d !== fd);
  const man = (d?: any, p?: any) => (RAW.reviews || ([] as any[])).filter((r?: any) => r.hotel === hid && r.platform === p && r.date === d).length; let miss = 0;
  const rows = ds.map((d?: any) => `<tr><td class="num">${esc(fDate(d))}</td>${PLATFORMS.map((p?: any) => { const n = D[d][p]; if (n == null) return '<td>—</td>'; const m = man(d, p), lack = Math.max(0, n - m); miss += lack;
      return `<td class="num"><b class="${lack ? 'bad-t' : 'ok-t'}">${m}/${n}</b>${SNAI.sc?.[d]?.[p]?.length ? `<small class="note" style="display:block" dir="ltr">${esc(scTxt(SNAI.sc[d][p]))}</small>` : ''}</td>`; }).join('')}</tr>`).join('');
  el.innerHTML = `<div class="tbl-wrap" style="margin-top:8px"><table class="sla-t"><thead><tr><th>اليوم</th>${PLATFORMS.map((p?: any) => `<th>${p}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>
    <p class="note" style="margin:6px 0 0">الرقم = المُدخل يدوياً في سجل التقييمات / الموجود في التقرير. ${miss ? `<b class="bad-t">ناقص <span class="num">${miss}</span> تقييم</b> لم تُدخل بعد؛ أضيفيها من «تقييم يدوي» لتُحسب في المؤشرات والأهداف.` : '<b class="ok-t">كل تقييمات التقرير مُدخلة.</b>'}</p>`;
}
// the other days of a weekly report: only «عدد المقيّمين اليوم» is known for them; an existing day keeps its scores
export async function snapSaveDays(btn?: any){
  const D = SNAI.days, hid = $('#sn_h').value, fd = $('#sn_d').value; if (!D) return;
  btn.disabled = true; let n = 0;
  try { for (const d of Object.keys(D).filter((d?: any) => d !== fd).sort()){
      const ex = snapsOf(hid).find((x?: any) => x.date === d), pf = JSON.parse(JSON.stringify(ex?.pf || ({} as any)));
      PLATFORMS.forEach((p?: any) => { if (D[d][p] == null) return; const scs = SNAI.sc?.[d]?.[p]; pf[p] = { score:null, count:null, cats:{}, ...(pf[p] || ({} as any)), today:D[d][p], ...(scs?.length ? { scores:scs } : {}) }; });
      await save('reviewLog', `snap_${d}_${hid}`, { ...(ex || ({} as any)), kind:'snap', date:d, hotel:hid, pf, by:ex?.by || ST.ME.id || '', byName:ex?.byName || ST.ME.name || '', at:ex?.at || new Date().toISOString(), ...(ex ? { updatedAt:new Date().toISOString() } : {}) }); n++; }
    toast(`حُفظ عدد المقيّمين لـ ${n} ${n === 1 ? 'يوم' : 'أيام'}. راجعي الأرقام ثم احفظي هذا اليوم.`); btn.remove();
  } catch { btn.disabled = false; toast('تعذّر الحفظ'); }
}
export async function snapSave(){
  const hid = $('#sn_h').value, d = $('#sn_d').value, pf: Record<string, any> = {}, st = $('#sn_s');
  if (!d || d > today()){ st.innerHTML = '<b class="bad">اختاري تاريخاً صحيحاً</b>'; return; }
  for (const p of PLATFORMS){ const sc = defScale(p), num = (el?: any) => !el || el.value.trim() === '' ? null : Number(el.value), old = (RAW.reviewLog || ([] as any[])).find((x?: any) => x.id === `snap_${d}_${hid}`)?.pf?.[p] || ({} as any);
    const score = num($(`[data-sn="${p}"][data-k="score"]`)), count = num($(`[data-sn="${p}"][data-k="count"]`)), todayN = num($(`[data-sn="${p}"][data-k="today"]`)), cats: Record<string, any> = {};
    document.querySelectorAll(`[data-sn="${p}"][data-c]`).forEach((el?: any) => { const v = num(el); if (v != null) cats[el.dataset.c] = v; });
    const bad = [score, ...Object.values(cats)].some((v?: any) => v != null && (isNaN(v) || v < 0 || v > sc)); if (bad){ st.innerHTML = `<b class="bad">درجات ${esc(p)} يجب أن تكون بين 0 و${sc}</b>`; return; }
    if (count != null && (isNaN(count) || count < 0)){ st.innerHTML = `<b class="bad">عدد تقييمات ${esc(p)} غير صحيح</b>`; return; }
    if (todayN != null && (isNaN(todayN) || todayN < 0)){ st.innerHTML = `<b class="bad">عدد مقيّمي اليوم في ${esc(p)} غير صحيح</b>`; return; }
    const scs = scParse($(`[data-sn="${p}"][data-k="scores"]`)?.value, sc), scN = scs.reduce((a?: any, x?: any) => a + x.n, 0);
    // the day's reviews are entered once, in the reviews log; a count read earlier from a platform report is kept
    const tN = todayN != null ? Math.round(todayN) : scs.length ? scN : old.today != null ? old.today : null;
    if (score != null || count != null || tN != null || Object.keys(cats).length) pf[p] = { score, count: count == null ? null : Math.round(count), ...(tN != null ? { today:tN } : {}), ...(scs.length ? { scores:scs } : old.scores?.length ? { scores:old.scores } : {}), cats }; }
  if (!Object.keys(pf).length){ st.innerHTML = '<b class="bad">عبّي منصة واحدة على الأقل</b>'; return; }
  closeModal(); SNAI.days = null; SNAI.sc = {}; await save('reviewLog', `snap_${d}_${hid}`, { ...((RAW.reviewLog || ([] as any[])).find((x?: any) => x.id === `snap_${d}_${hid}`) || ({} as any)), kind:'snap', date:d, hotel:hid, pf, by:ST.ME.id || '', byName:ST.ME.name || '', at:new Date().toISOString() }); toast('حُفظت مؤشرات المنصات');
}
// one platform over a period: readings inside it, the reading just before it, averages, change, new reviews and category changes
export function pfPeriod(hid?: any, pf?: any, from?: any, to?: any){
  const sc = defScale(pf), all = snapsOf(hid).filter((x?: any) => x.pf[pf]), inR = all.filter((x?: any) => x.date >= from && x.date <= to);
  if (!inR.length) return null;
  // days saved from a weekly report may carry only the day's new-review count: the score and total come from the last day that has them
  const hasS = (x?: any) => Number(x.pf[pf].score) > 0, before = all.filter((x?: any) => x.date < from && hasS(x)).slice(-1)[0] || all.filter((x?: any) => x.date < from).slice(-1)[0], base = before || inR.find(hasS) || inR[0], last = inR.filter(hasS).slice(-1)[0] || inR[inR.length - 1], B = base.pf[pf], E = last.pf[pf];
  const sv = inR.map((x?: any) => Number(x.pf[pf].score)).filter((x?: any) => x > 0), avg = sv.length ? Math.round(sv.reduce((a?: any, x?: any) => a + x, 0) / sv.length * 100) / 100 : null;
  const days = inR.map((x?: any, i?: any) => { const p = i ? inR[i - 1].pf[pf] : before?.pf[pf]; const c = Number(x.pf[pf].count), pc = p ? Number(p.count) : NaN;
    const own = x.pf[pf].today;
    return { d:x.date, score:x.pf[pf].score, newRev: own != null && own !== '' ? Number(own) : c >= 0 && pc >= 0 && !isNaN(pc) && x.pf[pf].count != null && p.count != null ? Math.max(0, c - pc) : null }; });
  // new reviews = the reviews entered by hand in the reviews log for this hotel and platform within the period
  const nr = (RAW.reviews || ([] as any[])).filter((r?: any) => r.hotel === hid && r.platform === pf && (r.date || '') >= from && (r.date || '') <= to).length;
  const cats = PF_CATS[pf].map((c?: any) => [c, E.cats?.[c] ?? null, B.cats?.[c] ?? null]).filter((x?: any) => x[1] != null);
  const ch = E.score != null && B.score != null ? Math.round((E.score - B.score) * 100) / 100 : null;
  return { pf, sc, cur:E.score ?? null, count:E.count ?? null, pct:pctS(E.score ?? null, sc), avg, avgPct:pctS(avg, sc), ch, chPct: ch == null ? null : Math.round(ch / sc * 1000) / 10, newRev:nr, days, cats,
    hasBase:!!before, n:inR.length, best:cats.slice().sort((a?: any, b?: any) => b[1] - a[1])[0], worst:cats.slice().sort((a?: any, b?: any) => a[1] - b[1])[0], down:cats.filter((c?: any) => c[2] != null && c[1] < c[2]) };
}
export const fmtCh = (v?: any, unit: any = '') => v == null ? '—' : v === 0 ? 'ثابت' : `${v > 0 ? '▲ +' : '▼ '}${v}${unit}`;
export function pfWeekCard(){
  const hs = hotels(), hid = F.r.hotel || hs[0]?.id; if (!hid) return '';
  const weeks = Array.from({ length:8 }, (_?: any, i?: any) => ymd(addDays(cwSat(G.NOW), -7 * i))); if (F.r.wk && weeks.includes(F.r.wk)) G.PFW = F.r.wk; if (!G.PFW || !weeks.includes(G.PFW)) G.PFW = weeks[0];
  const to0 = ymd(addDays(parseD(G.PFW), 6)), to = to0 > today() ? today() : to0;
  const rows = PLATFORMS.map((pf?: any) => pfPeriod(hid, pf, G.PFW, to)).filter(Boolean), edit = can('reviews');
  const chCls = (v?: any) => v == null || v === 0 ? '' : v > 0 ? 'ok' : 'bad';
  const days: any[] = []; for (let d = parseD(G.PFW); ymd(d) <= to; d = addDays(d, 1)) days.push(ymd(d));
  return `<h2>${icon('chart')}المؤشرات اليومية للمنصات — ${esc(hName(hid))}${edit ? `<button class="btn sm pri" data-act="sn-open" style="margin-inline-start:auto">${icon('plus')}إدخال اليوم</button>` : ''}</h2>
    <div class="filters" style="margin-bottom:10px"><label class="fld">الأسبوع<select id="pfwW">${weeks.map((w?: any, i?: any) => `<option value="${w}" ${w === G.PFW ? 'selected' : ''}>${i === 0 ? 'هذا الأسبوع' : `${cwDay(w)} – ${cwDay(ymd(addDays(parseD(w), 6)))}`}</option>`).join('')}</select></label></div>
    ${rows.length ? `<div class="pfw">${rows.map((r?: any) => `<div class="pfw-c"><div class="pfw-h"><b>${esc(r.pf)}</b><span class="num pfw-big">${r.cur ?? '—'}<small>/${r.sc}</small></span><span class="pill ${r.pct >= 90 ? 'ok' : r.pct >= 80 ? 'warn' : 'bad'} num">${r.pct ?? '—'}%</span></div>
        <div class="pfw-k"><span>التغيّر خلال الأسبوع<b class="num ${chCls(r.ch)}"><button type="button" class="pfw-why" data-act="pfw-why" data-pf="${esc(r.pf)}" title="عرض تقييمات الأسبوع">${fmtCh(r.ch)}</button></b></span><span>متوسط الأسبوع<b class="num">${r.avg ?? '—'} · ${r.avgPct ?? '—'}%</b></span><span>تقييمات جديدة<b class="num">${r.newRev ?? '—'}</b></span></div>
        ${r.cats.length ? `<table class="pfw-t"><tbody>${r.cats.map(([c, v, b]: any) => { const d = b == null ? null : Math.round((v - b) * 100) / 100; return `<tr><td>${esc(c)}</td><td class="num"><b>${v}</b></td><td class="num">${pctS(v, r.sc)}%</td><td class="num ${chCls(d)}"><button type="button" class="pfw-why" data-act="pfw-why" data-pf="${esc(r.pf)}" data-c="${esc(c)}" title="عرض تقييمات الأسبوع">${fmtCh(d)}</button></td></tr>`; }).join('')}</tbody></table>` : ''}
        <div class="pfw-days">${days.map((d?: any) => { const x = r.days.find((y?: any) => y.d === d), sn = x ? snapsOf(hid).find((y?: any) => y.date === d) : null, who = sn ? `أدخله: ${sn.byName || '—'}${sn.at ? ' · ' + fDate(sn.at.slice(0, 10)) + ' ' + fTime(sn.at) : ''}` : 'لا يوجد إدخال';
          return `<button type="button" class="${x ? '' : 'miss'}" title="${esc(fDateY(d) + ' · ' + who)}" ${edit ? `data-act="sn-day" data-d="${d}"` : 'disabled'}><i>${esc(new Intl.DateTimeFormat(L, { weekday:'short' }).format(parseD(d)))}</i><b class="num">${x?.score ?? '·'}</b>${(() => { const n = (RAW.reviews || ([] as any[])).filter((rv?: any) => rv.hotel === hid && rv.platform === r.pf && rv.date === d).length; return n ? `<small class="num">+${n}</small>` : ''; })()}</button>`; }).join('')}</div></div>`).join('')}</div>
      <p class="note" style="margin:6px 0 0">اضغطي على أي يوم لرؤية من أدخله وتعديله أو حذفه.</p>
      <p class="note">النسبة = التقييم ÷ أعلى درجة في المنصة. التغيّر محسوب من آخر إدخال قبل بداية الأسبوع${rows.some((r?: any) => !r.hasBase) ? ' (أو من أول يوم أُدخل في الأسبوع إذا ما فيه إدخال قبله)' : ''}. التقييمات الجديدة = عدد التقييمات المُدخلة في سجل التقييمات خلال الفترة.</p>`
    : `<div class="empty">ما فيه إدخالات لهذا الأسبوع.${edit ? ' اضغطي «إدخال اليوم» وانسخي أرقام كل منصة.' : ''}</div>`}`;
}

/* ---------- sentiment analysis on reviews ---------- */
export const TOPICS: any[] = [
  ['النظافة', /نظاف|نظيف|وسخ|متسخ|غبار|رائح|clean|dirty|smell|dust/i],
  ['الموظفون والخدمة', /موظف|استقبال|تعامل|خدم|لطيف|ودود|staff|service|friendly|rude|reception/i],
  ['الإفطار والطعام', /إفطار|افطار|فطور|طعام|اكل|أكل|مطعم|بوفيه|breakfast|food|restaurant|buffet/i],
  ['الغرفة والراحة', /غرف|سرير|مخد|حمام|دش|مساح|room|bed|pillow|bathroom|shower|spacious/i],
  ['التكييف والصيانة', /تكييف|مكيف|صيان|عطل|خراب|ماء حار|air.?con|\bac\b|broken|maintenance|repair/i],
  ['الموقع', /موقع|قريب|بعيد|الحرم|مسافة|location|close|far|haram|walk/i],
  ['السعر والقيمة', /سعر|غال|رخيص|قيمة|مكلف|price|value|expensive|cheap|worth/i],
  ['الإنترنت', /واي فاي|wifi|wi-fi|انترنت|إنترنت|internet/i],
  ['الهدوء والضوضاء', /إزعاج|ازعاج|ضوضاء|صوت|هادئ|noise|noisy|quiet|loud/i],
  ['تسجيل الدخول والانتظار', /تسجيل|انتظار|تأخير|تاخير|check.?in|check.?out|wait|delay/i]
];
export const sentOf = (r?: any) => { const s = Number(r.stars) || 0; return s >= 4 ? 'pos' : s === 3 ? 'neu' : 'neg'; };
export function topicsOf(r?: any){ const t = `${r.note || ''} ${r.original || ''} ${r.item || ''}`; return TOPICS.filter(([, re]: any) => re.test(t)).map(([n]: any) => n); }
export function sentimentCard(){
  const f = F.r, m = today().slice(0,7), pm = shiftMonth(m, -1);
  const base = S.reviews.filter((r?: any) => !f.hotel || r.hotel === f.hotel);
  const stat = (l?: any) => { const n = l.length, c: Record<string, any> = { pos:0, neu:0, neg:0 }; l.forEach((r?: any) => c[sentOf(r)]++); return { n, ...c, idx: n ? Math.round((c.pos - c.neg) / n * 100) : null }; };
  // the last 30 days against the 30 before (a calendar month is empty on its first days)
  const td = today(), dd = (r?: any) => dayDiff(td, r.date || '');
  const cm = stat(base.filter((r?: any) => r.date && dd(r) >= 0 && dd(r) < 30)), pv = stat(base.filter((r?: any) => r.date && dd(r) >= 30 && dd(r) < 60));
  const last90 = base.filter((r?: any) => dayDiff(today(), r.date) <= 90);
  const tp: Record<string, any> = {}; last90.forEach((r?: any) => topicsOf(r).forEach((t?: any) => { tp[t] = tp[t] || { pos:0, neg:0, neu:0 }; tp[t][sentOf(r)]++; }));
  const neg = Object.entries(tp).filter(([,v]: any) => v.neg).sort((a?: any,b?: any) => b[1].neg - a[1].neg).slice(0,5);
  const pos = Object.entries(tp).filter(([,v]: any) => v.pos).sort((a?: any,b?: any) => b[1].pos - a[1].pos).slice(0,5);
  const bar = (v?: any, n?: any, cls?: any) => `<span class="sbar ${cls}" style="width:${n ? Math.max(4, Math.round(v / n * 100)) : 0}%"></span>`;
  const d = cm.idx != null && pv.idx != null ? cm.idx - pv.idx : null;
  return `<h2>${icon('chart')}تحليل المشاعر<span class="meta">${f.hotel ? esc(hName(f.hotel)) : 'كل الفنادق'}</span></h2>
    <div class="sent-grid"><div class="sent-idx"><b class="num ${cm.idx == null ? '' : cm.idx >= 50 ? 'ok' : cm.idx >= 0 ? 'warn' : 'bad'}">${cm.idx == null ? '—' : (cm.idx > 0 ? '+' : '') + cm.idx}</b><span>مؤشر المشاعر آخر 30 يوماً <span class="num">(${cm.n} تقييم)</span></span>
        <small class="note">${d == null ? 'لا توجد مقارنة بالثلاثين يوماً السابقة' : `${d >= 0 ? '▲' : '▼'} ${Math.abs(d)} نقطة عن الثلاثين يوماً السابقة`}</small></div>
      <div class="sent-bars"><div><span>إيجابي</span>${bar((cm as any).pos, cm.n, 'p')}<b class="num">${(cm as any).pos}</b></div><div><span>محايد</span>${bar((cm as any).neu, cm.n, 'u')}<b class="num">${(cm as any).neu}</b></div><div><span>سلبي</span>${bar((cm as any).neg, cm.n, 'n')}<b class="num">${(cm as any).neg}</b></div></div></div>
    <div class="grid2" style="margin-top:12px"><div><h4 class="sent-h bad">أكثر ما يزعج النزلاء (آخر 90 يوماً)</h4>${neg.length ? neg.map(([t,v]: any) => `<div class="sent-row"><span>${esc(t)}</span><span class="pill bad num">${v.neg} سلبي</span></div>`).join('') : '<p class="note">لا توجد مواضيع سلبية متكررة.</p>'}</div>
      <div><h4 class="sent-h ok">أكثر ما يمدحه النزلاء</h4>${pos.length ? pos.map(([t,v]: any) => `<div class="sent-row"><span>${esc(t)}</span><span class="pill ok num">${v.pos} إيجابي</span></div>`).join('') : '<p class="note">لا توجد بيانات كافية.</p>'}</div></div>
    <p class="note" style="margin:10px 0 0">المؤشر = (الإيجابي − السلبي) ÷ الكل × 100. الإيجابي 4–5 نجوم، المحايد 3، السلبي 1–2. المواضيع تُستخرج تلقائياً من نص التقييم.</p>`;
}

/* ---------- reviews log as Excel: one sheet per hotel, the hotel name on top, with the follow-up of each review (filters of the page apply) ---------- */
export const RVX: Record<string, any> = { rows:[] };
export async function rvXlsx(){
  await loadLib(LIBS.xlsx); const X = window.XLSX, wb = X.utils.book_new(); wb.Workbook = { Views:[{ RTL:true }] };
  const by: Record<string, any> = {}; RVX.rows.forEach((r?: any) => (by[r.hotel] = by[r.hotel] || ([] as any[])).push(r));
  const head: any[] = ['التاريخ', 'المنصة', 'رقم الحجز', 'صاحب الحجز', 'الغرفة', 'التقييم', 'الشكوى / التقييم', 'الموضوع', 'تم التواصل', 'المسؤول عن التواصل', 'تاريخ التواصل', 'نتيجة المتابعة', 'ملاحظة المتابعة'];
  Object.entries(by).forEach(([hid, l]: any) => { const neg = l.filter(isNeg), done = neg.filter((r?: any) => r.contacted || r.replied).length;
    const aoa: any[] = [[hName(hid)], [`سجل التقييمات · ${l.length} تقييم · السلبية ${neg.length}، تم التواصل مع ${done}`], [], head,
      ...l.slice().sort((a?: any, b?: any) => (a.date || '').localeCompare(b.date || '')).map((r?: any) => [r.date || '', r.platform || '', r.bookingNo || '', r.guest || '', r.room || '', scoreTxt(r), r.note || '', r.item || '',
        isNeg(r) ? (r.contacted || r.replied ? 'نعم' : 'لا') : '—', r.responder || '', r.contactOn || '', isNeg(r) ? (r.fuResult === 'غيّر تقييمه' && r.newStars ? `غيّر تقييمه إلى ${r.newStars}★` : r.fuResult || '') : '', r.fuNote || ''])];
    const ws = X.utils.aoa_to_sheet(aoa); ws['!cols'] = [12, 12, 14, 20, 8, 9, 50, 18, 10, 18, 12, 18, 40].map((wch?: any) => ({ wch })); ws['!views'] = [{ RTL:true }];
    ws['!merges'] = [{ s:{ r:0, c:0 }, e:{ r:0, c:head.length - 1 } }, { s:{ r:1, c:0 }, e:{ r:1, c:head.length - 1 } }];
    X.utils.book_append_sheet(wb, ws, hName(hid).replace(/[\\/?*[\]:]/g, ' ').slice(0, 30) || 'الفندق'); });
  X.writeFile(wb, `سجل التقييمات ${today()}.xlsx`);
}

/* ---------- weekly reviews & goals report: each week on its own ---------- */
export const RW: Record<string, any> = { w:'', h:'' };
export function rwForm(){
  const ws = rvWeeks(), w = RW.w || F.r.wk || ws[0], hs = hotels();
  window.__hqiModal.open('rw', { w, hotel:RW.h || F.r.hotel || '' }); // [react-modal] src/modals/ReviewModals.tsx
}
export function rwData(w?: any, hid?: any){
  const wr = wkRange(w), pw = ymd(addDays(parseD(w), -7)), pr = wkRange(pw), G = ratingGoals(), hs = hotels().filter((h?: any) => !hid || h.id === hid);
  return { wr, hs: hs.map((h?: any) => ({ h, rows: PLATFORMS.map((pf?: any) => { const g = G[h.id]?.[pf], c = g ? rgCalc(g, pf, h.id) : null, p = pfPeriod(h.id, pf, wr.from, wr.to), st = rvStat(h.id, pf, wr.from, wr.to, c), prev = rvStat(h.id, pf, pr.from, pr.to, c);
      return st.n || p || c ? { pf, g, c, p, st, prev } : null; }).filter(Boolean),
    list:(RAW.reviews || ([] as any[])).filter((r?: any) => r.hotel === h.id && (r.date || '') >= wr.from && (r.date || '') <= wr.to).sort((a?: any, b?: any) => (a.date || '').localeCompare(b.date || '')) })).filter((x?: any) => x.rows.length || x.list.length) };
}
export function rwPapers(w?: any, hid?: any){
  const d = rwData(w, hid), lbl = `${fDate(d.wr.from)} – ${fDate(d.wr.to)}`; let pg = 0; const pages: any[] = [];
  const page = (body?: any) => { pg++; pages.push(`<div class="paper wkl">${body}<div class="wkl-foot"><span class="wkl-pg num">${pg}</span><span class="mr-ft">${esc(appName())} · ${esc(brandName())} · ${esc(lbl)}</span></div></div>`); };
  const head = (t?: any) => `<div class="wkl-head"><h2>${esc(t)}</h2><span class="wkl-pill">${esc(lbl)}</span></div>`;
  const f = (v?: any) => v == null ? '—' : v, sg = (v?: any) => v == null ? '—' : v === 0 ? 'ثابت' : (v > 0 ? '▲ +' : '▼ ') + v;
  if (!d.hs.length) page(head('تقرير التقييمات والأهداف الأسبوعي') + '<p class="mr-qr">لا توجد تقييمات أو قراءات أو أهداف لهذا الأسبوع.</p>');
  d.hs.forEach(({ h, rows, list }: any) => {
    const n = rows.reduce((a?: any, r?: any) => a + r.st.n, 0), pn = rows.reduce((a?: any, r?: any) => a + r.prev.n, 0), top = rows.reduce((a?: any, r?: any) => a + r.st.top, 0), neg = list.filter(isNeg), cont = neg.filter((r?: any) => r.replied || r.contacted).length;
    page(head(`التقييمات والأهداف — ${h.name}`) + `<div class="mr-tiles mr-five">
        <div class="mr-tile"><span>تقييمات الأسبوع</span><b class="num">${n}</b><span class="mr-d">${pn === n ? 'مثل الأسبوع السابق' : `${n > pn ? '▲' : '▼'} ${Math.abs(n - pn)} عن الأسبوع السابق`}</span></div>
        <div class="mr-tile"><span>بالدرجة الكاملة</span><b class="num">${top}</b></div>
        <div class="mr-tile"><span>سلبية (3★ أو أقل)</span><b class="num">${neg.length}</b></div>
        <div class="mr-tile"><span>تم التواصل معها</span><b class="num">${neg.length ? `${cont}/${neg.length}` : '—'}</b></div></div>
      <h3 class="wkl-h3">المنصات خلال الأسبوع</h3><table class="wkl-tbl mr-tbl mr-mini"><thead><tr><th>المنصة</th><th>التقييم</th><th>التغيّر</th><th>تقييمات الأسبوع</th><th>بالدرجة الكاملة</th><th>أقل</th><th>متوسطها</th><th>أثرها</th></tr></thead><tbody>
        ${rows.map((r?: any) => `<tr><td class="tx"><b>${esc(r.pf)}</b></td><td class="num">${r.p?.cur != null ? `${r.p.cur}/${r.p.sc}` : r.c ? `${r1(r.c.est)}/${r.c.S}` : '—'}</td><td class="num">${sg(r.p?.ch ?? null)}</td><td class="num"><b>${r.st.n}</b></td><td class="num">${r.st.top}</td><td class="num">${r.st.below}</td><td class="num">${r.st.avg == null ? '—' : r1(r.st.avg)}</td><td class="num">${r.st.n ? effTxt(r.st.eff) : '—'}</td></tr>`).join('')}</tbody></table>
      ${rows.some((r?: any) => r.c) ? `<h3 class="wkl-h3">أهداف التقييم</h3><table class="wkl-tbl mr-tbl mr-mini"><thead><tr><th>المنصة</th><th>بدأ من</th><th>الحالي</th><th>الهدف</th><th>التقدم</th><th>المتبقي</th><th>أُضيف هذا الأسبوع</th></tr></thead><tbody>
        ${rows.filter((r?: any) => r.c).map((r?: any) => `<tr><td class="tx"><b>${esc(r.pf)}</b></td><td class="num">${f(r.c.R)}</td><td class="num"><b>${r1(r.c.est)}</b></td><td class="num">${f(r.c.T)}</td><td class="num">${r.c.done ? 'تحقق' : r.c.pct + '%'}</td><td class="num">${r.c.done ? '—' : r.c.remaining != null ? `${r.c.remaining} تقييم ${r.c.S}/${r.c.S}` : r.c.need != null ? `${r.c.need} تقييم ${r.c.S}/${r.c.S}` : '—'}</td><td class="num">${r.st.n} (${r.st.top} كاملة)</td></tr>`).join('')}</tbody></table>` : ''}`);
    if (list.length) page(head(`تقييمات الأسبوع — ${h.name}`) + `<table class="wkl-tbl mr-tbl mr-mini"><thead><tr><th>التاريخ</th><th>المنصة</th><th>التقييم</th><th>البند</th><th>الملاحظة</th><th>التواصل</th></tr></thead><tbody>
      ${list.slice(0, 40).map((r?: any) => `<tr><td class="num">${esc(fDate(r.date))}</td><td>${esc(r.platform || '')}</td><td class="num"><b class="${isNeg(r) ? 'bad-t' : ''}">${esc(scoreTxt(r))}</b></td><td>${esc(r.item || '—')}</td><td class="tx">${esc((r.note || '').slice(0, 110))}</td><td>${isNeg(r) ? (r.replied || r.contacted ? 'تم' : 'لم يتم') : '—'}</td></tr>`).join('')}</tbody></table>${list.length > 40 ? `<p class="mr-qr">و${list.length - 40} تقييم آخر في ملف Excel.</p>` : ''}`);
  });
  { const ids = hotels().filter((h?: any) => !hid || h.id === hid).map((h?: any) => h.id); if (ids.length) page(head('علاقات الضيوف') + grBody(grData(d.wr.from, d.wr.to, ids))); }
  return pages.join('');
}
export async function rwPdf(){
  const host = document.createElement('div'); host.className = 'export-host'; host.innerHTML = rwPapers(RW.w, RW.h); document.body.appendChild(host);
  try { await Promise.all([...host.querySelectorAll('img')].map((im?: any) => im.complete ? 0 : new Promise((r?: any) => { im.onload = im.onerror = r; })));
    await nodesToPdf([...host.querySelectorAll('.paper')], `تقرير التقييمات الأسبوعي ${RW.w}${RW.h ? ' - ' + hName(RW.h) : ''}`, true); }
  finally { host.remove(); }
}
export async function rwXlsx(){
  await loadLib(LIBS.xlsx); const X = window.XLSX, d = rwData(RW.w, RW.h), wb = X.utils.book_new(); wb.Workbook = { Views:[{ RTL:true }] };
  const add = (rows?: any, name?: any, cols?: any) => { const ws = X.utils.aoa_to_sheet(rows); ws['!cols'] = cols.map((wch?: any) => ({ wch })); ws['!views'] = [{ RTL:true }]; X.utils.book_append_sheet(wb, ws, name); };
  add([['الفندق', 'المنصة', 'التقييم', 'التغيّر خلال الأسبوع', 'تقييمات الأسبوع', 'بالدرجة الكاملة', 'أقل', 'متوسطها', 'أثرها', 'هدف: بدأ من', 'الحالي', 'الهدف', 'التقدم %', 'المتبقي'],
    ...d.hs.flatMap(({ h, rows }: any) => rows.map((r?: any) => [h.name, r.pf, r.p?.cur ?? (r.c ? r1(r.c.est) : ''), r.p?.ch ?? '', r.st.n, r.st.top, r.st.below, r.st.avg == null ? '' : r1(r.st.avg), r.st.n ? Number(r.st.eff.toFixed(3)) : '',
      r.c?.R ?? '', r.c ? r1(r.c.est) : '', r.c?.T ?? '', r.c ? (r.c.done ? 100 : r.c.pct) : '', r.c && !r.c.done ? (r.c.remaining ?? r.c.need ?? '') : '']))], 'الملخص', [16, 12, 9, 12, 12, 12, 7, 9, 9, 10, 9, 9, 9, 10]);
  add([['التاريخ', 'الفندق', 'المنصة', 'التقييم', 'النجوم', 'البند', 'الملاحظة', 'سلبي', 'التواصل'],
    ...d.hs.flatMap(({ h, list }: any) => list.map((r?: any) => [r.date || '', h.name, r.platform || '', scoreTxt(r), Number(r.stars) || '', r.item || '', r.note || '', isNeg(r) ? 'نعم' : '', isNeg(r) ? (r.replied || r.contacted ? 'تم' : 'لم يتم') : '']))], 'تقييمات الأسبوع', [11, 16, 12, 9, 7, 16, 50, 6, 8]);
  X.writeFile(wb, `تقرير التقييمات الأسبوعي ${RW.w}${RW.h ? ' - ' + hName(RW.h) : ''}.xlsx`);
}
export const lockupSrc = () => repLogo();
export const reviewLinks = () => ((RAW.settings || ([] as any[])).find((x?: any) => x.id === 'lists') || ({} as any)).reviewLinks || ({} as any);
export const RVSEL: Record<string, any> = { on:false, ids:new Set() };
export const RV_DEF: Record<string, any> = { booking:'https://secure.booking.com/mytrips.html', agoda:'https://www.agoda.com/account/bookings.html' };
export const guestUrl = (kind?: any, h?: any) => { let u = `${location.origin}${location.pathname}?g=${kind}&h=${encodeURIComponent(h.id)}&n=${encodeURIComponent(h.name)}`;
  if (kind === 'r'){ const L = reviewLinks()[h.id] || ({} as any); [['gg', L.google], ['ta', L.tripadvisor], ['bk', L.booking], ['ag', L.agoda]].forEach(([k, v]: any) => { if (v) u += `&${k}=${encodeURIComponent(v)}`; }); }
  return u; };
export function rvLinksForm(){
  const hs = hotels(), L = reviewLinks();
  window.__hqiModal.open('rvLinks'); // [react-modal] src/modals/ReviewModals.tsx
}
export async function rvLinksSave(){
  const out: Record<string, any> = {}, bad = [...document.querySelectorAll('[data-rl]')].find((i?: any) => i.value.trim() && !/^https:\/\/[^\s]+$/i.test(i.value.trim()));
  if (bad){ $('#rl_s').innerHTML = '<b class="bad">كل رابط لازم يبدأ بـ https://</b>'; bad.focus(); return; }
  document.querySelectorAll('[data-rl]').forEach((i?: any) => { const v = i.value.trim(); if (v) (out[i.dataset.rl] = out[i.dataset.rl] || ({} as any))[i.dataset.k] = v.slice(0, 400); });
  try { await ST.DB.collection('settings').doc('lists').set({ reviewLinks:out }, ({ mergeFields:['reviewLinks'] } as any)); closeModal(); toast('حُفظت الروابط · أعيدي طباعة رمز «قيّمنا على المنصات»'); updateView(); }
  catch { $('#rl_s').innerHTML = '<b class="bad">تعذّر الحفظ. الحفظ متاح لمدير الجودة.</b>'; }
}
export function qrCodesHtml(){
  return `<section class="card"><h2>${icon('download')}رموز QR للطباعة<button class="btn sm pri" data-act="qr-print" style="margin-inline-start:auto">${icon('report')}طباعة الكل</button>${can('checklists') ? `<button class="btn sm" data-act="rl-edit">${icon('edit')}روابط التقييم على المنصات</button>` : ''}</h2>
    <p class="note" style="margin-top:0">ضعي رمز «البلاغات» في الغرف والمصاعد والاستقبال، ورمز «الاستبيان» عند تسجيل الخروج أو في رسالة الوداع. النزيل يمسح الرمز بكاميرا جواله، والصفحة بأربع لغات (العربية والإنجليزية والتركية والأردو) ولا تحتاج تسجيل دخول.</p>
    <div class="qr-grid" id="qrGrid">${hotels().map((h?: any) => [['c','بلاغ أو طلب','Report an issue'],['s','قيّم إقامتك','Rate your stay'],['r','قيّمنا على المنصات','Review us online']].map(([k,ar,en]: any) => `<div class="qr-card"><img class="lockup" src="${lockupSrc()}" alt=""><b>${esc(h.name)}</b><div class="qr-t">${ar}<span>${en}</span></div><div class="qr-img" data-qr="${esc(guestUrl(k, h))}"></div><small dir="ltr">${k === 'c' ? 'Scan to report · امسح للإبلاغ' : k === 'r' ? 'Google · Booking · Agoda · Tripadvisor' : 'Scan to rate · امسح للتقييم'}</small><a class="note" href="${esc(guestUrl(k, h))}" target="_blank" rel="noopener">فتح الصفحة</a></div>`).join('')).join('')}</div></section>`;
}
export async function paintQrs(){
  try { await loadLib(LIBS.qr); } catch { return; }
  document.querySelectorAll('[data-qr]').forEach((el?: any) => { if (el.dataset.done) return; const q = window.qrcode(0, 'M'); q.addData(el.dataset.qr); q.make(); el.innerHTML = q.createSvgTag({ cellSize:5, margin:2, scalable:true }); el.dataset.done = '1'; });
}
export const GUEST = ['c', 's', 'r'].includes(GQ.get('g')) ? GQ.get('g') : null;
export const GT: Record<string, any> = {
  ar:{ dir:'rtl', gm_t:"طلباتك", gm_open:"قيد المعالجة", gm_room:"غرفة", gm_q:"هل تم حل طلبك في غرفة {r}؟", gm_yes:"نعم تم", gm_no:"لا، لم يُحل", gm_ty:"شكراً لتأكيدك", gm_tn:"نعتذر لك، أعدنا فتح طلبك وسيتابعه المدير الآن", gm_done:"تم الحل ✓", src_q:"كيف حجزت إقامتك؟", src:[["ota", "من موقع حجز (Booking، Agoda…)"], ["corp", "عن طريق شركة أو جهة عمل"], ["walkin", "حضورياً بدون حجز مسبق"], ["direct", "مباشرة مع الفندق (هاتف أو موقعنا)"], ["other", "أخرى"]], r_title:'قيّم إقامتك معنا', r_sub:'اختر المنصة التي حجزت منها. رأيك يساعد الضيوف الآخرين ويساعدنا نتحسن.', r_google:'قيّمنا على Google', r_booking:'حجزت من Booking.com؟ افتح حجوزاتك وقيّم إقامتك', r_agoda:'حجزت من Agoda؟ افتح حجوزاتك وقيّم إقامتك', r_trip:'قيّمنا على Tripadvisor', r_direct:'أو أرسل رأيك لنا مباشرة', r_hint:'قد تحتاج تسجيل الدخول في المنصة بنفس الحساب الذي حجزت به.', c_title:'شاركنا ملاحظتك', c_sub:'نعتذر عن أي إزعاج. سيصل بلاغك مباشرة للفريق المختص ونتابعه فوراً.', room:'رقم الغرفة', cat:'نوع الملاحظة', desc:'اكتب الملاحظة أو الطلب', name:'الاسم (اختياري)', phone:'رقم الجوال للتواصل (اختياري)', send:'إرسال', sent_c:'شكراً لك، وصل بلاغك وسيتواصل معك فريقنا في أقرب وقت.', s_title:'كيف كانت إقامتك؟', s_sub:'رأيك يساعدنا نخدمك بشكل أفضل. يستغرق دقيقة واحدة.', nps:'ما مدى احتمال أن توصي بفندقنا لأصدقائك؟', npsL:'غير محتمل', npsH:'محتمل جداً', overall:'الرضا العام', clean:'النظافة', staff:'الموظفون والخدمة', food:'الطعام والإفطار', value:'القيمة مقابل السعر', comment:'ما الذي أعجبك؟ وما الذي نحسّنه؟', sent_s:'شكراً لك! نقدّر وقتك ونتمنى رؤيتك مجدداً.', err:'تعذّر الإرسال، تحقق من الاتصال وحاول مرة أخرى.', need:'يرجى تعبئة الحقول المطلوبة.', other:'English',
    cats:[['نظافة','النظافة'],['تكييف','التكييف'],['صيانة','صيانة أو عطل'],['إفطار','الطعام والإفطار'],['تسجيل دخول','الاستقبال'],['أخرى','أخرى']] },
  en:{ dir:'ltr', gm_t:"Your requests", gm_open:"In progress", gm_room:"Room", gm_q:"Was your request in room {r} resolved?", gm_yes:"Yes, resolved", gm_no:"No, not resolved", gm_ty:"Thank you for confirming", gm_tn:"We're sorry. Your request is open again and the manager is following it now", gm_done:"Resolved ✓", src_q:"How did you book your stay?", src:[["ota", "A booking site (Booking, Agoda…)"], ["corp", "Through a company or employer"], ["walkin", "Walk-in, no prior booking"], ["direct", "Directly with the hotel (phone or our website)"], ["other", "Other"]], r_title:'Rate your stay with us', r_sub:'Choose the platform you booked with. Your review helps other guests and helps us improve.', r_google:'Review us on Google', r_booking:'Booked on Booking.com? Open your trips and review your stay', r_agoda:'Booked on Agoda? Open your bookings and review your stay', r_trip:'Review us on Tripadvisor', r_direct:'Or send your feedback to us directly', r_hint:'You may need to sign in with the account you booked with.', c_title:'Tell us what needs attention', c_sub:'We are sorry for any inconvenience. Your report goes straight to the right team.', room:'Room number', cat:'Type', desc:'Describe the issue or request', name:'Name (optional)', phone:'Mobile for follow-up (optional)', send:'Send', sent_c:'Thank you. We received your report and our team will follow up shortly.', s_title:'How was your stay?', s_sub:'Your feedback helps us serve you better. It takes one minute.', nps:'How likely are you to recommend our hotel to a friend?', npsL:'Not likely', npsH:'Very likely', overall:'Overall satisfaction', clean:'Cleanliness', staff:'Staff & service', food:'Food & breakfast', value:'Value for money', comment:'What did you like? What should we improve?', sent_s:'Thank you! We appreciate your time and hope to welcome you again.', err:'Could not send. Check your connection and try again.', need:'Please fill in the required fields.', other:'العربية',
    cats:[['نظافة','Cleanliness'],['تكييف','Air conditioning'],['صيانة','Maintenance'],['إفطار','Food & breakfast'],['تسجيل دخول','Front desk'],['أخرى','Other']] },
  tr:{ dir:'ltr', gm_t:"Talepleriniz", gm_open:"İşlemde", gm_room:"Oda", gm_q:"{r} numaralı odadaki talebiniz çözüldü mü?", gm_yes:"Evet, çözüldü", gm_no:"Hayır, çözülmedi", gm_ty:"Onayınız için teşekkürler", gm_tn:"Özür dileriz. Talebiniz yeniden açıldı ve müdür şimdi takip ediyor", gm_done:"Çözüldü ✓", src_q:"Konaklamanızı nasıl ayırttınız?", src:[["ota", "Rezervasyon sitesi (Booking, Agoda…)"], ["corp", "Bir şirket veya işveren aracılığıyla"], ["walkin", "Önceden rezervasyonsuz, doğrudan geldim"], ["direct", "Doğrudan otelden (telefon veya web sitemiz)"], ["other", "Diğer"]], r_title:'Konaklamanızı değerlendirin', r_sub:'Rezervasyon yaptığınız platformu seçin. Yorumunuz diğer misafirlere ve gelişmemize yardımcı olur.', r_google:'Google’da değerlendirin', r_booking:'Booking.com’dan mı rezervasyon yaptınız? Seyahatlerinizi açıp değerlendirin', r_agoda:'Agoda’dan mı rezervasyon yaptınız? Rezervasyonlarınızı açıp değerlendirin', r_trip:'Tripadvisor’da değerlendirin', r_direct:'Ya da görüşünüzü doğrudan bize gönderin', r_hint:'Rezervasyon yaptığınız hesapla giriş yapmanız gerekebilir.', c_title:'Bize bildirin', c_sub:'Yaşadığınız rahatsızlık için özür dileriz. Bildiriminiz doğrudan ilgili ekibe ulaşır ve hemen ilgilenilir.', room:'Oda numarası', cat:'Bildirim türü', desc:'Sorunu veya talebinizi yazın', name:'Adınız (isteğe bağlı)', phone:'İletişim için cep telefonu (isteğe bağlı)', send:'Gönder', sent_c:'Teşekkür ederiz. Bildiriminiz alındı, ekibimiz en kısa sürede sizinle iletişime geçecek.', s_title:'Konaklamanız nasıldı?', s_sub:'Görüşünüz size daha iyi hizmet vermemize yardımcı olur. Sadece bir dakika sürer.', nps:'Otelimizi arkadaşlarınıza tavsiye etme olasılığınız nedir?', npsL:'Hiç olası değil', npsH:'Çok olası', overall:'Genel memnuniyet', clean:'Temizlik', staff:'Personel ve hizmet', food:'Yemek ve kahvaltı', value:'Fiyat / performans', comment:'Neleri beğendiniz? Neyi geliştirmeliyiz?', sent_s:'Teşekkür ederiz! Zaman ayırdığınız için minnettarız, sizi tekrar ağırlamayı umuyoruz.', err:'Gönderilemedi. Bağlantınızı kontrol edip tekrar deneyin.', need:'Lütfen zorunlu alanları doldurun.',
    cats:[['نظافة','Temizlik'],['تكييف','Klima'],['صيانة','Bakım veya arıza'],['إفطار','Yemek ve kahvaltı'],['تسجيل دخول','Resepsiyon'],['أخرى','Diğer']] },
  ur:{ dir:'rtl', gm_t:"آپ کی درخواستیں", gm_open:"کارروائی جاری ہے", gm_room:"کمرہ", gm_q:"کیا کمرہ {r} میں آپ کی درخواست حل ہو گئی؟", gm_yes:"جی ہاں، حل ہو گئی", gm_no:"نہیں، حل نہیں ہوئی", gm_ty:"تصدیق کا شکریہ", gm_tn:"معذرت، آپ کی درخواست دوبارہ کھول دی گئی ہے اور مینیجر اب اسے دیکھ رہے ہیں", gm_done:"حل ہو گئی ✓", src_q:"آپ نے اپنا قیام کیسے بُک کیا؟", src:[["ota", "بکنگ ویب سائٹ سے (Booking، Agoda…)"], ["corp", "کمپنی یا ادارے کے ذریعے"], ["walkin", "بغیر پیشگی بکنگ کے براہِ راست آئے"], ["direct", "براہِ راست ہوٹل سے (فون یا ہماری ویب سائٹ)"], ["other", "دیگر"]], r_title:'اپنے قیام کی ریٹنگ دیں', r_sub:'وہ پلیٹ فارم منتخب کریں جس سے آپ نے بکنگ کی تھی۔ آپ کی رائے دوسرے مہمانوں اور ہماری بہتری میں مدد دیتی ہے۔', r_google:'Google پر ریٹنگ دیں', r_booking:'Booking.com سے بکنگ کی؟ اپنی بکنگ کھولیں اور ریٹنگ دیں', r_agoda:'Agoda سے بکنگ کی؟ اپنی بکنگ کھولیں اور ریٹنگ دیں', r_trip:'Tripadvisor پر ریٹنگ دیں', r_direct:'یا اپنی رائے براہِ راست ہمیں بھیجیں', r_hint:'آپ کو اسی اکاؤنٹ سے لاگ اِن کرنا پڑ سکتا ہے جس سے بکنگ کی تھی۔', c_title:'اپنی رائے سے آگاہ کریں', c_sub:'کسی بھی تکلیف کے لیے معذرت خواہ ہیں۔ آپ کی شکایت براہِ راست متعلقہ ٹیم تک پہنچے گی اور فوراً اس پر کارروائی ہوگی۔', room:'کمرہ نمبر', cat:'شکایت کی قسم', desc:'مسئلہ یا درخواست لکھیں', name:'نام (اختیاری)', phone:'رابطے کے لیے موبائل نمبر (اختیاری)', send:'بھیجیں', sent_c:'شکریہ، آپ کی شکایت موصول ہو گئی ہے۔ ہماری ٹیم جلد آپ سے رابطہ کرے گی۔', s_title:'آپ کا قیام کیسا رہا؟', s_sub:'آپ کی رائے ہمیں بہتر خدمت کرنے میں مدد دیتی ہے۔ صرف ایک منٹ لگے گا۔', nps:'آپ ہمارے ہوٹل کی اپنے دوستوں کو سفارش کرنے کا کتنا امکان رکھتے ہیں؟', npsL:'بالکل نہیں', npsH:'بہت زیادہ', overall:'مجموعی اطمینان', clean:'صفائی', staff:'عملہ اور خدمت', food:'کھانا اور ناشتہ', value:'قیمت کے مقابلے میں معیار', comment:'آپ کو کیا پسند آیا؟ ہم کیا بہتر کریں؟', sent_s:'شکریہ! ہم آپ کے وقت کے قدردان ہیں اور دوبارہ خوش آمدید کہنے کی امید رکھتے ہیں۔', err:'بھیجا نہیں جا سکا۔ انٹرنیٹ چیک کر کے دوبارہ کوشش کریں۔', need:'براہِ کرم ضروری خانے پُر کریں۔',
    cats:[['نظافة','صفائی'],['تكييف','ایئر کنڈیشنر'],['صيانة','مرمت یا خرابی'],['إفطار','کھانا اور ناشتہ'],['تسجيل دخول','استقبالیہ'],['أخرى','دیگر']] }
};
export const G_LANGS: any[] = [['ar','العربية'],['en','English'],['tr','Türkçe'],['ur','اردو']];
export function guestBoot(){
  window.__LK = document.querySelector('.auth-logo .lockup')?.src;
  document.getElementById('boot')?.remove();
  document.querySelector('.app')?.remove(); document.getElementById('auth')?.remove();
  document.documentElement.setAttribute('data-theme', 'light');
  if (window.firebase && cfgOk()){ try { firebase.initializeApp(window.FIREBASE_CONFIG); ST.DB = firebase.firestore(); if (window.FIREBASE_EMULATOR) ST.DB.useEmulator('127.0.0.1', 8080); } catch {} }
  const root = document.createElement('div'); root.id = 'guestRoot'; root.className = 'auth guest'; document.body.appendChild(root);
  paintGuest(); if (GUEST !== 'r') guestDB();
}
/* a QR complaint's guest sees its state on the same page (this device keeps its complaints for 7 days); once staff close it the guest is asked
   whether it was really resolved — «لم يُحل» opens it again and flags it to the front office manager and the quality team */
export const gMineList = () => { try { return (JSON.parse(localStorage.getItem('qa-gc') || '[]') || ([] as any[])).filter((x?: any) => x && x.id && Date.now() - (x.at || 0) < 7 * 864e5); } catch { return []; } };
export const gMineAdd = (x?: any) => { try { localStorage.setItem('qa-gc', JSON.stringify([x, ...gMineList()].slice(0, 10))); } catch {} };
export async function gMineFetch(x?: any, ans?: any){
  let u = SVC_URL; try { u = localStorage.getItem('hqi_otp') || SVC_URL; } catch {}
  const r = await fetch(`${u}/guest/c`, { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({ id:x.id, k:x.k, ...(ans ? { ans } : {}) }) });
  return r.ok ? r.json() : null;
}
export async function gMinePaint(){
  const el = $('#gMine'), L = gMineList(); if (!el || !L.length) return;
  clearTimeout(G.GM_T); G.GM_T = setTimeout(gMinePaint, 20000);
  await Promise.all(L.map(async (x?: any) => { try { const j = await gMineFetch(x); if (j?.ok) G.GM_ST[x.id] = j; } catch {} }));
  const t = GT[G.GL], rows = L.map((x?: any) => ({ x, s:G.GM_ST[x.id] })).filter((r?: any) => r.s); if (!rows.length || !$('#gMine')) return;
  $('#gMine').innerHTML = `<div class="g-mine"><b>${t.gm_t}</b>${rows.map(({ x, s }: any) => `<div class="g-mi"><span>${t.gm_room} <b class="num">${esc(s.room || '')}</b> · ${esc(s.category || '')}</span>
    ${s.closed && !s.confirm ? `<p>${esc(t.gm_q.replace('{r}', s.room || ''))}</p><div class="g-yn"><button type="button" class="btn pri" data-gy="${esc(x.id)}">${t.gm_yes}</button><button type="button" class="btn" data-gn="${esc(x.id)}">${t.gm_no}</button></div>`
      : s.confirm === 'yes' ? `<span class="pill ok">${t.gm_done}</span>` : s.confirm === 'no' ? `<span class="pill warn">${t.gm_tn}</span>` : `<span class="pill neu">${t.gm_open}</span>`}</div>`).join('')}</div>`;
  const ans = (id?: any, a?: any) => async () => { const x = L.find((y?: any) => y.id === id); if (!x) return; try { const j = await gMineFetch(x, a); if (j?.ok) G.GM_ST[id] = j; } catch {} gMinePaint(); };
  $('#gMine').querySelectorAll('[data-gy]').forEach((b?: any) => b.onclick = ans(b.dataset.gy, 'yes'));
  $('#gMine').querySelectorAll('[data-gn]').forEach((b?: any) => b.onclick = ans(b.dataset.gn, 'no'));
}
export function paintGuest(sent?: any){
  const t = GT[G.GL], hid = GQ.get('h') || '', hn = GQ.get('n') || '';
  document.documentElement.dir = t.dir; document.documentElement.lang = G.GL;
  const stars = (k?: any) => `<div class="g-stars" data-k="${k}" role="radiogroup" aria-label="${t[k]}">${[1,2,3,4,5].map((n?: any) => `<button type="button" data-v="${n}" aria-label="${n}">★</button>`).join('')}</div>`;
  const lk = (k?: any) => { const v = GQ.get(k) || ''; return /^https:\/\//i.test(v) ? v : ''; };
  const rv = [['google', lk('gg'), t.r_google, '#4285F4'], ['booking', lk('bk') || RV_DEF.booking, t.r_booking, '#003580'], ['agoda', lk('ag') || RV_DEF.agoda, t.r_agoda, '#5C2D91'], ['tripadvisor', lk('ta'), t.r_trip, '#00AA6C']].filter((x?: any) => x[1]);
  const body = sent ? `<div class="g-done">${icon('check')}<p>${t[sent] || sent}</p></div>` : GUEST === 'r'
    ? `<h1>${t.r_title}</h1><p class="note">${t.r_sub}</p><div class="g-rv">${rv.map(([k, u, txt, c]: any) => `<a class="g-rv-b" href="${esc(u)}" target="_blank" rel="noopener" style="--c:${c}"><b>${({ google:'Google', booking:'Booking.com', agoda:'Agoda', tripadvisor:'Tripadvisor' } as any)[k]}</b><span>${esc(txt)}</span></a>`).join('')}</div>
       <p class="note" style="font-size:12.5px">${t.r_hint}</p><a class="g-rv-d" href="${esc(location.pathname)}?g=s&h=${encodeURIComponent(hid)}&n=${encodeURIComponent(hn)}">${t.r_direct}</a>`
    : GUEST === 'c'
    ? `<h1>${t.c_title}</h1><p class="note">${t.c_sub}</p><form id="gF" novalidate>
        <label class="fld">${t.room} *<input id="gR" inputmode="numeric" maxlength="10" required></label>
        <label class="fld">${t.cat}<select id="gC">${t.cats.map(([v,l]: any) => `<option value="${v}">${l}</option>`).join('')}</select></label>
        <label class="fld">${t.desc} *<textarea id="gD" maxlength="600" required></textarea></label>
        <label class="fld">${t.name}<input id="gN" maxlength="60"></label>
        <label class="fld">${t.phone}<input id="gP" type="tel" maxlength="20" dir="ltr"></label>
        <button class="btn pri go" type="submit">${t.send}</button><p class="auth-err" id="gE"></p></form>`
    : `<h1>${t.s_title}</h1><p class="note">${t.s_sub}</p><form id="gF" novalidate>
        <div class="fld"><span>${t.nps} *</span><div class="g-nps" id="gNps">${Array.from({ length:11 }, (_?: any, n?: any) => `<button type="button" data-v="${n}">${n}</button>`).join('')}</div><div class="g-nps-l"><small>${t.npsL}</small><small>${t.npsH}</small></div></div>
        ${['overall','clean','staff','food','value'].map((k?: any) => `<div class="fld g-rate"><span>${t[k]}</span>${stars(k)}</div>`).join('')}
        <label class="fld">${t.src_q}<select id="gS"><option value="">—</option>${t.src.map(([v, l]: any) => `<option value="${v}">${esc(l)}</option>`).join('')}</select></label>
        <label class="fld">${t.room}<input id="gR" inputmode="numeric" maxlength="10"></label>
        <label class="fld">${t.name}<input id="gN" maxlength="60"></label>
        <label class="fld">${t.phone}<input id="gP" type="tel" maxlength="20" dir="ltr"></label>
        <label class="fld">${t.comment}<textarea id="gD" maxlength="800"></textarea></label>
        <button class="btn pri go" type="submit">${t.send}</button><p class="auth-err" id="gE"></p></form>`;
  $('#guestRoot').innerHTML = `<div class="auth-card g-card"><div class="g-top"><div class="g-lang"><button type="button" class="g-lang-btn" id="gLangBtn" aria-haspopup="true" aria-expanded="false" aria-label="Language">${icon('globe')}<span>${(G_LANGS.find((x?: any) => x[0] === G.GL) || G_LANGS[0])[1]}</span><i class="g-caret">▾</i></button>
      <div class="g-lang-menu" id="gLangMenu" role="menu" hidden>${G_LANGS.map(([k, n]: any) => `<button type="button" role="menuitemradio" data-gl="${k}" lang="${k}" aria-checked="${G.GL === k}">${n}${G.GL === k ? '<b>✓</b>' : ''}</button>`).join('')}</div></div></div>
    <div class="auth-logo"><img class="lockup" src="${lockupSrc()}" alt=""><b class="g-hotel">${esc(hn)}</b></div>${GUEST === 'c' ? '<div id="gMine"></div>' : ''}${body}</div>`;
  if (GUEST === 'c') gMinePaint();
  const lb = $('#gLangBtn'), lm = $('#gLangMenu'), shut = () => { lm.hidden = true; lb.setAttribute('aria-expanded', 'false'); };
  lb.onclick = (e?: any) => { e.stopPropagation(); lm.hidden = !lm.hidden; lb.setAttribute('aria-expanded', String(!lm.hidden)); };
  document.onclick = (e?: any) => { if (!e.target.closest('.g-lang')) shut(); }; document.onkeydown = (e?: any) => { if (e.key === 'Escape') shut(); };
  lm.querySelectorAll('[data-gl]').forEach((b?: any) => b.onclick = () => { G.GL = b.dataset.gl; try { localStorage.setItem('qa-glang', G.GL); } catch {} paintGuest(sent); });
  if (sent || GUEST === 'r') return;
  const val: Record<string, any> = {};
  $('#guestRoot').querySelectorAll('.g-stars').forEach((g?: any) => g.addEventListener('click', (e?: any) => { const v = +e.target.closest('button')?.dataset.v; if (!v) return; val[g.dataset.k] = v; g.querySelectorAll('button').forEach((x?: any) => x.classList.toggle('on', +x.dataset.v <= v)); }));
  $('#gNps')?.addEventListener('click', (e?: any) => { const bt = e.target.closest('button'); if (!bt) return; val.nps = +bt.dataset.v; $('#gNps').querySelectorAll('button').forEach((x?: any) => x.classList.toggle('on', x === bt)); });
  $('#gF').addEventListener('submit', async (e?: any) => { e.preventDefault(); const bt = e.target.querySelector('button[type=submit]'); $('#gE').textContent = '';
    const room = $('#gR').value.trim(), desc = $('#gD').value.trim(), at = new Date().toISOString();
    if (GUEST === 'c' ? (!room || !desc) : val.nps == null){ $('#gE').textContent = t.need; return; }
    bt.disabled = true;
    try {
      const DB = await guestDB(); if (!DB) throw 0;
      if (GUEST === 'c'){
        const cat = $('#gC').value, d = new Date(), dt = `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
        const cid = newId('c'), gk = [...crypto.getRandomValues(new Uint8Array(12))].map((b?: any) => b.toString(16).padStart(2, '0')).join('');
        await DB.collection('complaints').doc(cid).set({ datetime:dt, hotel:hid, room, category:cat, description:desc, dept:CAT_DEPT[cat] || 'المكتب الأمامي', sla:60, status:'مفتوحة', action:'',
          source:'qr', guestName:$('#gN').value.trim(), guestPhone:$('#gP').value.trim(), lang:G.GL, createdAt:at, gtok:gk });
        gMineAdd({ id:cid, k:gk, at:Date.now() });
        paintGuest('sent_c');
      } else {
        const sv: Record<string, any> = { hotel:hid, nps:val.nps, overall:val.overall || 0, clean:val.clean || 0, staff:val.staff || 0, food:val.food || 0, value:val.value || 0, room, comment:desc, lang:G.GL, at },
          gn = ($('#gN')?.value || '').trim().slice(0, 60), gp = ($('#gP')?.value || '').trim().slice(0, 20), id = newId('sv');
        if (gn) sv.guestName = gn; if (gp) sv.guestPhone = gp; const src = $('#gS')?.value || ''; if (src) sv.src = src;
        // older server rules accept fewer fields: the answer is still saved, first without the booking source, then without name and phone
        try { await DB.collection('surveys').doc(id).set(sv); }
        catch (e5){ if (!src && !gn && !gp) throw e5; delete sv.src;
          try { await DB.collection('surveys').doc(id).set(sv); } catch (e6){ if (!gn && !gp) throw e6; delete sv.guestName; delete sv.guestPhone; await DB.collection('surveys').doc(id).set(sv); } }
        paintGuest('sent_s');
      }
    } catch { $('#gE').textContent = t.err; bt.disabled = false; }
  });
}
/* ========== «جولات الملاحظات»: free walkthrough → findings with photos → report → departments answer by a private link ==========
   walks/{id}: { hotel, title, date, by, byName, status:'جارية'|'مكتملة', createdAt, sent:{ dept:{ at, to } } }
   findings live in capa with walkId: { wn, desc, loc, room, pos, area, ftype, dept, due, photos[], deptStatus:'تم'|'جاري', deptNote, deptEta, deptAt } */
export const WALK_AREAS: any[] = ['السلامة والحريق','التكييف','الأسقف والجدران','الأرضيات','الأبواب والأقفال','الأثاث واللوحات','الإضاءة','الغرف ودورات المياه','الممرات والمصاعد','المناطق العامة','أخرى'];
export const WALK_TYPES: any[] = ['صيانة','نظافة','مخلفات وترتيب','تجهيزات ناقصة','سلامة'];
export const WALK_POS: any[] = [['in','داخل غرفة'],['bath','دورة مياه غرفة'],['door','مدخل غرفة'],['opp','مقابل غرفة'],['near','بجانب غرفة']];
export const W: Record<string, any> = { id:null, tab:'list', ff:'', fd:'', an:{ hotel:'', months:'6' }, form:null };
export const walkOf = (id?: any) => (S.walks || ([] as any[])).find((w?: any) => w.id === id);
export const walkItems = (id?: any) => S.capa.filter((c?: any) => c.walkId === id).sort((a?: any, b?: any) => (a.wn || 0) - (b.wn || 0));
export const posLbl = (k?: any) => (WALK_POS.find((p?: any) => p[0] === k) || WALK_POS[3])[1];
export const walkLoc = (room?: any, pos?: any, place?: any) => [room ? `${posLbl(pos)} ${room}` : '', place].filter(Boolean).join(' – ');
export function fState(c?: any){
  if (c.status === 'مغلقة') return { k:'closed', label:'مغلقة', cls:'ok' };
  if (c.deptStatus === 'تم') return { k:'review', label:'تم · بانتظار التحقق', cls:'warn' };
  const late = c.due && c.due < today();
  if (c.deptStatus === 'جاري') return { k:'progress', label:'جاري' + (c.deptEta ? ' · ' + fDate(c.deptEta) : ''), cls: late ? 'bad' : 'neu' };
  return late ? { k:'late', label:'متأخرة · لم يرد', cls:'bad' } : { k:'open', label:'لم يرد بعد', cls:'neu' };
}
export function walkStats(items?: any){
  const st: Record<string, any> = { total:items.length, closed:0, review:0, progress:0, open:0, late:0 };
  items.forEach((c?: any) => { const k = fState(c).k; if (k === 'closed') st.closed++; else if (k === 'review') st.review++; else if (k === 'progress') st.progress++; else { st.open++; if (k === 'late') st.late++; } });
  st.pct = st.total ? Math.round(st.closed / st.total * 100) : 0; return st;
}
export const countBy = (arr?: any, f?: any) => { const m: Record<string, any> = {}; arr.forEach((x?: any) => { const k = f(x); if (k) m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((a?: any, b?: any) => b[1] - a[1]); };
export const canWalk = () => can('capa');
export function paintWalk(){
  const w = walkOf(W.id); if (!w) return;
  const items = walkItems(w.id), st = walkStats(items), depts = countBy(items, (c?: any) => c.dept);
  $('#wkTop').innerHTML = `<div class="kpis wk-kpis">
      <div class="card kpi"><span class="ic">${icon('camera')}</span><span class="v num">${st.total}</span><span class="l">ملاحظة</span></div>
      <div class="card kpi ok"><span class="ic">${icon('check')}</span><span class="v num">${st.closed}</span><span class="l">مغلقة · ${st.pct}%</span></div>
      <div class="card kpi ${st.review ? 'warn' : ''}"><span class="ic">${icon('flag')}</span><span class="v num">${st.review}</span><span class="l">بانتظار تحققك</span></div>
      <div class="card kpi ${st.late ? 'bad' : ''}"><span class="ic">${icon('late')}</span><span class="v num">${st.open + st.progress}</span><span class="l">جاري أو لم يرد${st.late ? ` · ${st.late} متأخرة` : ''}</span></div></div>
    ${depts.length ? `<section class="card"><h2>${icon('user')}الأقسام</h2><div class="wk-depts">${depts.map(([d]: any) => { const di = items.filter((c?: any) => c.dept === d), ds = walkStats(di), sent = w.sent?.[d];
      return `<div class="wk-dept"><div><b>${esc(d)}</b><small>${sent ? `أُرسل ${esc(fDate(sent.at.slice(0, 10)))}` : 'لم يُرسل بعد'}</small></div><span class="num">${ds.closed + ds.review}/${ds.total}</span><div class="rg-bar"><i style="width:${ds.total ? Math.round((ds.closed + ds.review) / ds.total * 100) : 0}%"></i></div></div>`; }).join('')}</div></section>` : ''}`;
  const fl: any[] = [['', 'الكل', st.total], ['review', 'بانتظار التحقق', st.review], ['progress', 'جاري', st.progress], ['open', 'لم يرد', st.open], ['closed', 'مغلقة', st.closed]];
  $('#wkF').innerHTML = `<div class="mt-tabs">${fl.map(([k, t, n]: any) => `<button aria-selected="${W.ff === k}" data-act="wk-ff" data-k="${k}">${t} <span class="cnt num">${n}</span></button>`).join('')}</div>
    ${depts.length > 1 ? `<select id="wkD" aria-label="القسم"><option value="">كل الأقسام</option>${opt(depts.map(([d]: any) => [d, d]), W.fd)}</select>` : ''}`;
  $('#wkD')?.addEventListener('change', (e?: any) => { W.fd = e.target.value; paintWalk(); });
  const list = items.filter((c?: any) => (!W.fd || c.dept === W.fd) && (!W.ff || (W.ff === 'open' ? ['open', 'late'].includes(fState(c).k) : fState(c).k === W.ff)));
  $('#wkList').innerHTML = list.length ? list.map((c?: any) => { const s = fState(c), ph = (c.photos || ([] as any[]))[0], af = (c.afterPhotos || ([] as any[])).slice(-1)[0];
    return `<div class="wk-item"><div class="wk-ph">${ph ? `<button class="thumb" data-act="ph-view" data-pid="${esc(ph)}"><img src="${photoSrc(ph)}" alt="" loading="lazy"></button>` : `<span class="thumb wk-noph">${icon('camera')}</span>`}${af ? `<button class="thumb wk-after" data-act="ph-view" data-pid="${esc(af)}" title="بعد"><img src="${photoSrc(af)}" alt="" loading="lazy"></button>` : ''}${(c.videos || ([] as any[])).map((v?: any, i?: any) => `<button class="thumb wk-vid" data-act="vid-play" data-id="${c.id}" data-i="${i}" title="تشغيل الفيديو"><img src="${photoSrc(v.poster)}" alt="" loading="lazy"><i>▶</i></button>`).join('')}</div>
      <div class="wk-tx"><b><span class="wk-n num">${c.wn || ''}</span>${esc(c.observationPro || c.desc || c.observation || '')}</b>${c.observationPro ? `<small title="النص الأصلي">${icon('edit')} الأصل: ${esc(c.desc || c.observation || '')}</small>` : ''}
        <small>${c.loc ? esc(c.loc) + ' · ' : ''}${esc(c.area || '')}${c.ftype ? ' · ' + esc(c.ftype) : ''}</small>
        <small>${esc(c.dept || '')} · الموعد ${c.due ? esc(fDate(c.due)) : '—'}${c.status === 'مغلقة' && c.closedAt ? ' · أُغلقت ' + esc(fDate(c.closedAt.slice(0, 10))) : ''}</small>
        ${c.deptNote ? `<div class="wk-note">${icon('reply')}<span>${esc(c.deptNote)}${c.deptAt ? ` <small>· ${esc(fDate(c.deptAt.slice(0, 10)))}</small>` : ''}</span></div>` : ''}</div>
      <div class="wk-act"><span class="pill ${s.cls}">${s.label}</span>${canWalk() ? `<div class="row-btns">${c.status !== 'مغلقة' ? `<button class="btn sm ${s.k === 'review' ? 'pri' : ''}" data-act="wf-close" data-id="${c.id}">${icon('check')}تحقق وأغلق</button>` : ''}${c.status === 'مغلقة' || c.deptStatus === 'تم' ? `<button class="btn sm" data-act="wf-reopen" data-id="${c.id}">إعادة فتح</button>` : ''}<button class="btn sm ghost" data-act="wf-edit" data-id="${c.id}" aria-label="تعديل">${icon('edit')}</button></div>` : ''}</div></div>`; }).join('')
    : `<div class="empty">${items.length ? 'لا توجد ملاحظات بهذا التصنيف.' : 'لا توجد ملاحظات بعد. اضغط «ملاحظة جديدة» وصوّر أول ملاحظة.'}</div>`;
}
export function walkNewForm(){
  const hs = hotels();
  window.__hqiModal.open('walkNew'); // [react-modal] src/modals/WalkModals.tsx
  $('#wnF').addEventListener('submit', async (e?: any) => { e.preventDefault(); const id = newId('wk');
    try { await save('walks', id, { hotel:$('#wn_h').value, date:$('#wn_d').value || today(), title:$('#wn_t').value.trim() || 'جولة', by:ST.ME.id, byName:ST.ME.name || '', status:'جارية', createdAt:new Date().toISOString() });
      closeModal(); W.id = id; W.ff = ''; W.fd = ''; fullRender(); } catch (er){ toast('تعذّر إنشاء الجولة' + (er?.code ? ' (' + er.code + ')' : '')); } });
}

/* ---------- daily reviews report (the same numbers the message service emails every morning): PowerPoint to edit, or PDF ---------- */
export const RD_PF_STYLE: Record<string, any> = { Booking:{ ar:'بوكينج', c:'1B365D' }, Agoda:{ ar:'أجودا', c:'6B3FA0' }, Google:{ ar:'جوجل', c:'C38A2E' }, Tripadvisor:{ ar:'تريب أدفايزر', c:'6F9443' } };
export function rdData(h?: any, day?: any){
  const done = (r?: any) => !!(r.replied || r.contacted), Y = (RAW.reviews || ([] as any[])).filter((r?: any) => r.hotel === h.id && r.date === day), C = (RAW.courtesy || ([] as any[])).filter((x?: any) => x.hotel === h.id && x.date === day), snaps = snapsOf(h.id).filter((x?: any) => x.date <= day);
  // counted exactly like the weekly reviews + courtesy report (gwData)
  const st = Y.map((r?: any) => Number(r.stars)).filter((x?: any) => x > 0), B = Y.filter(isNeg).sort((a?: any, b?: any) => Number(a.stars) - Number(b.stars)), G = Y.filter((r?: any) => !isNeg(r)).sort((a?: any, b?: any) => Number(b.stars) - Number(a.stars));
  const pos = Y.filter((r?: any) => Number(r.stars) >= 4).length, ans = C.filter((x?: any) => !x.noAnswer), sat = ans.filter((x?: any) => x.sat === 'راضٍ').length, uns = ans.filter((x?: any) => x.sat === 'غير راضٍ').length, satPct = sat + uns ? Math.round(sat / (sat + uns) * 100) : null;
  const a1 = Y.length ? pos / Y.length * 100 : null, idx = a1 == null && satPct == null ? null : Math.round(a1 == null ? satPct : satPct == null ? a1 : (a1 + satPct) / 2);
  const val = (r?: any) => r.score !== '' && r.score != null ? Number(r.score) / (Number(r.scoreMax) || defScale(r.platform)) : Number(r.stars) / 5;
  const P = PLATFORMS.map((p?: any) => { const l = snaps.filter((x?: any) => Number(x.pf?.[p]?.score) > 0), last = l.at(-1), ny = Y.filter((r?: any) => r.platform === p), sc = defScale(p);
    const prev = l.at(-2), num = (v?: any) => v == null || v === '' || isNaN(Number(v)) ? null : Number(v), chg = (a?: any, b?: any) => a != null && b != null ? Math.round((a - b) * 100) / 100 : null;
    const pc = (c?: any) => { for (let i = snaps.length - 1; i >= 0; i--){ if (last && snaps[i].date >= last.date) continue; const v = num(snaps[i].pf?.[p]?.cats?.[c]); if (v != null) return v; } return null; };
    const cats = last ? (PF_CATS[p] || ([] as any[])).map((c?: any) => { const v = num(last.pf[p].cats?.[c]), b = pc(c); return { c, v, b, ch:chg(v, b) }; }).filter((x?: any) => x.v != null) : [];
    return { p, sc, cur:last ? Number(last.pf[p].score) : null, cnt:last && last.pf[p].count != null && last.pf[p].count !== '' ? Number(last.pf[p].count) : null, at:last?.date || '', ny:ny.length,
      prev:prev ? Number(prev.pf[p].score) : null, prevAt:prev?.date || '', ch:last && prev ? chg(Number(last.pf[p].score), Number(prev.pf[p].score)) : null, cats,
      avg:ny.length ? (Math.round(ny.reduce((a?: any, r?: any) => a + val(r), 0) / ny.length * sc * 10) / 10).toFixed(1) : null }; });
  const req = C.filter(ccReq), wk0 = ymd(cwSat(parseD(day))), wdays: any[] = []; for (let x = parseD(wk0); ymd(x) <= day; x = addDays(x, 1)) wdays.push(ymd(x));
  const Wk = ['Booking', 'Agoda', 'Google', 'Tripadvisor'].map((pf?: any) => pfPeriod(h.id, pf, wk0, day)).filter(Boolean);
  return { h, day, Y, B, G, C, pos, Wk, wdays, avg:st.length ? r1(st.reduce((a?: any, b?: any) => a + b, 0) / st.length) : null, cont:B.filter(done).length, changed:B.filter((r?: any) => r.fuResult === 'غيّر تقييمه').length,
    ansPct:C.length ? Math.round(ans.length / C.length * 100) : null, satPct, idx, reqOpen:req.filter((x?: any) => ccState(x).k !== 'done').length, P, top:countBy(B, (r?: any) => (r.item || '').trim() || 'غير محدد').slice(0, 5),
    act:(r?: any) => done(r) ? ['تم التواصل', r.responder, r.fuResult === 'غيّر تقييمه' && r.newStars ? `غيّر تقييمه إلى ${r.newStars}★` : r.fuResult, r.fuNote].filter(Boolean).join(' · ') : 'لم يتم التواصل بعد', done,
    sc:(r?: any) => r.score === '' || r.score == null ? `${r.stars}★` : `${r.score}/${r.scoreMax || defScale(r.platform)}` };
}
export const rdPct = (v?: any) => v == null ? '—' : v + '%';
export const rdDayN = (s?: any) => new Intl.DateTimeFormat('ar', { weekday:'long' }).format(parseD(s));
// one platform's week as a card, like «المؤشرات اليومية للمنصات» on the reviews page (PDF)
export function rdWkCard(r?: any, days?: any){
  const cc = (v?: any) => v == null || v === 0 ? '#8a8f99' : v > 0 ? '#1E8150' : '#B53A31', pc = r.pct >= 90 ? ['#E6F4EC', '#1E8150'] : r.pct >= 80 ? ['#FBF0DE', '#B8650F'] : ['#FBE4E1', '#B53A31'];
  return `<div style="border:1px solid #E6DCCB;border-radius:12px;background:#fff;padding:10px 12px">
    <div style="display:flex;align-items:center;gap:8px"><b style="font-size:15px">${esc(r.pf)}</b><b style="margin-inline-start:auto;font-size:24px">${r.cur ?? '—'}<small style="font-size:12px;color:#8a8f99;font-weight:400">/${r.sc}</small></b>${r.pct != null ? `<span style="background:${pc[0]};color:${pc[1]};border-radius:99px;padding:2px 8px;font-size:11.5px;font-weight:700">${r.pct}%</span>` : ''}</div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin:8px 0;font-size:10.5px;color:#6b7686"><span>التغيّر خلال الأسبوع<b style="display:block;font-size:13px;color:${cc(r.ch)}">${fmtCh(r.ch)}</b></span><span>متوسط الأسبوع<b style="display:block;font-size:13px;color:#2A1A17">${r.avg ?? '—'}${r.avgPct != null ? ` · ${r.avgPct}%` : ''}</b></span><span>تقييمات جديدة<b style="display:block;font-size:13px;color:#2A1A17">${r.newRev}</b></span></div>
    ${r.cats.length ? `<table style="width:100%;font-size:11.5px;border-collapse:collapse">${r.cats.map(([c, v, b]: any) => { const dd = b == null ? null : Math.round((v - b) * 100) / 100; return `<tr><td style="padding:3px 2px;border-top:1px dashed #E6DCCB">${esc(c)}</td><td style="border-top:1px dashed #E6DCCB;font-weight:700">${v}</td><td style="border-top:1px dashed #E6DCCB;color:#6b7686">${pctS(v, r.sc)}%</td><td style="border-top:1px dashed #E6DCCB;font-weight:700;color:${cc(dd)}">${fmtCh(dd)}</td></tr>`; }).join('')}</table>` : ''}
    <div style="display:flex;gap:3px;margin-top:8px">${days.map((dy?: any) => { const x = r.days.find((y?: any) => y.d === dy); return `<div style="flex:1;text-align:center;background:#F7F3EA;border-radius:7px;padding:3px 0;font-size:9.5px;color:#6b7686">${rdDayN(dy)}<b style="display:block;font-size:11.5px;color:#2A1A17">${x?.score ?? '·'}</b>${x?.newRev ? `<span style="color:#1E8150">+${x.newRev}</span>` : ''}</div>`; }).join('')}</div></div>`;
}
export function rdPaper(d?: any){
  const pfCard = (x?: any) => { const s = RD_PF_STYLE[x.p] || { ar:x.p, c:'344D43' };
    return `<div style="border:1px solid #E6DCCB;border-top:6px solid #${s.c};border-radius:12px;background:#fff;padding:12px 8px 10px;text-align:center">
      <div style="font-weight:700;font-size:15px;color:#2A1A17">${esc(s.ar)}</div>
      <div style="margin:4px 0 2px"><b style="font-family:var(--f-display);font-size:34px;color:#${s.c}">${x.cur != null ? Number(x.cur).toFixed(1) : '—'}</b><span style="color:#8a8f99;font-size:14px">/${x.sc}</span></div>
      <div style="color:#6b7686;font-size:12.5px;border-bottom:1px solid #EFE8DC;padding-bottom:8px">${x.cnt != null ? `${x.cnt.toLocaleString('en')} تقييم` : '&nbsp;'}</div>
      <div style="font-weight:700;font-size:13.5px;margin-top:8px;color:${x.ny ? '#2A1A17' : '#8a8f99'}">${x.ny ? `${x.ny} جديد اليوم` : 'لا يوجد جديد'}</div>
      <div style="color:#6b7686;font-size:11.5px">${x.ny ? `المتوسط ${x.avg}/${x.sc}` : x.at ? `آخر قراءة ${esc(fDate(x.at))}` : '&nbsp;'}</div></div>`; };
  const tile = (v?: any, l?: any, c: any = '#344D43') => `<div><b style="color:${c}">${v}</b>${l}</div>`;
  return `<div class="paper wide rd-page">${paperHead('التقرير اليومي للتقييمات', `${esc(d.h.name)} · ${esc(fDateY(d.day))}`)}
    <h2>الملخص</h2><div class="pstats">${tile(rdPct(d.idx), 'مؤشر رضا النزلاء', d.idx == null ? '#344D43' : d.idx >= 80 ? '#1E8150' : d.idx < 60 ? '#B53A31' : '#B8650F')}${tile(d.Y.length, `تقييمات اليوم${d.avg != null ? ` · متوسط ${d.avg}/5` : ''}`)}${tile(`${d.pos} / ${d.B.length}`, 'إيجابية / سلبية')}${tile(d.B.length ? `${d.cont} / ${d.B.length}` : '—', 'تم التواصل مع السلبية')}</div>
    <div class="pstats">${tile(d.C.length, 'مكالمات المجاملة')}${tile(rdPct(d.ansPct), 'نسبة الرد')}${tile(rdPct(d.satPct), 'النزلاء الراضون')}${tile(d.reqOpen, 'طلبات مفتوحة', d.reqOpen ? '#B53A31' : '#344D43')}</div>
    <h2>التقييم العام على المنصات</h2><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px">${['Booking', 'Agoda', 'Google', 'Tripadvisor'].map((p?: any) => d.P.find((x?: any) => x.p === p)).filter(Boolean).map(pfCard).join('')}</div>
    ${d.Wk.length ? `<h2>المؤشرات اليومية للمنصات — الأسبوع</h2><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px">${d.Wk.map((r?: any) => rdWkCard(r, d.wdays)).join('')}</div>` : ''}
    <h2>التقييمات السلبية وماذا تم العمل (${d.B.length})</h2>${d.B.length ? `<table><tr><th>المنصة</th><th class="n">التقييم</th><th>تعليق النزيل</th><th>ماذا تم العمل</th></tr>${d.B.map((r?: any) => `<tr><td>${esc(r.platform)}</td><td class="n bad">${esc(d.sc(r))}</td><td>${esc(String(r.note || '—').slice(0, 220))}</td><td class="${d.done(r) ? 'ok' : 'bad'}">${esc(d.act(r))}</td></tr>`).join('')}</table>` : '<p class="ok">لا توجد تقييمات سلبية.</p>'}
    ${d.top.length ? `<h2>أسباب التقييمات السلبية</h2><table><tr><th>السبب</th><th class="n">التكرار</th><th>النسبة</th></tr>${d.top.map(([k, v]: any) => { const p = Math.round(v / d.B.length * 100); return `<tr><td>${esc(k)}</td><td class="n">${v}</td><td>${p}%<span class="mbar" style="width:${Math.round(p * 1.6)}px"></span></td></tr>`; }).join('')}</table>` : ''}
    <h2>التقييمات الإيجابية (${d.G.length})</h2>${d.G.length ? `<table><tr><th>المنصة</th><th class="n">التقييم</th><th>تعليق النزيل</th></tr>${d.G.map((r?: any) => `<tr><td>${esc(r.platform)}</td><td class="n ok">${esc(d.sc(r))}</td><td>${esc(String(r.note || '—').slice(0, 220))}</td></tr>`).join('')}</table>` : '<p class="mut">لا توجد.</p>'}
    <p class="mut" style="font-size:11px;margin-top:12px">مؤشر رضا النزلاء = متوسط نسبة التقييمات الإيجابية (4★ فأكثر) ونسبة الراضين في مكالمات المجاملة — بنفس حساب التقرير الأسبوعي.</p></div>`;
}
export async function rdPdf(L?: any){
  const host = document.createElement('div'); host.className = 'export-host'; host.innerHTML = L.map(rdPaper).join(''); document.body.appendChild(host);
  try { await Promise.all([...host.querySelectorAll('img')].map((im?: any) => im.complete ? 0 : new Promise((res?: any) => { im.onload = im.onerror = res; })));
    await nodesToPdf([...host.querySelectorAll('.rd-page')], `التقرير اليومي للتقييمات - ${L.length > 1 ? 'كل الفنادق' : L[0].h.name} ${L[0].day}`, true); } finally { host.remove(); }
}
export async function rdPptx(L?: any){
  await loadLib(LIBS.pptx);
  const P = new window.PptxGenJS(); P.layout = 'LAYOUT_WIDE'; P.rtlMode = true;
  const M = 0.45, CW = 12.43, colX = (i?: any, n?: any, w?: any, gap?: any) => M + CW - (i + 1) * w - i * gap;
  const F = 'Dubai', DK = '2A1A17', GOLD = 'A8853F', LIGHT = 'F7F3EA', LN = 'E6DCCB', RED = 'B53A31', GREEN = '1E8150', MUT = '6E6A64';
  const T = (o?: any) => ({ fontFace:F, rtlMode:true, lang:'ar-SA', align:'right', valign:'middle', color:DK, margin:0, ...o });
  const bg = await toJpeg(await urlData('brand/rep-bg.jpg') || '', 1600), logo = await logoImg(500);
  const slide = (title?: any, sub?: any) => { const s = P.addSlide(); s.background = bg ? { data:(bg as any).data } : { color:'FFFFFF' };
    if (logo) s.addImage({ data:(logo as any).data, x:0.4, y:0.25, w:0.95, h:0.95 * (logo as any).h / (logo as any).w });
    s.addText(title, T({ x:3, y:0.28, w:9.9, h:0.6, fontSize:26, bold:true, color:'9A7838' })); if (sub) s.addText(sub, T({ x:3, y:0.86, w:9.9, h:0.36, fontSize:13, color:'3B4657' }));
    s.addShape(P.shapes.LINE, { x:0.45, y:1.38, w:12.43, h:0, line:{ color:'3E2522', width:2 } }); return s; };
  const bar = (s?: any, t?: any, y?: any) => { s.addShape(P.shapes.RECTANGLE, { x:0.45, y, w:12.43, h:0.42, fill:{ color:GOLD }, line:{ color:GOLD } }); s.addShape(P.shapes.RECTANGLE, { x:12.82, y, w:0.06, h:0.42, fill:{ color:'3E2522' }, line:{ color:'3E2522' } });
    s.addText(t, T({ x:0.7, y, w:11.95, h:0.42, fontSize:15, bold:true })); };
  const tile = (s?: any, x?: any, y?: any, w?: any, h?: any, big?: any, lbl?: any, color: any = '344D43') => { s.addShape(P.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius:0.08, fill:{ color:'FFFFFF' }, line:{ color:LN } });
    s.addText(String(big), T({ x:x + 0.15, y:y + 0.08, w:w - 0.3, h:h * 0.55, fontSize:24, bold:true, color })); s.addText(lbl, T({ x:x + 0.15, y:y + h * 0.58, w:w - 0.3, h:h * 0.34, fontSize:10.5, color:MUT })); };
  const cell = (t?: any, i?: any, o: any = {}) => ({ text:String(t ?? ''), options:{ fill:{ color:i % 2 ? 'FBF8F2' : 'FFFFFF' }, ...o } });
  const tbl = (s?: any, head?: any, rows?: any, y?: any, colW?: any) => s.addTable([head.map((h?: any) => ({ text:h, options:{ bold:true, color:'3E2522', fill:{ color:'F3EBDA' }, align:'right' } })), ...rows],
    { x:0.45, y, w:12.43, colW, fontFace:F, fontSize:11, color:DK, rtlMode:true, align:'right', valign:'middle', border:{ type:'solid', pt:0.5, color:'D5DDE8' }, autoPage:false, rowH:0.4 });
  for (const d of L){
    const sub = `${d.h.name} · ${fDateY(d.day)}`;
    // slide 1: summary + platforms
    let s = slide('التقرير اليومي للتقييمات', sub); bar(s, 'الملخص', 1.55);
    const ic = d.idx == null ? '344D43' : d.idx >= 80 ? GREEN : d.idx < 60 ? RED : 'B8650F';
    [[rdPct(d.idx), 'مؤشر رضا النزلاء', ic], [d.Y.length, `تقييمات اليوم${d.avg != null ? ` · متوسط ${d.avg}/5` : ''}`], [`${d.pos} / ${d.B.length}`, 'إيجابية / سلبية'], [d.B.length ? `${d.cont} / ${d.B.length}` : '—', 'تم التواصل مع السلبية', d.B.length && d.cont < d.B.length ? RED : '344D43'],
     [d.C.length, `مكالمات المجاملة · رد ${rdPct(d.ansPct)}`], [rdPct(d.satPct), `النزلاء الراضون · ${d.reqOpen} طلب مفتوح`]]
      .forEach(([b, l, c]: any, i?: any) => tile(s, 12.88 - (i + 1) * 2.07 + 0.07, 2.08, 2.0, 1.05, b, l, c));
    bar(s, 'التقييم العام على المنصات', 3.35);
    ['Booking', 'Agoda', 'Google', 'Tripadvisor'].map((p?: any) => d.P.find((x?: any) => x.p === p)).filter(Boolean).forEach((x?: any, i?: any) => { const st = RD_PF_STYLE[x.p], w = 2.95, X = 12.88 - (i + 1) * (w + 0.2) + 0.2, Y0 = 3.9;
      s.addShape(P.shapes.ROUNDED_RECTANGLE, { x:X, y:Y0, w, h:3.2, rectRadius:0.1, fill:{ color:'FFFFFF' }, line:{ color:LN } });
      s.addShape(P.shapes.RECTANGLE, { x:X + 0.08, y:Y0, w:w - 0.16, h:0.09, fill:{ color:st.c }, line:{ color:st.c } });
      s.addText(st.ar, T({ x:X, y:Y0 + 0.2, w, h:0.45, fontSize:17, bold:true, align:'center' }));
      s.addText([{ text:x.cur != null ? Number(x.cur).toFixed(1) : '—', options:{ fontSize:40, bold:true, color:st.c } }, { text:`/${x.sc}`, options:{ fontSize:16, color:'8A8F99' } }], T({ x:X, y:Y0 + 0.7, w, h:0.85, align:'center', rtlMode:false }));
      s.addText(x.cnt != null ? `${x.cnt.toLocaleString('en')} تقييم` : '', T({ x:X, y:Y0 + 1.55, w, h:0.4, fontSize:13, color:MUT, align:'center' }));
      s.addShape(P.shapes.LINE, { x:X + 0.3, y:Y0 + 2.05, w:w - 0.6, h:0, line:{ color:'EFE8DC', width:1 } });
      s.addText(x.ny ? `${x.ny} جديد اليوم` : 'لا يوجد جديد', T({ x:X, y:Y0 + 2.15, w, h:0.45, fontSize:15, bold:true, align:'center', color:x.ny ? DK : '8A8F99' }));
      s.addText(x.ny ? `المتوسط ${x.avg}/${x.sc}` : x.at ? `آخر قراءة ${fDate(x.at)}` : '', T({ x:X, y:Y0 + 2.6, w, h:0.4, fontSize:12, color:MUT, align:'center' })); });
    // negative reviews and what was done, 7 a slide; then the reasons; then the positive ones
    const negs = d.B.length ? d.B : [null];
    for (let i = 0; i < negs.length; i += 7){ s = slide('التقييمات السلبية وماذا تم العمل', sub); bar(s, `التقييمات السلبية (${d.B.length})${d.B.length > 7 ? ` — ${i + 1} إلى ${Math.min(i + 7, d.B.length)}` : ''}`, 1.55);
      if (!d.B.length){ s.addText('لا توجد تقييمات سلبية في هذا اليوم', T({ x:1, y:2.6, w:11.3, h:0.6, fontSize:20, color:GREEN, align:'center' })); }
      else tbl(s, ['المنصة', 'التقييم', 'تعليق النزيل', 'ماذا تم العمل'], d.B.slice(i, i + 7).map((r?: any, k?: any) => [cell(r.platform, k), cell(d.sc(r), k, { color:RED, bold:true, align:'center' }), cell(String(r.note || '—').slice(0, 200), k), cell(d.act(r), k, { color:d.done(r) ? GREEN : RED, bold:!d.done(r) })]), 2.1, [1.6, 1.2, 5.6, 4.03]);
      if (i + 7 >= negs.length && d.top.length){ const y = d.B.length ? Math.min(6.0, 2.6 + Math.min(7, d.B.length - i) * 0.55) : 3.6;
        s.addText([{ text:'أكثر الأسباب: ', options:{ bold:true, color:'3E2522' } }, { text:d.top.map(([k, v]: any) => `${k} (${v})`).join('  ·  '), options:{ color:DK } }], T({ x:0.45, y, w:12.43, h:0.5, fontSize:13, fill:{ color:LIGHT } })); } }
    // the platforms' week as four cards in one row, like «المؤشرات اليومية للمنصات» on the reviews page
    if (d.Wk.length){ s = slide('المؤشرات اليومية للمنصات', sub); bar(s, `الأسبوع من ${fDate(d.wdays[0])} إلى ${fDate(d.day)}`, 1.55);
      const kw = (CW - 3 * 0.15) / 4, kh = 5.15, cc = (v?: any) => v == null || v === 0 ? '8A8F99' : v > 0 ? GREEN : RED;
      d.Wk.forEach((r?: any, i?: any) => { const X = colX(i, 4, kw, 0.15), Y = 2.1;
        s.addShape(P.shapes.ROUNDED_RECTANGLE, { x:X, y:Y, w:kw, h:kh, rectRadius:0.08, fill:{ color:'FFFFFF' }, line:{ color:LN } });
        s.addText(r.pf, T({ x:X + 1.6, y:Y + 0.12, w:kw - 1.72, h:0.42, fontSize:12.5, bold:true, fit:'shrink' }));
        s.addText([{ text:String(r.cur ?? '—'), options:{ fontSize:19, bold:true, color:DK } }, { text:`/${r.sc}`, options:{ fontSize:10, color:'8A8F99' } }], T({ x:X + 0.75, y:Y + 0.1, w:0.85, h:0.48, align:'center', rtlMode:false }));
        if (r.pct != null){ const pc = r.pct >= 90 ? ['E6F4EC', GREEN] : r.pct >= 80 ? ['FBF0DE', 'B8650F'] : ['FBE4E1', RED];
          s.addShape(P.shapes.ROUNDED_RECTANGLE, { x:X + 0.1, y:Y + 0.18, w:0.62, h:0.3, rectRadius:0.15, fill:{ color:pc[0] }, line:{ color:pc[0] } });
          s.addText(`${r.pct}%`, T({ x:X + 0.1, y:Y + 0.18, w:0.62, h:0.3, fontSize:9, bold:true, color:pc[1], align:'center' })); }
        const sw = (kw - 0.24) / 3;
        [['التغيّر خلال الأسبوع', fmtCh(r.ch), cc(r.ch)], ['متوسط الأسبوع', `${r.avgPct != null ? `${r.avgPct}% · ` : ''}${r.avg ?? '—'}`, DK], ['تقييمات جديدة', String(r.newRev), DK]].forEach(([l, v, c]: any, k?: any) => {
          const x = X + kw - 0.12 - (k + 1) * sw; s.addText(l, T({ x, y:Y + 0.66, w:sw, h:0.26, fontSize:8.5, color:MUT })); s.addText(v, T({ x, y:Y + 0.92, w:sw, h:0.32, fontSize:10.5, bold:true, color:c, fit:'shrink' })); });
        r.cats.slice(0, 7).forEach(([cn, v, b]: any, k?: any) => { const yy = Y + 1.35 + k * 0.31, dd = b == null ? null : Math.round((v - b) * 100) / 100;
          s.addShape(P.shapes.LINE, { x:X + 0.12, y:yy, w:kw - 0.24, h:0, line:{ color:'E6DCCB', width:0.75, dashType:'dash' } });
          s.addText(cn, T({ x:X + 1.6, y:yy, w:kw - 1.72, h:0.31, fontSize:9.5, fit:'shrink' }));
          s.addText(String(v), T({ x:X + 1.13, y:yy, w:0.45, h:0.31, fontSize:10, bold:true, align:'center' }));
          s.addText(`${pctS(v, r.sc)}%`, T({ x:X + 0.68, y:yy, w:0.45, h:0.31, fontSize:9, color:MUT, align:'center' }));
          s.addText(fmtCh(dd), T({ x:X + 0.06, y:yy, w:0.62, h:0.31, fontSize:9.5, bold:dd != null && dd !== 0, color:cc(dd), align:'center' })); });
        const dw = (kw - 0.24 - (d.wdays.length - 1) * 0.04) / d.wdays.length;
        d.wdays.forEach((dy?: any, k?: any) => { const x0 = X + kw - 0.12 - (k + 1) * dw - k * 0.04, y0 = Y + kh - 0.82, x = r.days.find((z?: any) => z.d === dy);
          s.addShape(P.shapes.ROUNDED_RECTANGLE, { x:x0, y:y0, w:dw, h:0.7, rectRadius:0.06, fill:{ color:'F7F3EA' }, line:{ color:'F7F3EA' } });
          s.addText(rdDayN(dy), T({ x:x0, y:y0 + 0.02, w:dw, h:0.22, fontSize:7, color:MUT, align:'center' }));
          s.addText(String(x?.score ?? '·'), T({ x:x0, y:y0 + 0.24, w:dw, h:0.24, fontSize:9.5, bold:true, align:'center' }));
          if (x?.newRev) s.addText(`+${x.newRev}`, T({ x:x0, y:y0 + 0.46, w:dw, h:0.2, fontSize:7.5, color:GREEN, align:'center' })); }); }); }
    for (let i = 0; i < d.G.length; i += 9){ s = slide('التقييمات الإيجابية', sub); bar(s, `التقييمات الإيجابية (${d.G.length})${d.G.length > 9 ? ` — ${i + 1} إلى ${Math.min(i + 9, d.G.length)}` : ''}`, 1.55);
      tbl(s, ['المنصة', 'التقييم', 'تعليق النزيل'], d.G.slice(i, i + 9).map((r?: any, k?: any) => [cell(r.platform, k), cell(d.sc(r), k, { color:GREEN, bold:true, align:'center' }), cell(String(r.note || '—').slice(0, 220), k)]), 2.1, [1.8, 1.4, 9.23]); }
  }
  await P.writeFile({ fileName:`التقرير اليومي للتقييمات - ${L.length > 1 ? 'كل الفنادق' : L[0].h.name} ${L[0].day}.pptx` });
}
export function rdForm(){
  window.__hqiModal.open('rd'); // [react-modal] src/modals/PlanModals.tsx
  const go = (fn?: any) => async (e?: any) => { const b = e.currentTarget, d = $('#rd_d').value, hid = $('#rd_h').value; if (!d){ $('#rd_s').innerHTML = '<b class="bad">اختاري اليوم</b>'; return; }
    b.disabled = true; $('#rd_s').textContent = 'جارٍ تجهيز الملف…';
    try { await fn((hid ? hotels().filter((h?: any) => h.id === hid) : hotels()).map((h?: any) => rdData(h, d))); $('#rd_s').textContent = 'تم التحميل ✓'; }
    catch (er){ console.error(er); $('#rd_s').innerHTML = '<b class="bad">تعذّر تجهيز الملف، حاولي مرة ثانية</b>'; } finally { b.disabled = false; } };
  $('#rd_pp').addEventListener('click', go(rdPptx)); $('#rd_pd').addEventListener('click', go(rdPdf));
}

/* ---------- «التقرير الأسبوعي للتقييمات ومكالمات المجاملة»: same layout as the complaints weekly report —
   PowerPoint dashboard (numbers, comparison, charts, solutions), PDF summary, Excel action plan, and an email to the boss ---------- */
export const CC_DEPT_AR: Record<string, any> = { 'Rec':'المكتب الأمامي', 'H/K':'الإشراف الداخلي', 'Maintenance':'الهندسة والصيانة', 'F&B':'الأغذية والمشروبات', 'Security':'الأمن والسلامة' };
export const gwItemDept = (it?: any) => /نظاف|تدبير|غرف|مناشف|housekeep/i.test(it) ? 'الإشراف الداخلي' : /صيان|تكييف|سباك|كهرب|مصعد/i.test(it) ? 'الهندسة والصيانة'
  : /استقبال|مكتب|تسجيل|موظف|طاقم|front/i.test(it) ? 'المكتب الأمامي' : /طعام|إفطار|مطعم|f&b|food/i.test(it) ? 'الأغذية والمشروبات' : /إنترنت|واي|wifi/i.test(it) ? 'تقنية المعلومات' : 'الجودة';
export const gwDone = (x?: any) => [x.replied || x.contacted ? `تم التواصل${x.responder ? ' — ' + x.responder : ''}${x.contactOn ? ' (' + cwDay(x.contactOn) + ')' : ''}` : 'لم يتم التواصل بعد',
  x.fuResult === 'غيّر تقييمه' && x.newStars ? `غيّر تقييمه إلى ${x.newStars}★` : x.fuResult || '', x.fuNote || ''].filter(Boolean).join(' · ');
export const PF_HOW: Record<string, any> = { Booking:'من 1 إلى 10 · المتوسط يُحسب من تقييمات آخر 36 شهراً فقط · يظهر للنزيل قبل الحجز ويؤثر على ترتيب الفندق في البحث',
  Google:'من 1 إلى 5 نجوم · متوسط كل التقييمات بلا مدة انتهاء · يظهر في البحث والخرائط ويؤثر على ظهور الفندق',
  Agoda:'من 1 إلى 10 · المتوسط مع وزن أكبر للتقييمات الحديثة · يؤثر على ترتيب الفندق في نتائج البحث',
  Tripadvisor:'من 1 إلى 5 · ترتيب الفندق بين فنادق المدينة يعتمد على درجة التقييمات وحداثتها وعددها' };
// how much one review weighs on this hotel's platform score
export function gwWeight(hid?: any, pf?: any){ const x = hid && pfImpact(hid, pf); if (!x || !x.tot || !x.est) return null;
  const S = x.S, bad = 1, good = PF_TYPICAL(pf), n = x.tot, f = (v?: any) => Math.round(v * 1000) / 1000, u = x.undo(bad);
  return { S, cur:x.est, n, down:f((x.est - bad) / (n + 1)), up:f((good - bad) / n), top:u.top, typ:u.typ, good }; }
export const gwWeightTxt = (w?: any, pf?: any) => w ? `التقييم الحالي ${w.cur} من ${w.S} على ${w.n} تقييم: تقييم سلبي واحد (${1}/${w.S}) يُنزله ${w.down} · تعويضه يحتاج ${w.top || '—'} تقييم ${w.S}/${w.S} جديد · تغيير تقييم سلبي واحد إلى ${w.good} يرفعه ${w.up} فوراً بدون انتظار تقييمات جديدة` : 'أدخلي القراءة اليومية للمنصة (التقييم والعدد) ليظهر أثر كل تقييم';
export const gwDue = (k?: any, td: any = today()) => ymd(addDays(parseD(td), k === 'فوري' ? 1 : k === 'عاجل' ? 3 : 7));
export function gwData(from?: any, to?: any, hotel?: any, cmp?: any){
  const inH = (x?: any) => !hotel || x.hotel === hotel, inR = (d?: any, f?: any, t?: any) => (d || '') >= f && (d || '') <= t;
  // compared with the chosen period, else the same number of days just before; a week that has not ended yet still counts as the whole week
  const len = Math.round(((parseD(to) as any) - (parseD(from) as any)) / 864e5) + 1, wk = len === 7, pf = cmp?.from || ymd(addDays(parseD(from), -len)), pt = cmp?.to || ymd(addDays(parseD(from), -1));
  const P: Record<string, any> = { len, per:wk ? 'الأسبوع' : 'الفترة', thisP:wk ? 'هذا الأسبوع' : 'هذه الفترة', prevP:wk ? 'الأسبوع السابق' : 'الفترة السابقة', byPrevP:wk ? 'بالأسبوع السابق' : 'بالفترة السابقة', nextP:wk ? 'للأسبوع القادم' : 'للفترة القادمة',
    title:wk ? 'التقرير الأسبوعي' : len % 7 === 0 ? (len === 14 ? 'تقرير أسبوعين' : `تقرير ${len / 7} ${len / 7 <= 10 ? 'أسابيع' : 'أسبوعاً'}`) : len === 1 ? 'تقرير يوم' : len === 2 ? 'تقرير يومين' : `تقرير ${len} ${len <= 10 ? 'أيام' : 'يوماً'}` };
  const rv = (f?: any, t?: any) => (RAW.reviews || ([] as any[])).filter((r?: any) => inH(r) && inR(r.date, f, t)), cc = (f?: any, t?: any) => (RAW.courtesy || ([] as any[])).filter((x?: any) => inH(x) && inR(x.date, f, t));
  const rs = (l?: any) => { const st = l.map((r?: any) => Number(r.stars)).filter((x?: any) => x > 0), neg = l.filter(isNeg), cont = neg.filter((r?: any) => r.replied || r.contacted);
    return { n:l.length, avg: st.length ? r1(st.reduce((a?: any, b?: any) => a + b, 0) / st.length) : null, pos:l.filter((r?: any) => Number(r.stars) >= 4).length, neg:neg.length, cont:cont.length,
      contPct: neg.length ? Math.round(cont.length / neg.length * 100) : null, changed:neg.filter((r?: any) => r.fuResult === 'غيّر تقييمه').length }; };
  const cs = (l?: any) => { const ans = l.filter((x?: any) => !x.noAnswer), sat = ans.filter((x?: any) => x.sat === 'راضٍ'), uns = ans.filter((x?: any) => x.sat === 'غير راضٍ'), scv = ans.map((x?: any) => Number(x.score)).filter((x?: any) => x > 0), req = l.filter(ccReq), done = req.filter((x?: any) => ccState(x).k === 'done');
    return { n:l.length, ans:ans.length, na:l.length - ans.length, ansPct: l.length ? Math.round(ans.length / l.length * 100) : null, sat:sat.length, uns:uns.length,
      satPct: sat.length + uns.length ? Math.round(sat.length / (sat.length + uns.length) * 100) : null, score: scv.length ? r1(scv.reduce((a?: any, b?: any) => a + b, 0) / scv.length) : null, req:req.length, reqDone:done.length, reqOpen:req.length - done.length }; };
  const R = rv(from, to), C = cc(from, to), r = rs(R), pr = rs(rv(pf, pt)), c = cs(C), pc = cs(cc(pf, pt));
  const step = len > 35 ? 7 : 1, days: any[] = [], last = to > today() ? today() : to; for (let d = parseD(from); ymd(d) <= last; d = addDays(d, step)){ const k = ymd(d), e = ymd(addDays(d, step - 1)), k2 = e > to ? to : e, inK = (x?: any) => x.date >= k && x.date <= k2, rr = R.filter(inK), cl = C.filter(inK);
    days.push({ d:k, lbl: step > 1 ? `${cwDay(k)} – ${cwDay(k2)}` : cwDay(k), rv:rr.length, neg:rr.filter(isNeg).length, cc:cl.length, ans:cl.filter((x?: any) => !x.noAnswer).length }); }
  const byPf = PLATFORMS.map((p?: any) => { const l = R.filter((x?: any) => x.platform === p); return l.length ? { pf:p, ...rs(l) } : null; }).filter(Boolean);
  const negList = R.filter(isNeg).sort((a?: any, b?: any) => (a.date || '').localeCompare(b.date || ''));
  const negItems = countBy(negList, (x?: any) => (x.item || '').trim() || 'غير محدد');
  const reqList = C.filter(ccReq).sort((a?: any, b?: any) => (a.date + a.time).localeCompare(b.date + b.time)), reqDepts = countBy(reqList, (x?: any) => CC_DEPT_AR[x.reqDept] || x.reqDept);
  const unhappy = C.filter((x?: any) => !x.noAnswer && (x.sat === 'غير راضٍ' || (Number(x.score) > 0 && Number(x.score) <= 3) || x.online === 'سيئ'));
  const praise = [...R.filter((x?: any) => Number(x.stars) >= 4 && (x.note || '').trim().length > 8).map((x?: any) => ({ t:x.note.trim(), src:x.platform })),
    ...C.filter((x?: any) => x.sat === 'راضٍ' && !ccGeneric(x.comments) && String(x.comments || '').trim().length > 8).map((x?: any) => ({ t:String(x.comments).trim(), src:'مكالمة مجاملة' }))].filter((x?: any, i?: any, a?: any) => a.findIndex((y?: any) => y.t === x.t) === i).slice(0, 6);
  const bandOf = (t?: any) => { const h = parseInt(String(t || '').slice(0, 2), 10); return isNaN(h) ? '' : h < 12 ? 'قبل 12 ظهراً' : h < 16 ? '12 – 4 عصراً' : h < 20 ? '4 – 8 مساءً' : 'بعد 8 مساءً'; };
  const bands = Object.entries(C.reduce((m?: any, x?: any) => { const b = bandOf(x.time); if (b){ (m[b] = m[b] || { n:0, a:0 }).n++; if (!x.noAnswer) m[b].a++; } return m; }, {})).map(([b, o]: any) => ({ b, n:o.n, a:o.a, pct:Math.round(o.a / o.n * 100) })).sort((a?: any, b?: any) => b.pct - a.pct || b.n - a.n);
  const hs = hotel ? [hotel] : hotels().map((h?: any) => h.id), pfRows = hs.flatMap((h?: any) => PLATFORMS.map((p?: any) => { const x = pfPeriod(h, p, from, to); return x ? { h, ...x } : null; }).filter(Boolean));
  const RG = rgRows(hotel).filter((x?: any) => !x.done);
  const ndept = (d?: any) => (({ 'الإشراف الداخلي':'الإشراف الداخلي', 'الهندسة والصيانة':'الهندسة والصيانة', 'المكتب الأمامي':'المكتب الأمامي', 'الأغذية والمشروبات':'الأغذية والمشروبات' } as any))[d] || d || 'أخرى';
  const K = (RAW.complaints || ([] as any[])).filter((x?: any) => inH(x) && inR(String(x.datetime || '').slice(0, 10), from, to)), PK = (RAW.complaints || ([] as any[])).filter((x?: any) => inH(x) && inR(String(x.datetime || '').slice(0, 10), pf, pt));
  const cross: Record<string, any> = {}, add = (dept?: any, k?: any, what?: any) => { const o = cross[ndept(dept)] = cross[ndept(dept)] || { dept:ndept(dept), rv:0, cc:0, k:0, ex:[] }; o[k]++; if (what && o.ex.length < 3 && !o.ex.includes(what)) o.ex.push(what); };
  R.filter(isNeg).forEach((x?: any) => add(gwItemDept(x.item || ''), 'rv', x.item));
  C.filter(ccReq).forEach((x?: any) => add(CC_DEPT_AR[x.reqDept] || x.reqDept, 'cc', String(x.comments || '').slice(0, 30)));
  K.forEach((x?: any) => add(x.dept, 'k', x.category));
  const crossL = Object.values(cross).map((o?: any) => ({ ...o, tot:o.rv + o.cc + o.k, src:[o.rv, o.cc, o.k].filter(Boolean).length })).filter((o?: any) => o.dept !== 'الجميع').sort((a?: any, b?: any) => b.src - a.src || b.tot - a.tot);
  const idx = (rr?: any, cc?: any) => { const a = rr.n ? rr.pos / rr.n * 100 : null, b = cc.satPct; return a == null && b == null ? null : Math.round(a == null ? b : b == null ? a : (a + b) / 2); };
  const sat: Record<string, any> = { now:idx(r, c), prev:idx(pr, pc), k:K.length, pk:PK.length };
  // solutions: each one tied to a number from this week
  const recs: any[] = [], rec = (t?: any, dept?: any, why?: any, k?: any) => recs.push({ t, dept, why, k });
  if (r.neg - r.cont > 0) rec(`التواصل مع ${r.neg - r.cont} ${r.neg - r.cont === 1 ? 'صاحب تقييم سلبي' : 'من أصحاب التقييمات السلبية'} والاعتذار وطلب فرصة للتصحيح`, 'المكتب الأمامي', `تم التواصل مع ${r.cont} من ${r.neg} تقييمات سلبية فقط ${P.thisP}`, 'فوري');
  const ti = negItems.find(([it]: any) => !/^(غير محدد|عام)$/.test(it));
  if (ti){ const ex = negList.find((x?: any) => (x.item || '').trim() === ti[0] && x.note); rec(`معالجة بند «${ti[0]}» بإجراء تصحيحي ومتابعة يومية لمدة أسبوع`, gwItemDept(ti[0]), `${ti[1]} من ${r.neg} تقييمات سلبية على «${ti[0]}»${ex ? `، مثل: «${String(ex.note).slice(0, 70)}»` : ''}`, ti[1] >= 2 ? 'عاجل' : 'تصحيحي'); }
  if (c.reqOpen) rec(`إغلاق ${c.reqOpen} ${c.reqOpen === 1 ? 'طلب نزيل مفتوح' : 'طلبات نزلاء مفتوحة'} من مكالمات المجاملة وإبلاغ النزيل بالتنفيذ`, reqDepts[0]?.[0] || 'المكتب الأمامي', `${c.req} طلبات ${P.thisP}، نُفّذ منها ${c.reqDone}`, 'فوري');
  if (unhappy.length) rec(`زيارة أو اتصال من المدير المناوب بـ ${unhappy.length} ${unhappy.length === 1 ? 'نزيل غير راضٍ' : 'نزلاء غير راضين'} قبل المغادرة لتفادي تقييم سلبي`, 'المكتب الأمامي', `الغرف: ${[...new Set(unhappy.map((x?: any) => x.room).filter(Boolean))].slice(0, 6).join('، ') || '—'}`, 'فوري');
  if (c.n && c.ansPct < 75) rec(bands.length > 1 ? `نقل أغلب مكالمات المجاملة إلى فترة «${bands[0].b}» وإرسال رسالة واتساب لمن لا يرد` : 'إرسال رسالة واتساب لكل نزيل لا يرد على مكالمة المجاملة', 'المكتب الأمامي',
    `نسبة الرد ${c.ansPct}%${bands.length > 1 ? `؛ أعلى نسبة رد ${bands[0].pct}% في «${bands[0].b}» وأقلها ${bands[bands.length - 1].pct}% في «${bands[bands.length - 1].b}»` : ''}`, 'تصحيحي');
  pfRows.filter((x?: any) => x.ch != null && x.ch < 0).slice(0, 2).forEach((x?: any) => rec(`خطة لرفع تقييم ${x.pf}${hs.length > 1 ? ' في ' + hName(x.h) : ''}${x.worst ? ` بالتركيز على «${x.worst[0]}»` : ''}`, x.worst ? gwItemDept(x.worst[0]) : 'الجودة', `انخفض التقييم ${fmtCh(x.ch)} خلال الأسبوع إلى ${x.cur}/${x.sc}${x.worst ? `، وأضعف فئة «${x.worst[0]}» ${x.worst[1]}` : ''}`, 'عاجل'));
  if (RG.length && c.sat){ const g = RG[0]; rec(`دعوة النزلاء الراضين في مكالمات المجاملة لتقييم الفندق على ${g.pf} (رابط التقييم في رسالة المغادرة)`, 'المكتب الأمامي', `${c.sat} نزيلاً عبّروا عن رضاهم ${P.thisP}؛ التقييم الحالي ${g.cur} والهدف ${g.target}${g.perWeek ? `، ويلزم تقريباً ${g.perWeek} تقييمات ممتازة أسبوعياً` : ''}`, 'تصحيحي'); }
  const sys = crossL.find((o?: any) => o.src >= 2); if (sys) rec(`اعتماد خطة تحسين لقسم ${sys.dept} بمتابعة من الإدارة`, sys.dept, `ظهر في ${sys.src} مصادر ${P.thisP}: ${[sys.rv && sys.rv + ' تقييم سلبي', sys.cc && sys.cc + ' طلب من المكالمات', sys.k && sys.k + ' شكوى'].filter(Boolean).join('، ')}`, 'عاجل');
  if (!c.n) rec('تفعيل مكالمات المجاملة يومياً لكل النزلاء المقيمين وتسجيلها في المنصة', 'المكتب الأمامي', `لم تُسجّل مكالمات مجاملة ${P.thisP}`, 'عاجل');
  if (!recs.length) rec('الاستمرار على نفس المستوى وشكر الفريق', 'الجميع', 'لا تقييمات سلبية بدون تواصل ولا طلبات مفتوحة ولا نزلاء غير راضين', 'تصحيحي');
  return { ...P, from, to, pf, pt, hotel, R, C, crossL, sat, r, pr, c, pc, days, byPf, negList, negItems, reqList, reqDepts, unhappy, praise, bands, pfRows, RG, recs,
    online:countBy(C.filter((x?: any) => !x.noAnswer), (x?: any) => x.online), staff:countBy(C, (x?: any) => x.staff), sources:countBy(C, (x?: any) => x.source) };
}
export const gwLabel = (d?: any) => cwLabel(d) + (d.to > today() ? ' (حتى اليوم)' : '');
export async function gwPptx(d?: any){
  await loadLib(LIBS.pptx);
  const P = new window.PptxGenJS(); P.layout = 'LAYOUT_WIDE'; P.rtlMode = true;
  const F = 'Dubai', DK = '1F1A16', GOLD = 'A68A4E', BEIGE = 'C9B48A', LIGHT = 'F5F1EA', RED = 'B3261E', GREEN = '3E7B5A', MUT = '6E5A45', hn = d.hotel ? hName(d.hotel) : 'كل الفنادق';
  const T = (o?: any) => ({ fontFace:F, rtlMode:true, lang:'ar-SA', align:'right', valign:'middle', color:DK, margin:0, ...o });
  const bg = await toJpeg(await urlData('brand/rep-bg.jpg') || '', 1600), logo = await logoImg(500);
  let pg = 0;
  const slide = (title?: any) => { const s = P.addSlide(); pg++; s.background = bg ? { data:(bg as any).data } : { color:'FFFFFF' };
    if (logo) s.addImage({ data:(logo as any).data, x:0.35, y:0.25, w:0.75, h:0.75 * (logo as any).h / (logo as any).w });
    if (title) s.addText(title, T({ x:3, y:0.3, w:9.9, h:0.65, fontSize:26, bold:true }));
    if (pg > 1) s.addText(String(pg), T({ x:0.35, y:7.05, w:0.5, h:0.3, fontSize:10, color:MUT, align:'left' })); return s; };
  const cell = (c?: any, i?: any) => typeof c === 'object' && c && c.text != null ? { text:String(c.text), options:{ fill:{ color: i % 2 ? 'F2EDE4' : 'FFFFFF' }, ...c.options } } : { text:String(c ?? ''), options:{ fill:{ color: i % 2 ? 'F2EDE4' : 'FFFFFF' } } };
  const tbl = (s?: any, head?: any, rows?: any, y?: any, colW?: any, opt: any = {}) => s.addTable([head.map((h?: any) => ({ text:h, options:{ bold:true, color:'FFFFFF', fill:{ color:DK }, align:'center' } })), ...rows.map((r?: any, i?: any) => r.map((c?: any) => cell(c, i)))],
    { x:0.45, y, w:12.43, colW, fontFace:F, fontSize:opt.fs || 11, color:DK, rtlMode:true, align:'right', valign:'middle', border:{ type:'solid', pt:0.5, color:'DDD3C3' }, autoPage:false, rowH:opt.rowH || 0.42 });
  const card = (s?: any, x?: any, y?: any, w?: any, h?: any, big?: any, lbl?: any, sub?: any, color: any = DK, fill: any = LIGHT) => { s.addShape(P.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius:0.08, fill:{ color:fill }, line:{ color:'E6DCCB' } });
    s.addText(String(big), T({ x, y:y + 0.12, w, h:h * 0.42, fontSize:30, bold:true, color, align:'center' })); s.addText(lbl, T({ x:x + 0.1, y:y + h * 0.52, w:w - 0.2, h:0.35, fontSize:12, color:MUT, align:'center' }));
    if (sub) s.addText(sub, T({ x:x + 0.1, y:y + h * 0.52 + 0.33, w:w - 0.2, h:0.45, fontSize:9.5, color:MUT, align:'center', valign:'top' })); };
  const sideCard = (s?: any, x?: any, y?: any, big?: any, txt?: any, color: any = GOLD) => { s.addShape(P.shapes.ROUNDED_RECTANGLE, { x, y, w:3.4, h:1.25, rectRadius:0.08, fill:{ color:LIGHT }, line:{ color:'E6DCCB' } });
    s.addText(String(big), T({ x:x + 2.1, y:y + 0.15, w:1.15, h:0.95, fontSize:26, bold:true, color, align:'center' })); s.addText(txt, T({ x:x + 0.15, y:y + 0.15, w:2.0, h:0.95, fontSize:10.5, color:MUT })); };
  const chartOpt = (o: any = {}) => ({ chartColors:[GOLD], catAxisLabelFontFace:F, valAxisLabelFontFace:F, catAxisLabelFontSize:11, valAxisHidden:true, valGridLine:{ style:'none' }, showValue:true, dataLabelFontSize:10, dataLabelFontFace:F, ...o });
  const empty = (s?: any, t?: any) => s.addText(t, T({ x:1, y:3.2, w:11.3, h:0.6, fontSize:20, color:GREEN, align:'center' }));
  const { r, pr, c, pc } = d, pct = (v?: any) => v == null ? '—' : v + '%', dv = (a?: any, b?: any, good: any = 1) => a == null || b == null || a === b ? '' : ((a > b) === (good > 0) ? '▲ ' : '▼ ') + 'عن ' + d.prevP;
  // 1 cover
  let s = slide(); s.addText(`التقييمات ومكالمات المجاملة — ${hn}`, T({ x:1, y:2.9, w:11.3, h:0.9, fontSize:34, bold:true, align:'center' }));
  s.addText(`${d.title} — ${gwLabel(d)}`, T({ x:1, y:3.85, w:11.3, h:0.5, fontSize:18, color:GOLD, align:'center' }));
  // 2 executive summary: two rows of four
  s = slide('الملخص التنفيذي');
  s.addText('التقييمات على المنصات', T({ x:0.45, y:1.15, w:12.43, h:0.4, fontSize:14, bold:true, color:GOLD }));
  [[r.n, 'تقييمات الأسبوع', r.n === pr.n ? `مثل ${d.prevP}` : `${r.n > pr.n ? '▲' : '▼'} ${Math.abs(r.n - pr.n)} عن ${d.prevP}`], ((v?: any) => [v.filter((x?: any) => x.n).length, 'منصات وصلتها تقييمات', v.map((x?: any) => `${x.p}: ${x.avg ?? '—'}/${x.sc}`).join(' · ')])(pfEach(S.reviews.filter((x?: any) => (!d.hotel || x.hotel === d.hotel) && (x.date || '') >= d.from && (x.date || '') <= d.to))),
   [r.neg, 'تقييمات سلبية (3★ أو أقل)', `${r.pos} إيجابية`, r.neg ? RED : GREEN], [pct(r.contPct), 'تم التواصل مع السلبية', r.neg ? `${r.cont} من ${r.neg}${r.changed ? ` · ${r.changed} غيّر تقييمه` : ''}` : 'لا يوجد سلبي', r.contPct != null && r.contPct < 100 ? RED : GREEN]]
    .forEach(([b, l, sub, col]: any, i?: any) => card(s, 12.88 - (i + 1) * 3.1 + 0.05, 1.6, 2.95, 2.15, b, l, sub, col || DK));
  s.addText('مكالمات المجاملة', T({ x:0.45, y:3.95, w:12.43, h:0.4, fontSize:14, bold:true, color:GOLD }));
  [[c.n, 'مكالمات الأسبوع', c.n === pc.n ? `مثل ${d.prevP}` : `${c.n > pc.n ? '▲' : '▼'} ${Math.abs(c.n - pc.n)} عن ${d.prevP}`], [pct(c.ansPct), 'نسبة الرد', `${c.ans} ردّوا · ${c.na} لم يردوا`, c.ansPct != null && c.ansPct < 75 ? RED : DK],
   [pct(c.satPct), 'النزلاء الراضون', c.score != null ? `متوسط ${c.score} من 5` : '', c.uns ? DK : GREEN], [c.reqOpen, 'طلبات مفتوحة', `${c.req} طلبات · نُفّذ ${c.reqDone}`, c.reqOpen ? RED : GREEN]]
    .forEach(([b, l, sub, col]: any, i?: any) => card(s, 12.88 - (i + 1) * 3.1 + 0.05, 4.4, 2.95, 2.15, b, l, sub, col || DK));
  // 3 comparison
  s = slide(`مقارنة ${d.byPrevP}`);
  const cmp = (lbl?: any, a?: any, b?: any) => [{ text:String(b), options:{ align:'center' } }, { text:String(a), options:{ align:'center', bold:true, color:GOLD } }, { text:lbl, options:{ bold:true } }];
  tbl(s, [`${d.prevP} (${cwDay(d.pf)}–${cwDay(d.pt)})`, `${d.thisP} (${cwDay(d.from)}–${cwDay(d.to)})`, 'المؤشر'], [
    cmp('تقييمات جديدة', r.n, pr.n), ...(() => { const q = (a?: any, b?: any) => pfEach(S.reviews.filter((x?: any) => (!d.hotel || x.hotel === d.hotel) && (x.date || '') >= a && (x.date || '') <= b)), A = q(d.from, d.to), B = q(d.pf, d.pt); return A.map((x?: any, i?: any) => cmp(`متوسط ${x.p} (من ${x.sc})`, x.avg ?? '—', B[i].avg ?? '—')); })(), cmp('تقييمات سلبية', r.neg, pr.neg), cmp('تم التواصل مع السلبية', pct(r.contPct), pct(pr.contPct)),
    cmp('مكالمات المجاملة', c.n, pc.n), cmp('نسبة الرد على المكالمات', pct(c.ansPct), pct(pc.ansPct)), cmp('النزلاء الراضون', pct(c.satPct), pct(pc.satPct)), cmp('طلبات النزلاء (المنفّذ)', `${c.req} (${c.reqDone})`, `${pc.req} (${pc.reqDone})`)], 1.3, [3.6, 3.6, 5.23], { rowH:0.46 });
  // 4 platform readings
  if (d.pfRows.length){ s = slide(`مؤشرات المنصات خلال ${d.per}`);
    const chC = (v?: any) => v == null || v === 0 ? DK : v > 0 ? GREEN : RED, many = !d.hotel && hotels().length > 1;
    tbl(s, ['فئات انخفضت', 'أضعف فئة', 'تقييمات جديدة', `التغيّر خلال ${d.per}`, 'النسبة', 'التقييم الحالي', 'المنصة'], d.pfRows.slice(0, 10).map((x?: any) => [
      x.down.length ? x.down.map(([k, v, b]: any) => `${k} (${b} ← ${v})`).join('، ') : '—', x.worst ? `${x.worst[0]}: ${x.worst[1]}` : '—', { text:x.newRev == null ? '—' : '+' + x.newRev, options:{ align:'center' } },
      { text:fmtCh(x.ch), options:{ align:'center', bold:true, color:chC(x.ch) } }, { text:x.pct == null ? '—' : x.pct + '%', options:{ align:'center', bold:true, color:GOLD } },
      { text:`${x.cur ?? '—'} من ${x.sc}`, options:{ align:'center' } }, { text:(many ? hName(x.h) + ' · ' : '') + x.pf, options:{ bold:true } }]), 1.3, [3.2, 2.0, 1.3, 1.6, 1.0, 1.5, 1.83], { fs:11, rowH:0.55 }); }
  // 5 reviews by platform + sentiment
  s = slide('التقييمات حسب المنصة');
  if (d.byPf.length){ const bp = d.byPf.slice().reverse();
    s.addChart(P.charts.BAR, [{ name:'إيجابية', labels:bp.map((x?: any) => x.pf), values:bp.map((x?: any) => x.pos) }, { name:'سلبية', labels:bp.map((x?: any) => x.pf), values:bp.map((x?: any) => x.neg) }],
      chartOpt({ x:4.2, y:1.2, w:8.7, h:5.6, barDir:'bar', barGrouping:'stacked', chartColors:[BEIGE, RED], showLegend:true, legendPos:'b', legendFontFace:F }));
    const best = d.byPf.filter((x?: any) => x.avg != null).sort((a?: any, b?: any) => b.avg - a.avg)[0], worst = d.byPf.filter((x?: any) => x.avg != null).sort((a?: any, b?: any) => a.avg - b.avg)[0];
    sideCard(s, 0.45, 1.5, r.n, `تقييماً ${d.thisP} على ${d.byPf.length} ${d.byPf.length === 1 ? 'منصة' : 'منصات'}`, DK);
    if (best) sideCard(s, 0.45, 2.95, best.avg, `أعلى متوسط: ${best.pf} (${best.n} تقييم)`, GREEN);
    if (worst && worst !== best) sideCard(s, 0.45, 4.4, worst.avg, `أقل متوسط: ${worst.pf} (${worst.n} تقييم)`, RED); }
  else empty(s, `لم تُسجّل تقييمات ${d.thisP}`);
  // 6 negative reviews: items + follow-up
  // negative comments per platform: the rating, the guest's words and what was done with it
  const negPf = PLATFORMS.map((p?: any) => ({ pf:p, l:d.negList.filter((x?: any) => x.platform === p), w:gwWeight(d.hotel, p) })).filter((x?: any) => x.l.length || x.w)
    .concat([{ pf:'أخرى', l:d.negList.filter((x?: any) => !PLATFORMS.includes(x.platform)), w:null }].filter((x?: any) => x.l.length));
  if (!negPf.length){ s = slide('التقييمات السلبية'); empty(s, `لا توجد تقييمات سلبية ${d.thisP} ✓`); }
  const howBand = (s?: any, pf?: any, w?: any) => { s.addShape(P.shapes.ROUNDED_RECTANGLE, { x:0.45, y:5.55, w:12.43, h:1.4, rectRadius:0.08, fill:{ color:LIGHT }, line:{ color:'E6DCCB' } });
    s.addText([{ text:'طريقة حساب التقييم في المنصة\n', options:{ bold:true, color:GOLD, fontSize:12 } }, { text:PF_HOW[pf] || '—', options:{ color:DK, fontSize:11 } }], T({ x:6.75, y:5.65, w:5.95, h:1.2, valign:'top' }));
    s.addText([{ text:'أثر التقييم الواحد على فندقكم\n', options:{ bold:true, color:w ? RED : MUT, fontSize:12 } }, { text:gwWeightTxt(w, pf), options:{ color:DK, fontSize:11 } }], T({ x:0.65, y:5.65, w:5.9, h:1.2, valign:'top' })); };
  negPf.forEach(({ pf, l, w }: any) => { const done = l.filter((x?: any) => x.replied || x.contacted).length, pages = Math.max(1, Math.ceil(l.length / 5));
    for (let k = 0; k < pages; k++){ const i = k * 5; s = slide(`التقييمات السلبية على ${pf}${l.length > 5 ? ` (${i + 1}–${Math.min(i + 5, l.length)})` : ''}`);
      s.addText(l.length ? `${l.length} ${l.length === 1 ? 'تقييم سلبي' : 'تقييمات سلبية'} · تم التواصل مع ${done} · غيّر تقييمه ${l.filter((x?: any) => x.fuResult === 'غيّر تقييمه').length}` : `لا توجد تقييمات سلبية على ${pf} ${d.thisP} ✓`, T({ x:0.45, y:1.0, w:12.43, h:0.35, fontSize:12, color:l.length ? MUT : GREEN }));
      if (l.length) tbl(s, ['ماذا تم العمل مع التقييم', 'التواصل', 'تعليق النزيل', 'البند', 'التقييم', 'التاريخ'], l.slice(i, i + 5).map((x?: any) => [gwDone(x),
        { text:x.replied || x.contacted ? 'تم' : 'لم يتم', options:{ align:'center', bold:true, color:x.replied || x.contacted ? GREEN : RED } }, String(x.note || '—').slice(0, 170), x.item || '—',
        { text:scoreTxt(x), options:{ align:'center', bold:true, color:RED } }, cwDay(x.date)]), 1.45, [3.7, 0.9, 4.4, 1.2, 0.9, 1.33], { fs:10, rowH:0.75 });
      howBand(s, pf, w); } });
  if (d.negItems.length){ s = slide('أكثر البنود في التقييمات السلبية'); const ni = d.negItems.slice(0, 8).reverse();
    s.addChart(P.charts.BAR, [{ name:'سلبية', labels:ni.map((x?: any) => x[0]), values:ni.map((x?: any) => x[1]) }], chartOpt({ x:4.2, y:1.2, w:8.7, h:5.6, barDir:'bar', chartColors:ni.map((x?: any, i?: any) => i >= ni.length - 2 ? RED : BEIGE) }));
    sideCard(s, 0.45, 1.5, d.negItems[0][1], `على «${d.negItems[0][0]}» — القسم: ${gwItemDept(d.negItems[0][0])}`, RED);
    sideCard(s, 0.45, 2.95, pct(r.contPct), `نسبة التواصل مع السلبية (${r.cont} من ${r.neg})`, r.contPct != null && r.contPct < 100 ? RED : GREEN);
    sideCard(s, 0.45, 4.4, r.changed, 'نزلاء غيّروا تقييمهم بعد التواصل', GREEN); }
  // 7 courtesy calls: answer + satisfaction
  s = slide('مكالمات المجاملة: الرد ورضا النزلاء');
  if (c.n){ s.addChart(P.charts.DOUGHNUT, [{ name:'المكالمات', labels:['راضٍ', 'غير راضٍ', 'ردّ بدون تقييم', 'لم يرد (رسالة واتساب)'], values:[c.sat, c.uns, c.ans - c.sat - c.uns, c.na] }],
      { x:4.5, y:1.2, w:8.2, h:5.6, holeSize:55, chartColors:[GREEN, RED, BEIGE, 'D9D4CB'], showPercent:true, showLegend:true, legendPos:'r', legendFontFace:F, dataLabelFontFace:F, dataLabelColor:'FFFFFF' });
    sideCard(s, 0.45, 1.5, pct(c.ansPct), `نسبة الرد: ${c.ans} من ${c.n} مكالمة`, c.ansPct < 75 ? RED : GREEN);
    sideCard(s, 0.45, 2.95, c.score ?? '—', `متوسط رضا النزلاء من 5${c.satPct != null ? ` · ${c.satPct}% راضون` : ''}`, DK);
    sideCard(s, 0.45, 4.4, d.bands[0] ? d.bands[0].pct + '%' : '—', d.bands[0] ? `أفضل وقت للاتصال: ${d.bands[0].b} (${d.bands[0].a} من ${d.bands[0].n})` : 'لا توجد أوقات مسجلة', GOLD); }
  else empty(s, `لم تُسجّل مكالمات مجاملة ${d.thisP}`);
  // 8 guest requests
  s = slide('طلبات النزلاء من المكالمات ومتابعتها');
  if (d.reqList.length) tbl(s, ['الحالة', 'المتابعة', 'الإجراء', 'الطلب / تعليق النزيل', 'القسم', 'الغرفة', 'اليوم'], d.reqList.slice(0, 11).map((x?: any) => { const st = ccState(x);
    return [{ text:st.k === 'done' ? 'منفّذ' : 'مفتوح', options:{ align:'center', bold:true, color:st.k === 'done' ? GREEN : RED } }, [x.fuTime, x.fuNotes].filter(Boolean).join(' · ') || '—', x.action || '', String(x.comments || '').slice(0, 80), CC_DEPT_AR[x.reqDept] || x.reqDept, x.room || '', cwDay(x.date)]; }),
    1.3, [1.0, 2.4, 2.2, 3.2, 1.6, 0.9, 1.13], { fs:10, rowH:0.48 });
  else empty(s, `لا توجد طلبات نزلاء ${d.thisP} ✓`);
  // 9 unhappy guests
  s = slide('نزلاء غير راضين يحتاجون تدخلاً قبل المغادرة');
  if (d.unhappy.length) tbl(s, ['الإجراء', 'تقييم أونلاين متوقع', 'الدرجة', 'تعليق النزيل', 'المصدر', 'الغرفة', 'اليوم'], d.unhappy.slice(0, 11).map((x?: any) => [x.action || '—', x.online || '—', { text:x.score || '—', options:{ align:'center', bold:true, color:RED } },
    String(x.comments || '').slice(0, 90), x.source || '', x.room || '', cwDay(x.date)]), 1.3, [2.4, 1.5, 0.8, 4.1, 1.2, 0.9, 1.53], { fs:10, rowH:0.48 });
  else empty(s, `لا يوجد نزلاء غير راضين في مكالمات ${d.thisP} ✓`);
  // 10 daily
  s = slide(d.days.length && d.len > 35 ? 'الحركة الأسبوعية: التقييمات والمكالمات' : 'الحركة اليومية: التقييمات والمكالمات');
  s.addChart(P.charts.BAR, [{ name:'تقييمات', labels:d.days.map((x?: any) => x.lbl), values:d.days.map((x?: any) => x.rv) }, { name:'منها سلبية', labels:d.days.map((x?: any) => x.lbl), values:d.days.map((x?: any) => x.neg) }, { name:'مكالمات ردّ عليها', labels:d.days.map((x?: any) => x.lbl), values:d.days.map((x?: any) => x.ans) }],
    chartOpt({ x:0.45, y:1.2, w:12.43, h:5.7, barDir:'col', chartColors:[GOLD, RED, BEIGE], showLegend:true, legendPos:'b', legendFontFace:F }));
  // 12 what guests liked
  if (d.praise.length){ s = slide(`ما أعجب النزلاء ${d.thisP}`);
    d.praise.forEach((p?: any, i?: any) => { const x = i % 2 ? 0.45 : 6.75, y = 1.3 + Math.floor(i / 2) * 1.85;
      s.addShape(P.shapes.ROUNDED_RECTANGLE, { x, y, w:6.1, h:1.65, rectRadius:0.08, fill:{ color:LIGHT }, line:{ color:'E6DCCB' } });
      s.addText([{ text:`«${p.t.slice(0, 150)}»\n`, options:{ fontSize:13, color:DK } }, { text:p.src, options:{ fontSize:10, color:GOLD, bold:true } }], T({ x:x + 0.2, y:y + 0.1, w:5.7, h:1.45 })); }); }
  // 13 for management: one satisfaction index, the recovery, and what keeps coming back from several sources
  s = slide('ملخص للإدارة: المؤشر الموحد والمواضيع المتكررة');
  const si = d.sat, sd = si.now != null && si.prev != null ? si.now - si.prev : null;
  card(s, 9.93, 1.2, 2.95, 2.0, si.now != null ? si.now + '%' : '—', 'مؤشر رضا النزلاء الموحد', sd == null ? 'تقييمات إيجابية + رضا المكالمات' : `${sd === 0 ? 'ثابت' : (sd > 0 ? '▲ +' : '▼ ') + sd} عن ${d.prevP}`, si.now == null ? DK : si.now >= 85 ? GREEN : si.now >= 70 ? GOLD : RED);
  card(s, 6.83, 1.2, 2.95, 2.0, `${r.cont}/${r.neg}`, 'تقييمات سلبية تم التواصل معها', r.changed ? `${r.changed} غيّروا تقييمهم بعد التواصل` : 'لم يغيّر أحد تقييمه بعد', r.neg && r.cont < r.neg ? RED : GREEN);
  card(s, 3.73, 1.2, 2.95, 2.0, `${c.reqDone}/${c.req}`, 'طلبات المكالمات المنفّذة', c.reqOpen ? `${c.reqOpen} مفتوحة` : 'كلها نُفّذت', c.reqOpen ? RED : GREEN);
  card(s, 0.63, 1.2, 2.95, 2.0, si.k, `شكاوى ${d.thisP}`, `${si.pk} في ${d.prevP}`, si.k > si.pk ? RED : DK);
  const top = d.crossL.slice(0, 5);
  if (top.length) tbl(s, ['يحتاج قرار', 'أمثلة', 'الإجمالي', 'شكاوى', 'طلبات المكالمات', 'تقييمات سلبية', 'القسم'], top.map((o?: any) => [
    { text:o.src >= 2 ? 'نعم — يظهر في أكثر من مصدر' : o.tot >= 3 ? 'متابعة' : '—', options:{ bold:o.src >= 2, color:o.src >= 2 ? RED : DK } }, o.ex.filter(Boolean).join('، ') || '—',
    { text:String(o.tot), options:{ align:'center', bold:true, color:GOLD } }, { text:String(o.k), options:{ align:'center' } }, { text:String(o.cc), options:{ align:'center' } }, { text:String(o.rv), options:{ align:'center' } }, { text:o.dept, options:{ bold:true } }]),
    3.45, [2.3, 3.6, 1.0, 1.0, 1.3, 1.3, 1.93], { fs:10.5, rowH:0.55 });
  else empty(s, `لا توجد مواضيع متكررة ${d.thisP} ✓`);
  // 14 solutions
  s = slide(`الحلول المقترحة ${d.nextP}`);
  tbl(s, ['الموعد', 'النوع', `المبرر من أرقام ${d.per}`, 'القسم', 'الحل'], d.recs.slice(0, 7).map((x?: any) => [{ text:cwDay(gwDue(x.k)), options:{ align:'center' } }, { text:x.k, options:{ align:'center', bold:true, color:x.k === 'فوري' ? RED : x.k === 'عاجل' ? GOLD : DK } }, x.why, x.dept, { text:x.t, options:{ bold:true } }]),
    1.3, [1.1, 0.9, 4.6, 1.8, 4.03], { fs:10.5, rowH:0.68 });
  return { name:`تقرير التقييمات ومكالمات المجاملة - ${hn} ${d.from} - ${d.to}.pptx`, blob:await P.write({ outputType:'blob' }) };
}
export function gwPapers(d?: any){
  const hn = d.hotel ? hName(d.hotel) : 'كل الفنادق', lbl = gwLabel(d); let pg = 0; const pages: any[] = [], { r, pr, c, pc } = d, pct = (v?: any) => v == null ? '—' : v + '%';
  const page = (body?: any) => { pg++; pages.push(`<div class="paper wkl">${body}<div class="wkl-foot"><span class="wkl-pg num">${pg}</span><span class="mr-ft">${esc(appName())} · ${esc(brandName())} · ${esc(lbl)}</span></div></div>`); };
  const head = (t?: any) => `<div class="wkl-head"><h2>${esc(t)}</h2><span class="wkl-pill">${esc(lbl)}</span></div>`;
  const tile = (t?: any, v?: any, sub: any = '') => `<div class="mr-tile"><span>${esc(t)}</span><b class="num">${esc(String(v))}</b>${sub ? `<span class="mr-d">${esc(sub)}</span>` : ''}</div>`;
  page(head(`التقييمات ومكالمات المجاملة — ${hn}`) +
    `<h3 class="wkl-h3">التقييمات على المنصات</h3><div class="mr-tiles">${tile('تقييمات الأسبوع', r.n, `السابق ${pr.n}`)}${pfEach(S.reviews.filter((x?: any) => (!d.hotel || x.hotel === d.hotel) && (x.date || '') >= d.from && (x.date || '') <= d.to)).map((x?: any) => tile(`${x.p} (من ${x.sc})`, x.avg ?? '—', `${x.n} تقييم`)).join('')}${tile('سلبية', r.neg, `إيجابية ${r.pos}`)}${tile('تم التواصل مع السلبية', pct(r.contPct), r.neg ? `${r.cont} من ${r.neg}` : '')}</div>
     <h3 class="wkl-h3">مكالمات المجاملة</h3><div class="mr-tiles">${tile('المكالمات', c.n, `السابق ${pc.n}`)}${tile('نسبة الرد', pct(c.ansPct), `السابق ${pct(pc.ansPct)}`)}${tile('النزلاء الراضون', pct(c.satPct), c.score != null ? `متوسط ${c.score}/5` : '')}${tile('طلبات مفتوحة', c.reqOpen, `من ${c.req} طلبات`)}</div>
     ${d.pfRows.length ? `<h3 class="wkl-h3">مؤشرات المنصات</h3><table class="wkl-tbl mr-tbl mr-mini"><thead><tr><th>المنصة</th><th>التقييم الحالي</th><th>التغيّر</th><th>تقييمات جديدة</th><th>أضعف فئة</th></tr></thead><tbody>${d.pfRows.slice(0, 8).map((x?: any) => `<tr><td class="tx"><b>${esc((!d.hotel && hotels().length > 1 ? hName(x.h) + ' · ' : '') + x.pf)}</b></td><td class="num">${x.cur ?? '—'}/${x.sc}</td><td class="num">${esc(fmtCh(x.ch))}</td><td class="num">${x.newRev ?? '—'}</td><td>${x.worst ? esc(`${x.worst[0]}: ${x.worst[1]}`) : '—'}</td></tr>`).join('')}</tbody></table>` : ''}
     <h3 class="wkl-h3">للإدارة: مؤشر رضا النزلاء الموحد ${d.sat.now != null ? d.sat.now + '%' : '—'}${d.sat.prev != null ? ` (${esc(d.prevP)} ${d.sat.prev}%)` : ''} · المواضيع المتكررة</h3>${d.crossL.length ? `<table class="wkl-tbl mr-tbl mr-mini"><thead><tr><th>القسم</th><th>تقييمات سلبية</th><th>طلبات المكالمات</th><th>شكاوى</th><th>الإجمالي</th><th>يحتاج قرار</th></tr></thead><tbody>${d.crossL.slice(0, 6).map((o?: any) => `<tr><td><b>${esc(o.dept)}</b></td><td class="num">${o.rv}</td><td class="num">${o.cc}</td><td class="num">${o.k}</td><td class="num"><b>${o.tot}</b></td><td>${o.src >= 2 ? '<b class="bad-t">نعم</b>' : '—'}</td></tr>`).join('')}</tbody></table>` : '<p class="note">لا توجد مواضيع متكررة.</p>'}
     <h3 class="wkl-h3">الحلول المقترحة</h3><table class="wkl-tbl mr-tbl mr-mini"><thead><tr><th>الحل</th><th>القسم</th><th>المبرر</th><th>النوع</th><th>الموعد</th></tr></thead><tbody>${d.recs.map((x?: any) => `<tr><td class="tx"><b>${esc(x.t)}</b></td><td>${esc(x.dept)}</td><td class="tx">${esc(x.why)}</td><td>${esc(x.k)}</td><td class="num">${esc(fDate(gwDue(x.k)))}</td></tr>`).join('')}</tbody></table>`);
  if (d.negList.length){ const byP: any[] = [...new Set(d.negList.map((x?: any) => x.platform || 'أخرى'))];
    page(head(`التقييمات السلبية ومتابعتها — ${hn}`) + byP.map((pf?: any) => { const l = d.negList.filter((x?: any) => (x.platform || 'أخرى') === pf);
      return `<h3 class="wkl-h3">${esc(pf)} — ${l.length} ${l.length === 1 ? 'تقييم سلبي' : 'تقييمات سلبية'}، تم التواصل مع ${l.filter((x?: any) => x.replied || x.contacted).length}</h3>
        <p class="note" style="margin:2px 0 6px"><b>كيف يحسب ${esc(pf)} التقييم:</b> ${esc(PF_HOW[pf] || '—')}<br><b class="bad-t">أثر التقييم الواحد:</b> ${esc(gwWeightTxt(gwWeight(d.hotel, pf), pf))}</p><table class="wkl-tbl mr-tbl mr-mini"><thead><tr><th>التاريخ</th><th>التقييم</th><th>البند</th><th>تعليق النزيل</th><th>ماذا تم العمل مع التقييم</th></tr></thead><tbody>
        ${l.slice(0, 20).map((x?: any) => `<tr><td class="num">${esc(fDate(x.date))}</td><td class="num"><b class="bad-t">${esc(scoreTxt(x))}</b></td><td>${esc(x.item || '—')}</td><td class="tx">${esc(String(x.note || '—').slice(0, 200))}</td><td class="tx">${x.replied || x.contacted ? '' : '<b class="bad-t">'}${esc(gwDone(x))}${x.replied || x.contacted ? '' : '</b>'}</td></tr>`).join('')}</tbody></table>`; }).join('')); }
  if (d.reqList.length || d.unhappy.length) page(head(`مكالمات المجاملة: الطلبات والنزلاء غير الراضين — ${hn}`) +
    (d.reqList.length ? `<h3 class="wkl-h3">طلبات النزلاء</h3><table class="wkl-tbl mr-tbl mr-mini"><thead><tr><th>اليوم</th><th>الغرفة</th><th>القسم</th><th>الطلب</th><th>الإجراء</th><th>الحالة</th></tr></thead><tbody>${d.reqList.slice(0, 18).map((x?: any) => `<tr><td class="num">${esc(fDate(x.date))}</td><td class="num">${esc(x.room || '')}</td><td>${esc(CC_DEPT_AR[x.reqDept] || x.reqDept)}</td><td class="tx">${esc(String(x.comments || '').slice(0, 100))}</td><td class="tx">${esc(x.action || '')}</td><td>${ccState(x).k === 'done' ? 'منفّذ' : '<b class="bad-t">مفتوح</b>'}</td></tr>`).join('')}</tbody></table>` : '') +
    (d.unhappy.length ? `<h3 class="wkl-h3">نزلاء غير راضين</h3><table class="wkl-tbl mr-tbl mr-mini"><thead><tr><th>اليوم</th><th>الغرفة</th><th>الدرجة</th><th>تعليق النزيل</th><th>الإجراء</th></tr></thead><tbody>${d.unhappy.slice(0, 14).map((x?: any) => `<tr><td class="num">${esc(fDate(x.date))}</td><td class="num">${esc(x.room || '')}</td><td class="num">${esc(String(x.score || '—'))}</td><td class="tx">${esc(String(x.comments || '').slice(0, 110))}</td><td class="tx">${esc(x.action || '')}</td></tr>`).join('')}</tbody></table>` : ''));
  page(head(`علاقات الضيوف — ${hn}`) + grBody(grData(d.from, d.to, d.hotel ? [d.hotel] : null), d.per || 'الفترة', d.prevP || 'الفترة السابقة'));
  return pages.join('');
}
export async function gwPdf(d?: any){
  const host = document.createElement('div'); host.className = 'export-host'; host.innerHTML = gwPapers(d); document.body.appendChild(host);
  try { await Promise.all([...host.querySelectorAll('img')].map((im?: any) => im.complete ? 0 : new Promise((res?: any) => { im.onload = im.onerror = res; })));
    await nodesToPdf([...host.querySelectorAll('.paper')], `تقرير التقييمات ومكالمات المجاملة - ${d.hotel ? hName(d.hotel) : 'كل الفنادق'} ${d.from} - ${d.to}`, true); }
  finally { host.remove(); }
}
export async function gwPlanXlsx(d?: any){
  await loadLib(LIBS.xlsx); const X = window.XLSX, wb = X.utils.book_new(); wb.Workbook = { Views:[{ RTL:true }] };
  const add = (aoa?: any, name?: any, cols?: any) => { const ws = X.utils.aoa_to_sheet(aoa); ws['!cols'] = cols.map((wch?: any) => ({ wch })); ws['!views'] = [{ RTL:true }]; X.utils.book_append_sheet(wb, ws, name); };
  const hn = d.hotel ? hName(d.hotel) : 'كل الفنادق';
  add([[`خطة العمل — التقييمات ومكالمات المجاملة — ${hn}`], [gwLabel(d)], [], ['م', 'الحل المقترح', `المبرر من أرقام ${d.per}`, 'القسم', 'المسؤول عن التنفيذ', 'نوع الإجراء', 'الموعد المستهدف', 'الحالة', 'ملاحظات'],
    ...d.recs.map((x?: any, i?: any) => [i + 1, x.t, x.why, x.dept, '', x.k, gwDue(x.k), 'مفتوح', ''])], 'خطة العمل', [5, 50, 50, 18, 18, 10, 13, 10, 24]);
  add([['المنصة', 'التاريخ', 'الفندق', 'رقم الحجز', 'صاحب الحجز', 'التقييم', 'البند', 'تعليق النزيل', 'تم التواصل', 'المسؤول عن التواصل', 'تاريخ التواصل', 'نتيجة المتابعة', 'ملاحظة المتابعة', 'ماذا تم العمل مع التقييم'],
    ...d.negList.slice().sort((a?: any, b?: any) => (a.platform || '').localeCompare(b.platform || '') || (a.date || '').localeCompare(b.date || '')).map((x?: any) => [x.platform || '', x.date || '', hName(x.hotel), x.bookingNo || '', x.guest || '', scoreTxt(x), x.item || '', x.note || '', x.replied || x.contacted ? 'نعم' : 'لا', x.responder || '', x.contactOn || '',
      x.fuResult === 'غيّر تقييمه' && x.newStars ? `غيّر تقييمه إلى ${x.newStars}★` : x.fuResult || '', x.fuNote || '', gwDone(x)])], 'التقييمات السلبية', [11, 11, 16, 14, 18, 8, 14, 50, 9, 16, 11, 18, 30, 45]);
  add([['التاريخ', 'الوقت', 'الفندق', 'الغرفة', 'القسم', 'الطلب', 'الإجراء', 'وقت المتابعة', 'ملاحظة المتابعة', 'الحالة'],
    ...d.reqList.map((x?: any) => [x.date || '', x.time || '', hName(x.hotel), x.room || '', CC_DEPT_AR[x.reqDept] || x.reqDept, x.comments || '', x.action || '', x.fuTime || '', x.fuNotes || '', ccState(x).k === 'done' ? 'منفّذ' : 'مفتوح'])], 'طلبات النزلاء', [11, 7, 16, 7, 16, 40, 30, 10, 30, 8]);
  add([['التاريخ', 'الفندق', 'الغرفة', 'المصدر', 'الدرجة', 'تقييم أونلاين متوقع', 'تعليق النزيل', 'الإجراء'],
    ...d.unhappy.map((x?: any) => [x.date || '', hName(x.hotel), x.room || '', x.source || '', x.score || '', x.online || '', x.comments || '', x.action || ''])], 'نزلاء غير راضين', [11, 16, 7, 10, 7, 12, 50, 30]);
  X.writeFile(wb, `خطة العمل للتقييمات والمكالمات - ${hn} ${d.from} - ${d.to}.xlsx`);
}
