/* eslint-disable @typescript-eslint/no-explicit-any */
/*
 * Reports: weekly and monthly to the management, the reception's weekly complaints report, export to PDF / Word / print, approved reports, the 12 smart reports.
 *
 * Moved from the legacy app.legacy.js (tools/carve.cjs) and still loosely typed (tsconfig.core.json): parameters
 * are `any`, and `as any` marks the places that need a real type.
 */

import { aiJson, aiOn, aicDay, aicFacts, aicHotel, aicIn, aicLog, aicPct, demoAI, supFacts } from './ai';
import { MINE, canSee, roleDefs } from './accounts';
import { REQ_TYPES, SHIFTS, cDept, closeModal, hOpts, toast, worker } from './messaging';
import { auditPdfBlob, blobB64, ccReq, ccState, defScale, pfEach, pfTxt } from './guests';
import { cmpFacts, cmpState, trnFacts, woState } from './operations';
import { xcState } from './complaints';
import { COLS, RAW, S } from '../data/collections';
import { state as ST } from '../data/session';
import { aiErrMsg, aiGenerate } from './aiFiles';
import { L, LANG, brandLogo, dayDiff, fDateY, fLong, fTime, logoImg, newId, repLogo, signTitle } from './base';
import { CATS, PLATFORMS, aState, cState, hName, hotels, isNeg, monthName, overdueA } from './domain';
import { $, esc, icon, pad, parseD, today, ymd } from './format';
import { KPIS, capaCloseDay, deltaTxt, evalKpi, fmtV, inM, r1, shiftMonth } from './kpi';
import { VIEWS, updateView } from './nav';
import { rcaProb, rcaRepeats } from './rca';
import { CC_DEPT_AR, countBy, fmtCh, impactRows, pfPeriod, rgRows } from './reviews';
import { attachAudit, auditPapers, bossCfg, cwSat, fPct, sopPct, toJpeg, urlData } from './rounds';
import { save, saveFile, scoped, toDataUrl } from './session';
import { G } from './state';
import { addDays } from './tasks';
import { tpIsDone } from './training';

/* ---------- reports ---------- */
// libraries loaded on demand, pinned and checked by their SHA-384 fingerprint (SRI): a changed file on the CDN is refused
// xlsx: SheetJS publishes fixed versions (0.19.3+, 0.20.2+ fix the crafted-file vulnerabilities) only on its own CDN; the old one stays as a fallback if that CDN is unreachable
export const LIBS: Record<string, any> = { jszip:'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js', h2c:'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js', pdf:'https://cdn.jsdelivr.net/npm/jspdf@4.2.1/dist/jspdf.umd.min.js',
  xlsx:'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js', pptx:'https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js' };
export const LIB_SRI: Record<string, any> = { [LIBS.jszip]:'sha384-+mbV2IY1Zk/X1p/nWllGySJSUN8uMs+gUAN10Or95UBH0fpj6GfKgPmgC5EXieXG', [LIBS.h2c]:'sha384-ZZ1pncU3bQe8y31yfZdMFdSpttDoPmOZg2wguVK9almUodir1PghgT0eY7Mrty8H',
  [LIBS.pdf]:'sha384-qovJwSBbRDPP5cEjCp8S0UP66wrvnjaa60XMOGzTNanrThcrGfXfnZkvgY8N1KT3', [LIBS.pptx]:'sha384-Cck14aA9cifjYolcnjebXRfWGkz5ltHMBiG4px/j8GS+xQcb7OhNQWZYyWjQ+UwQ' };
export const LIB_ALT: Record<string, any> = { [LIBS.xlsx]:'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js' };
export const libP: Record<string, any> = {};
export function loadLib(u?: any){
  const one = (src?: any) => new Promise((res?: any, rej?: any) => { const el = document.createElement('script'); el.src = src; if (LIB_SRI[src]){ el.integrity = LIB_SRI[src]; el.crossOrigin = 'anonymous'; }
    el.onload = res; el.onerror = () => { el.remove(); rej(new Error('lib')); }; document.head.appendChild(el); });
  return libP[u] = libP[u] || one(u).catch((e?: any) => LIB_ALT[u] ? one(LIB_ALT[u]) : Promise.reject(e)).then((r?: any) => { if (u === LIBS.pptx) pptxSafe(); return r; }).catch((e?: any) => { delete libP[u]; throw e; });
}
/* PowerPoint refuses a whole file when a text holds a control character (a vertical tab or similar, common in text pasted on phones) or half an
   emoji: every text put on a slide is cleaned first, for all the reports. LibreOffice and the browser preview open such files, PowerPoint does not. */
