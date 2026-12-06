/* eslint-disable @typescript-eslint/no-explicit-any */
/*
 * KPIs and «تحسين العمليات» (operations research on the site's own records).
 *
 * Moved from the legacy app.legacy.js (tools/carve.cjs) and still loosely typed (tsconfig.core.json): parameters
 * are `any`, and `as any` marks the places that need a real type.
 */

import { LIBS, loadLib } from './reports';
import { woState } from './operations';
import { addDays } from './tasks';
import { xcOnTime, xcState } from './complaints';
import { canDelC, hOpts, opt } from './messaging';
import { defScale } from './guests';
import { RAW, S } from '../data/collections';
import { dayDiff, fDate, fDateY, fTime } from './base';
import { PLATFORMS, aState, cState, hName, hotels, isNeg } from './domain';
import { $, esc, icon, pad, parseD, today, ymd } from './format';
import { countBy, pctS, ratingGoals, rgCalc, snapsOf } from './reviews';
import { G } from './state';
import { signed } from './training';

/* ---------- KPIs ---------- */
export const shiftMonth = (m?: any, k?: any) => { const [y, mo] = m.split('-').map(Number); const d = new Date(y, mo - 1 + k, 1); return `${d.getFullYear()}-${pad(d.getMonth()+1)}`; };
export const r1 = (x?: any) => Math.round(x*10)/10;
export const MONTHLY_REPEAT = Math.round((1 - Math.pow(0.8, 1/12))*10000)/100;   // ≈1.84% monthly = 20% yearly
export const MONTHLY_RATING = Math.round((Math.pow(1.05, 1/12) - 1)*10000)/100; // ≈0.41% monthly = 5% yearly
export const inM = (s?: any, m?: any) => (s||'').slice(0,7) === m;
export const byH = (x?: any, h?: any) => !h || x.hotel === h;
// a closing time that is not the real one: set by an import (the sheet has no closing time)
export const cCloseEst = (c?: any) => !!c.closedEst || (c.source === 'import' && (!c.closedAt || /T12:00:00\.000Z$/.test(c.closedAt) || (c.createdAt && Math.abs((new Date(c.closedAt) as any) - (new Date(c.createdAt) as any)) < 6e4)));
export function kSlaRows(h?: any, m?: any){
  return S.complaints.filter((c?: any) => byH(c, h) && inM(c.datetime, m)).map((c?: any) => {
    const sla = Number(c.sla) || 0;
    if (c.status === 'مغلقة'){
      // imported from the daily sheet: it says the problem was solved but has no closing time; solved the same day = within SLA, a later closing date = outside
      if (!c.closedAt || cCloseEst(c)){ const cd = /T12:00:00\.000Z$/.test(c.closedAt || '') ? c.closedAt.slice(0, 10) : '', d0 = c.datetime.slice(0, 10);
        return cd && cd > d0 ? { c, k:'late', mins:null, sla, why:'مستوردة: أُغلقت بعد يوم الشكوى' } : { c, k:'ok', mins:null, sla, why:'مستوردة: حُلّت في نفس اليوم حسب الملف' }; }
      const mins = Math.round(((new Date(c.closedAt) as any) - (parseD(c.datetime) as any)) / 6e4);
      return { c, k: mins <= sla ? 'ok' : 'late', mins, sla };
    }
    return cState(c).k === 'overdue' ? { c, k:'late', mins:null, sla, open:true } : { c, k:'skip', why:'مفتوحة ولم يحن موعدها' };
  });
}
export function kSla(h?: any, m?: any){
  const r = kSlaRows(h, m), met = r.filter((x?: any) => x.k === 'ok').length, den = r.filter((x?: any) => x.k !== 'skip').length;
  return den ? { v: met/den*100, txt:`${met} من ${den} شكوى ضمن SLA` } : null;
}
// platform KPI: each hotel's last reading of the month per platform (or that none was entered)
export function pfBreakHtml(m?: any){
  const hs = hotels(); if (!hs.some((h?: any) => snapsOf(h.id).some((x?: any) => inM(x.date, m)))) return '';
  const rows = hs.map((h?: any) => { const sn = snapsOf(h.id).filter((x?: any) => inM(x.date, m));
    return `<tr><td><b>${esc(h.name)}</b></td>${PLATFORMS.map((p?: any) => { const last = sn.filter((x?: any) => x.pf[p] && Number(x.pf[p].score) > 0).slice(-1)[0];
      if (!last) return '<td class="note">لا قراءة</td>'; const sc = Number(last.pf[p].score), pc = pctS(sc, defScale(p));
      return `<td><b class="num ${pc >= (KPIS.find((k?: any) => k.id === 'pf')?.target || 85) ? 'ok-t' : 'bad-t'}">${pc}%</b><small class="note num" style="display:block">${sc} من ${defScale(p)} · ${esc(fDate(last.date))}</small></td>`; }).join('')}</tr>`; }).join('');
  return `<details class="sla-det" open><summary>${icon('list')}قراءة كل منصة (آخر قراءة في الشهر)</summary><div class="tbl-wrap"><table class="sla-t"><thead><tr><th>الفندق</th>${PLATFORMS.map((p?: any) => `<th>${p}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>
    <p class="note" style="margin:6px 0 0">النسبة = متوسط المنصات التي لها قراءة فقط. المنصة المكتوب عندها «لا قراءة» لا تدخل في الحساب؛ أدخلي قراءتها من «التقييمات ← المؤشرات اليومية للمنصات ← إدخال اليوم».</p></details>`;
}
export function slaListHtml(m?: any){
  const r = kSlaRows(null, m); if (!r.length) return '';
  const durT = (x?: any) => x == null ? '—' : x < 60 ? `${x} د` : x < 1440 ? `${Math.floor(x / 60)} س ${x % 60 ? (x % 60) + ' د' : ''}` : `${Math.round(x / 144) / 10} يوم`;
  const grp: any[] = [['late', 'خارج SLA', 'bad'], ['ok', 'ضمن SLA', 'ok'], ['skip', 'غير محسوبة', 'neu']];
  return `<details class="sla-det" ${G.SLA_OPEN ? 'open' : ''}><summary>${icon('list')}الشكاوى المحسوبة: ${grp.map(([k, t, cl]: any) => `<span class="pill ${cl}"><span class="num">${r.filter((x?: any) => x.k === k).length}</span> ${t}</span>`).join(' ')}</summary>
    <div class="tbl-wrap"><table class="sla-t"><thead><tr><th>النتيجة</th><th>التاريخ</th><th>الفندق</th><th>الغرفة</th><th>النوع</th><th>مدة الإغلاق</th><th>SLA</th><th>المصدر</th><th></th></tr></thead><tbody>
    ${grp.flatMap(([k, t, cl]: any) => r.filter((x?: any) => x.k === k).map((x?: any) => `<tr><td><span class="pill ${cl}">${k === 'skip' ? esc(x.why) : x.open ? 'مفتوحة ومتأخرة' : t}</span>${k !== 'skip' && x.why ? `<small class="note" style="display:block">${esc(x.why)}</small>` : ''}</td><td class="num">${esc(fDate(x.c.datetime.slice(0, 10)))} ${esc(fTime(x.c.datetime))}</td><td>${esc(hName(x.c.hotel))}</td><td class="num">${esc(x.c.room || '')}</td><td>${esc(x.c.category || '')}</td><td class="num">${durT(x.mins)}</td><td class="num">${x.sla != null ? x.sla + ' د' : '—'}</td><td>${x.c.source === 'import' ? 'مستوردة' : x.c.source === 'qr' ? 'QR' : 'مُدخلة'}</td><td><div class="row-acts"><button class="btn sm" data-act="edit-c" data-id="${x.c.id}" title="فتح الشكوى" aria-label="فتح الشكوى">${icon('edit')}</button>${canDelC() ? `<button class="btn sm danger" data-act="sla-del" data-id="${x.c.id}" title="حذف الشكوى" aria-label="حذف الشكوى">${icon('trash')}</button>` : ''}</div></td></tr>`)).join('')}</tbody></table></div></details>`;
}
// the closing day in local time (a full timestamp is stored in UTC, which can fall on the day before in Saudi time)
export const capaCloseDay = (a?: any) => { const v = a?.closedAt || ''; if (!v) return ''; if (v.includes('T')){ const d = new Date(v); return isNaN((d as any)) ? v.slice(0, 10) : ymd(d); } return v.slice(0, 10); };
export function kCapa(h?: any, m?: any){
  let met = 0, den = 0;
  S.capa.filter((a?: any) => byH(a,h) && inM(a.due, m)).forEach((a?: any) => {
    if (a.status === 'مغلقة'){ den++; if (a.dueAt && a.closedAt && a.closedAt.includes('T') ? new Date(a.closedAt) <= new Date(a.dueAt) : capaCloseDay(a) <= a.due) met++; }
    else if (a.dueAt ? new Date(a.dueAt) < G.NOW : a.due < today()) den++;
  });
  return den ? { v: met/den*100, txt:`${met} من ${den} إجراء أُغلق في موعده` } : null;
}
export function kAudit(h?: any, m?: any, sop?: any){
  let p = 0, f = 0, n = 0;
  S.audits.filter((a?: any) => a.status === 'مكتملة' && byH(a,h) && inM(a.date, m) && ((a.kind === 'sop') === sop)).forEach((a?: any) => { p += a.pass||0; f += a.fail||0; n++; });
  return (p+f) ? { v: p/(p+f)*100, txt:`${p} مطابق من ${p+f} بنداً في ${n} ${sop ? 'تدقيق' : 'جولة'}` } : null;
}
export function kRepeat(h?: any, m?: any){
  const list = S.complaints.filter((c?: any) => byH(c,h) && inM(c.datetime, m));
  if (!list.length && !S.complaints.some((c?: any) => inM(c.datetime, m))) return null;
  const g: Record<string, any> = {}; list.forEach((c?: any) => { const k = c.hotel + '|' + c.category; g[k] = (g[k]||0) + 1; });
  const n = Object.values(g).filter((x?: any) => x >= 2).reduce((s?: any,x?: any) => s + x, 0);
  const cats = Object.entries(g).filter(([,x]: any) => x >= 2).map(([k,x]: any) => `${k.split('|')[1]} ×${x}`);
  return { v:n, txt: n ? `${n} شكوى متكررة: ${h ? cats.join('، ') : cats.length + ' تصنيف'}` : 'لا توجد شكاوى متكررة' };
}
// platform scores from the daily readings: the last reading of the month for each platform, as % of its scale, averaged
export function kPf(h?: any, m?: any){
  const one = (hid?: any) => { const sn = snapsOf(hid).filter((x?: any) => inM(x.date, m)); if (!sn.length) return null; const v: any[] = [], parts: any[] = [];
    PLATFORMS.forEach((p?: any) => { const last = sn.filter((x?: any) => x.pf[p] && Number(x.pf[p].score) > 0).slice(-1)[0]; if (last){ const sc = Number(last.pf[p].score), pc = pctS(sc, defScale(p)); v.push(pc); parts.push(`${p} ${sc} من ${defScale(p)} = ${pc}%`); } });
    return v.length ? { v:v.reduce((a?: any, x?: any) => a + x, 0) / v.length, n:v.length, parts } : null; };
  if (h){ const r = one(h); return r ? { v:r.v, txt:`متوسط آخر قراءة: ${r.parts.join('، ')}` } : null; }
  const rs = hotels().map((x?: any) => one(x.id)).filter(Boolean); return rs.length ? { v:rs.reduce((a?: any, x?: any) => a + x.v, 0) / rs.length, txt:`متوسط ${rs.length} ${rs.length === 1 ? 'فندق' : 'فنادق'}` } : null;
}
// guest surveys: satisfied = overall 4–5 stars (or, without stars, a recommendation score of 7 or more)
export function kGuest(h?: any, m?: any){
  const l = (S.surveys || ([] as any[])).filter((x?: any) => byH(x, h) && inM(x.at, m)); if (!l.length) return null;
  const ok = l.filter((x?: any) => Number(x.overall) > 0 ? Number(x.overall) >= 4 : Number(x.nps) >= 7).length;
  return { v:ok / l.length * 100, txt:`${ok} راضٍ من ${l.length} استبيان` };
}
// courtesy calls: answered calls where the guest was not unhappy (not «غير راضٍ», score not below 4, comment not «سيئ»)
export function kCalls(h?: any, m?: any){
  const l = (S.courtesy || ([] as any[])).filter((x?: any) => byH(x, h) && inM(x.date, m) && !x.noAnswer); if (!l.length) return null;
  const ok = l.filter((x?: any) => x.sat !== 'غير راضٍ' && !(Number(x.score) > 0 && Number(x.score) < 4) && x.online !== 'سيئ').length;
  return { v:ok / l.length * 100, txt:`${ok} راضٍ من ${l.length} مكالمة تم الرد فيها` };
}
// external complaints (authorities): replied within the deadline ÷ (replied + still open past the deadline)
export function kExt(h?: any, m?: any){
  let met = 0, den = 0;
  (S.extcomplaints || ([] as any[])).filter((x?: any) => byH(x, h) && inM(x.recvDate, m)).forEach((x?: any) => { const s = xcState(x);
    if (x.replyAt){ den++; if (xcOnTime(x) !== false) met++; } else if (s.k === 'late') den++; });
  return den ? { v:met / den * 100, txt:`${met} من ${den} شكوى رُدّ عليها في المهلة` } : null;
}
export function kRating(h?: any, m?: any){
  const l = S.reviews.filter((r?: any) => byH(r,h) && inM(r.date, m));
  return l.length ? { v: l.reduce((s?: any,r?: any) => s + Number(r.stars), 0)/l.length, txt:`${l.length} تقييم` } : null;
}
export const KPIS: any[] = [
  { id:'sla', title:'حل الشكاوى ضمن SLA', kind:'rate', target:90, tgtTxt:'90% فأعلى', fn:kSla, def:'الشكاوى المغلقة خلال مدة SLA ÷ (الشكاوى المغلقة + المفتوحة المتأخرة) في الشهر. الشكاوى المفتوحة التي لم يحن موعدها لا تُحسب بعد. الشكاوى المستوردة من ملف «متابعة مشاكل النزلاء» ليس فيها وقت إغلاق، فالمغلقة منها في نفس اليوم تُحسب ضمن SLA، والمغلقة في يوم لاحق خارجها.' },
  { id:'capa', title:'إغلاق الإجراءات التصحيحية', kind:'rate', target:90, tgtTxt:'90% فأعلى', fn:kCapa, def:'الإجراءات التي أُغلقت في موعدها أو قبله ÷ الإجراءات المستحقة في الشهر. الإجراء المفتوح يُحسب متأخراً بعد مرور موعده فقط.' },
  { id:'audit', title:'الامتثال في التدقيق', kind:'rate', target:90, tgtTxt:'90% فأعلى', fn:(h?: any,m?: any) => kAudit(h,m,false), def:'البنود المطابقة ÷ (المطابقة + غير المطابقة) في الجولات المكتملة خلال الشهر، دون تدقيقات SOP.' },
  { id:'sop', title:'الالتزام بإجراءات التشغيل (SOP)‏', kind:'rate', target:95, tgtTxt:'95% فأعلى', fn:(h?: any,m?: any) => kAudit(h,m,true), def:'البنود المطابقة ÷ (المطابقة + غير المطابقة) في تدقيقات الإجراءات التشغيلية المكتملة خلال الشهر.' },
  { id:'ext', title:'الرد على الشكاوى الخارجية في المهلة', kind:'rate', target:95, tgtTxt:'95% فأعلى', fn:kExt, def:'الشكاوى الواردة من الجهات الرسمية التي رُدّ عليها خلال المهلة ÷ (المردود عليها + المفتوحة التي تجاوزت المهلة)، حسب تاريخ الاستلام.' },
  { id:'guest', title:'رضا النزلاء في الاستبيانات', kind:'rate', target:85, tgtTxt:'85% فأعلى', fn:kGuest, def:'استبيانات «صوت النزيل» التي قيّم فيها النزيل رضاه العام 4 أو 5 نجوم (أو أعطى 7 فأكثر في التوصية إن لم يقيّم بالنجوم) ÷ كل الاستبيانات في الشهر.' },
  { id:'calls', title:'رضا النزلاء في مكالمات المجاملة', kind:'rate', target:90, tgtTxt:'90% فأعلى', fn:kCalls, def:'مكالمات المجاملة التي رد فيها النزيل ولم يكن غير راضٍ (ليس «غير راضٍ»، ودرجته ليست أقل من 4، وتعليقه ليس «سيئ») ÷ المكالمات التي تم الرد فيها خلال الشهر.' },
  { id:'pf', title:'تقييم المنصات (القراءات اليومية)', kind:'rate', target:85, tgtTxt:'85% فأعلى', fn:kPf, def:'آخر قراءة في الشهر لكل منصة (Booking وGoogle وAgoda وغيرها) من «المؤشرات اليومية»، محوّلة إلى نسبة من مقياس المنصة، ثم متوسطها. مثال: 8.5 من 10 في Booking = 85%.' },
  { id:'repeat', title:'انخفاض الشكاوى المتكررة', kind:'change', dir:-1, annual:20, monthly:MONTHLY_REPEAT, tgtTxt:'−20% سنوياً', fn:kRepeat, fmt:(v?: any) => String(v), unit:'شكوى',
    def:`الشكوى متكررة إذا تكرر تصنيفها في الفندق نفسه مرتين أو أكثر في الشهر. الهدف السنوي 20% يعادل انخفاضاً شهرياً بنسبة ${MONTHLY_REPEAT}% على الأقل مقارنة بالشهر السابق، وعند توفر بيانات الشهر نفسه من العام الماضي تُستخدم المقارنة السنوية.` },
  { id:'rating', title:'متوسط التقييمات على المنصات', kind:'change', dir:1, annual:5, monthly:MONTHLY_RATING, tgtTxt:'+5% سنوياً', fn:kRating, fmt:(v?: any) => v.toFixed(2), unit:'من 5', axisMax:5,
    def:`متوسط النجوم في Google وBooking وAgoda وTripadvisor. الهدف السنوي 5% يعادل تحسناً شهرياً بنسبة ${MONTHLY_RATING}% على الأقل مقارنة بالشهر السابق، وعند توفر بيانات الشهر نفسه من العام الماضي تُستخدم المقارنة السنوية.` }
];
// the first month the KPIs count from (earlier months were trial data): settings/lists.kpiStart, «القوائم والأهداف»
export const kpiStart = () => { const v = ((RAW.settings || ([] as any[])).find((x?: any) => x.id === 'lists') || ({} as any)).kpiStart; return v === undefined ? '2026-11' : (v || ''); };
export const kpiOn = (m?: any) => !kpiStart() || m >= kpiStart();
export function evalKpi(k?: any, h?: any, m?: any){
  const cur = kpiOn(m) ? k.fn(h, m) : null, prev = kpiOn(shiftMonth(m, -1)) ? k.fn(h, shiftMonth(m, -1)) : null;
  if (k.kind === 'rate'){
    const st = !cur ? 'neu' : cur.v >= k.target ? 'ok' : 'bad';
    return { cur, prev, st, delta: cur && prev ? r1(cur.v - prev.v) : null };
  }
  const ly = kpiOn(shiftMonth(m, -12)) ? k.fn(h, shiftMonth(m, -12)) : null;
  const base = ly && ly.v > 0 ? ly : prev, yearly = base === ly;
  let chg = null, st = 'neu';
  if (cur && base){
    if (base.v > 0){ chg = r1((cur.v - base.v)/base.v*100); }
    const need = yearly ? k.annual : k.monthly;
    if (k.dir < 0) st = base.v === 0 ? (cur.v === 0 ? 'ok' : 'bad') : (chg <= -need ? 'ok' : 'bad');
    else st = chg != null && chg >= need ? 'ok' : 'bad';
  }
  return { cur, prev, base, yearly, chg, st };
}
export const fmtV = (k?: any, x?: any) => x == null ? '—' : k.kind === 'rate' ? r1(x.v) + '%' : k.fmt(x.v);
export function deltaTxt(k?: any, e?: any){
  if (k.kind === 'rate') return e.delta == null ? 'لا مقارنة' : `${e.delta > 0 ? '▲' : e.delta < 0 ? '▼' : '='} ${signed(e.delta)} نقطة`;
  if (!e.base) return 'لا مقارنة';
  if (e.chg == null) return e.base.v === 0 ? 'السابق 0' : 'لا مقارنة';
  return `${e.chg > 0 ? '▲' : e.chg < 0 ? '▼' : '='} ${signed(e.chg)}% ${e.yearly ? 'سنوياً' : 'عن الشهر السابق'}`;
}
export function kpiMonths(){
  const set = new Set([today().slice(0,7)]);
  S.complaints.forEach((c?: any) => set.add(c.datetime.slice(0,7))); S.reviews.forEach((r?: any) => set.add(r.date.slice(0,7)));
  S.audits.forEach((a?: any) => set.add(a.date.slice(0,7))); S.capa.forEach((a?: any) => a.due && a.due <= today() && set.add(a.due.slice(0,7)));
  (S.surveys || ([] as any[])).forEach((x?: any) => set.add((x.at || '').slice(0,7))); (S.courtesy || ([] as any[])).forEach((x?: any) => set.add((x.date || '').slice(0,7))); (S.extcomplaints || ([] as any[])).forEach((x?: any) => set.add((x.recvDate || '').slice(0,7))); snapsOf().forEach((x?: any) => set.add(x.date.slice(0,7)));
  return [...set].filter((m?: any) => m && kpiOn(m)).sort().reverse();
}

export const optSave = () => { try { localStorage.setItem('hqi_opt', JSON.stringify(G.OPT)); } catch {} };
export const optFrom = () => ymd(addDays(parseD(today()), -G.OPT.days + 1));
export const optHs = () => hotels().filter((h?: any) => !G.OPT.hotel || h.id === G.OPT.hotel);
export const optRoomOf = (s?: any) => { const m = String(s || '').match(/\d{2,5}/); return m ? m[0] : ''; };
export function optData(){
  const f = optFrom(), t = today(), f30 = ymd(addDays(parseD(t), -29)), hs = optHs(), hid = new Set(hs.map((h?: any) => h.id));
  const C = S.complaints.filter((c?: any) => hid.has(c.hotel) && String(c.datetime || '').slice(0, 10) >= f);
  // 2) inspection plan: rooms by risk
  const R: Record<string, any> = {}, key = (h?: any, r?: any) => h + '|' + r, add = (h?: any, r?: any, pts?: any, why?: any) => { if (!r) return; const k = key(h, r); (R[k] = R[k] || { h, r, score:0, why:[] }); R[k].score += pts; if (why) R[k].why.push(why); };
  const C30 = S.complaints.filter((c?: any) => hid.has(c.hotel) && String(c.datetime || '').slice(0, 10) >= (f < f30 ? f : f30) && String(c.room || '').trim());
  Object.values(C30.reduce((a?: any, c?: any) => { const k = key(c.hotel, String(c.room).trim()); (a[k] = a[k] || ([] as any[])).push(c); return a; }, {})).forEach((L?: any) => { const c0 = L[0], r = String(c0.room).trim();
    add(c0.hotel, r, L.length, `${L.length} شكوى`);
    countBy(L, (c?: any) => c.category || 'أخرى').filter(([, n]: any) => n >= 2).forEach(([cat, n]: any) => add(c0.hotel, r, 3 * (n - 1), `تكرار «${cat}» ${n} مرات`));
    const op = L.filter((c?: any) => c.status !== 'مغلقة').length; if (op) add(c0.hotel, r, 2, `${op} شكوى مفتوحة`); });
  (S.workorders || ([] as any[])).filter((w?: any) => hid.has(w.hotel) && w.status !== 'مكتمل').forEach((w?: any) => { const r = optRoomOf(w.location); if (r) add(w.hotel, r, 2, 'أمر صيانة مفتوح'); });
  const lastAud = (h?: any, r?: any) => S.audits.filter((a?: any) => a.kind === 'room' && a.hotel === h && String(a.room || '').trim() === r).sort((a?: any, b?: any) => String(b.date || b.startedAt || '').localeCompare(String(a.date || a.startedAt || '')))[0];
  Object.values(R).forEach((x?: any) => { const a = lastAud(x.h, x.r), d = a ? String(a.date || a.startedAt || '').slice(0, 10) : '';
    x.aud = a ? { d, pct:Number(a.pct) } : null;
    if (!a) { x.score += 2; x.why.push('لم تُفحص'); }
    else { if (Number(a.pct) >= 0 && Number(a.pct) < 85){ x.score += 3; x.why.push(`آخر فحص ${a.pct}%`); } if (d && dayDiff(t, d) > 30){ x.score += 1; x.why.push(`آخر فحص قبل ${dayDiff(t, d)} يوماً`); } } });
  const cap = Math.max(0, Math.round(G.OPT.aud * G.OPT.per * 5)), rooms = Object.values(R).sort((a?: any, b?: any) => b.score - a.score || a.r.localeCompare(b.r));
  // 3) work priority
  const inH = (h?: any, r?: any) => !!r && (S.inhouse || ([] as any[])).some((x?: any) => x.hotel === h && String(x.room || '').trim() === r && (x.ad || '') <= t && (x.dd || '9999') >= t);
  const rep = (h?: any, r?: any) => !!r && C30.filter((c?: any) => c.hotel === h && String(c.room).trim() === r).length >= 2;
  const items: any[] = [];
  (S.workorders || ([] as any[])).filter((w?: any) => hid.has(w.hotel) && w.status !== 'مكتمل').forEach((w?: any) => { const st = woState(w), r = optRoomOf(w.location), why: any[] = [];
    let sc = (({ 'عاجل':5, 'عالي':3, 'عادي':1 } as any))[w.priority] || 1; why.push(`أولوية ${w.priority || 'عادي'}`);
    if (st.k === 'late'){ const d = Math.floor(-st.rem / 864e5); sc += 3 + Math.min(5, d); why.push('متأخر'); }
    if (inH(w.hotel, r)){ sc += 3; why.push('النزيل في الغرفة'); } if (rep(w.hotel, r)){ sc += 2; why.push('غرفة متكررة'); }
    items.push({ type:'أمر صيانة', hotel:w.hotel, what:w.issue || w.category || '', where:w.location || '', st:st.label, cls:st.cls, sc, why }); });
  S.capa.filter((a?: any) => hid.has(a.hotel) && a.status !== 'مغلقة').forEach((a?: any) => { const st = aState(a), why: any[] = [];
    let sc = /حرجة/.test(a.severity || '') || a.critical ? 5 : /عالية/.test(a.severity || '') ? 4 : /منخفضة/.test(a.severity || '') ? 1 : 2; why.push(a.critical ? 'حرجة' : `خطورة ${a.severity || 'متوسطة'}`);
    if (st.k === 'overdue'){ sc += 3 + Math.min(5, st.days || 0); why.push('متأخر'); }
    const r = String(a.room || '').trim() || optRoomOf(a.location); if (inH(a.hotel, r)){ sc += 3; why.push('النزيل في الغرفة'); } if (rep(a.hotel, r)){ sc += 2; why.push('غرفة متكررة'); }
    items.push({ type:'إجراء تصحيحي', hotel:a.hotel, what:a.title || a.finding || a.desc || '', where:a.room ? `غرفة ${a.room}` : (a.location || a.dept || ''), st:st.label, cls:st.cls, sc, why }); });
  S.complaints.filter((c?: any) => hid.has(c.hotel) && c.status !== 'مغلقة').forEach((c?: any) => { const st = cState(c), r = String(c.room || '').trim(), why: any[] = ['شكوى نزيل'];
    let sc = 3; if (st.k === 'overdue'){ sc += 3 + Math.min(5, Math.floor(-st.rem / 36e5 / 4)); why.push('تجاوزت SLA'); } else if (st.k === 'near'){ sc += 2; why.push('قريبة من الموعد'); }
    if (inH(c.hotel, r)){ sc += 3; why.push('النزيل في الغرفة'); } if (rep(c.hotel, r)){ sc += 2; why.push('غرفة متكررة'); }
    items.push({ type:'شكوى', hotel:c.hotel, what:c.category || c.details || '', where:r ? `غرفة ${r}` : '', st:st.label, cls:st.cls, sc, why }); });
  items.sort((a?: any, b?: any) => b.sc - a.sc);
  // 4) platform targets and the negative topics that cost the most
  const GOALS = ratingGoals(), f90 = ymd(addDays(parseD(t), -89));
  const pfs = hs.map((h?: any) => { const goals = PLATFORMS.map((pf?: any) => { const g = GOALS[h.id]?.[pf], c = g && rgCalc(g, pf, h.id); return c ? { pf, c } : null; }).filter(Boolean);
    const neg = S.reviews.filter((r?: any) => r.hotel === h.id && (r.date || '') >= f90 && isNeg(r)), lost: Record<string, any> = {}; neg.forEach((r?: any) => { const k = r.item || 'غير محدد'; lost[k] = (lost[k] || 0) + (5 - Math.max(1, Number(r.stars) || 1)); });
    const tot = Object.values(lost).reduce((a?: any, b?: any) => a + b, 0); let cum = 0;
    const topics = Object.entries(lost).sort((a?: any, b?: any) => b[1] - a[1]).map(([k, v]: any) => { cum += v; return { k, v, n:neg.filter((r?: any) => (r.item || 'غير محدد') === k).length, pct:tot ? Math.round(v / tot * 100) : 0, cum:tot ? Math.round(cum / tot * 100) : 0 }; });
    return { h, goals, topics, neg:neg.length }; });
  return { rooms, cap, plan:rooms.slice(0, cap), items, pfs, n:C.length };
}
export function optShell(){
  return `<section class="card opt-ctl"><div class="filters">
    <label class="fld">الفندق<select id="oH"><option value="">كل الفنادق</option>${hOpts(G.OPT.hotel)}</select></label>
    <label class="fld">الفترة<select id="oD">${opt([[30, 'آخر 30 يوماً'], [60, 'آخر 60 يوماً'], [90, 'آخر 90 يوماً']], G.OPT.days)}</select></label>
    <label class="fld">عدد المدققين<input id="oU" type="number" min="0" max="20" inputmode="numeric" value="${G.OPT.aud}"></label>
    <label class="fld">فحوصات للمدقق يومياً<input id="oP" type="number" min="1" max="40" inputmode="numeric" value="${G.OPT.per}"></label>
  </div></section><div id="optB"></div>`;
}
export function optBind(){
  const v = (id?: any, k?: any, min?: any, max?: any) => $(id)?.addEventListener('change', (e?: any) => { const n = Number(e.target.value); G.OPT[k] = k === 'hotel' ? e.target.value : (e.target.value === '' && k === 'aht' ? 0 : Math.min(max, Math.max(min, isNaN(n) ? min : n))); optSave(); optRender(); });
  v('#oH', 'hotel'); v('#oD', 'days', 30, 90); v('#oU', 'aud', 0, 20); v('#oP', 'per', 1, 40);
}
export function optRender(){
  const el = $('#optB'); if (!el) return; const d = G.OPT_LAST = optData(), hn = (id?: any) => esc(hName(id));
  const roomRow = (x?: any, i?: any) => `<tr><td class="num">${i + 1}</td><td>${hn(x.h)}</td><td class="num"><b>${esc(x.r)}</b></td><td class="num">${x.score}</td><td>${x.why.map((w?: any) => `<span class="ochip">${esc(w)}</span>`).join(' ')}</td><td class="num">${x.aud ? `${esc(fDateY(x.aud.d))} · ${x.aud.pct}%` : '—'}</td></tr>`;
  const roomHead = `<thead><tr><th>#</th><th>الفندق</th><th>الغرفة</th><th>النقاط</th><th>السبب</th><th>آخر فحص</th></tr></thead>`;
  const roomTbl = `<div class="tbl-wrap"><table class="tbl">${roomHead}<tbody>${d.plan.slice(0, 15).map(roomRow).join('')}</tbody></table></div>` + (d.plan.length > 15 ? `<details class="opt-more"><summary>عرض باقي الخطة (${d.plan.length - 15} غرفة)</summary><div class="tbl-wrap"><table class="tbl">${roomHead}<tbody>${d.plan.slice(15).map((x?: any, i?: any) => roomRow(x, i + 15)).join('')}</tbody></table></div></details>` : '');
  const workTbl = d.items.slice(0, 20).map((x?: any, i?: any) => `<tr><td class="num">${i + 1}</td><td>${esc(x.type)}</td><td>${hn(x.hotel)}</td><td>${esc(String(x.what).slice(0, 90))}${x.where ? `<div class="note">${esc(x.where)}</div>` : ''}</td><td><span class="pill ${x.cls}">${esc(x.st)}</span></td><td class="num"><b>${x.sc}</b></td><td>${x.why.map((w?: any) => `<span class="ochip">${esc(w)}</span>`).join(' ')}</td></tr>`).join('');
  const pfHtml = d.pfs.map(({ h, goals, topics, neg }: any) => `<div class="opt-pf"><h3>${esc(h.name)}</h3>
    ${false ? `<div class="opt-goals">${goals.map(({ pf, c }: any) => `<div class="opt-goal ${c.done ? 'ok' : ''}"><b>${esc(pf)}</b><span class="num">${r1(c.est)} ← ${c.T}</span><small>${c.done ? 'تحقق الهدف ✓' : c.impossible ? 'الهدف أعلى من أقصى درجة' : c.remaining != null ? `باقي <b class="num">${c.remaining}</b> تقييم بالدرجة الكاملة` : c.need ? `يلزم <b class="num">${c.need}</b> تقييم بالدرجة الكاملة` : '—'}${!c.done && c.need2 ? ` أو <b class="num">${c.need2}</b> بمتوسط ${c.avgNew}` : ''}</small></div>`).join('')}</div>` : '<p class="note">لا توجد أهداف تقييم لهذا الفندق. أضيفيها من «أهداف التقييم» في صفحة التقييمات.</p>'}
    ${topics.length ? `<div class="tbl-wrap"><table class="tbl opt-par"><thead><tr><th>الموضوع</th><th>تقييمات سلبية</th><th>من النقاط المفقودة</th><th>تراكمي</th></tr></thead><tbody>${topics.slice(0, 6).map((x?: any) => `<tr class="${x.cum - x.pct < 80 ? 'opt-top' : ''}"><td>${esc(x.k)}</td><td class="num">${x.n}</td><td><span class="opt-bar"><i style="width:${x.pct}%"></i></span><span class="num">${x.pct}%</span></td><td class="num">${x.cum}%</td></tr>`).join('')}</tbody></table></div>
      <p class="note">المظلل = المواضيع اللي تسبب 80% من النقاط المفقودة في آخر 90 يوماً (${neg} تقييم سلبي). حلّها أول يرفع التقييم أسرع.</p>` : '<p class="note">لا توجد تقييمات سلبية في آخر 90 يوماً.</p>'}</div>`).join('');
  el.innerHTML = `<section class="card"><h2>${icon('rounds')}خطة الفحص الأسبوعية حسب الخطورة<span class="meta"><button class="btn sm" data-act="opt-xlsx">${icon('download')}Excel</button></span></h2>
      <p class="note">السعة: <b class="num">${G.OPT.aud}</b> مدقق × <b class="num">${G.OPT.per}</b> فحص × 5 أيام = <b class="num">${d.cap}</b> فحص. الغرف المرشحة <b class="num">${d.rooms.length}</b>، ورُتبت بالنقاط: تكرار نفس المشكلة، والشكاوى المفتوحة، وأوامر الصيانة، وآخر فحص ضعيف أو قديم.</p>
      ${d.plan.length ? `${roomTbl}${d.rooms.length > d.plan.length ? `<p class="note">باقي ${d.rooms.length - d.plan.length} غرفة خارج سعة هذا الأسبوع.</p>` : ''}` : '<p class="note">لا توجد غرف عليها شكاوى في الفترة، أو عدد المدققين صفر.</p>'}</section>
    <section class="card"><h2>${icon('capa')}أولوية العمل الآن</h2>
      <p class="note">أوامر الصيانة والإجراءات التصحيحية والشكاوى المفتوحة (${d.items.length})، مرتبة بالنقاط: الخطورة، والتأخير، ووجود النزيل في الغرفة، وتكرار المشكلة في نفس الغرفة. ابدأوا من الأعلى.</p>
      ${d.items.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>#</th><th>النوع</th><th>الفندق</th><th>الموضوع</th><th>الحالة</th><th>النقاط</th><th>السبب</th></tr></thead><tbody>${workTbl}</tbody></table></div>` : '<p class="note">لا يوجد عمل مفتوح ✓</p>'}</section>`;
}
export async function optXlsx(){
  const d = G.OPT_LAST || optData(); await loadLib(LIBS.xlsx); const X = window.XLSX, wb = X.utils.book_new(); wb.Workbook = { Views:[{ RTL:true }] };
  const aoa: any[] = [['خطة الفحص الأسبوعية حسب الخطورة'], [`السعة ${d.cap} فحص · ${today()}`], [], ['#', 'الفندق', 'الغرفة', 'النقاط', 'السبب', 'آخر فحص', 'نتيجة آخر فحص', 'المدقق', 'تم'],
    ...d.plan.map((x?: any, i?: any) => [i + 1, hName(x.h), x.r, x.score, x.why.join('، '), x.aud?.d || '', x.aud ? x.aud.pct + '%' : '', '', ''])];
  const ws = X.utils.aoa_to_sheet(aoa); ws['!cols'] = [5, 18, 8, 7, 50, 12, 10, 16, 6].map((wch?: any) => ({ wch })); ws['!views'] = [{ RTL:true }];
  X.utils.book_append_sheet(wb, ws, 'خطة الفحص'); X.writeFile(wb, `خطة الفحص ${today()}.xlsx`);
}
// Staff recognition: names from «القوائم والأهداف» (and platform users) mentioned in positive reviews, last 90 days
export function staffNames(){ const l = (RAW.settings || ([] as any[])).find((x?: any) => x.id === 'lists') || ({} as any); return [...new Set([...(l.staff || ([] as any[])), ...RAW.members.filter((m?: any) => !m.removed).map((m?: any) => m.name)].map((x?: any) => String(x || '').trim()).filter((x?: any) => x.length >= 3))]; }
export function kudosHtml(){
  const names = staffNames(), since = ymd(addDays(G.NOW, -90)), found: Record<string, any> = {};
  S.reviews.filter((r?: any) => !isNeg(r) && (r.date || '') >= since && r.note).forEach((r?: any) => { const t = r.note;
    names.forEach((n?: any) => { const first = n.split(/\s+/)[0]; const hit = t.includes(n) || (first.length >= 3 && new RegExp('(^|[\\s،,.!؟(])' + first.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[\\s،,.!؟)])').test(t));
      if (hit) (found[n] = found[n] || ([] as any[])).push(r); }); });
  const top = Object.entries(found).sort((a?: any, b?: any) => b[1].length - a[1].length).slice(0, 6);
  return `<h2>${icon('flag')}تقدير الموظفين<span class="meta">آخر 90 يوماً</span></h2>` + (top.length ? top.map(([n, rs]: any) => `<div class="arow" style="cursor:default"><span><b>${esc(n)}</b> · <span class="num">${rs.length}</span> ${rs.length === 1 ? 'إشادة' : 'إشادات'}</span>
      <small>«${esc((rs[0].note || '').slice(0, 110))}» — ${esc(rs[0].platform || '')} · ${esc(hName(rs[0].hotel))}</small></div>`).join('')
    : `<p class="note" style="margin:0">لم تُذكر أسماء موظفين في التقييمات الإيجابية بعد. أضيفي أسماء موظفي الخدمة في «الحساب ← القوائم والأهداف» ليرصدها الموقع تلقائياً.</p>`);
}