export function pptxSafe(){
  const G = window.PptxGenJS; if (!G || G.__safe) return; G.__safe = true;
  const bad = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;
  const cl = (v?: any) => typeof v === 'string' ? v.replace(bad, ' ') : Array.isArray(v) ? v.map(cl) : v && typeof v === 'object' && 'text' in v ? { ...v, text:cl(v.text) } : v;
  const add = G.prototype.addSlide;
  G.prototype.addSlide = function(...a: any[]){ const sl = add.apply(this, a), t = sl.addText, tb = sl.addTable, n = sl.addNotes;
    // a link's address goes into the file as is: an «&» in it (e.g. the video links «?w=…&v=…») breaks the slide for PowerPoint, so it is escaped
    const hl = (o?: any) => o && o.hyperlink && typeof o.hyperlink.url === 'string' ? { ...o, hyperlink:{ ...o.hyperlink, url:o.hyperlink.url.replace(/&(?!amp;|lt;|gt;|quot;|apos;)/g, '&amp;').replace(/</g, '%3C').replace(/>/g, '%3E').replace(/"/g, '%22') } } : o;
    const im = sl.addImage, sh = sl.addShape;
    sl.addImage = (o?: any) => im.call(sl, hl(o)); sl.addShape = (k?: any, o?: any) => sh.call(sl, k, hl(o));
    sl.addText = (x?: any, o?: any) => t.call(sl, cl(Array.isArray(x) ? x.map((r?: any) => r && r.options ? { ...r, options:hl(r.options) } : r) : x), hl(o)); sl.addTable = (r?: any, o?: any) => tb.call(sl, (r || ([] as any[])).map((row?: any) => (row || ([] as any[])).map(cl)), o); if (n) sl.addNotes = (x?: any) => n.call(sl, cl(x)); return sl; };
}
export const weekSun = (d?: any) => { const x = new Date(d); x.setHours(0,0,0,0); x.setDate(x.getDate() - x.getDay()); return x; };
export const REP: Record<string, any> = { tab:'weekly', week:null, month:null, edits:{} };
export function slaStats(list?: any){
  let met = 0, den = 0;
  list.forEach((c?: any) => {
    if (c.status === 'مغلقة'){ if (!c.closedAt) return; den++; if ((new Date(c.closedAt) as any) - (parseD(c.datetime) as any) <= (Number(c.sla)||0)*6e4) met++; }
    else if (cState(c).k === 'overdue') den++;
  });
  return { met, den, v: den ? r1(met/den*100) : null };
}

/* ---------- operations, training and compliance for a period (weekly and monthly reports to the chairman):
   rounds and SOP, walk findings, courtesy calls, guest surveys, authority complaints, incidents, work orders, root-cause analyses,
   training and its schedule, department SOP reports, and licenses — per hotel, with the previous period of the same length ---------- */
export function opsData(a?: any, b?: any){
  const inR = (v?: any) => { const x = String(v || '').slice(0, 10); return x >= a && x <= b; }, days = dayDiff(b, a) + 1, pa = ymd(addDays(parseD(a), -days)), pb = ymd(addDays(parseD(a), -1));
  const inP = (v?: any) => { const x = String(v || '').slice(0, 10); return x >= pa && x <= pb; };
  const one = (hid?: any, inX?: any) => { const H = (x?: any) => !hid || x.hotel === hid;
    const AU = S.audits.filter((x?: any) => H(x) && x.status === 'مكتملة' && x.kind !== 'sop' && inX(x.date)), SOP = S.audits.filter((x?: any) => H(x) && x.status === 'مكتملة' && x.kind === 'sop' && inX(x.date));
    const pcts = AU.map((x?: any) => Number(x.pct)).filter((v?: any) => v >= 0), WF = S.capa.filter((x?: any) => H(x) && x.walkId && inX(x.createdAt || x.date));
    const CC = (S.courtesy || ([] as any[])).filter((x?: any) => H(x) && inX(x.date)), ans = CC.filter((x?: any) => !x.noAnswer), ccOk = ans.filter((x?: any) => x.sat !== 'غير راضٍ' && !(Number(x.score) > 0 && Number(x.score) < 4) && x.online !== 'سيئ').length;
    const SV = (S.surveys || ([] as any[])).filter((x?: any) => H(x) && inX(x.at)), nps = SV.map((x?: any) => Number(x.nps)).filter((v?: any) => v >= 0), prom = nps.filter((v?: any) => v >= 9).length, det = nps.filter((v?: any) => v <= 6).length;
    const XC = (S.extcomplaints || ([] as any[])).filter((x?: any) => H(x) && inX(x.recvDate)), xcLate = (S.extcomplaints || ([] as any[])).filter((x?: any) => H(x) && !x.replyAt && xcState(x).k === 'late');
    const INC = (S.incidents || ([] as any[])).filter((x?: any) => H(x) && inX(x.datetime || x.date || x.createdAt)), WO = (S.workorders || ([] as any[])).filter((x?: any) => H(x) && inX(x.createdAt));
    const woLate = (S.workorders || ([] as any[])).filter((x?: any) => H(x) && woState(x).k === 'late'), RC = S.rca.filter((x?: any) => H(x) && inX(x.createdAt || x.date));
    const TR = S.trainings.filter((x?: any) => H(x) && inX(x.date)), TP = (S.trplan || ([] as any[])).filter((x?: any) => H(x) && inX(x.date) && x.status !== 'ملغاة'), TRR = (S.trreports || ([] as any[])).filter((x?: any) => H(x) && inX(x.date));
    const eng = TR.flatMap((t?: any) => (t.people || ([] as any[])).map((q?: any) => Number(q.e)).filter((v?: any) => v > 0));
    return { au:AU.length, auPct:pcts.length ? Math.round(pcts.reduce((x?: any, y?: any) => x + y, 0) / pcts.length * 10) / 10 : null, sop:sopPct(SOP), sopN:SOP.length,
      wf:WF.length, wfOpen:WF.filter((x?: any) => x.status !== 'مغلقة').length, cc:CC.length, ccAns:ans.length, ccSat:ans.length ? Math.round(ccOk / ans.length * 100) : null,
      sv:SV.length, nps:nps.length ? Math.round((prom - det) / nps.length * 100) : null, xc:XC.length, xcDone:XC.filter((x?: any) => x.replyAt).length, xcLate:xcLate.length,
      inc:INC.length, incHigh:INC.filter((x?: any) => /عالية|حرجة/.test(x.severity || '')).length, wo:WO.length, woDone:WO.filter((x?: any) => woState(x).k === 'done').length, woLate:woLate.length,
      rca:RC.length, rcaClosed:RC.filter((x?: any) => x.status === 'مغلق').length, tr:TR.length, trAtt:TR.reduce((x?: any, t?: any) => x + ((t.people || ([] as any[])).length || Number(t.attendees) || 0), 0),
      trEng:eng.length ? Math.round(eng.reduce((x?: any, y?: any) => x + y, 0) / eng.length / 5 * 100) : null, tp:TP.length, tpDone:TP.filter((x?: any) => tpIsDone(x) || x.status === 'منفذة').length, trr:TRR.length };
  };
  const cmp = (S.compliance || ([] as any[])).filter((x?: any) => x.type !== 'standard' && x.type !== 'risk'), cs = (x?: any) => cmpState(x);
  return { a, b, cur:one('', inR), prev:one('', inP), hs:hotels().map((h?: any) => ({ h, v:one(h.id, inR) })),
    cmpBad:cmp.filter((x?: any) => cs(x).cls === 'bad').map((x?: any) => ({ x, s:cs(x) })), cmpSoon:cmp.filter((x?: any) => cs(x).cls === 'warn').map((x?: any) => ({ x, s:cs(x) })),
    woLateL:(S.workorders || ([] as any[])).filter((x?: any) => woState(x).k === 'late').slice(0, 6), xcLateL:(S.extcomplaints || ([] as any[])).filter((x?: any) => !x.replyAt && xcState(x).k === 'late').slice(0, 6) };
}
 // [react-docs] src/reports/
// guest relations for a period (weekly, monthly, reviews and courtesy-call reports): guests reached after check-in, bad reviews contacted within 48 hours, the share of bad reviews, satisfaction in courtesy calls
export const GR_CALL_OK = (x?: any) => x.sat !== 'غير راضٍ' && !(Number(x.score) > 0 && Number(x.score) < 4) && x.online !== 'سيئ';
export function grCalc(a?: any, b?: any, ids?: any){
  const inH = (x?: any) => ids.includes(x.hotel), td = today(), pc = (x?: any, n?: any) => n ? x / n * 100 : null;
  // arrivals of the period with a mobile, and whether the «after check-in» message reached them (by the stay, or by the number when the message was scheduled before stays were linked)
  const arr = (S.inhouse || ([] as any[])).filter((x?: any) => inH(x) && x.n && (x.ad || '') >= a && (x.ad || '') <= b);
  const ci = (S.msgjobs || ([] as any[])).filter((j?: any) => j.tpl === 'checkin' && inH(j) && (j.numbers || ([] as any[])).some((n?: any) => n.st === 'sent'));
  const reached = (x?: any) => ci.some((j?: any) => j.stayId ? j.stayId === x.id : j.hotel === x.hotel && (j.numbers || ([] as any[])).some((n?: any) => n.st === 'sent' && n.n === x.n));
  const ciN = arr.filter(reached).length;
  // bad reviews (3 stars or less): contacted within 2 days of the review date ÷ those contacted or already older than 2 days
  const R = (S.reviews || ([] as any[])).filter((r?: any) => inH(r) && (r.date || '') >= a && (r.date || '') <= b);
  const neg = R.filter(isNeg), due = neg.filter((r?: any) => r.contactOn || dayDiff(td, r.date) > 2), onT = due.filter((r?: any) => r.contactOn && dayDiff(r.contactOn, r.date) <= 2).length;
  // the period just before, of the same length, for the direction of the share of bad reviews
  const n0 = dayDiff(b, a) + 1, R0 = (S.reviews || ([] as any[])).filter((r?: any) => inH(r) && (r.date || '') >= ymd(addDays(parseD(a), -n0)) && (r.date || '') <= ymd(addDays(parseD(a), -1)));
  const calls = (S.courtesy || ([] as any[])).filter((x?: any) => inH(x) && (x.date || '') >= a && (x.date || '') <= b && !x.noAnswer), okC = calls.filter(GR_CALL_OK).length;
  return { arr:arr.length, ciN, ci:pc(ciN, arr.length), neg:neg.length, due:due.length, onT, on48:pc(onT, due.length), n:R.length, share:pc(neg.length, R.length),
    share0:pc(R0.filter(isNeg).length, R0.length), n0:R0.length, calls:calls.length, okC, callsV:pc(okC, calls.length) };
}
// the total of the hotels (the report's hotels when none are given) and, with more than one, each hotel on its own
export function grData(a?: any, b?: any, ids?: any){
  const hs = ids ? hotels().filter((h?: any) => ids.includes(h.id)) : hotels();
  return { ...grCalc(a, b, hs.map((h?: any) => h.id)), per: hs.length > 1 ? hs.map((h?: any) => ({ h, ...grCalc(a, b, [h.id]) })) : [] };
}
export const GR_OK: Record<string, any> = { ci:(v?: any) => v >= 90, on48:(v?: any) => v >= 100, callsV:(v?: any) => v >= 90 };
export function grBody(g?: any, per?: any, prev?: any){ return window.__hqiDocs.grBody(g, per, prev); } // [react-docs] src/reports/
// the rows of the guest relations sheet in the Excel exports
export function grRows(g?: any, per?: any){
  const pv = (v?: any) => v == null ? '' : Math.round(v * 10) / 10;
  const one = (name?: any, x?: any) => [[name, 'النزلاء الواصلون الذين وصلتهم رسالة «بعد تسجيل الدخول»', pv(x.ci), x.ciN, x.arr, '90% فأعلى'],
    [name, 'التواصل مع أصحاب التقييمات السيئة خلال 48 ساعة', pv(x.on48), x.onT, x.due, '100%'],
    [name, 'نسبة التقييمات السيئة (3 نجوم أو أقل)', pv(x.share), x.neg, x.n, `تنخفض كل فترة (السابقة ${x.share0 == null ? '—' : pv(x.share0) + '%'})`],
    [name, 'رضا النزلاء في مكالمات المجاملة', pv(x.callsV), x.okC, x.calls, '90% فأعلى']];
  return [['الفندق', 'المؤشر', `${per} (%)`, 'العدد', 'من أصل', 'الهدف'], ...one(g.per.length ? 'كل الفنادق' : (hotels()[0]?.name || ''), g), ...g.per.flatMap((x?: any) => one(x.h.name, x))];
}
// courtesy calls for a period (weekly and monthly reports): calls, answered, satisfied and requests counted as the reviews and courtesy calls report counts them, and the unhappy guests
export function ccCalc(a?: any, b?: any, ids?: any){
  const inP = (x?: any, f?: any, to?: any) => ids.includes(x.hotel) && (x.date || '') >= f && (x.date || '') <= to;
  const L = (S.courtesy || ([] as any[])).filter((x?: any) => inP(x, a, b)), n0 = dayDiff(b, a) + 1, L0 = (S.courtesy || ([] as any[])).filter((x?: any) => inP(x, ymd(addDays(parseD(a), -n0)), ymd(addDays(parseD(a), -1))));
  const ans = L.filter((x?: any) => !x.noAnswer), sat = ans.filter((x?: any) => x.sat === 'راضٍ'), uns = ans.filter((x?: any) => x.sat === 'غير راضٍ'), scv = ans.map((x?: any) => Number(x.score)).filter((x?: any) => x > 0), req = L.filter(ccReq), done = req.filter((x?: any) => ccState(x).k === 'done');
  return { n:L.length, n0:L0.length, ans:ans.length, ansPct:L.length ? ans.length / L.length * 100 : null, sat:sat.length, uns:uns.length, satPct:sat.length + uns.length ? sat.length / (sat.length + uns.length) * 100 : null,
    score:scv.length ? r1(scv.reduce((s?: any, v?: any) => s + v, 0) / scv.length) : null, req:req.length, reqDone:done.length, reqOpen:req.length - done.length, reqDepts:countBy(req, (x?: any) => CC_DEPT_AR[x.reqDept] || x.reqDept),
    unhappy:ans.filter((x?: any) => x.sat === 'غير راضٍ' || (Number(x.score) > 0 && Number(x.score) <= 3) || x.online === 'سيئ').sort((p?: any, q?: any) => (p.date || '').localeCompare(q.date || '')) };
}
export function ccData(a?: any, b?: any, ids?: any){
  const hs = ids ? hotels().filter((h?: any) => ids.includes(h.id)) : hotels();
  return { ...ccCalc(a, b, hs.map((h?: any) => h.id)), per: hs.length > 1 ? hs.map((h?: any) => ({ h, ...ccCalc(a, b, [h.id]) })) : [] };
}
 // [react-docs] src/reports/
/* [fix] was a second «ccRows», silently replaced by the filtered-list one below, so report exports got the wrong sheet */
export function ccSumRows(g?: any, per?: any){
  const pv = (v?: any) => v == null ? '' : Math.round(v * 10) / 10, one = (name?: any, x?: any) => [name, x.n, x.ans, pv(x.ansPct), x.sat, x.uns, pv(x.satPct), x.score ?? '', x.req, x.reqDone, x.reqOpen];
  return [['الفندق', `المكالمات (${per})`, 'تم الرد', 'نسبة الرد (%)', 'راضٍ', 'غير راضٍ', 'الراضون (%)', 'متوسط الدرجة', 'طلبات النزلاء', 'منفّذة', 'مفتوحة'],
    one(g.per.length ? 'كل الفنادق' : (hotels()[0]?.name || ''), g), ...g.per.map((x?: any) => one(x.h.name, x))];
}
 // [react-docs] src/reports/
export function weeklyData(ws?: any){
  const a = ws, b = ymd(addDays(parseD(ws), 6)), hs = hotels();
  const C = S.complaints.filter((c?: any) => c.datetime.slice(0,10) >= a && c.datetime.slice(0,10) <= b).sort((x?: any,y?: any) => x.datetime.localeCompare(y.datetime));
  const R = S.reviews.filter((r?: any) => r.date >= a && r.date <= b).sort((x?: any,y?: any) => x.date.localeCompare(y.date));
  const byCat = CATS.map((cat?: any) => { const by = hs.map((h?: any) => C.filter((c?: any) => c.hotel === h.id && c.category === cat).length); return { cat, by, total: by.reduce((s?: any,x?: any) => s + x, 0) }; }).filter((x?: any) => x.total);
  const top3 = [...byCat].sort((x?: any,y?: any) => y.total - x.total).slice(0,3).map((x?: any) => ({ ...x,
    split: hs.map((h?: any,i?: any) => x.by[i] ? `${h.name} ${x.by[i]}` : '').filter(Boolean).join('، '),
    sample: C.filter((c?: any) => c.category === x.cat).slice(-1)[0]?.description || '' }));
  const status = hs.map((h?: any) => { const l = C.filter((c?: any) => c.hotel === h.id); const st = l.map(cState);
    return { h, total:l.length, closed:st.filter((s?: any) => s.k === 'closed').length, overdue:st.filter((s?: any) => s.k === 'overdue').length, open:st.filter((s?: any) => s.k === 'open' || s.k === 'near').length, sla:slaStats(l).v }; });
  const avg = (l?: any) => l.length ? Math.round(l.reduce((s?: any,r?: any) => s + Number(r.stars), 0)/l.length*100)/100 : null;
  const negs = R.filter(isNeg);
  const ni: Record<string, any> = {}; negs.forEach((r?: any) => ni[r.item] = (ni[r.item]||0) + 1);
  const capaClosed = S.capa.filter((x?: any) => x.status === 'مغلقة' && capaCloseDay(x) >= a && capaCloseDay(x) <= b);
  const capaLate = overdueA().map((x?: any) => ({ x, d: aState(x).days })).sort((p?: any,q?: any) => q.d - p.d);
  const sla = slaStats(C);
  const d: Record<string, any> = { a, b, hs, C, R, byCat, top3, status, sla, gr:grData(a, b),
    rev:{ n:R.length, avg:avg(R), neg:negs.length, unrep:R.filter((r?: any) => !r.replied).length,
      perHotel: hs.map((h?: any) => { const l = R.filter((r?: any) => r.hotel === h.id); return { h, n:l.length, avg:avg(l), neg:l.filter(isNeg).length, unrep:l.filter((r?: any) => !r.replied).length }; }),
      perPf: pfEach(R),
      negItems: Object.entries(ni).sort((x?: any,y?: any) => y[1]-x[1]).slice(0,3) },
    capaClosed, capaLate };
  const worst = [...status].filter((s?: any) => s.sla != null).sort((x?: any,y?: any) => x.sla - y.sla)[0];
  d.summary = C.length
    ? `سُجّلت ${C.length} شكوى خلال الأسبوع، حُلّ منها ${sla.v == null ? '—' : sla.v + '%'} ضمن SLA${sla.v != null ? (sla.v >= 90 ? ' (الهدف 90% محقق)' : ' (أقل من الهدف 90%)') : ''}. ` +
      (top3[0] ? `أكثر التصنيفات تكراراً «${top3[0].cat}» بعدد ${top3[0].total}. ` : '') +
      (worst && worst.sla < 90 ? `أدنى التزام بـ SLA في ${worst.h.name} (${worst.sla}%). ` : '') +
      (R.length ? `ورد ${R.length} تقييم، منها ${negs.length} سلبية. المتوسط: ${pfTxt(R) || "—"}.` : 'لم ترد تقييمات خلال الأسبوع.')
    : 'لم تُسجَّل شكاوى خلال هذا الأسبوع.';
  d.follow = [
    ...(capaLate.length ? [`${capaLate.length} إجراء تصحيحي متأخر، أقدمها الإجراء رقم ${capaLate[0].x.no} (${hName(capaLate[0].x.hotel)}) متأخر ${capaLate[0].d} يوماً.`] : []),
    ...(d.rev.unrep ? [`${d.rev.unrep} تقييم بلا رد من تقييمات الأسبوع.`] : []),
    ...(top3[0] && top3[0].total >= 2 ? [`فتح تحليل سبب جذري لتكرار شكاوى «${top3[0].cat}» (${top3[0].split}).`] : []),
    ...status.filter((s?: any) => s.overdue).map((s?: any) => `${s.overdue} شكوى مفتوحة متأخرة في ${s.h.name} تحتاج إغلاقاً.`)
  ].slice(0, 4);
  if (!d.follow.length) d.follow = ['لا توجد نقاط حرجة هذا الأسبوع. الاستمرار في المتابعة اليومية.'];
  return d;
}
export function recsFor(hid?: any, m?: any, kp?: any){
  const hs = S.complaints.filter((c?: any) => c.hotel === hid && inM(c.datetime, m));
  const out: any[] = [];
  const fails = kp.filter((x?: any) => x.e.st === 'bad').sort((x?: any,y?: any) => {
    const gap = (z?: any) => z.k.kind === 'rate' ? (z.k.target - z.e.cur.v) : Math.abs(z.e.chg ?? 100);
    return gap(y) - gap(x); });
  fails.forEach(({k,e}: any) => {
    if (k.id === 'sla'){ const late: Record<string, any> = {}; hs.filter((c?: any) => (c.status === 'مغلقة' && c.closedAt && (new Date(c.closedAt) as any) - (parseD(c.datetime) as any) > c.sla*6e4) || cState(c).k === 'overdue').forEach((c?: any) => late[c.dept] = (late[c.dept]||0) + 1);
      const t = Object.entries(late).sort((a?: any,b?: any) => b[1]-a[1])[0];
      out.push(`رفع الالتزام بزمن الاستجابة (${fPct(e.cur.v)} مقابل هدف 90%)${t ? `، بدءاً بقسم «${t[0]}» الذي سجّل ${t[1]} شكوى خارج SLA` : ''}، مع التصعيد الفوري عند تجاوز المدة.`); }
    if (k.id === 'capa'){ const late = S.capa.filter((a?: any) => a.hotel === hid && aState(a).k === 'overdue'); const own: Record<string, any> = {}; late.forEach((a?: any) => own[a.owner] = (own[a.owner]||0) + 1);
      const t = Object.entries(own).sort((a?: any,b?: any) => b[1]-a[1])[0];
      out.push(`مراجعة أسبوعية لسجل الإجراءات التصحيحية${t ? ` مع «${t[0]}»` : ''} لإغلاق ${late.length || 'الإجراءات'} المتأخرة وتحديد مواعيد نهائية (نسبة الإغلاق ${fPct(e.cur.v)}).`); }
    if (k.id === 'audit'){ const l = S.audits.filter((a?: any) => a.hotel === hid && a.kind !== 'sop' && a.status === 'مكتملة' && inM(a.date, m)).sort((a?: any,b?: any) => (a.pct??100) - (b.pct??100))[0];
      out.push(`إعادة جولة «${l ? l.title : 'الأقسام'}»${l ? ` (امتثال ${fPct(l.pct)})` : ''} خلال أسبوعين، والتأكد من إغلاق الإجراءات التصحيحية الناتجة عنها.`); }
    if (k.id === 'sop'){ const l = S.audits.filter((a?: any) => a.hotel === hid && a.kind === 'sop' && a.status === 'مكتملة' && inM(a.date, m)).sort((a?: any,b?: any) => (a.pct??100) - (b.pct??100))[0];
      out.push(`جلسة تدريب على ${l ? `«${l.title}»` : 'إجراءات التشغيل'}${l ? ` (التزام ${fPct(l.pct)} مقابل هدف 95%)` : ''}، وقياس الأثر في التدقيق التالي.`); }
    if (k.id === 'repeat'){ const g: Record<string, any> = {}; hs.forEach((c?: any) => g[c.category] = (g[c.category]||0) + 1); const t = Object.entries(g).sort((a?: any,b?: any) => b[1]-a[1])[0];
      out.push(`تحليل السبب الجذري لتكرار شكاوى «${t ? t[0] : 'الأكثر تكراراً'}»${t ? ` (${t[1]} مرات هذا الشهر)` : ''} بنموذج «لماذا؟ خمس مرات»، ومتابعة تنفيذ الحل.`); }
    if (k.id === 'rating'){ const g: Record<string, any> = {}; S.reviews.filter((r?: any) => r.hotel === hid && inM(r.date, m) && isNeg(r)).forEach((r?: any) => g[r.item] = (g[r.item]||0) + 1); const t = Object.entries(g).sort((a?: any,b?: any) => b[1]-a[1])[0];
      out.push(`خطة تحسين لبند «${t ? t[0] : 'الأكثر ذكراً'}» في التقييمات السلبية (المتوسط ${fmtV(k, e.cur)} من 5)، والرد على كل تقييم خلال 24 ساعة.`); }
  });
  kp.filter((x?: any) => x.e.st === 'ok').forEach(({k,e}: any) => { if (out.length < 3) out.push(`الحفاظ على مستوى «${k.title}» (${fmtV(k, e.cur)}) ومشاركة ما نجح مع الفندقين الآخرين.`); });
  while (out.length < 3) out.push((['استكمال جولات التدقيق الشهرية لكل الأقسام لضمان توفر بيانات المؤشرات.', 'متابعة خطة التدريب الشهرية حسب نتائج تدقيق SOP.', 'مراجعة شكاوى الشهر مع مدير الفندق في الاجتماع الشهري.'] as any)[out.length]);
  return out.slice(0, 3);
}
export function monthlyData(m?: any){
  const hs = hotels();
  const group = KPIS.map((k?: any) => ({ k, e: evalKpi(k, null, m) }));
  const per = hs.map((h?: any) => {
    const kp = KPIS.map((k?: any) => ({ k, e: evalKpi(k, h.id, m) }));
    const C = S.complaints.filter((c?: any) => c.hotel === h.id && inM(c.datetime, m));
    const g: Record<string, any> = {}; C.forEach((c?: any) => g[c.category] = (g[c.category]||0) + 1);
    const R = S.reviews.filter((r?: any) => r.hotel === h.id && inM(r.date, m));
    const A = S.audits.filter((a?: any) => a.hotel === h.id && a.status === 'مكتملة' && inM(a.date, m));
    const T = S.trainings.filter((t?: any) => t.hotel === h.id && inM(t.date, m));
    return { h, kp, nC:C.length, cats:Object.entries(g).sort((a?: any,b?: any) => b[1]-a[1]).slice(0,3), nR:R.length, R, sa:pfEach(R), avgR: R.length ? Math.round(R.reduce((s?: any,r?: any) => s + Number(r.stars), 0)/R.length*100)/100 : null,
      nA:A.length, nT:T.length, att:T.reduce((s?: any,t?: any) => s + (Number(t.attendees)||0), 0), recs: recsFor(h.id, m, kp) };
  });
  return { m, hs, group, per };
}
 // [react-docs] src/reports/
export function paperHead(title?: any, sub?: any){ return window.__hqiDocs.paperHead(title, sub); } // [react-docs] src/reports/
 // [react-docs] src/reports/
// the weekly report in the monthly report's layout: cover, one landscape page per section with its heading, numbered footer, «(تابع)» pages
export function weeklyHtml(d?: any){ return window.__hqiDocs.weeklyHtml(d); } // [react-docs] src/reports/
 // [react-docs] src/reports/
export function monthlyHtml(d?: any){ return window.__hqiDocs.monthlyHtml(d); } // [react-docs] src/reports/
export const repHs = () => { const ids = hotels().map((h?: any) => h.id); return (REP.hs || ([] as any[])).filter((id?: any) => ids.includes(id)); };
export function withRepHotels(fn?: any){
  const sel = repHs(); if (!sel.length || sel.length >= hotels().length) return fn();
  const keepH = ST.MYHOTELS, keepS: Record<string, any> = {}; COLS.forEach((c?: any) => { keepS[c] = S[c]; });
  ST.MYHOTELS = sel; COLS.forEach((c?: any) => { S[c] = scoped(c, RAW[c]); });
  try { return fn(); } finally { ST.MYHOTELS = keepH; COLS.forEach((c?: any) => { S[c] = keepS[c]; }); }
}
export function repHToggle(id?: any){
  const all = hotels().map((h?: any) => h.id); let l = repHs();
  REP.hs = !id ? [] : l.includes(id) ? l.filter((x?: any) => x !== id) : [...l, id];
  if (REP.hs.length >= all.length) REP.hs = [];
  document.querySelectorAll('.rep-hp [data-h]').forEach((b?: any) => b.setAttribute('aria-pressed', String(b.dataset.h ? repHs().includes(b.dataset.h) : !repHs().length)));
  if (ST.cur === 'reports' && !document.querySelector('#modalRoot .modal')) updateView();
}
export async function exportPdf(btn?: any){
  const pages: any[] = [...document.querySelectorAll('#papers .paper')]; if (!pages.length) return;
  if (pages[0].classList.contains('wkl')){ await withBusy(btn, 'جارٍ تجهيز PDF…', () => nodesToPdf(pages, repName(), true)); return; }
  btn.disabled = true; const old = btn.innerHTML; btn.textContent = 'جارٍ تجهيز PDF…';
  try {
    await Promise.all([loadLib(LIBS.h2c), loadLib(LIBS.pdf)]);
    await document.fonts?.ready;
    const doc = new window.jspdf.jsPDF({ unit:'pt', format:'a4', orientation:'portrait', compress:true });
    const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
    let first = true;
    for (const p of pages){
      await new Promise((r?: any) => setTimeout(r, 30));
      const c = await window.html2canvas(p, { scale:pages.length > 8 ? 1.5 : 2, backgroundColor:'#ffffff', logging:false, onclone:h2cFix, windowWidth:1200,
        ignoreElements:(el?: any) => el !== p && !el.contains?.(p) && !p.contains(el) && (el.classList?.contains('paper') || el.classList?.contains('rail') || el.id === 'modalRoot') });
      const slice = Math.floor(c.width * H / W);
      if (c.height <= slice * 1.25){
        if (!first) doc.addPage(); first = false;
        const sc = Math.min(1, slice / c.height), w = W * sc, h = c.height * W / c.width * sc;
        doc.addImage(c.toDataURL('image/jpeg', 0.9), 'JPEG', (W - w)/2, 0, w, h);
        continue;
      }
      for (let y = 0; y < c.height - 4; y += slice){
        const h = Math.min(slice, c.height - y), cv = document.createElement('canvas'); cv.width = c.width; cv.height = h;
        const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, h); g.drawImage(c, 0, y, c.width, h, 0, 0, c.width, h);
        if (!first) doc.addPage(); first = false;
        doc.addImage(cv.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, W, h * W / c.width);
      }
    }
    await saveFile(repName() + '.pdf', doc.output('blob'));
  } catch (e){ console.warn(e); toast('تعذّر تجهيز PDF، تحققي من الاتصال وحاولي مرة أخرى'); }
  finally { btn.disabled = false; btn.innerHTML = old; }
}
export const repName = () => (MINE() ? 'تقرير نشاط ' + (ST.ME.name || '') + ' ' : '') + (REP.tab === 'weekly' ? `التقرير الأسبوعي ${REP.week}` : `التقرير الشهري ${REP.month}`);
export function mineHtml(a?: any, b?: any, range?: any){ return window.__hqiDocs.mineHtml(a, b, range); } // [react-docs] src/reports/
export async function exportXlsx(btn?: any){
  btn.disabled = true; const old = btn.innerHTML; btn.textContent = 'جارٍ تجهيز Excel…';
  try {
    await loadLib(LIBS.xlsx); const X = window.XLSX, wb = X.utils.book_new();
    const add = (name?: any, rows?: any, widths?: any) => { const ws = X.utils.aoa_to_sheet(rows); ws['!cols'] = widths.map((w?: any) => ({ wch:w })); X.utils.book_append_sheet(wb, ws, name); };
    const edText = (k?: any, t?: any) => REP.edits[k] ?? t;
    if (REP.tab === 'weekly'){
      const d = weeklyData(REP.week);
      add('الملخص', [['التقرير الأسبوعي'], ['الفترة', `${d.a} إلى ${d.b}`], ['الملخص', edText('w-sum-' + d.a, d.summary)], [],
        ['إجمالي الشكاوى', d.C.length], ['الحل ضمن SLA (%)', d.sla.v ?? ''], ['عدد التقييمات', d.rev.n], ...d.rev.perPf.map((x?: any) => [`متوسط ${x.p} (من ${x.sc})`, x.avg ?? '']), ['تقييمات سلبية', d.rev.neg], ['تقييمات بلا رد', d.rev.unrep], [],
        ['أبرز 3 شكاوى متكررة', 'العدد', 'التوزيع'], ...d.top3.map((x?: any) => [x.cat, x.total, x.split]), [], ['نقاط للمتابعة'], ...d.follow.map((f?: any,i?: any) => [edText(`w-f${i}-${d.a}`, f)])], [28, 60, 40]);
      add('توزيع الشكاوى', [['التصنيف', ...d.hs.map((h?: any) => h.name), 'الإجمالي'], ...d.byCat.map((x?: any) => [x.cat, ...x.by, x.total])], [16, 18, 20, 20, 12]);
      add('حالة الشكاوى', [['الفندق', 'الإجمالي', 'مغلقة', 'مفتوحة', 'متأخرة', 'ضمن SLA (%)'], ...d.status.map((s?: any) => [s.h.name, s.total, s.closed, s.open, s.overdue, s.sla ?? ''])], [20, 10, 10, 10, 10, 14]);
      add('الشكاوى', [['التاريخ', 'الوقت', 'الفندق', 'الغرفة', 'التصنيف', 'الوصف', 'القسم المسؤول', 'SLA (دقيقة)', 'الحالة', 'الإجراء المتخذ'],
        ...d.C.map((c?: any) => [c.datetime.slice(0,10), fTime(c.datetime), hName(c.hotel), c.room, c.category, c.description, c.dept, Number(c.sla), cState(c).label, c.action || ''])], [12, 8, 18, 8, 12, 45, 18, 10, 14, 40]);
      add('التقييمات', [['التاريخ', 'المنصة', 'الفندق', 'النجوم', 'الملاحظة', 'البند', 'تم الرد', 'المسؤول عن الرد'],
        ...d.R.map((r?: any) => [r.date, r.platform, hName(r.hotel), Number(r.stars), r.note, r.item, r.replied ? 'نعم' : 'لا', r.responder || ''])], [12, 12, 18, 8, 45, 16, 8, 22]);
      add('علاقات الضيوف', grRows(d.gr, 'الأسبوع'), [20, 52, 14, 10, 10, 30]);
      add('مكالمات المجاملة', ccSumRows(ccData(d.a, d.b), 'الأسبوع'), [20, 14, 10, 12, 8, 10, 12, 12, 12, 10, 10]);
    } else {
      const d = monthlyData(REP.month), st = (e?: any) => e.st === 'ok' ? 'محقق' : e.st === 'bad' ? 'غير محقق' : 'لا بيانات';
      const num = (k?: any, x?: any) => x == null ? '' : k.kind === 'rate' ? r1(x.v) : Number(k.fmt(x.v));
      const rows: any[] = [['الفندق', 'المؤشر', 'الهدف', monthName(d.m), monthName(shiftMonth(d.m,-1)), 'التغير', 'الحالة']];
      [{ name:'المجموعة', kp:d.group }, ...d.per.map((p?: any) => ({ name:p.h.name, kp:p.kp }))].forEach((r?: any) => r.kp.forEach(({k,e}: any) => rows.push([r.name, k.title, k.tgtTxt, num(k, e.cur), num(k, e.prev), deltaTxt(k, e), st(e)])));
      add('المؤشرات', rows, [20, 30, 14, 14, 14, 26, 12]);
      add('التوصيات', [['الفندق', '#', 'التوصية'], ...d.per.flatMap((p?: any) => p.recs.map((r?: any,i?: any) => [p.h.name, i + 1, edText(`m-r${i}-${p.h.id}-${d.m}`, r)]))], [20, 4, 100]);
      add('أرقام الشهر', [['الفندق', 'الشكاوى', 'التقييمات', ...PLATFORMS.map((p?: any) => `متوسط ${p} (من ${defScale(p)})`), 'الجولات والتدقيقات', 'جلسات التدريب', 'المتدربون'], ...d.per.map((p?: any) => [p.h.name, p.nC, p.nR, ...p.sa.map((x?: any) => x.avg ?? ''), p.nA, p.nT, p.att])], [20, 10, 10, ...PLATFORMS.map(() => 14), 16, 12, 10]);
      const C = S.complaints.filter((c?: any) => inM(c.datetime, d.m)).sort((a?: any,b?: any) => a.datetime.localeCompare(b.datetime));
      add('شكاوى الشهر', [['التاريخ', 'الفندق', 'الغرفة', 'التصنيف', 'الوصف', 'القسم المسؤول', 'الحالة'], ...C.map((c?: any) => [c.datetime.slice(0,10), hName(c.hotel), c.room, c.category, c.description, c.dept, cState(c).label])], [12, 18, 8, 12, 45, 18, 14]);
      add('علاقات الضيوف', grRows(grData(d.m + '-01', ymd(addDays(parseD(shiftMonth(d.m, 1) + '-01'), -1))), 'الشهر'), [20, 52, 14, 10, 10, 30]);
      add('مكالمات المجاملة', ccSumRows(ccData(d.m + '-01', ymd(addDays(parseD(shiftMonth(d.m, 1) + '-01'), -1))), 'الشهر'), [20, 14, 10, 12, 8, 10, 12, 12, 12, 10, 10]);
    }
    wb.Workbook = { Views:[{ RTL:true }] };
    const buf = X.write(wb, { bookType:'xlsx', type:'array' });
    await saveFile(repName() + '.xlsx', new Blob([buf]));
  } catch (e){ console.warn(e); toast('تعذّر تجهيز ملف Excel، تحققي من الاتصال وحاولي مرة أخرى'); }
  finally { btn.disabled = false; btn.innerHTML = old; }
}

/* html2canvas cannot read modern colour syntax (color-mix → color(srgb …)); flatten to rgb in the clone */
export const H2C_PROPS: any[] = ['color','backgroundColor','borderTopColor','borderRightColor','borderBottomColor','borderLeftColor','outlineColor','textDecorationColor','fill','stroke','caretColor','columnRuleColor'];
export const H2C_BAD = /color\(|oklch|oklab|lab\(|lch\(|color-mix/;
export function toRgb(v?: any){
  if (!G.H2C_CTX){ const c = document.createElement('canvas'); c.width = c.height = 1; G.H2C_CTX = c.getContext('2d', { willReadFrequently:true }); }
  const x = G.H2C_CTX; x.clearRect(0,0,1,1); x.fillStyle = '#000'; x.fillStyle = v; x.fillRect(0,0,1,1);
  const [r,g,b,a] = x.getImageData(0,0,1,1).data; return `rgba(${r},${g},${b},${(a/255).toFixed(3)})`;
}
export function h2cFix(doc?: any){
  const win = doc.defaultView || window;
  doc.querySelectorAll('*').forEach((el?: any) => {
    const cs = win.getComputedStyle(el);
    H2C_PROPS.forEach((p?: any) => { const v = cs[p]; if (v && H2C_BAD.test(v)) el.style[p] = toRgb(v); });
    if (H2C_BAD.test(cs.backgroundImage)) el.style.backgroundImage = 'none';
    if (H2C_BAD.test(cs.boxShadow)) el.style.boxShadow = 'none';
    if (H2C_BAD.test(cs.textShadow)) el.style.textShadow = 'none';
  });
}
export async function nodesToPdf(nodes?: any, name?: any, landscape?: any, asBlob?: any){
  // the on-screen fit is lifted while the pages are drawn, so the PDF keeps the real A4 size
  const fitted: any[] = [...document.querySelectorAll('.papers.fit, .pfo-papers.fit')]; fitted.forEach((el?: any) => el.classList.remove('fit'));
  try { return await nodesToPdf0(nodes, name, landscape, asBlob); } finally { fitted.forEach((el?: any) => el.classList.add('fit')); fitPapers(); }
}
export function fitPapers(){
  document.querySelectorAll('.papers, .pfo-papers').forEach((el?: any) => { const pg = el.querySelector('.paper'); if (!pg) return;
    const w = el.clientWidth - 12, z = Math.min(1, Math.floor(w / 794 * 100) / 100);
    if (z < 1 && w > 0){ el.style.setProperty('--pz', z); el.classList.add('fit'); } else { el.classList.remove('fit'); el.style.removeProperty('--pz'); } });
}
export async function nodesToPdf0(nodes?: any, name?: any, landscape?: any, asBlob?: any){
  await Promise.all([loadLib(LIBS.h2c), loadLib(LIBS.pdf)]);
  await document.fonts?.ready;
  const doc = new window.jspdf.jsPDF({ unit:'pt', format:'a4', orientation: landscape ? 'landscape' : 'portrait', compress:true });
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
  let first = true;
  // each page is drawn alone (the other report pages, the menu and dialogs are left out of html2canvas' copy of the document),
  // with a short pause between pages so the browser stays responsive on long reports
  // long reports are drawn a little smaller and every page's drawing is freed right after use, so the browser tab does not run out of memory («Aw, Snap»)
  const sc0 = nodes.length > 16 ? 1.25 : nodes.length > 6 ? 1.5 : ((navigator as any).deviceMemory && (navigator as any).deviceMemory <= 4 ? 1.5 : 2);
  const free = (cv?: any) => { try { cv.width = 0; cv.height = 0; } catch {} };
  for (const p of nodes){
    await new Promise((r?: any) => setTimeout(r, 30));
    const skip = (el?: any) => el !== p && !el.contains?.(p) && !p.contains(el) && (el.classList?.contains('paper') || el.classList?.contains('rail') || el.id === 'modalRoot' || el.id === 'notice');
    const c = await window.html2canvas(p, { scale:sc0, backgroundColor:'#ffffff', logging:false, onclone:h2cFix, windowWidth:1400, scrollX:0, scrollY:0, useCORS:true, ignoreElements:skip });
    const slice = Math.floor(c.width * H / W);
    if (c.height <= slice * 1.25){
      if (!first) doc.addPage(); first = false;
      const sc = Math.min(1, slice / c.height), w = W * sc, h = c.height * W / c.width * sc;
      doc.addImage(c.toDataURL('image/jpeg', 0.85), 'JPEG', (W - w)/2, 0, w, h);
      const pr = p.getBoundingClientRect();   // links (e.g. «شاهد الفيديو») stay clickable in the PDF
      p.querySelectorAll('[data-pdf-link]').forEach((a?: any) => { const r = a.getBoundingClientRect(); if (!pr.width || !pr.height || !r.width || !r.height) return;
        const box: any[] = [(W - w)/2 + (r.left - pr.left) / pr.width * w, (r.top - pr.top) / pr.height * h, r.width / pr.width * w, r.height / pr.height * h]; if (!box.every(Number.isFinite)) return;
        doc.link((W - w)/2 + (r.left - pr.left) / pr.width * w, (r.top - pr.top) / pr.height * h, r.width / pr.width * w, r.height / pr.height * h, { url:a.dataset.pdfLink }); });
      free(c); continue;
    }
    for (let y = 0; y < c.height - 4; y += slice){
      const h = Math.min(slice, c.height - y), cv = document.createElement('canvas'); cv.width = c.width; cv.height = h;
      const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, h); g.drawImage(c, 0, y, c.width, h, 0, 0, c.width, h);
      if (!first) doc.addPage(); first = false;
      doc.addImage(cv.toDataURL('image/jpeg', 0.85), 'JPEG', 0, 0, W, h * W / c.width); free(cv);
    }
    free(c);
  }
  if (asBlob) return doc.output('blob');
  await saveFile(name + '.pdf', doc.output('blob'));
}
export const DOC_CSS = `body{font-family:Arial,'Segoe UI',sans-serif;font-size:11pt;color:#1d2635}
h1{color:#344D43;font-size:20pt;margin:0 0 4pt}h2{color:#344D43;font-size:14pt;border-bottom:2px solid #C5A16B;padding-bottom:3pt;margin:14pt 0 6pt}h3{color:#344D43;font-size:12pt}
table{border-collapse:collapse;width:100%;margin:4pt 0}td,th{border:1px solid #c9d1dc;padding:4pt 6pt;vertical-align:top}th{background:#EEF2F7;color:#344D43}
.ok{color:#1E8150;font-weight:bold}.bad{color:#B53A31;font-weight:bold}.mut,.note{color:#6b7686}small{color:#6b7686}`;
export function cleanForDoc(root?: any){
  const dir = LANG === 'en' ? 'ltr' : 'rtl';
  root.querySelectorAll('button,input,select,textarea,svg,script,.mbar,.tr,.pm,.tg,.legend,.axis,.acts,.filters,.row-acts,.runbar,[data-noexport]').forEach((el?: any) => {
    if (el.tagName === 'SELECT'){ const t = document.createTextNode(el.options[el.selectedIndex]?.text || ''); el.replaceWith(t); return; }
    if (el.tagName === 'INPUT' && el.type !== 'file' && el.type !== 'checkbox' && el.value){ el.replaceWith(document.createTextNode(el.value)); return; }
    if (el.tagName === 'TEXTAREA' && el.value){ const p = document.createElement('p'); p.textContent = el.value; el.replaceWith(p); return; }
    el.remove();
  });
  root.querySelectorAll('[contenteditable]').forEach((el?: any) => el.removeAttribute('contenteditable'));
  root.querySelectorAll('p,div,td,th,h1,h2,h3,h4,li,table,span').forEach((el?: any) => el.setAttribute('dir', dir));
  root.querySelectorAll('img').forEach((img?: any) => {
    if (/^data:image\/webp/.test(img.getAttribute('src') || '')){
      try { let live = img; if (!(img.complete && img.naturalWidth)){ live = new Image(); live.src = img.getAttribute('src'); }
        if (live.naturalWidth){ const c = document.createElement('canvas'); c.width = live.naturalWidth; c.height = live.naturalHeight;
          const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(live, 0, 0); img.setAttribute('src', c.toDataURL('image/jpeg', 0.88)); } } catch {}
    }
    const w = img.classList.contains('plogo') || img.classList.contains('logo') ? 80 : 260;
    img.setAttribute('width', String(w)); img.removeAttribute('loading');
    if (img.naturalWidth) img.setAttribute('height', String(Math.round(w * img.naturalHeight / img.naturalWidth)));
  });
  return root;
}
export async function htmlToDocx(innerHtml?: any, name?: any, landscape?: any){
  await loadLib(LIBS.docx);
  const dir = LANG === 'en' ? 'ltr' : 'rtl';
  const html = `<!DOCTYPE html><html lang="${LANG}" dir="${dir}"><head><meta charset="utf-8"><style>${DOC_CSS}body{direction:${dir};text-align:${dir === 'rtl' ? 'right' : 'left'}}</style></head><body dir="${dir}">${innerHtml}</body></html>`;
  const blob = window.htmlDocx.asBlob(html, { orientation: landscape ? 'landscape' : 'portrait', margins:{ top:720, bottom:720, left:720, right:720 } });
  await saveFile(name + '.docx', blob);
}
export function papersToDocHtml(papers?: any){
  return papers.map((p?: any, i?: any) => { const c = cleanForDoc(p.cloneNode(true)); c.querySelectorAll('.pfoot').forEach((x?: any) => x.remove());
    return (i ? '<br clear="all" style="page-break-before:always">' : '') + c.innerHTML; }).join('');
}
export async function withBusy(btn?: any, label?: any, fn?: any){
  const old = btn?.innerHTML; if (btn){ btn.disabled = true; btn.textContent = label; }
  try { await fn(); } catch (e){ console.warn(e); toast('تعذّر تجهيز الملف، تحققي من الاتصال وحاولي مرة أخرى'); }
  finally { if (btn){ btn.disabled = false; btn.innerHTML = old; } }
}
export function doPrint(target?: any){
  document.querySelectorAll('.print-target').forEach((e?: any) => e.classList.remove('print-target'));
  target.classList.add('print-target');
  const done = () => { target.classList.remove('print-target'); removeEventListener('afterprint', done); };
  addEventListener('afterprint', done);
  window.print();
}
/* any page → printable sheet (logo, title, content without controls) */
export function pageSheet(){
  const v = $('#view'), title = v.querySelector('.top h1')?.textContent || '', sub = v.querySelector('.top .sub')?.textContent || '';
  const body = v.cloneNode(true); body.removeAttribute('id');
  body.querySelectorAll('.top, .acc-tabs, .set-nav, .set-head, .acc-bar, .filters, .tabs, #accStatic, .runbar, [data-noexport]').forEach((e?: any) => e.remove());
  body.querySelectorAll('[id]').forEach((e?: any) => e.removeAttribute('id'));
  const host = document.createElement('div'); host.className = 'export-host';
  host.innerHTML = `<div class="paper wide">${paperHead(esc(title), `${esc(sub)} · ${esc(fLong(G.NOW))}`)}<div class="sheet-body"></div></div>`;
  host.querySelector('.sheet-body').appendChild(body);
  host.querySelectorAll('button, input[type=file], .row-acts, [data-act="more"]').forEach((e?: any) => e.remove());
  document.body.appendChild(host);
  return host;
}
export function exportMenu(){
  window.__hqiModal.open('exportMenu'); // [react-modal] src/modals/SystemModals.tsx
}
export const pageFileName = () => `${(VIEWS[ST.cur]?.title || 'page')} ${today()}`;
export async function exportPage(kind?: any, btn?: any){
  if (ST.cur === 'reports' && $('#papers .paper')){
    const papers: any[] = [...document.querySelectorAll('#papers .paper')];
    if (kind === 'pdf') return withBusy(btn, 'جارٍ التجهيز…', () => nodesToPdf(papers, repName(), papers[0].classList.contains('wkl')));
    if (kind === 'doc') return withBusy(btn, 'جارٍ التجهيز…', () => htmlToDocx(papersToDocHtml(papers), repName()));
    closeModal(); return doPrint($('#papers'));
  }
  const host = pageSheet(), sheet = host.querySelector('.paper');
  try {
    if (kind === 'pdf') await withBusy(btn, 'جارٍ التجهيز…', () => nodesToPdf([sheet], pageFileName(), true));
    else if (kind === 'doc') await withBusy(btn, 'جارٍ التجهيز…', () => htmlToDocx(cleanForDoc(sheet.cloneNode(true)).innerHTML, pageFileName(), true));
    else { closeModal(); host.classList.add('printing-host'); doPrint(host); await new Promise((r?: any) => setTimeout(r, 400)); }
  } finally { if (kind !== 'print') host.remove(); else addEventListener('afterprint', () => host.remove(), { once:true }); }
}

/* ---------- weekly report: one clean reading of each complaint (the 18 rules of the reception report) ---------- */
// classify by the description, not by the «type» column; the first problem named wins; leak + smell = smells; AC leak = AC
export const CW_RULES: any[] = [
  ['الإنترنت والاتصالات', 'ضعف / انقطاع الإنترنت', 'تقنية المعلومات', ['انترنت', 'إنترنت', 'النت', 'واي فاي', 'وايفاي', 'wifi', 'wi-fi', 'شبكة']],
  ['الحمامات: روائح وتسريبات وأعطال', 'روائح الحمام والصرف', 'الصيانة', ['رائحة', 'رائحه', 'روائح', 'مجاري', 'صرف']],
  ['الحمامات: روائح وتسريبات وأعطال', 'انعدام الماء الساخن', 'الصيانة', ['ماء ساخن', 'الماء الساخن', 'مويه حاره', 'سخان', 'السخان']],
  ['مرافق وصيانة أخرى', 'التكييف والمحركات الخارجية', 'الصيانة', ['مكيف', 'المكيف', 'تكييف', 'التكييف', 'محركات', 'المحركات']],
  ['الحمامات: روائح وتسريبات وأعطال', 'تسريب مياه', 'الصيانة', ['تسريب', 'تسرب', 'يطفح']],
  ['الحمامات: روائح وتسريبات وأعطال', 'الدش والخلاط والتصريف', 'الصيانة', ['دش', 'الدش', 'خلاط', 'شطاف', 'الشطاف', 'حوض', 'انسداد', 'كرسي']],
  ['مرافق وصيانة أخرى', 'الأبواب والنوافذ', 'الصيانة', ['باب', 'الباب', 'قفل', 'شباك', 'الشباك', 'نافذة']],
  ['مرافق وصيانة أخرى', 'الخزائن', 'الصيانة', ['خزنة', 'الخزنة', 'خزنه']],
  ['مرافق وصيانة أخرى', 'الكهرباء', 'الصيانة', ['كهرباء', 'الكهرباء', 'إضاءة', 'اضاءة', 'لمبة']],
  ['مرافق وصيانة أخرى', 'التلفاز والأجهزة', 'الصيانة', ['تلفزيون', 'التلفزيون', 'تلفاز', 'ثلاجة', 'الثلاجة', 'هاتف']],
  ['نظافة وخدمة الغرف', 'تجهيزات ونظافة الغرفة', 'الإشراف الداخلي', ['غلاية', 'الغلاية', 'ريموت', 'مناشف', 'فوط', 'نظافة', 'تنظيف', 'غبار', 'شراشف', 'مياه شرب', 'طلب مياه']],
  ['التدخين بالممرات', 'رائحة التدخين', 'الأمن', ['تدخين', 'دخان', 'سجائر']],
  ['الإزعاج', 'الإزعاج', 'الأمن', ['إزعاج', 'ازعاج', 'ضوضاء', 'أصوات']]];
export const CW_PRE: any[] = [[['تدخين', 'دخان', 'سجائر', 'سيجار'], ['التدخين بالممرات', 'رائحة التدخين', 'الأمن']],   // any mention of smoking = security, even with «رائحة»
  [['رائحة مزعجة بالمكيف', 'رائحة من المكيف', 'رائحة المكيف', 'من التكييف', 'من المكيف', 'تسريب التكييف', 'تسريب المكيف', 'المحركات الخارجية', 'محركات خارجية', 'اصوات المحركات'], ['مرافق وصيانة أخرى', 'التكييف والمحركات الخارجية', 'الصيانة']],
  // a kettle or remote that is there but broken is maintenance; a missing one is housekeeping
  [['الغلاية لا تعمل', 'الغلايه لا تعمل', 'غلاية لا تعمل', 'الغلاية خربانة', 'الغلاية معطلة', 'الريموت لا يعمل', 'الريموت خربان'], ['مرافق وصيانة أخرى', 'التلفاز والأجهزة', 'الصيانة']]];
export const cwNa = (v?: any) => String(v ?? '').replace(/[٠-٩]/g, ((d?: any) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d) as any)).replace(/[\u064B-\u0652\u0640]/g, '').replace(/\s+/g, ' ').trim().toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
export const CW_DEPT = (d?: any) => /هندس|صيان|engin|mainten/i.test(d) ? 'الصيانة' : /تدبير|إشراف|اشراف|housek/i.test(d) ? 'الإشراف الداخلي' : /أمن|امن|security/i.test(d) ? 'الأمن' : /تقني|معلومات|\bit\b/i.test(d) ? 'تقنية المعلومات' : d;
export function cwClassify(c?: any){
  const d = cwNa(c.description || '');
  for (const [keys, r] of CW_PRE) if (keys.some((k?: any) => d.includes(cwNa(k)))) return r;
  let best = null;
  CW_RULES.forEach(([cat, sub, dept, keys]: any) => { const pos = keys.map((k?: any) => d.indexOf(cwNa(k))).filter((x?: any) => x >= 0); if (pos.length){ const p = Math.min(...pos); if (!best || p < best[0]) best = [p, cat, sub, dept]; } });
  if (best && best[2] === 'تسريب مياه' && CW_RULES[1][3].some((k?: any) => d.includes(cwNa(k)))) return CW_RULES[1].slice(0, 3);
  if (best) return best.slice(1);
  // no known word: the complaint's own type and department
  const dp = cDept(c); return ['أخرى', c.category || 'أخرى', dp && dp !== 'غير محدد' ? CW_DEPT(dp) : 'الصيانة'];
}
// a room is always written with its tower (509B): from the tower field or the number itself (B 508 / 1311 A / A1606)
export const cwRoomN = (c?: any) => { const s = String(c.room || '').toUpperCase().replace(/\s+/g, '').replace(/[٠-٩]/g, ((d?: any) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d) as any)), t = String(c.tower || '').toUpperCase().trim(), m = s.match(/([AB])?(\d{2,4})([AB])?/);
  if (!m) return { room:s, tower:/^[AB]$/.test(t) ? t : '' }; const tw = m[1] || m[3] || (/^[AB]$/.test(t) ? t : (t.match(/[AB]/) || [''])[0]); return { room:m[2] + tw, tower:tw }; };
export const CW_SRC: any[] = [[/agoda|agooda|اقودا|أقودا|اجودا|أجودا/i, 'أقودا'], [/booking|بوكينج|بوكنج/i, 'بوكينج'], [/شرك/i, 'شركات'], [/expedia|اكسبيديا/i, 'إكسبيديا'], [/مباشر|direct|walk/i, 'مباشر']];
export const cwSrc = (v?: any) => { const t = String(v || '').trim(); if (!t || /^(غير محدد|غير مسجل|-|—)$/.test(t)) return 'غير مسجّل'; return (CW_SRC.find(([re]: any) => re.test(t)) || [, t])[1]; };
export const cwShiftN = (c?: any) => { const t = cwNa(c.shift); return /صباح/.test(t) ? 'صباحي' : /مسا/.test(t) ? 'مسائي' : /ليل/.test(t) ? 'ليلي' : 'غير مسجل'; };
// 00:00 or no time = not recorded; 12:xx in the night shift = 00:xx
export const cwHour = (c?: any) => { const t = String(c.datetime || '').slice(11, 16); if (!/^\d{2}:\d{2}$/.test(t) || t === '00:00') return null; let h = Number(t.slice(0, 2)); if (h === 12 && cwShiftN(c) === 'ليلي') h = 0; return h; };
export const cwCount = (n?: any) => n === 1 ? 'بلاغ واحد' : n === 2 ? 'بلاغان' : n >= 3 && n <= 10 ? `${n} بلاغات` : `${n} بلاغاً`;
export const cwTimes = (n?: any) => n === 1 ? 'مرة واحدة' : n === 2 ? 'مرتين' : n >= 3 && n <= 10 ? `${n} مرات` : `${n} مرة`;
// percentages that add up to exactly 100 (largest remainder)
export const cwPct100 = (vals?: any) => { const tot = vals.reduce((a?: any, x?: any) => a + x, 0); if (!tot) return vals.map(() => 0); const raw = vals.map((v?: any) => v * 100 / tot), fl = raw.map(Math.floor); let rest = 100 - fl.reduce((a?: any, x?: any) => a + x, 0);
  raw.map((r?: any, i?: any) => [r - fl[i], i]).sort((a?: any, b?: any) => b[0] - a[0]).forEach(([, i]: any) => { if (rest > 0){ fl[i]++; rest--; } }); return fl; };
export function cwNorm(list?: any){
  // staff: «بشرى» and «بشرى الغامدي» are one person (a short name that starts a longer one in the same data)
  const raw: any[] = [...new Set(list.map((c?: any) => String(c.receivedBy || c.enteredByName || '').trim()).filter(Boolean))], full = (n?: any) => { const k = cwNa(n), longer = raw.filter((x?: any) => x !== n && cwNa(x).startsWith(k + ' ')); return longer.length === 1 ? longer[0] : n; };
  const seen = new Set(), out: any[] = [];
  list.forEach((c?: any) => { const [cat, sub, dept] = cwClassify(c), rm = cwRoomN(c), day = String(c.datetime || '').slice(0, 10), key = day + '|' + rm.room + '|' + cwNa(c.description || '');
    if (c.description && rm.room && seen.has(key)) return; seen.add(key);   // the same report written twice
    const sat = c.guestSat || 'غير مسجل', sc = Number(c.score) > 0 ? Number(c.score) : sat === 'محايد' ? 3 : sat === 'غير راضٍ' ? 2 : null;
    const st = String(c.receivedBy || c.enteredByName || '').trim();
    out.push({ ...c, _o:c, category:sub, _cat:cat, _dept:dept, room:rm.room, tower:rm.tower, shift:cwShiftN(c), _hour:cwHour(c), receivedBy: st ? full(st) : 'غير مسجل', bookingSource:cwSrc(c.bookingSource), guestSat:sat, score:sc }); });
  return out;
}
export const cwRoomTower = (c?: any) => String(c.tower || (String(c.room || '').match(/([A-Za-z])\s*$/) || ([] as any[]))[1] || '').toUpperCase();
export const cwRoomFloor = (c?: any) => { const m = String(c.room || '').match(/^(\d+)/); return m && m[1].length >= 3 ? m[1].slice(0, -2) : ''; };
export const cwMoved = (c?: any) => /نُ?قل|تغيير الغرفة|تغير الغرفة|ترقية/.test(c.action || '');
export const cwDay = (s?: any) => new Intl.DateTimeFormat(L, { day:'numeric', month:'long' }).format(parseD(s));
export const cwManualAll = () => ((RAW.settings || ([] as any[])).find((x?: any) => x.id === 'lists') || ({} as any)).cwManual || ({} as any);
export const cwManKey = (pf?: any, hotel?: any) => `${pf}|${hotel || 'all'}`;
export function cwManForm(){
  const w = $('#cw_w').value, hotel = $('#cw_h').value;
  // the hotel's own complaint types (settings), plus any category used in recent complaints
  const cs: any[] = [...new Set([...REQ_TYPES.map((x?: any) => x[0]), ...S.complaints.filter((c?: any) => (c.datetime || '') >= ymd(addDays(G.NOW, -90))).map((c?: any) => c.category).filter(Boolean)])];
  const wk0 = ymd(addDays(parseD(w), -7));
  window.__hqiModal.open('cwMan', { hotelName:hotel ? hName(hotel) : 'كل الفنادق', wk0, cs }); // [react-modal] src/modals/WalkModals.tsx
  const wk = () => { const v = $('#cm_w').value; return v ? ymd(cwSat(parseD(v))) : wk0; };
  const pctPaint = () => { const n = Number($('#cm_n').value), o = Number($('#cm_o').value) || 0; $('#cm_pct').textContent = n > 0 && o <= n ? `${Math.round((n - o) / n * 100)}% · ${n - o} معالَجة` : '—';
    const dd = Number($('#cm_d').value); $('#cm_avg').textContent = n > 0 && dd > 0 ? `${Math.round(n / dd * 10) / 10} بلاغ في اليوم` : '—'; };
  const fill = (m?: any) => { $('#cm_n').value = m.n ?? ''; $('#cm_d').value = m.days ?? (m.n != null ? '' : '7'); $('#cm_o').value = m.n !== '' && m.n != null && m.closed !== '' && m.closed != null ? Math.max(0, Number(m.n) - Number(m.closed)) : ''; $('#cm_s').value = m.score ?? ''; $('#cm_sn').value = m.scN ?? '';
    Object.keys(m.cats || ({} as any)).forEach((k?: any) => { if (![...document.querySelectorAll('[data-cmc]')].some((x?: any) => x.dataset.cmc === k)) addCat(k); });
    document.querySelectorAll('[data-cmc]').forEach((x?: any) => { x.value = (m.cats || ({} as any))[x.dataset.cmc] ?? ''; }); pctPaint(); };
  function addCat(name?: any){ const l = document.createElement('label'); l.className = 'fld';
    l.innerHTML = name ? `${esc(name)}<input type="number" min="0" data-cmc="${esc(name)}">` : `<input class="cm-cn" placeholder="اسم التصنيف" style="margin-bottom:4px"><input type="number" min="0" data-cmc="" placeholder="العدد">`;
    $('#cm_cats').appendChild(l); if (!name){ const nm = l.querySelector('.cm-cn'), nb = l.querySelector('[data-cmc]'); nm.addEventListener('input', () => { nb.dataset.cmc = nm.value.trim(); }); nm.focus(); } }
  const load = () => { const a = wk(), b = ymd(addDays(parseD(a), 6)), m = cwManualAll()[cwManKey(a, hotel)] || ({} as any);
    $('#cm_wl').innerHTML = `<b>${esc(cwDay(a))} – ${esc(cwDay(b))}</b>`;
    const real = S.complaints.filter((c?: any) => { const d = (c.datetime || '').slice(0, 10); return d >= a && d <= b && (!hotel || c.hotel === hotel); }).length;
    $('#cm_real').innerHTML = real ? `<div class="alert warn">${icon('alert')}<div>يوجد ${real} بلاغ مسجل لهذا الأسبوع في المنصة. إذا حفظتِ أرقاماً يدوية، يستخدمها التقرير في المقارنة بدلها.</div></div>` : '';
    $('#cm_del').hidden = m.n == null; fill(m); };
  $('#cm_add').addEventListener('click', () => addCat(''));
  ['#cm_n','#cm_o','#cm_d'].forEach((x?: any) => $(x).addEventListener('input', pctPaint));
  $('#cm_w').addEventListener('change', load); load();
  const back = () => { cwForm(); setTimeout(() => { if ($('#cw_w')){ $('#cw_w').value = w; $('#cw_h').value = hotel; } }, 0); };
  const put = async (key?: any, val?: any) => { const L = (RAW.settings || ([] as any[])).find((x?: any) => x.id === 'lists') || ({} as any), all: Record<string, any> = { ...(L.cwManual || ({} as any)) }; if (val) all[key] = val; else delete all[key];
    await save('settings', 'lists', { ...L, cwManual:all }); };
  $('#cm_back').addEventListener('click', back);
  $('#cm_del').addEventListener('click', async () => { await put(cwManKey(wk(), hotel), null); toast('حُذفت أرقام الأسبوع'); load(); });
  $('#cm_ai').addEventListener('click', async (e?: any) => { const btn = e.currentTarget, files: any[] = [...($('#cm_f').files || ([] as any[]))];
    if (!files.length){ $('#cm_e').innerHTML = '<b class="bad">اختاري صورة أو ملف PDF أولاً</b>'; return; }
    btn.disabled = true; $('#cm_e').textContent = 'جارٍ القراءة… قد يستغرق ذلك حتى 30 ثانية.';
    try { const media = await Promise.all(files.slice(0, 6).map(async (f?: any) => /pdf/i.test(f.type) ? { inlineData:{ mimeType:'application/pdf', data:(await blobB64(f)) } } : { inlineData:{ mimeType:'image/jpeg', data:(await toDataUrl(f, 1800, 0.9)).split(',')[1] } }));
      const prompt = `هذا تقرير أسبوعي لشكاوى نزلاء فندق (صورة أو PDF)، وقد يكون جدول مقارنة فيه عمود لكل أسبوع؛ خذ عمود الأسبوع المكتوب في رأسه (وإن وُجد أكثر من عمود فخذ الأقدم). استخرج أرقام الأسبوع كله فقط (ليس يوماً واحداً).
أمثلة على الصيغ: «27 في 5 أيام» = n 27 و days 5، «89% · 3 مفتوحة» = closed = n − 3، «4.19 على 27 بلاغاً» = score 4.19 و scN 27، والأرقام في صفوف التصنيفات هي عدد البلاغات (مثل «7 كلها في البرج A» = 7):
"n" إجمالي البلاغات، "days" عدد الأيام التي فيها بلاغات مسجلة (حتى 7)، "closed" عدد البلاغات المعالَجة أو المغلقة، "score" متوسط رضا الضيف من 5 إن ظهر، "scN" عدد البلاغات التي لها تقييم رضا إن ظهر،
"weekStart" تاريخ بداية الأسبوع بصيغة YYYY-MM-DD إن ظهر، و"cats" عدد البلاغات لكل تصنيف: استخدم الاسم المطابق في المعنى من هذه القائمة إن وُجد (${cs.join('، ')})، وإلا فاكتب اسم التصنيف كما في التقرير.
إذا كان التقرير مقسماً حسب الفنادق والمطلوب ${hotel ? `فندق «${hName(hotel)}»` : 'كل الفنادق'}، فاحسب الأرقام لذلك فقط. لا تخترع أرقاماً غير موجودة واترك المفقود فارغاً.
أعد JSON فقط: {"weekStart":"","n":0,"days":0,"closed":0,"score":null,"scN":0,"cats":{}}`;
      const raw = await aiGenerate([prompt, ...media]); let j; try { j = JSON.parse(raw); } catch { j = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)); }
      if (/^\d{4}-\d{2}-\d{2}$/.test(j.weekStart || '')){ $('#cm_w').value = ymd(cwSat(parseD(j.weekStart))); load(); }
      fill({ n:j.n ?? '', days:j.days ?? '', closed:j.closed ?? '', score:j.score ?? '', scN:j.scN ?? '', cats:j.cats || ({} as any) });
      $('#cm_e').innerHTML = '<b class="ok-t">تمت القراءة. راجعي الأرقام ثم اضغطي «حفظ».</b>';
    } catch (er){ $('#cm_e').innerHTML = `<b class="bad">${esc(aiErrMsg(er))}</b>`; } finally { btn.disabled = false; } });
  $('#cwmF').addEventListener('submit', async (e?: any) => { e.preventDefault();
    const n = Number($('#cm_n').value), op = $('#cm_o').value === '' ? 0 : Number($('#cm_o').value), cl = n - op;
    if (op > n){ $('#cm_e').innerHTML = '<b class="bad">المفتوحة أكثر من الإجمالي</b>'; return; }
    const cats: Record<string, any> = {}; document.querySelectorAll('[data-cmc]').forEach((i?: any) => { if (Number(i.value) > 0) cats[i.dataset.cmc] = Number(i.value); });
    try { await put(cwManKey(wk(), hotel), { n, days:Number($('#cm_d').value) || 0, closed:cl, score:$('#cm_s').value === '' ? null : Number($('#cm_s').value), scN:Number($('#cm_sn').value) || 0, cats, by:ST.ME.name || '', at:new Date().toISOString() });
      toast(`حُفظت أرقام أسبوع ${cwDay(wk())}`); back(); } catch { $('#cm_e').innerHTML = '<b class="bad">تعذّر الحفظ</b>'; } });
}
export function cwData(from?: any, to?: any, hotel?: any){
  const inR = (c?: any, a?: any, b?: any) => { const d = (c.datetime || '').slice(0, 10); return d >= a && d <= b && (!hotel || c.hotel === hotel); };
  const C = cwNorm(S.complaints.filter((c?: any) => inR(c, from, to)).sort((a?: any, b?: any) => a.datetime.localeCompare(b.datetime)));
  const pf = ymd(addDays(parseD(from), -7)), pt = ymd(addDays(parseD(to), -7)), P = cwNorm(S.complaints.filter((c?: any) => inR(c, pf, pt)));
  const days: any[] = []; for (let d = parseD(from); ymd(d) <= to; d = addDays(d, 1)) days.push(ymd(d));
  // the daily average divides by every day of the period, days without reports included
  const stat = (l?: any, nd?: any) => { const sc = l.map((c?: any) => Number(c.score)).filter((x?: any) => x > 0), closed = l.filter((c?: any) => c.status === 'مغلقة').length;
    return { n:l.length, days:nd, avg: nd ? Math.round(l.length / nd * 10) / 10 : 0, closed, open:l.length - closed, pct: l.length ? Math.round(closed / l.length * 100) : 0,
      score: sc.length ? Math.round(sc.reduce((a?: any, x?: any) => a + x, 0) / sc.length * 100) / 100 : null, scN:sc.length,
      sat:l.filter((c?: any) => c.guestSat === 'راضٍ').length, neu:l.filter((c?: any) => c.guestSat === 'محايد').length, unsat:l.filter((c?: any) => c.guestSat === 'غير راضٍ').length, nos:l.filter((c?: any) => !c.guestSat || c.guestSat === 'غير مسجل').length }; };
  const s = stat(C, days.length); let ps = stat(P, 7);
  (s as any).satPct = cwPct100([s.sat, s.neu, s.unsat, s.nos]);
  const cats = countBy(C, (c?: any) => c.category || 'أخرى'); let pcats = Object.fromEntries(countBy(P, (c?: any) => c.category || 'أخرى'));
  // a week before the platform was used: figures typed in by hand for the comparison
  const man = cwManualAll()[cwManKey(pf, hotel)] || null;
  if (man){ const n = Number(man.n) || 0, dd = Number(man.days) || 0, cl = Math.min(n, Number(man.closed) || 0);
    ps = { n, days:dd, avg: dd ? Math.round(n / dd * 10) / 10 : 0, closed:cl, open:n - cl, pct: n ? Math.round(cl / n * 100) : 0, score: Number(man.score) > 0 ? Number(man.score) : null, scN:Number(man.scN) || 0, sat:0, neu:0, unsat:0, nos:0 };
    // the hand-typed categories are read with the same rules, so «إنترنت» meets «ضعف / انقطاع الإنترنت»
    pcats = {}; Object.entries(man.cats || ({} as any)).forEach(([k, v]: any) => { const sub = cwClassify({ description:k, category:k })[1]; pcats[sub] = (pcats[sub] || 0) + (Number(v) || 0); }); }
  // the previous period is written with both dates (a hand-typed week of 6 days ends on its Friday)
  const ppf = man && Number(man.days) > 0 && Number(man.days) < 7 ? ymd(addDays(parseD(pt), -(Number(man.days) - 1))) : pf;
  const daily = days.map((d?: any) => { const l = C.filter((c?: any) => c.datetime.slice(0, 10) === d); return { d, n:l.length, closed:l.filter((c?: any) => c.status === 'مغلقة').length }; });
  const missing = daily.filter((x?: any) => !x.n).map((x?: any) => x.d);
  // the hour only when it was written (00:00 or empty = not recorded); the shift only from its own column
  const hours = Array.from({ length:24 }, (_?: any, h?: any) => C.filter((c?: any) => c._hour === h).length), noTime = C.filter((c?: any) => c._hour == null).length;
  const shifts = SHIFTS.map((sh?: any) => ({ sh, n:C.filter((c?: any) => c.shift === sh).length, staff:countBy(C.filter((c?: any) => c.shift === sh), (c?: any) => c.receivedBy) })), noShift = C.filter((c?: any) => !SHIFTS.includes(c.shift)).length;
  const missShifts = days.flatMap((d?: any) => SHIFTS.filter((sh?: any) => !C.some((c?: any) => c.datetime.slice(0, 10) === d && c.shift === sh)).map((sh?: any) => ({ d, sh })));
  const topShift = shifts.slice().sort((a?: any, b?: any) => b.n - a.n)[0];
  let peak: Record<string, any> = { n:0, h:0 }; for (let h = 0; h < 24; h++){ const n = hours[h] + hours[(h + 1) % 24]; if (n > peak.n) peak = { n, h }; }
  // open cases, and those handed to the next shift and then closed
  const open = C.filter((c?: any) => c.status !== 'مغلقة' || String(c.handoverTo || '').trim()), openNow = C.filter((c?: any) => c.status !== 'مغلقة');
  const d0p = P.length > 0 || !!man;   // there is a previous week to compare with
  const patterns = cats.slice(0, 5).map(([cat, n]: any) => { const l = C.filter((c?: any) => (c.category || 'أخرى') === cat), rooms: any[] = [...new Set(l.map((c?: any) => c.room).filter(Boolean))];
    const towers = countBy(l, cwRoomTower).filter((x?: any) => x[0]), moved = l.filter(cwMoved).length, op = l.filter((c?: any) => c.status !== 'مغلقة'), pn = pcats[cat] || 0;
    const parts: any[] = [];
    if (towers.length === 1 && towers[0][1] === l.length && l.length > 1) parts.push(`كلها في البرج ${towers[0][0]}`); else if (towers.length > 1) parts.push(towers.map(([t, k]: any) => `${k} في البرج ${t}`).join(' و'));
    const fl = countBy(l.filter((c?: any) => cwRoomTower(c)), (c?: any) => cwRoomTower(c) + '|' + cwRoomFloor(c)).filter((x?: any) => !x[0].endsWith('|') && x[1] >= 3)[0]; if (fl) parts.push(`${fl[1]} منها في الدور ${fl[0].split('|')[1]} بالبرج ${fl[0].split('|')[0]}`);
    if (rooms.length) parts.push(`الغرف: ${rooms.slice(0, 6).join(' و')}${rooms.length > 6 ? ' وغيرها' : ''}`);
    if (moved) parts.push(`${moved} انتهت بنقل النزيل`);
    if (op.length) parts.push(`ما زال مفتوحاً: ${op.map((c?: any) => c.room || '—').join(' و')}`);
    if (pn !== n && (pn || d0p)) parts.push(`${n < pn ? 'انخفضت' : 'زادت'} من ${pn} في الأسبوع السابق`);
    return { cat, n, text:parts.join('، ') }; });
  // repeated rooms: this week together with the earlier weeks (rooms compared with their tower)
  // a repeat = the same problem again in the same room; a different problem in that room is not counted
  const byRoom: Record<string, any> = {}; C.filter((c?: any) => c.room).forEach((c?: any) => { const k = c.room + '||' + rcaProb(c); (byRoom[k] = byRoom[k] || ([] as any[])).push(c); });
  const recent = cwNorm(S.complaints.filter((c?: any) => c.room && (!hotel || c.hotel === hotel) && c.datetime.slice(0, 10) < from && c.datetime.slice(0, 10) >= ymd(addDays(parseD(from), -120))).sort((a?: any, b?: any) => a.datetime.localeCompare(b.datetime)));
  const repeats = Object.entries(byRoom).map(([k, l]: any) => { const [room, prob] = k.split('||'), all: any[] = [...recent.filter((c?: any) => c.room === room && rcaProb(c) === prob), ...l]; return all.length > 1 ? { room, prob, list:all } : null; }).filter(Boolean)
    .sort((a?: any, b?: any) => b.list.length - a.list.length).slice(0, 8);
  const depts = countBy(C, (c?: any) => c._dept), sources = countBy(C, (c?: any) => c.bookingSource), recvDept = countBy(C, (c?: any) => c.recvDept || '').filter((x?: any) => x[0]);
  const recs: any[] = [];
  patterns.filter((p?: any) => p.n >= 3).slice(0, 3).forEach((p?: any) => { const l = C.filter((c?: any) => (c.category || 'أخرى') === p.cat), dept = countBy(l, (c?: any) => c._dept)[0]?.[0] || '';
    // a floor is named only when it repeats 3 times in the same tower; otherwise the tower with most reports
    const towers = countBy(l, cwRoomTower).filter((x?: any) => x[0]), fl = countBy(l.filter((c?: any) => cwRoomTower(c)), (c?: any) => cwRoomTower(c) + '|' + cwRoomFloor(c)).filter((x?: any) => !x[0].endsWith('|') && x[1] >= 3)[0];
    const where = fl ? ` في الدور ${fl[0].split('|')[1]} بالبرج ${fl[0].split('|')[0]}` : towers.length ? ` في البرج ${towers[0][0]}` : '', moved = l.filter(cwMoved).length, rooms: any[] = [...new Set(l.map((c?: any) => c.room).filter(Boolean))];
    recs.push({ t:`فحص شامل لـ«${p.cat}»${where} بدل المعالجة غرفة بغرفة`, dept, why:`${cwCount(p.n)} هذا الأسبوع، نُقل النزيل في ${moved}؛ الغرف: ${rooms.slice(0, 6).join('، ')}` }); });
  repeats.slice(0, 2).forEach((r?: any) => recs.push({ t:`إيقاف تسكين الغرفة ${r.room} مؤقتاً حتى معالجة السبب الجذري`, dept:r.list[r.list.length - 1]._dept || '', why:`تكررت مشكلة «${r.prob}» فيها ${cwTimes(r.list.length)}` }));
  if (openNow.length) recs.push({ t:`إغلاق ${openNow.length} ${openNow.length === 1 ? 'بلاغ مفتوح' : 'بلاغات مفتوحة'} ومتابعة الشفت التالي`, dept:[...new Set(openNow.map((c?: any) => c._dept))].join(' / '), why:`مفتوحة: ${openNow.map((c?: any) => c.room).filter(Boolean).join(' و')}` });
  if (missShifts.length) recs.push({ t:'الالتزام بتسليم سجل البلاغات من كل شفت يومياً', dept:'الاستقبال', why:`لم تصل سجلات: ${cwMissTxt(missShifts)}` });
  return { from, to, hotel, prevManual:!!man, C, P, s, ps, cats, pcats, daily, missing, missShifts, noTime, noShift, hours, shifts, topShift, peak, open, openNow, patterns, repeats, depts, sources, recvDept, recs, days, pf:ppf, pt };
}
// the shifts whose log did not arrive, grouped by shift: «الصباحي كل الأيام، المسائي 9 و12 نوفمبر»
export const cwMissTxt = (ms?: any) => SHIFTS.map((sh?: any) => { const ds = ms.filter((x?: any) => x.sh === sh).map((x?: any) => x.d); return ds.length ? `${sh === 'صباحي' ? 'الصباحي' : sh === 'مسائي' ? 'المسائي' : 'الليلي'} ${ds.length >= 7 ? 'كل الأيام' : ds.map(cwDay).join(' و')}` : ''; }).filter(Boolean).join('، ');
export const cwLabel = (d?: any) => `الفترة من ${cwDay(d.from)} إلى ${cwDay(d.to)} ${parseD(d.to).getFullYear()}`;
export async function cwPptx(d?: any){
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
  const tbl = (s?: any, head?: any, rows?: any, y?: any, colW?: any, opt: any = {}) => s.addTable([head.map((h?: any) => ({ text:h, options:{ bold:true, color:'FFFFFF', fill:{ color:DK }, align:'center' } })), ...rows.map((r?: any, i?: any) => r.map((c?: any) => typeof c === 'object' && c && c.text != null ? { text:c.text, options:{ fill:{ color: i % 2 ? 'F2EDE4' : 'FFFFFF' }, ...c.options } } : { text:String(c ?? ''), options:{ fill:{ color: i % 2 ? 'F2EDE4' : 'FFFFFF' } } }))],
    { x:0.45, y, w:12.43, colW, fontFace:F, fontSize:opt.fs || 11, color:DK, rtlMode:true, align:'right', valign:'middle', border:{ type:'solid', pt:0.5, color:'DDD3C3' }, autoPage:false, rowH:opt.rowH || 0.42 });
  const card = (s?: any, x?: any, y?: any, w?: any, h?: any, big?: any, lbl?: any, sub?: any, color: any = DK, fill: any = LIGHT) => { s.addShape(P.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius:0.08, fill:{ color:fill }, line:{ color:'E6DCCB' } });
    s.addText(String(big), T({ x, y:y + 0.15, w, h:h * 0.45, fontSize:34, bold:true, color, align:'center' })); s.addText(lbl, T({ x:x + 0.1, y:y + h * 0.55, w:w - 0.2, h:0.35, fontSize:12, color:MUT, align:'center' }));
    if (sub) s.addText(sub, T({ x:x + 0.1, y:y + h * 0.55 + 0.35, w:w - 0.2, h:0.5, fontSize:9.5, color:MUT, align:'center', valign:'top' })); };
  const sideCard = (s?: any, x?: any, y?: any, big?: any, txt?: any, color: any = GOLD) => { s.addShape(P.shapes.ROUNDED_RECTANGLE, { x, y, w:3.4, h:1.25, rectRadius:0.08, fill:{ color:LIGHT }, line:{ color:'E6DCCB' } });
    s.addText(String(big), T({ x:x + 2.1, y:y + 0.15, w:1.15, h:0.95, fontSize:28, bold:true, color, align:'center' })); s.addText(txt, T({ x:x + 0.15, y:y + 0.15, w:2.0, h:0.95, fontSize:11, color:MUT })); };
  const chartOpt = (o: any = {}) => ({ chartColors:[GOLD], catAxisLabelFontFace:F, valAxisLabelFontFace:F, catAxisLabelFontSize:11, valAxisHidden:true, valGridLine:{ style:'none' }, showValue:true, dataLabelFontSize:10, dataLabelFontFace:F, ...o });
  const s0 = d.s, p0 = d.ps;
  // 1 cover
  let s = slide(); s.addText(`لوحة متابعة شكاوى النزلاء — ${hn}`, T({ x:1, y:2.9, w:11.3, h:0.9, fontSize:36, bold:true, align:'center' }));
  s.addText(`التقرير الأسبوعي — ${cwLabel(d)}`, T({ x:1, y:3.85, w:11.3, h:0.5, fontSize:18, color:GOLD, align:'center' }));
  // 2 summary
  s = slide('الملخص التنفيذي');
  [[s0.n, 'إجمالي البلاغات', `في ${s0.days} أيام · ${s0.avg} يومياً`], [s0.pct + '%', 'نسبة المعالجة', `${s0.closed} مغلقة من ${s0.n}`], [s0.score ?? '—', 'متوسط رضا الضيف', s0.scN ? `من 5، على ${s0.scN} بلاغاً سُجّلت لها درجة` : ''],
   [s0.n ? s0.satPct[0] + '%' : '—', 'الضيوف الراضون', `${s0.sat} من ${s0.n} بلاغاً`], [s0.open, 'حالات مفتوحة', '']].forEach(([b, l, sub]: any, i?: any) => card(s, 12.88 - (i + 1) * 2.45 + 0.05, 2.0, 2.3, 2.6, b, l, sub, i === 4 && s0.open ? RED : DK, i === 4 && s0.open ? 'FBE9E7' : LIGHT));
  // 3 comparison
  s = slide('مقارنة بالأسبوع السابق');
  const cmpRow = (lbl?: any, a?: any, b?: any) => [{ text:String(b), options:{ align:'center' } }, { text:String(a), options:{ align:'center', bold:true, color:GOLD } }, lbl];
  tbl(s, [`الأسبوع السابق (${cwDay(d.pf)}–${cwDay(d.pt)})${d.prevManual ? ' · يدوي' : ''}`, `هذا الأسبوع (${cwDay(d.from)}–${cwDay(d.to)})`, 'المؤشر'], [
    cmpRow('إجمالي البلاغات', `${s0.n} في ${s0.days} أيام`, `${p0.n} في ${p0.days} أيام`), cmpRow('المتوسط اليومي', s0.avg, p0.avg),
    cmpRow('نسبة المعالجة', `${s0.pct}% · ${s0.open} مفتوحة`, `${p0.pct}% · ${p0.open} مفتوحة`), cmpRow('متوسط رضا الضيف', s0.score == null ? '—' : `${s0.score} على ${s0.scN} بلاغاً`, p0.score == null ? '—' : `${p0.score} على ${p0.scN} بلاغاً`),
    ...d.cats.slice(0, 4).map(([c, n]: any) => { const a = d.pcats[c] || 0; return cmpRow(c, `${n} (${n > a ? 'زادت' : n < a ? 'انخفضت' : 'ثابتة'})`, a); })], 1.3, [3.6, 3.6, 5.23]);
  // 4 open cases
  s = slide(d.open.length && !d.openNow.length ? 'الحالات المفتوحة ومتابعتها — أُغلقت جميعها' : 'الحالات المفتوحة ومتابعتها');
  if (d.open.length) tbl(s, ['الحالة', 'إجراء الشفت التالي', 'الإجراء المتخذ', 'القسم', 'المشكلة', 'الغرفة', 'البلاغ'], d.open.slice(0, 12).map((c?: any) => [c.status === 'مغلقة' ? 'أُغلقت' : 'مفتوحة', c.handoverTo || '', c.action || '', c._dept || '', c.description || '', c.room || '', `${cwDay(c.datetime.slice(0, 10))} ${c.shift ? 'الشفت ' + c.shift : ''}`]), 1.3, [1.2, 1.6, 2.6, 1.5, 2.6, 1.0, 1.93], { fs:10.5 });
  else s.addText('لا توجد حالات مفتوحة هذا الأسبوع ✓', T({ x:1, y:3.2, w:11.3, h:0.6, fontSize:20, color:GREEN, align:'center' }));
  // 5 patterns
  s = slide('أبرز الأنماط المتكررة');
  tbl(s, ['الغرف / الأيام', 'البلاغات', 'النمط'], d.patterns.map((p?: any) => [p.text, { text:String(p.n), options:{ align:'center', bold:true, color:GOLD, fontSize:16 } }, p.cat]), 1.3, [7.4, 1.3, 3.73], { fs:10.5, rowH:0.75 });
  // 6 repeated rooms
  s = slide('غرف تكررت فيها نفس المشكلة');
  if (d.repeats.length) tbl(s, ['آخر بلاغ', 'البلاغ السابق', 'الأيام', 'المشكلة', 'الغرفة'], d.repeats.map((r?: any) => { const a = r.list[r.list.length - 2], b = r.list[r.list.length - 1];
    return [`${b.description || ''}${b.action ? ' — ' + b.action : ''}`, `${a.description || ''}${a.action ? ' — ' + a.action : ''}`, `${r.list.map((x?: any) => cwDay(x.datetime.slice(0, 10))).join(' و')} (${cwTimes(r.list.length)})`, { text:r.prob, options:{ bold:true } }, { text:r.room, options:{ bold:true, color:GOLD, align:'center' } }]; }), 1.3, [3.4, 3.4, 2.4, 1.6, 1.63], { fs:10.5, rowH:0.6 });
  else s.addText('لم تتكرر نفس المشكلة في نفس الغرفة هذا الأسبوع ✓', T({ x:1, y:3.2, w:11.3, h:0.6, fontSize:20, color:GREEN, align:'center' }));
  // 7 top categories
  const top2 = d.cats.slice(0, 2).map((x?: any) => x[0]).join(' و');
  s = slide(d.cats.length ? `${top2} ${d.cats.length > 1 ? 'يتصدّران' : 'يتصدّر'} البلاغات` : 'أكثر البلاغات');
  const cs = d.cats.slice(0, 8).reverse();
  if (cs.length) s.addChart(P.charts.BAR, [{ name:'البلاغات', labels:cs.map((x?: any) => x[0]), values:cs.map((x?: any) => x[1]) }], chartOpt({ x:4.2, y:1.2, w:8.7, h:5.6, barDir:'bar', chartColors:cs.map((x?: any, i?: any) => i >= cs.length - 2 ? GOLD : BEIGE) }));
  if (d.patterns[1]) sideCard(s, 0.45, 1.5, d.patterns[1].n, `بلاغات «${d.patterns[1].cat}». ${d.patterns[1].text.slice(0, 110)}`);
  // 8 daily
  s = slide('البلاغات اليومية وحالة معالجتها');
  s.addChart(P.charts.BAR, [{ name:'تمت المعالجة', labels:d.daily.map((x?: any) => cwDay(x.d)), values:d.daily.map((x?: any) => x.closed) }, { name:'مفتوحة / لم تُحل', labels:d.daily.map((x?: any) => cwDay(x.d)), values:d.daily.map((x?: any) => x.n - x.closed) }],
    chartOpt({ x:4.2, y:1.2, w:8.7, h:5.6, barDir:'col', barGrouping:'stacked', chartColors:[BEIGE, RED], showLegend:true, legendPos:'b', legendFontFace:F, showValue:true }));
  const mx = d.daily.slice().sort((a?: any, b?: any) => b.n - a.n)[0];
  if (mx) sideCard(s, 0.45, 1.5, mx.n, `${d.daily.filter((x?: any) => x.n === mx.n).map((x?: any) => cwDay(x.d)).join(' و')} — الأعلى`);
  sideCard(s, 0.45, 2.95, s0.avg, `المتوسط اليومي لـ ${s0.days} أيام (كل أيام الفترة)`, DK);
  sideCard(s, 0.45, 4.4, d.missShifts.length, d.missShifts.length ? `شفتات لم يصل سجلها: ${cwMissTxt(d.missShifts)}`.slice(0, 120) : 'وصلت سجلات كل الشفتات', d.missShifts.length ? RED : GREEN);
  // 9 satisfaction
  s = slide('رضا الضيوف بعد المعالجة');
  s.addChart(P.charts.DOUGHNUT, [{ name:'الرضا', labels:['راضٍ', 'محايد', 'غير راضٍ', 'غير مسجل'], values:[s0.sat, s0.neu, s0.unsat, s0.nos] }],
    { x:4.5, y:1.2, w:8.2, h:5.6, holeSize:55, chartColors:[GREEN, BEIGE, RED, 'D9D4CB'], showPercent:true, showLegend:true, legendPos:'r', legendFontFace:F, dataLabelFontFace:F, dataLabelColor:'FFFFFF' });
  sideCard(s, 0.45, 1.5, s0.score ?? '—', `متوسط الرضا من 5، على ${s0.scN} بلاغاً`, DK); sideCard(s, 0.45, 2.95, s0.sat, `ضيفاً راضياً من ${s0.n} (${s0.satPct[0]}%)`, GREEN);
  sideCard(s, 0.45, 4.4, s0.unsat + s0.neu, (s0.unsat + s0.neu) ? `غير راضين أو محايدون: ${d.C.filter((c?: any) => ['غير راضٍ', 'محايد'].includes(c.guestSat)).map((c?: any) => c.room).filter(Boolean).slice(0, 5).join(' و')}` : 'لا يوجد غير راضين', RED);
  // 10 departments & booking source
  s = slide('الأقسام المسؤولة ومصادر الحجز');
  const dp = d.depts.slice(0, 7).reverse(), sr = d.sources.slice(0, 7).reverse();
  s.addText('حسب القسم المسؤول عن المعالجة', T({ x:6.8, y:1.15, w:6.1, h:0.4, fontSize:13, bold:true }));
  if (dp.length) s.addChart(P.charts.BAR, [{ name:'القسم', labels:dp.map((x?: any) => x[0]), values:dp.map((x?: any) => x[1]) }], chartOpt({ x:6.8, y:1.6, w:6.1, h:5.2, barDir:'bar' }));
  s.addText(`حسب مصدر الحجز — ${s0.n} بلاغاً`, T({ x:0.45, y:1.15, w:6.1, h:0.4, fontSize:13, bold:true }));
  if (sr.length) s.addChart(P.charts.BAR, [{ name:'المصدر', labels:sr.map((x?: any) => x[0]), values:sr.map((x?: any) => x[1]) }], chartOpt({ x:0.45, y:1.6, w:6.1, h:5.2, barDir:'bar' }));
  // 11 staff
  s = slide('موظفو الاستقبال الأكثر تفاعلاً');
  const staff = countBy(d.C, (c?: any) => c.receivedBy).slice(0, 8).reverse();
  if (staff.length) s.addChart(P.charts.BAR, [{ name:'البلاغات', labels:staff.map((x?: any) => x[0]), values:staff.map((x?: any) => x[1]) }], chartOpt({ x:4.6, y:1.2, w:8.3, h:5.6, barDir:'bar' }));
  s.addShape(P.shapes.ROUNDED_RECTANGLE, { x:0.45, y:1.3, w:3.9, h:5.4, rectRadius:0.08, fill:{ color:LIGHT }, line:{ color:'E6DCCB' } });
  s.addText(d.shifts.map((x?: any) => [{ text:`الشفت ${x.sh}\n`, options:{ bold:true, color:GOLD, fontSize:14 } }, { text:(x.n ? x.staff.map(([n, k]: any) => `${n}: ${k}`).join(' · ') : 'لم تصل سجلاته هذا الأسبوع') + '\n\n', options:{ color:MUT, fontSize:12 } }]).flat(), T({ x:0.65, y:1.5, w:3.5, h:5.0, valign:'top' }));
  // 12 timing
  s = slide('توقيت البلاغات خلال اليوم');
  const hrs = d.hours.map((n?: any, h?: any) => [h, n]).filter((x?: any) => x[1]);
  if (hrs.length) s.addChart(P.charts.BAR, [{ name:'البلاغات', labels:hrs.map((x?: any) => pad(x[0]) + ':00'), values:hrs.map((x?: any) => x[1]) }], chartOpt({ x:4.6, y:1.2, w:8.3, h:5.6, barDir:'col', chartColors:[BEIGE] }));
  const tsP = s0.n && d.topShift ? Math.round(d.topShift.n / s0.n * 100) : 0;
  s.addShape(P.shapes.ROUNDED_RECTANGLE, { x:0.45, y:1.3, w:3.9, h:3.6, rectRadius:0.08, fill:{ color:LIGHT }, line:{ color:'E6DCCB' } });
  s.addText(tsP + '%', T({ x:0.45, y:1.5, w:3.9, h:1.0, fontSize:44, bold:true, color:GOLD, align:'center' }));
  s.addText(`من البلاغات، وهي ${d.topShift?.n || 0} من ${s0.n}، سُجّلت في الشفت ${d.topShift?.sh || ''}${d.peak.n ? `، وذروتها بين ${d.peak.h} و${(d.peak.h + 2) % 24} بـ ${d.peak.n} بلاغاً` : ''}.${d.noTime ? ` ${d.noTime} بلاغاً بدون وقت مسجّل (لا تدخل في رسم التوقيت).` : ''}${d.missShifts.length ? ` لم تصل سجلات: ${cwMissTxt(d.missShifts)}.` : ''}`, T({ x:0.65, y:2.6, w:3.5, h:2.1, fontSize:12, color:MUT, valign:'top' }));
  // daily platform readings for the week
  const pfH = d.hotel ? [d.hotel] : hotels().map((h?: any) => h.id), pfRows = pfH.flatMap((h?: any) => PLATFORMS.map((pf?: any) => { const r = pfPeriod(h, pf, d.from, d.to); return r ? { h, ...r } : null; }).filter(Boolean));
  if (pfRows.length){ s = slide('مؤشرات المنصات خلال الأسبوع');
    const chC = (v?: any) => v == null || v === 0 ? DK : v > 0 ? GREEN : RED;
    tbl(s, ['فئات انخفضت', 'أضعف فئة', 'تقييمات جديدة', 'التغيّر خلال الأسبوع', 'النسبة', 'التقييم الحالي', 'المنصة'], pfRows.slice(0, 10).map((r?: any) => [
      r.down.length ? r.down.map(([c, v, b]: any) => `${c} (${b} ← ${v})`).join('، ') : '—', r.worst ? `${r.worst[0]}: ${r.worst[1]}` : '—', { text:r.newRev == null ? '—' : '+' + r.newRev, options:{ align:'center' } },
      { text:fmtCh(r.ch), options:{ align:'center', bold:true, color:chC(r.ch) } }, { text:r.pct == null ? '—' : r.pct + '%', options:{ align:'center', bold:true, color:GOLD } },
      { text:`${r.cur ?? '—'} من ${r.sc}`, options:{ align:'center' } }, { text:(pfH.length > 1 ? hName(r.h) + ' · ' : '') + r.pf, options:{ bold:true } }]), 1.3, [3.2, 2.0, 1.3, 1.6, 1.0, 1.5, 1.83], { fs:11, rowH:0.55 }); }
  // rating goals (only when goals are set)
  const RG = rgRows(d.hotel);
  if (RG.length){ s = slide('أهداف التقييم على المنصات وكم باقي للوصول');
    tbl(s, ['التقدم', 'المطلوب للوصول', 'الهدف', 'التقييم الحالي', 'المنصة'], RG.slice(0, 10).map((x?: any) => [{ text:x.pct + '%', options:{ align:'center', bold:true, color:x.done ? GREEN : GOLD } },
      { text:x.need + (x.perWeek ? ` (تقريباً ${x.perWeek} أسبوعياً)` : ''), options:x.done ? { color:GREEN, bold:true } : {} },
      { text:String(x.target), options:{ align:'center', bold:true } }, { text:`التقييم ${x.cur} من ${x.S} (${x.n} تقييم)`, options:{ align:'center' } }, { text:(d.hotel ? '' : x.hotel + ' · ') + x.pf, options:{ bold:true } }]), 1.3, [1.2, 6.2, 1.0, 2.2, 1.83], { fs:11, rowH:0.5 }); }
  const IR = impactRows(d.hotel);
  if (IR.length){ s = slide('أثر التقييمات ورصيد النقاط (آخر 30 يوماً)');
    tbl(s, ['الوصول للهدف', 'تعويض تقييم 1', 'رصيد النقاط', 'التقييمات الجديدة', 'الحالي', 'المنصة'], IR.slice(0, 10).map((x?: any) => [x.eta || '—', x.undo1 ? `${x.undo1} تقييم ${x.S}/${x.S}` : '—',
      { text: x.known ? (x.bal30 > 0 ? '+' : '') + x.bal30 : '—', options:{ align:'center', bold:true, color: x.bal30 > 0 ? GREEN : x.bal30 < 0 ? 'C62828' : '333333' } },
      `${x.n} (${x.rate} يومياً)${x.avg != null ? ` · متوسط ${x.avg}` : ''}`, { text:`${x.cur} من ${x.S}`, options:{ align:'center' } }, { text:(d.hotel ? '' : x.hotel + ' · ') + x.pf, options:{ bold:true } }]), 1.3, [4.3, 1.7, 1.3, 2.2, 1.2, 1.73], { fs:10.5, rowH:0.5 }); }
  // 13 recommendations
  s = slide('توصيات للأسبوع القادم');
  tbl(s, ['المبرر من بيانات الأسبوع', 'القسم', 'التوصية'], d.recs.slice(0, 6).map((r?: any) => [r.why, r.dept, { text:r.t, options:{ bold:true } }]), 1.3, [6.0, 2.0, 4.43], { fs:10.5, rowH:0.7 });
  return { name:`لوحة متابعة شكاوى النزلاء ${d.from} - ${d.to}.pptx`, blob:await P.write({ outputType:'blob' }) };
}
// «حصر بلاغات النزلاء حسب القسم» in the reception's own table layout, then one detail table per department
export function cwPapers(d?: any){
  const hn = d.hotel ? hName(d.hotel) : 'كل الفنادق', pages: any[] = [], head = (t?: any) => `<div class="cw-head"><img src="${repLogo()}" alt=""><h2>${esc(t)}</h2></div>`;
  const sh = (l?: any, k?: any) => l.filter((c?: any) => c.shift === k).length, bad = (l?: any) => l.filter((c?: any) => ['غير راضٍ', 'محايد'].includes(c.guestSat)).length, op = (l?: any) => l.filter((c?: any) => c.status !== 'مغلقة').length;
  const depts = d.depts.map((x?: any) => x[0]);
  const cols = '<th>العدد</th><th>الشفت الصباحي</th><th>الشفت المسائي</th><th>الشفت الليلي</th><th>مفتوحة</th><th>غير راضٍ / محايد</th>';
  const row = (lbl?: any, l?: any, cls: any = '') => `<tr class="${cls}"><td class="lbl">${esc(lbl)}</td><td>${l.length}</td><td>${sh(l, 'صباحي')}</td><td>${sh(l, 'مسائي')}</td><td>${sh(l, 'ليلي')}</td><td>${op(l)}</td><td>${bad(l)}</td></tr>`;
  pages.push(`<div class="paper wkl cw">${head(`حصر بلاغات النزلاء حسب القسم — ${hn} — ${cwLabel(d)}`)}
    ${depts.map((dp?: any) => { const l = d.C.filter((c?: any) => c._dept === dp); return `<table class="cw-t"><thead><tr><th class="dh">${esc(dp)}</th>${cols}</tr></thead><tbody>${countBy(l, (c?: any) => c.category || 'أخرى').map(([cat]: any) => row(cat, l.filter((c?: any) => (c.category || 'أخرى') === cat))).join('')}${row('الإجمالي', l, 'tot')}</tbody></table>`; }).join('')}
    <table class="cw-t"><tbody>${row('إجمالي البلاغات', d.C, 'grand')}</tbody></table></div>`);
  depts.forEach((dp?: any) => { const l = d.C.filter((c?: any) => c._dept === dp);
    for (let i = 0; i < l.length; i += 16) pages.push(`<div class="paper wkl cw">${head(`طلبات ${dp}${l.length > 16 ? ` (${i + 1}–${Math.min(i + 16, l.length)})` : ''}`)}<table class="cw-t cw-d"><thead><tr><th>م</th><th>التاريخ</th><th>الشفت</th><th>رقم البلاغ</th><th>الغرفة</th><th>نوع الطلب</th><th>وصف المشكلة</th><th>الإجراء المتخذ</th><th>الحالة</th><th>رضا الضيف</th><th>الدرجة (1-5)</th><th>الموظف المستلم</th></tr></thead><tbody>
      ${l.slice(i, i + 16).map((c?: any, k?: any) => `<tr><td>${i + k + 1}</td><td>${esc(cwDay(c.datetime.slice(0, 10)))}</td><td>${esc(c.shift || '')}</td><td>${esc(c.ticketNo || '')}</td><td>${esc(c.room || '')}</td><td>${esc(c.category || '')}</td><td class="tx">${esc(c.description || '')}</td><td class="tx">${esc(c.action || '')}</td><td>${c.status === 'مغلقة' ? 'مغلق' : 'مفتوح'}</td><td>${esc(c.guestSat && c.guestSat !== 'غير مسجل' ? c.guestSat : '')}</td><td>${c.score || ''}</td><td>${esc(c.receivedBy || c.enteredByName || '')}</td></tr>`).join('')}</tbody></table></div>`); });
  return pages.join('');
}
export async function cwPdf(d?: any, asBlob?: any){
  const host = document.createElement('div'); host.className = 'export-host'; host.innerHTML = cwPapers(d); document.body.appendChild(host);
  try { await Promise.all([...host.querySelectorAll('img')].map((im?: any) => im.complete ? 0 : new Promise((r?: any) => { im.onload = im.onerror = r; })));
    const name = `حصر بلاغات النزلاء ${d.from} - ${d.to}`;
    return asBlob ? { name:name + '.pdf', blob:await nodesToPdf([...host.querySelectorAll('.paper')], '', true, true) } : await nodesToPdf([...host.querySelectorAll('.paper')], name, true);
  } finally { host.remove(); }
}
// «خطة العمل التصحيحية لبلاغات النزلاء»: one sheet per department, prefilled with the week's issues
export async function cwPlanXlsx(d?: any){
  await loadLib(LIBS.xlsx); const X = window.XLSX, wb = X.utils.book_new(); wb.Workbook = { Views:[{ RTL:true }] };
  const td = today(), plus = (n?: any) => ymd(addDays(parseD(td), n));
  d.depts.forEach(([dp]: any) => { const l = d.C.filter((c?: any) => c._dept === dp);
    const rows = countBy(l, (c?: any) => c.category || 'أخرى').map(([cat, n]: any, i?: any) => { const ll = l.filter((c?: any) => (c.category || 'أخرى') === cat), open = ll.some((c?: any) => c.status !== 'مغلقة'), kind = open ? 'فوري' : n >= 3 ? 'عاجل' : 'تصحيحي';
      return [i + 1, `${cat}: ${n} ${n === 1 ? 'بلاغ' : 'بلاغات'} (الغرف: ${[...new Set(ll.map((c?: any) => c.room).filter(Boolean))].join('، ')})`, '', '', '', kind, kind === 'فوري' ? plus(1) : kind === 'عاجل' ? plus(3) : plus(7), '']; });
    const aoa: any[] = [['', '', 'خطة العمل التصحيحية لبلاغات النزلاء'], ['القسم', '', dp, '', '', 'فوري — خلال 24 ساعة', plus(1)], ['اسم مدير القسم', '', '', '', '', 'عاجل — خلال 72 ساعة', plus(3)], ['تاريخ إيميل', '', td, '', '', 'تصحيحي — خلال 7 أيام', plus(7)], [],
      ['م', 'المشكلة (من جدول الحصر)', 'السبب الجذري', 'الإجراء التصحيحي', 'المسؤول عن التنفيذ', 'نوع الإجراء', 'الموعد المستهدف', 'قطع الغيار المطلوبة (إن وجدت)'], ...rows];
    const ws = X.utils.aoa_to_sheet(aoa); ws['!cols'] = [{ wch:5 }, { wch:46 }, { wch:30 }, { wch:34 }, { wch:20 }, { wch:12 }, { wch:14 }, { wch:26 }]; ws['!views'] = [{ RTL:true }];
    X.utils.book_append_sheet(wb, ws, dp.replace(/[\\/?*[\]:]/g, ' ').slice(0, 30)); });
  if (!wb.SheetNames.length) X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([['لا توجد بلاغات في هذه الفترة']]), 'خطة العمل');
  X.writeFile(wb, `خطة العمل التصحيحية ${d.from} - ${d.to}.xlsx`);
}
export function cwForm(){
  const sat = cwSat(G.NOW), last = addDays(sat, -7), weeks = Array.from({ length:12 }, (_?: any, i?: any) => addDays(sat, -7 * i)), b = bossCfg(), hs = hotels();
  window.__hqiModal.open('cw'); // [react-modal] src/modals/WalkModals.tsx
}
export function cwRange(){ const f = $('#cw_w').value, t = ymd(addDays(parseD(f), 6)); return cwData(f, t > today() ? today() : t, $('#cw_h').value); }
export async function cwSend(btn?: any){
  const to = $('#cw_be').value.trim().toLowerCase(), st = $('#cw_s');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)){ st.innerHTML = '<b class="bad">اكتب إيميل الرئيس بشكل صحيح</b>'; return; }
  if (!G.OTPCFG.mail){ st.innerHTML = '<b class="bad">فعّل الإرسال بالإيميل أولاً من «الحساب ← الدخول والرسائل»</b>'; return; }
  const d = cwRange(), old = btn.innerHTML; btn.disabled = true; btn.textContent = 'جارٍ التجهيز والإرسال…';
  try { const f = await cwPptx(d), s0 = d.s, boss = bossCfg();
    try { await ST.DB.collection('settings').doc('lists').set({ boss:{ ...boss, email:to } }, ({ mergeFields:['boss'] } as any)); } catch {}
    await worker('/mail/send', { to:[to], subject:`التقرير الأسبوعي لشكاوى النزلاء – ${cwLabel(d)}`.slice(0, 200),
      text:`${boss.name ? 'سعادة ' + boss.name + ' المحترم،' : 'السلام عليكم،'}\n\nمرفق لوحة متابعة شكاوى النزلاء للأسبوع (${cwLabel(d)}).\n\n• إجمالي البلاغات: ${s0.n} في ${s0.days} أيام\n• نسبة المعالجة: ${s0.pct}% (${s0.open} مفتوحة)\n• متوسط رضا الضيف: ${s0.score ?? '—'} من 5\n• أكثر البلاغات: ${d.cats.slice(0, 3).map(([c, n]: any) => `${c} (${n})`).join('، ')}\n\nأبرز التوصيات:\n${d.recs.slice(0, 3).map((r?: any) => '• ' + r.t).join('\n')}\n\nمع التحية،\n${ST.ME.name || ''}${signTitle() ? '\n' + signTitle() : ''}`,
      attachment:{ name:f.name, b64:await blobB64(f.blob), type:'application/vnd.openxmlformats-officedocument.presentationml.presentation' } }, await ST.AUTH.currentUser.getIdToken());
    closeModal(); toast('أُرسل التقرير الأسبوعي إلى ' + to); }
  catch (e){ st.innerHTML = `<b class="bad">${esc(e?.message && /[؀-ۿ]/.test(e.message) ? e.message : 'تعذّر الإرسال' + (e?.code ? ' (' + e.code + ')' : ''))}</b>`; }
  finally { btn.disabled = false; btn.innerHTML = old; }
}

/* ---------- approved reports: the quality manager approves a report and it is published, as it stands, to the hotel managers,
   the operations manager and the rooms division manager (collection pubreports: { kind, title, period, hotel, html, audience[], approvedBy, approvedByName, approvedAt }) ---------- */
export const PUB_AUD: any[] = [['manager', 'مدير الفندق'], ['opsmgr', 'مدير التشغيل'], ['roomsmgr', 'مدير قطاع الغرف']];
export const PUB_ROLES: any[] = ['admin', 'quality', 'manager', 'opsmgr', 'roomsmgr'];
export const canPub = () => ST.ROLE === 'quality' || ST.ROLE === 'admin';
export const seesPub = () => PUB_ROLES.includes(ST.ROLE) || !!roleDefs()[ST.ROLE]?.custom && canSee('reports');
// the logo and photos are kept out of the stored copy (a document holds 1 MB at most) and put back when it is shown
export const pubPack = (html?: any) => { let h = String(html).split(repLogo()).join('{{LOGO}}').split(brandLogo()).join('{{LOGO}}'); if (h.length > 850000) h = h.replace(/src="data:image\/[^"]{2000,}"/g, 'src="" data-cut="1"'); return h; };
export const pubUnpack = (h?: any) => String(h || '').split('{{LOGO}}').join(repLogo());
// the inspected platform rooms (read-only) for guest relations and the front office: last 30 days, newest first, with the inspection report
export function pfList(){ window.__hqiModal.open('pfList'); } // [react-modal] src/modals/ReviewModals.tsx
// one inspection report in a window (no rounds page needed), with a PDF download
export async function pfOpen(id?: any){
  const a = S.audits.find((x?: any) => x.id === id); if (!a) return;
  window.__hqiModal.open('pfOpen', { room:a.room || '', pfRoom:a.pfRoom || '' }); // [react-modal] src/modals/ReviewModals.tsx
  attachAudit(id); for (let i = 0; i < 40 && !G.RUN.loaded; i++) await new Promise((r?: any) => setTimeout(r, 200));
  if (!$('#pfo_b')) return;
  try { $('#pfo_b').innerHTML = await auditPapers(a); $('#pfo_s').textContent = `${hName(a.hotel)} · ${fDateY(a.date)}${a.bookingNo ? ' · حجز ' + a.bookingNo : ''}${a.byName ? ' · ' + a.byName : ''}`;
    const b = $('#pfo_pdf'); b.disabled = false; b.addEventListener('click', () => withBusy(b, 'جارٍ التجهيز…', async () => { const f = await auditPdfBlob(a); await saveFile(f.name, f.blob); }));
  } catch { $('#pfo_s').textContent = 'تعذّر تجهيز التقرير'; }
}
export async function pfXlsx(){
  await loadLib(LIBS.xlsx); const X = window.XLSX, wb = X.utils.book_new(); wb.Workbook = { Views:[{ RTL:true }] };
  const L = S.audits.filter((a?: any) => a.pfRoom && a.status === 'مكتملة' && (!MINE() || a.by === ST.ME.id)).sort((a?: any, b?: any) => (b.finishedAt || b.date || '').localeCompare(a.finishedAt || a.date || ''));
  const aoa: any[] = [['مجلد فحص غرف المنصات'], [], ['التاريخ', 'الفندق', 'الغرفة', 'المنصة', 'رقم الحجز', 'النموذج', 'النتيجة', 'بند حرج', 'الملاحظات', 'المفتش'],
    ...L.map((a?: any) => [a.date || '', hName(a.hotel), a.room || '', a.pfRoom || '', a.bookingNo || '', a.title || '', a.pct != null ? fPct(a.pct) : '', a.critFail ? 'راسبة' : '', a.fail || 0, a.byName || ''])];
  const ws = X.utils.aoa_to_sheet(aoa); ws['!cols'] = [12, 16, 8, 12, 16, 26, 9, 9, 9, 18].map((wch?: any) => ({ wch })); ws['!views'] = [{ RTL:true }];
  X.utils.book_append_sheet(wb, ws, 'غرف المنصات'); X.writeFile(wb, `مجلد فحص غرف المنصات ${today()}.xlsx`);
}

/* ---------- the 12 smart reports: numbers built here from the records for the chosen period and hotel (with their source and period
   printed on the report), an optional executive summary from the AI, then PDF / Excel / Word / approve & publish ---------- */
export const AIR: Record<string, any> = { k:'monthly', from:'', to:'', hotel:'', ai:true, model:null };
export const AI_REPORTS: any[] = [['daily', 'التقرير اليومي للجودة', 1], ['weekly', 'التقرير الأسبوعي للفنادق', 7], ['monthly', 'التقرير الشهري للإدارة العليا', 30], ['rank', 'تقرير ترتيب الفنادق', 30],
  ['findings', 'تقرير المخالفات والملاحظات', 30], ['complaints', 'تقرير الشكاوى', 30], ['capa', 'تقرير الإجراءات التصحيحية', 30], ['depts', 'تقرير أداء الإدارات', 30],
  ['guest', 'تقرير رضا النزلاء', 30], ['risk', 'تقرير المخاطر والامتثال', 30], ['kpi', 'تقرير مؤشرات الأداء KPI', 180], ['ci', 'تقرير التحسين المستمر', 30], ['rankkpi', 'ترتيب الفنادق ومؤشرات الأداء KPI', 30]];
// one place for every report: the detailed ones (PowerPoint / PDF) and the analytical ones built from the records with an AI summary.
// The analytical versions of the detailed reports (weekly, complaints, guest satisfaction, monthly) open from their windows, so nothing is lost.
export const REP_HUB: any[] = [
  ['تقارير النزلاء', 'complaints', [['cw-open', 'report', 'التقرير الأسبوعي للشكاوى', 'لوحة PowerPoint وحصر PDF وخطة عمل', 'أسبوعي', ['weekly', 'complaints']], ['gw-open', 'reviews', 'التقييمات ومكالمات المجاملة', 'لكل فندق مع المقارنة بالفترة السابقة', 'أسبوعي / فترة', ['guest']],
    ['rd-open', 'today', 'التقرير اليومي للتقييمات', 'PowerPoint و PDF لكل فندق', 'يومي']]],
  ['الجودة والتشغيل', 'rounds', [['findings', 'flag', 'تقرير المخالفات والملاحظات', 'حسب الفندق والإدارة مع سجل الملاحظات', 'فترة'], ['capa', 'capa', 'تقرير الإجراءات التصحيحية', 'المفتوح والمتأخر والفعالية بعد 30 يوماً', 'فترة'],
    ['risk', 'alert', 'تقرير المخاطر والامتثال', 'التراخيص والمخاطر والصيانة والموردون والجهات', 'فترة']]],
  ['الإدارة', 'chart', [['daily', 'today', 'التقرير اليومي للجودة', 'الفنادق اليوم والمتأخر من الشكاوى والإجراءات', 'يومي'],
    ['ci', 'repeat', 'تقرير التحسين المستمر', 'المقارنة بالسابق وخطط التحسين وأثر التدريب', 'فترة']]]];
export function airModel(k?: any, f?: any, t?: any, hid?: any){
  const title = AI_REPORTS.find((r?: any) => r[0] === k)[1], len = dayDiff(t, f) + 1, pt = ymd(addDays(parseD(f), -1)), pf = ymd(addDays(parseD(pt), -len + 1));
  const inH = (x?: any) => !hid || x.hotel === hid, hs = hid ? hotels().filter((h?: any) => h.id === hid) : hotels(), pc = (v?: any) => v == null ? '—' : v + '%', sec: any[] = [], kpis: any[] = [];
  const H = hs.map((h?: any) => ({ h, m:aicHotel(h.id, f, t), p:aicHotel(h.id, pf, pt) })).sort((a?: any, b?: any) => (b.m.score ?? -1) - (a.m.score ?? -1)), g = aicHotel(hid, f, t), gp = aicHotel(hid, pf, pt);
  const chg = (a?: any, b?: any) => a == null || b == null ? '—' : a === b ? '=' : (a > b ? '▲' : '▼') + Math.abs(a - b);
  const C = S.complaints.filter((c?: any) => inH(c) && aicIn(aicDay(c), f, t)), A = S.capa.filter((a?: any) => inH(a) && aicIn(aicDay(a), f, t)), openA = S.capa.filter((a?: any) => inH(a) && a.status !== 'مغلقة');
  const hotelTbl = (h2: any = 'مقارنة الفنادق') => sec.push({ h:h2, head:['#', 'الفندق', 'درجة الجودة', 'التغيّر', 'الجولات', 'الشكاوى ضمن SLA', 'الإجراءات في موعدها', 'رضا النزلاء', 'الشكاوى', 'الملاحظات', 'متأخر', 'حرجة'],
    rows:H.map((x?: any, i?: any) => [i + 1, x.h.name, x.m.score ?? '—', chg(x.m.score, x.p.score), pc(x.m.parts.audits), pc(x.m.parts.sla), pc(x.m.parts.capa), pc(x.m.parts.guest), x.m.complaints, x.m.findings, x.m.overdueCapa, x.m.critical]) });
  const kp = () => kpis.push([g.score ?? '—', 'درجة الجودة'], [g.complaints, 'الشكاوى'], [g.findings, 'الملاحظات'], [pc(aicPct(g.findingsClosed, g.findings)), 'نسبة الإغلاق'], [g.overdueCapa, 'إجراءات متأخرة'], [pc(g.guestIdx), 'رضا النزلاء']);
  const lateList = () => { const L = openA.filter((a?: any) => aState(a).k === 'overdue').sort((a?: any, b?: any) => (a.due || '').localeCompare(b.due || '')); if (L.length) sec.push({ h:`الإجراءات التصحيحية المتأخرة (${L.length})`, head:['الرقم', 'الفندق', 'القسم', 'الملاحظة', 'الموعد', 'التأخير'], rows:L.slice(0, 40).map((a?: any) => [a.no, hName(a.hotel), a.dept || '', String(a.observation || '').slice(0, 120), a.due || '', aState(a).label]) }); };
  const cats = () => sec.push({ h:'الشكاوى حسب النوع', head:['النوع', 'العدد', 'النسبة'], rows:countBy(C, (c?: any) => c.category || 'أخرى').slice(0, 12).map(([k2, n]: any) => [k2, n, pc(aicPct(n, C.length))]) });
  const depts = () => { const D: any[] = [...new Set([...C.map((c?: any) => c.dept), ...A.map((a?: any) => a.dept)].filter(Boolean))];
    sec.push({ h:'أداء الإدارات', head:['الإدارة', 'الشكاوى', 'الملاحظات', 'مغلقة', 'مفتوحة الآن', 'متأخرة الآن', 'متوسط أيام الإغلاق'], rows:D.map((d?: any) => { const a = A.filter((x?: any) => x.dept === d), cl = a.filter((x?: any) => x.status === 'مغلقة' && x.closedAt), days = cl.map((x?: any) => (Date.parse(x.closedAt) - Date.parse(x.createdAt || x.closedAt)) / 864e5).filter((x?: any) => x >= 0);
      return [d, C.filter((c?: any) => c.dept === d).length, a.length, cl.length, openA.filter((x?: any) => x.dept === d).length, openA.filter((x?: any) => x.dept === d && aState(x).k === 'overdue').length, days.length ? Math.round(days.reduce((s2?: any, x?: any) => s2 + x, 0) / days.length * 10) / 10 : '—']; }).sort((a?: any, b?: any) => b[2] - a[2]) }); };
  const reps = () => { const R = rcaRepeats(Math.max(30, len)).filter(inH); if (R.length) sec.push({ h:'نفس المشكلة تكررت في نفس الغرفة', head:['الفندق', 'الغرفة', 'المشكلة', 'المرات', 'تحليل السبب الجذري'], rows:R.slice(0, 20).map((x?: any) => [hName(x.hotel), x.room, x.prob, x.list.length, x.rca ? (x.rca.status === 'مغلق' ? 'مغلق' : 'مفتوح') : 'لم يُفتح']) }); };
  const months = () => { const M = Array.from({ length:6 }, (_?: any, i?: any) => { const d = new Date(parseD(t).getFullYear(), parseD(t).getMonth() - 5 + i, 1), m0 = ymd(d), m1 = ymd(new Date(d.getFullYear(), d.getMonth() + 1, 0)), x = aicHotel(hid, m0, m1 > t ? t : m1); return [monthName(m0.slice(0, 7)), x.score ?? '—', x.complaints, x.findings, pc(aicPct(x.findingsClosed, x.findings)), pc(x.parts.audits), pc(x.parts.sla), pc(x.guestIdx)]; });
    sec.push({ h:'المؤشرات الشهرية', rows0:0, head:['الشهر', 'درجة الجودة', 'الشكاوى', 'الملاحظات', 'نسبة الإغلاق', 'نتائج الجولات', 'ضمن SLA', 'رضا النزلاء'], rows:M.filter((r?: any) => r[2] || r[3] || r[1] !== '—') }); };
  const cmp = () => { const F = cmpFacts(hid); sec.push({ h:'الامتثال: منتهٍ أو قريب من الموعد', head:['البند', 'الحالة'], rows:[...F.expired.map((x?: any) => [x, 'منتهٍ / متأخر']), ...F.expiring30.map((x?: any) => [x.split(' — ')[0], x.split(' — ')[1] || 'خلال 30 يوماً'])] });
    sec.push({ h:'سجل المخاطر المفتوحة', head:['الخطر', 'الفندق', 'الدرجة', 'إجراء التخفيف'], rows:F.risks.map((r?: any) => [r.t, r.hotel, r.score, r.mitigation]) }); };
  if (k === 'daily'){ kp(); hotelTbl('الفنادق اليوم'); const lc = S.complaints.filter((c?: any) => inH(c) && cState(c).k === 'overdue'); if (lc.length) sec.push({ h:`شكاوى متأخرة عن وقت الحل (${lc.length})`, head:['الفندق', 'الغرفة', 'النوع', 'القسم', 'الوقت'], rows:lc.slice(0, 30).map((c?: any) => [hName(c.hotel), c.room || '', c.category || '', c.dept || '', String(c.datetime || '').replace('T', ' ')]) }); lateList(); }
  if (k === 'weekly'){ kp(); hotelTbl(); cats(); reps(); lateList(); }
  if (k === 'monthly'){ kp(); hotelTbl(); months(); cats(); depts(); reps(); cmp(); lateList(); }
  if (k === 'rank'){ hotelTbl('ترتيب الفنادق حسب درجة الجودة'); sec.push({ h:'مكوّنات الدرجة', head:['المكوّن', 'طريقة الحساب'], rows:[['الجولات', 'متوسط نتائج الجولات المكتملة'], ['الشكاوى ضمن SLA', 'نسبة الشكاوى المغلقة قبل انتهاء وقت الحل'], ['الإجراءات في موعدها', 'نسبة الإجراءات المغلقة في موعدها أو غير المتأخرة'], ['رضا النزلاء', 'متوسط المتاح من: التقييمات 4★ فأكثر، والراضين في مكالمات المجاملة، والراضين في استبيانات صوت النزيل']] }); }
  if (k === 'findings'){ kpis.push([A.length, 'ملاحظات الفترة'], [A.filter((a?: any) => a.status === 'مغلقة').length, 'مغلقة'], [openA.length, 'مفتوحة الآن'], [openA.filter((a?: any) => /حرجة|عالية/.test(a.severity || '') || a.critical).length, 'حرجة مفتوحة']);
    sec.push({ h:'الملاحظات حسب الفندق والإدارة', head:['الفندق', 'الإدارة', 'العدد'], rows:countBy(A, (a?: any) => `${hName(a.hotel)}|${a.dept || 'غير محدد'}`).map(([k2, n]: any) => [...k2.split('|'), n]) });
    sec.push({ h:'سجل الملاحظات', head:['الرقم', 'التاريخ', 'الفندق', 'الإدارة', 'الملاحظة', 'المصدر', 'الحالة'], rows:A.slice().sort((a?: any, b?: any) => aicDay(b).localeCompare(aicDay(a))).slice(0, 80).map((a?: any) => [a.no, aicDay(a), hName(a.hotel), a.dept || '', String(a.observation || '').slice(0, 120), a.source || '', aState(a).label]) }); reps(); }
  if (k === 'complaints'){ kpis.push([C.length, 'الشكاوى'], [C.filter((c?: any) => c.status === 'مغلقة').length, 'مغلقة'], [pc(g.parts.sla), 'ضمن SLA'], [C.filter((c?: any) => cState(c).k === 'overdue').length, 'متأخرة']); cats();
    sec.push({ h:'الشكاوى حسب الإدارة', head:['الإدارة', 'العدد'], rows:countBy(C, (c?: any) => c.dept || 'غير محدد') }); sec.push({ h:'الشكاوى حسب الفندق', head:['الفندق', 'العدد', 'ضمن SLA'], rows:H.map((x?: any) => [x.h.name, x.m.complaints, pc(x.m.parts.sla)]) }); reps(); }
  if (k === 'capa'){ kpis.push([A.length, 'فُتحت في الفترة'], [A.filter((a?: any) => a.status === 'مغلقة').length, 'أُغلقت'], [openA.length, 'مفتوحة الآن'], [openA.filter((a?: any) => aState(a).k === 'overdue').length, 'متأخرة']);
    sec.push({ h:'الإجراءات حسب الفندق', head:['الفندق', 'مفتوحة', 'متأخرة', 'في موعدها', 'تحقق الفعالية بعد 30 يوماً'], rows:H.map((x?: any) => { const v = S.capa.filter((a?: any) => a.hotel === x.h.id && a.verifiedAt && aicIn(String(a.verifiedAt).slice(0, 10), f, t)); return [x.h.name, x.m.openFindings, x.m.overdueCapa, pc(x.m.parts.capa), v.length ? `${v.filter((a?: any) => a.effective).length} فعّال من ${v.length}` : '—']; }) }); lateList(); }
  if (k === 'depts'){ depts(); }
  if (k === 'guest'){ kpis.push([pc(g.guestIdx), 'مؤشر رضا النزلاء'], [g.reviews, 'التقييمات'], [pc(g.posPct), 'إيجابية'], [g.negReviews, 'سلبية'], [g.calls, 'مكالمات المجاملة'], [pc(g.satPct), 'الراضون']);
    sec.push({ h:'رضا النزلاء حسب الفندق', head:['الفندق', 'المؤشر', 'التقييمات', ...PLATFORMS.map((p?: any) => `${p} (من ${defScale(p)})`), 'إيجابية', 'سلبية', 'بلا تواصل', 'المكالمات', 'الراضون'], rows:H.map((x?: any) => [x.h.name, pc(x.m.guestIdx), x.m.reviews, ...pfEach(S.reviews.filter((r?: any) => r.hotel === x.h.id && aicIn(r.date, f, t))).map((y?: any) => y.avg ?? '—'), pc(x.m.posPct), x.m.negReviews, x.m.negNoContact, x.m.calls, pc(x.m.satPct)]) });
    sec.push({ h:'استبيانات صوت النزيل', head:['الفندق', 'الاستبيانات', 'NPS', 'الراضون (4–5)', 'أضعف جانب'], rows:H.filter((x?: any) => x.m.surveys).map((x?: any) => [x.h.name, x.m.surveys, x.m.nps ?? '—', pc(x.m.surveyPct), x.m.surveyLow.map(([k2, n]: any) => `${k2} (${n})`).join('، ') || '—']) });
    sec.push({ h:'شكاوى الجهات الرسمية', head:['الفندق', 'العدد', 'متأخرة', 'الرد في المهلة', 'الجهات'], rows:H.filter((x?: any) => x.m.authority.count || x.m.authority.late).map((x?: any) => [x.h.name, x.m.authority.count, x.m.authority.late, pc(x.m.authority.onTime), x.m.authority.by.map(([k2, n]: any) => `${k2} (${n})`).join('، ')]) });
    sec.push({ h:'أكثر أسباب التقييمات السلبية', head:['السبب', 'العدد'], rows:countBy(S.reviews.filter((r?: any) => inH(r) && aicIn(r.date, f, t) && isNeg(r)), (r?: any) => r.item || 'غير محدد').slice(0, 10) }); }
  if (k === 'risk'){ const inc = (S.incidents || ([] as any[])).filter((x?: any) => inH(x) && aicIn(aicDay(x), f, t)); kpis.push([cmpFacts(hid).expired.length, 'منتهٍ'], [cmpFacts(hid).expiring30.length, 'خلال 30 يوماً'], [cmpFacts(hid).risks.filter((r?: any) => r.score >= 15).length, 'مخاطر عالية'], [inc.length, 'الحوادث']); cmp();
    sec.push({ h:'أوامر الصيانة', head:['الفندق', 'الأوامر', 'المنجزة', 'في موعدها', 'متوسط الإنجاز (ساعة)', 'متأخرة الآن'], rows:H.map((x?: any) => [x.h.name, x.m.wo.count, x.m.wo.done, pc(x.m.wo.onTime), x.m.wo.avgHours ?? '—', x.m.wo.lateOpen]) });
    sec.push({ h:'تقييم الموردين', head:['المورد', 'الفئة', 'آخر تقييم (من 5)', 'السابق', 'منذ (يوم)'], rows:supFacts().map((x?: any) => [x.name, x.category, x.last ?? '—', x.prev ?? '—', x.days ?? '—']) });
    sec.push({ h:'شكاوى الجهات الرسمية', head:['الفندق', 'العدد', 'متأخرة', 'الرد في المهلة'], rows:H.filter((x?: any) => x.m.authority.count || x.m.authority.late).map((x?: any) => [x.h.name, x.m.authority.count, x.m.authority.late, pc(x.m.authority.onTime)]) });
    sec.push({ h:'الحوادث', head:['النوع', 'العدد', 'عالية أو حرجة'], rows:countBy(inc, (x?: any) => x.type || 'أخرى').map(([k2, n]: any) => [k2, n, inc.filter((x?: any) => (x.type || 'أخرى') === k2 && /عالية|حرجة/.test(x.severity || '')).length]) }); }
  if (k === 'kpi'){ kp(); months(); hotelTbl('مؤشرات الفنادق'); }
  if (k === 'rankkpi'){ kp(); hotelTbl('ترتيب الفنادق حسب درجة الجودة'); months(); sec.push({ h:'مكوّنات الدرجة', head:['المكوّن', 'طريقة الحساب'], rows:[['الجولات', 'متوسط نتائج الجولات المكتملة'], ['الشكاوى ضمن SLA', 'نسبة الشكاوى المغلقة قبل انتهاء وقت الحل'], ['الإجراءات في موعدها', 'نسبة الإجراءات المغلقة في موعدها أو غير المتأخرة'], ['رضا النزلاء', 'متوسط المتاح من: التقييمات 4★ فأكثر، والراضين في مكالمات المجاملة، والراضين في استبيانات صوت النزيل']] }); }
  if (k === 'ci'){ kpis.push([g.score ?? '—', 'درجة الجودة الآن'], [gp.score ?? '—', 'الفترة السابقة'], [chg(g.score, gp.score), 'التغيّر']);
    sec.push({ h:'مقارنة بالفترة السابقة', head:['الفندق', 'الدرجة الآن', 'السابقة', 'التغيّر', 'الشكاوى الآن', 'السابقة', 'الملاحظات الآن', 'السابقة'], rows:H.map((x?: any) => [x.h.name, x.m.score ?? '—', x.p.score ?? '—', chg(x.m.score, x.p.score), x.m.complaints, x.p.complaints, x.m.findings, x.p.findings]) });
    const rca = (S.rca || ([] as any[])).filter((r?: any) => inH(r) && aicIn(String(r.createdAt || '').slice(0, 10), f, t)); sec.push({ h:'تحليل السبب الجذري', head:['التحليلات', 'المغلقة', 'المفتوحة'], rows:[[rca.length, rca.filter((r?: any) => r.status === 'مغلق').length, rca.filter((r?: any) => r.status !== 'مغلق').length]] });
    const ap = aicLog().flatMap((r?: any) => (r.recommendations || ([] as any[])).filter((x?: any) => x.st === 'ok').map((x?: any) => ({ r, x }))).filter((o?: any) => aicIn(String(o.x.decidedAt || o.r.at).slice(0, 10), f, t)), linked = (id?: any) => S.capa.filter((a?: any) => a.aiRef === id);
    sec.push({ h:'خطط التحسين المعتمدة من توصيات الذكاء الاصطناعي', head:['التوصية', 'الفندق', 'القسم', 'الإجراء التصحيحي', 'الحالة'], rows:ap.slice(0, 30).map(({ r, x }: any) => { const l = linked(r.id); return [x.title, x.hotel, x.dept, l.map((a?: any) => a.no).join('، ') || 'لم يُحفظ', l.length ? (l.every((a?: any) => a.status === 'مغلقة') ? 'مُنفّذ' : 'قيد التنفيذ') : '—']; }) });
    const tr = trnFacts(f, t).impact.filter((x?: any) => x.points != null); if (tr.length) sec.push({ h:'أثر التدريب', head:['الإجراء', 'الإدارة', 'التاريخ', 'الحضور', 'التحسن (نقطة)'], rows:tr.map((x?: any) => [x.sop, x.dept, x.date, x.attendees, x.points]) }); }
  return { k, title, from:f, to:t, hotel:hid, scope:hid ? hName(hid) : 'كل الفنادق', kpis, sec:sec.filter((s2?: any) => s2.rows.length), at:new Date().toISOString(), src:'سجلات المنصة: الشكاوى، الإجراءات التصحيحية، الجولات، التقييمات، مكالمات المجاملة، الحوادث، سجل الامتثال، التدريب' };
}
export async function airAI(M?: any){
  const j = ST.DEMO ? demoAI(aicFacts(), M.title) : aiJson(await aiGenerate([`أنت مدير التقارير التنفيذية لمجموعة فنادق. اكتب ملخصاً تنفيذياً لـ«${M.title}» (${M.scope}، ${M.from} إلى ${M.to}) من الأرقام المرفقة فقط، بالعربية، بلا أسماء أشخاص، واذكر الرقم مع كل نقطة.
أعد JSON فقط: {"summary":"فقرتان","findings":["أهم 5 نقاط"],"recommendations":[{"title":"","hotel":"","dept":"","why":"","priority":"عاجل|مهم|متابعة","days":7}]}
البيانات: ${JSON.stringify({ kpis:M.kpis, sections:M.sec.map((s?: any) => ({ h:s.h, head:s.head, rows:s.rows.slice(0, 25) })) }).slice(0, 60000)}`]));
  const out: Record<string, any> = { summary:String(j.summary || ''), findings:(j.findings || ([] as any[])).map(String).slice(0, 8), recommendations:(j.recommendations || ([] as any[])).slice(0, 8).map((r?: any) => ({ title:String(r.title || ''), hotel:String(r.hotel || ''), dept:String(r.dept || ''), why:String(r.why || ''), priority:String(r.priority || ''), days:Number(r.days) || 7, st:'pending' })) };
  const id = newId('ai'); try { await save('ailog', id, { agent:'exec', agentName:'مدير التقارير التنفيذية الذكي', question:M.title, scope:M.scope, from:M.from, to:M.to, ...out, at:new Date().toISOString(), by:ST.ME.id || '', byName:ST.ME.name || '' }); } catch {}
  return { id, ...out };
}
export function airPaper(M?: any){ return window.__hqiDocs.airPaper(M); } // [react-docs] src/reports/
export async function airXlsx(M?: any){
  await loadLib(LIBS.xlsx); const X = window.XLSX, wb = X.utils.book_new(); wb.Workbook = { Views:[{ RTL:true }] };
  const add = (aoa?: any, name?: any) => { const ws = X.utils.aoa_to_sheet(aoa); ws['!views'] = [{ RTL:true }]; ws['!cols'] = (aoa[2] || aoa[0] || ([] as any[])).map(() => ({ wch:18 })); X.utils.book_append_sheet(wb, ws, name.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31)); };
  add([[M.title], [`${M.scope} · ${M.from} → ${M.to}`], ['المؤشر', 'القيمة'], ...M.kpis.map(([v, l]: any) => [l, v]), [], ...(M.ai ? [['الملخص التنفيذي'], [M.ai.summary], ...M.ai.findings.map((x?: any) => [x])] : []), [], [`المصدر: ${M.src}`]], 'الملخص');
  M.sec.forEach((s?: any, i?: any) => add([[s.h], [], s.head, ...s.rows], `${i + 1} ${s.h}`));
  X.writeFile(wb, `${M.title} - ${M.scope} ${M.from} - ${M.to}.xlsx`);
}
export function airTab(){
  if (!AIR.to){ AIR.to = today(); AIR.from = ymd(addDays(G.NOW, -29)); }
  const M = AIR.model;
  return `<section class="card air-card" id="airCard"><h2>${icon('focus')}${esc(AI_REPORTS.find((r?: any) => r[0] === AIR.k)?.[1] || 'تقرير')}<span class="meta">تحليلي · من سجلات المنصة</span><button class="btn sm ghost" data-act="air-close" style="margin-inline-start:auto">${icon('x')}إغلاق</button></h2>
    <div class="fgrid"><label class="fld">من<input type="date" id="ar_f" value="${AIR.from}" max="${today()}"></label><label class="fld">إلى<input type="date" id="ar_t" value="${AIR.to}" max="${today()}"></label><label class="fld">الفندق<select id="ar_h"><option value="">كل الفنادق</option>${hOpts(AIR.hotel)}</select></label>
      <label class="pchk" style="align-self:end"><input type="checkbox" id="ar_ai" ${AIR.ai && aiOn() ? 'checked' : ''} ${aiOn() ? '' : 'disabled'}><span>إضافة ملخص تنفيذي وتوصيات من الذكاء الاصطناعي</span></label></div>
    <div class="mfoot" style="justify-content:flex-start"><button class="btn pri" data-act="air-build">${icon('report')}إعداد التقرير</button>${M ? `<button class="btn" data-act="air-pdf">${icon('download')}PDF</button><button class="btn" data-act="air-xlsx">${icon('download')}Excel</button><button class="btn" data-act="air-doc">${icon('download')}Word</button>${canPub() ? `<button class="btn gold" data-act="air-pub">${icon('check')}اعتماد ونشر للمدراء</button>` : ''}` : ''}</div><p class="note" id="ar_s"></p></section>
    ${M ? `<div class="air-prev">${airPaper(M)}</div>` : '<p class="note">اختاري التقرير والفترة ثم «إعداد التقرير». كل الأرقام من سجلات المنصة مباشرة، مع ذكر الفترة ومصدر البيانات في التقرير.</p>'}`;
}
export async function airBuild(b?: any){
  const k = AIR.k, f = $('#ar_f').value, t = $('#ar_t').value; AIR.hotel = $('#ar_h').value; AIR.ai = $('#ar_ai').checked; AIR.from = f; AIR.to = t;
  if (!f || !t || f > t){ $('#ar_s').innerHTML = '<b class="bad">اختاري فترة صحيحة</b>'; return; }
  const M = airModel(k, f, t, AIR.hotel); AIR.model = M;
  if (AIR.ai && aiOn()){ b.disabled = true; $('#ar_s').textContent = 'جارٍ كتابة الملخص التنفيذي…'; try { (M as any).ai = await airAI(M); } catch (e){ toast('تعذّر الملخص بالذكاء الاصطناعي، أُعدّ التقرير بالأرقام فقط'); } finally { b.disabled = false; } }
  updateView();
}
