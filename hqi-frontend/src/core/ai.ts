/* eslint-disable @typescript-eslint/no-explicit-any */
/*
 * The AI quality center: agents, automatic analysis of new records, the pilot hotels.
 *
 * Moved from the legacy app.legacy.js (tools/carve.cjs) and still loosely typed (tsconfig.core.json): parameters
 * are `any`, and `as any` marks the places that need a real type.
 */

import { RAW, S } from '../data/collections';
import { state as ST } from '../data/session';
import { can } from './accounts';
import { aiErrMsg, aiGenerate } from './aiFiles';
import { dayDiff, fDateY, newId } from './base';
import { xcOnTime, xcState } from './complaints';
import { aState, cState, hName, hotels, isNeg } from './domain';
import { find } from './events';
import { $, esc, icon, parseD, today, ymd } from './format';
import { capaForm } from './guests';
import { REQ_TYPES, hOpts, toast } from './messaging';
import { aiFab, updateView } from './nav';
import { cmpFacts, supAvg, trnFacts, woState } from './operations';
import { followSop, followTrn, rcaRepeats } from './rca';
import { airTab } from './reports';
import { countBy } from './reviews';
import { fPct, loadPhotoData } from './rounds';
import { PIXEL, patch, save } from './session';
import { G } from './state';
import { addDays } from './tasks';
import { DEPTS } from './training';
import { kvRow, ldBind, listDetail } from './ui';

/* ---------- AI QUALITY CENTER — مركز الذكاء الاصطناعي للجودة
   Numbers are always computed here from the records with fixed formulas (aicFacts); the AI only reads those numbers (no guest names,
   phones or free text) to explain them, find patterns and draft recommendations. Every AI run is kept in «ailog». The AI never writes
   records itself: a recommendation becomes a corrective action only when the quality manager approves it and saves the form.
   settings/ai: { on, agents:{ key:false }, auto:{ daily, weekly, monthly } } ---------- */
export const AIC: Record<string, any> = { tab:'cmd', days:30, hotel:'', out:{}, chat:[], busy:'' };
export const aiCfg = () => (RAW.settings || ([] as any[])).find((x?: any) => x.id === 'ai') || ({} as any);
export const aiOn = () => aiCfg().on !== false;
export const agentOn = (k?: any) => aiOn() && (aiCfg().agents || ({} as any))[k] !== false;
export const AI_AGENTS: any[] = [
  ['qm', 'مدير الجودة الذكي', 'AI Quality Manager', 'focus', ['متابعة جودة الفنادق مركزياً وتحليل بيانات اليوم', 'اكتشاف الانخفاض في الأداء والفنادق والأقسام التي تحتاج تحسيناً', 'ملخص يومي لمدير الجودة وتوصيات للإدارة العليا', 'متابعة تنفيذ خطط التحسين'],
    'أنت مدير جودة لمجموعة فنادق. حلّل الأرقام كلها: أين الانخفاض، أي فندق وأي قسم يحتاج تدخلاً الآن، وما الذي تحسّن. اقترح أهم 5 إجراءات مع القسم والفندق.'],
  ['aud', 'مدقق الجودة الذكي', 'AI Quality Auditor', 'rounds', ['تحليل نتائج الجولات وقوائم الفحص', 'اكتشاف الملاحظات المتكررة والبنود الحرجة', 'اقتراح تصنيف الخطورة والإجراء التصحيحي', 'مسودة تقرير التدقيق'],
    'أنت مدقق جودة. حلّل نتائج الجولات والفحوصات (النسب، البنود غير المطابقة، الحرجة، الغرف والمناطق المتكررة). صنّف الخطورة واقترح إجراءات تصحيحية محددة لكل نمط.'],
  ['perf', 'محلل الأداء الذكي', 'AI Performance Analyst', 'chart', ['تحليل مؤشرات الأداء ونسب المطابقة', 'مقارنة الفنادق والأقسام وترتيبها', 'تحديد الاتجاهات الإيجابية والسلبية والتراجع', 'تحليلات شهرية وسنوية'],
    'أنت محلل أداء. الأرقام محسوبة مسبقاً ولا تعيد حسابها: فسّرها. قارن الفنادق، وحدد الاتجاه في الأشهر الأخيرة، وأي تراجع وسببه المحتمل من الأرقام.'],
  ['capa', 'مدير الإجراءات التصحيحية الذكي', 'AI CAPA Manager', 'capa', ['تحليل الملاحظات والأسباب الجذرية المحتملة', 'اقتراح إجراءات تصحيحية ووقائية ومدة المعالجة', 'متابعة المفتوح والمتأخر وتصعيده', 'اكتشاف المشاكل التي رجعت بعد الإغلاق'],
    'أنت مدير إجراءات تصحيحية. ركّز على الإجراءات المفتوحة والمتأخرة وأوامر الصيانة المتأخرة والأقسام الأكثر تأخراً والمشاكل المتكررة في نفس الغرفة. اقترح لكل نمط إجراءً تصحيحياً ووقائياً ومدة معالجة حسب الخطورة.'],
  ['gx', 'محلل تجربة النزلاء والشكاوى', 'AI Guest Experience Analyst', 'complaints', ['تحليل الشكاوى وتصنيفها حسب المشكلة والقسم', 'تحليل التقييمات وأسباب عدم الرضا', 'اكتشاف الشكاوى المتكررة ومقارنة الرضا بين الفنادق', 'حلول لتحسين تجربة النزيل'],
    'أنت محلل تجربة نزلاء. حلّل الشكاوى والتقييمات ومكالمات المجاملة واستبيانات صوت النزيل (NPS ونسبة الراضين وأضعف الجوانب) وشكاوى الجهات الرسمية: أكثر الأسباب، الفنادق الأقل رضا، الالتزام بوقت الحل، واقترح حلولاً عملية لكل سبب.'],
  ['risk', 'مراقب الامتثال والمخاطر', 'AI Compliance & Risk Monitor', 'alert', ['مراقبة الالتزام بمعايير المجموعة والسلامة', 'الحوادث والصيانة المتأخرة', 'تحديد المخاطر وتنبيهات المخالفات الحرجة', 'متابعة معالجة المخاطر'],
    'أنت مراقب امتثال ومخاطر. اعتمد فقط على الأرقام المرفقة (الحوادث، البنود الحرجة، أوامر الصيانة المتأخرة ومدة إنجازها، شكاوى الجهات الرسمية ومهلها، تقييم الموردين الضعيفين والمتأخر تقييمهم) وسجل الامتثال compliance: التراخيص المنتهية والقريبة من الانتهاء، والمخاطر بدرجتها، ومكتبة المعايير المعتمدة. اربط كل ملاحظة بالمعيار المسجّل في المكتبة إن وُجد. لا تذكر أي اشتراطات نظامية غير موجودة في البيانات، وإن احتجت مرجعاً قل إنه يحتاج إضافة إلى مكتبة الوثائق.'],
  ['trn', 'محلل التدريب والتطوير', 'AI Training Analyst', 'training', ['تحليل الملاحظات المتكررة حسب الأقسام', 'تحديد الاحتياجات التدريبية', 'اقتراح برامج تدريب واختبارات', 'قياس أثر التدريب على الأداء'],
    'أنت محلل تدريب. استخدم training.byDept (ملاحظات كل قسم وموضوعاتها وجلساته وآخر تدريب) وtraining.impact (أثر كل جلسة بالنقاط قبل وبعد). حدّد الأقسام التي تحتاج تدريباً وموضوعه ومدته ومن يحضره، وأي تدريب لم يُحدث أثراً ولماذا، وكيف نقيس الأثر.'],
  ['exec', 'مدير التقارير التنفيذية الذكي', 'AI Executive Reporting Manager', 'report', ['ملخص تنفيذي للإدارة العليا', 'تقرير موحد ومقارنة الفنادق', 'تقارير المخالفات والشكاوى والمتأخر والمخاطر', 'التوصيات'],
    'أنت معدّ تقارير تنفيذية. اكتب ملخصاً تنفيذياً قصيراً للإدارة العليا: الوضع العام بالأرقام، ترتيب الفنادق، أهم 3 مخاطر، وأهم 3 توصيات تحتاج قراراً.']
];
export const aicIn = (d?: any, f?: any, t?: any) => (d || '') >= f && (d || '') <= t, aicDay = (x?: any) => String(x.datetime || x.createdAt || x.date || '').slice(0, 10);
export const aicPct = (a?: any, b?: any) => b ? Math.round(a / b * 100) : null, aicAvg = (l?: any) => l.length ? Math.round(l.reduce((a?: any, b?: any) => a + b, 0) / l.length * 10) / 10 : null;
// one hotel over a period: the four parts of the quality score and the counts behind them
export function aicHotel(hid?: any, f?: any, t?: any){
  const inH = (x?: any) => !hid || x.hotel === hid, C = S.complaints.filter((c?: any) => inH(c) && aicIn(aicDay(c), f, t)), A = S.capa.filter((a?: any) => inH(a) && aicIn(aicDay(a), f, t));
  const AU = S.audits.filter((a?: any) => inH(a) && a.status === 'مكتملة' && aicIn(a.date, f, t) && Number(a.pct) >= 0), R = S.reviews.filter((r?: any) => inH(r) && aicIn(r.date, f, t)), CC = (S.courtesy || ([] as any[])).filter((x?: any) => inH(x) && aicIn(x.date, f, t));
  const closedC = C.filter((c?: any) => c.status === 'مغلقة' && c.closedAt), inSla = closedC.filter((c?: any) => (Date.parse(c.closedAt) - parseD(c.datetime).getTime()) / 6e4 <= (Number(c.sla) || 60));
  const onTime = A.filter((a?: any) => a.status === 'مغلقة' ? (!a.due || String(a.closedAt || '').slice(0, 10) <= a.due) : aState(a).k !== 'overdue');
  const ans = CC.filter((x?: any) => !x.noAnswer), sat = ans.filter((x?: any) => x.sat === 'راضٍ').length, uns = ans.filter((x?: any) => x.sat === 'غير راضٍ').length;
  // guest surveys (صوت النزيل): NPS = % promoters (9–10) − % detractors (0–6); satisfied = overall 4 or 5 out of 5
  const SV = (S.surveys || ([] as any[])).filter((x?: any) => inH(x) && aicIn(String(x.at || '').slice(0, 10), f, t)), npsV = SV.map((x?: any) => Number(x.nps)).filter((x?: any) => x >= 0 && x <= 10), ovV = SV.map((x?: any) => Number(x.overall)).filter((x?: any) => x > 0);
  const nps = npsV.length ? Math.round((npsV.filter((x?: any) => x >= 9).length - npsV.filter((x?: any) => x <= 6).length) / npsV.length * 100) : null, svPct = aicPct(ovV.filter((x?: any) => x >= 4).length, ovV.length);
  const posPct = aicPct(R.filter((r?: any) => Number(r.stars) >= 4).length, R.length), satPct = aicPct(sat, sat + uns), gv = [posPct, satPct, svPct].filter((v?: any) => v != null), gIdx = gv.length ? Math.round(gv.reduce((a?: any, b?: any) => a + b, 0) / gv.length) : null;
  // maintenance work orders and authority complaints of the period
  const WO = (S.workorders || ([] as any[])).filter((w?: any) => inH(w) && aicIn(aicDay(w), f, t)), woDone = WO.filter((w?: any) => w.status === 'مكتمل' && w.doneAt), woHrs = woDone.map((w?: any) => (Date.parse(w.doneAt) - Date.parse(w.createdAt)) / 36e5).filter((x?: any) => x >= 0);
  const XC = (S.extcomplaints || ([] as any[])).filter((x?: any) => inH(x) && aicIn(x.recvDate, f, t) && x.review !== 'dismissed');
  const parts: Record<string, any> = { audits:aicAvg(AU.map((a?: any) => Number(a.pct))), sla:aicPct(inSla.length, closedC.length), capa:aicPct(onTime.length, A.length), guest:gIdx };
  const have = Object.values(parts).filter((v?: any) => v != null), score = have.length ? Math.round(have.reduce((a?: any, b?: any) => a + b, 0) / have.length) : null;
  const openA = S.capa.filter((a?: any) => inH(a) && a.status !== 'مغلقة'), crit = openA.filter((a?: any) => /حرجة|عالية/.test(a.severity || '') || a.critical);
  return { score, parts, complaints:C.length, complaintsOpen:C.filter((c?: any) => c.status !== 'مغلقة').length, complaintsLate:C.filter((c?: any) => cState(c).k === 'overdue').length,
    findings:A.length, findingsClosed:A.filter((a?: any) => a.status === 'مغلقة').length, openFindings:openA.length, critical:crit.length + AU.filter((a?: any) => a.critFail).length, overdueCapa:openA.filter((a?: any) => aState(a).k === 'overdue').length,
    audits:AU.length, auditsBelow85:AU.filter((a?: any) => Number(a.pct) < 85).length, reviews:R.length, negReviews:R.filter(isNeg).length, avgStars:aicAvg(R.map((r?: any) => Number(r.stars)).filter((x?: any) => x > 0)),
    negNoContact:R.filter((r?: any) => isNeg(r) && !r.replied && !r.contacted).length, calls:CC.length, posPct, satPct, guestIdx:gIdx, surveys:SV.length, nps, surveyPct:svPct,
    surveyLow:countBy(SV.filter((x?: any) => Number(x.overall) > 0 && Number(x.overall) <= 3), (x?: any) => ['clean', 'staff', 'food', 'value'].filter((k?: any) => Number(x[k]) > 0 && Number(x[k]) <= 3).map((k?: any) => (({ clean:'النظافة', staff:'الموظفون', food:'الطعام', value:'القيمة' } as any))[k])[0] || 'عام').slice(0, 4),
    wo:{ count:WO.length, done:woDone.length, onTime:aicPct(woDone.filter((w?: any) => !w.dueAt || w.doneAt <= w.dueAt).length, woDone.length), lateOpen:(S.workorders || ([] as any[])).filter((w?: any) => inH(w) && woState(w).k === 'late').length, avgHours:woHrs.length ? Math.round(woHrs.reduce((a?: any, b?: any) => a + b, 0) / woHrs.length * 10) / 10 : null, cats:countBy(WO, (w?: any) => w.category || 'أخرى').slice(0, 4) },
    authority:{ count:XC.length, late:(S.extcomplaints || ([] as any[])).filter((x?: any) => inH(x) && xcState(x).k === 'late').length, onTime:aicPct(XC.filter((x?: any) => x.replyAt && xcOnTime(x) !== false).length, XC.filter((x?: any) => x.replyAt).length), by:countBy(XC, (x?: any) => x.authority || 'أخرى').slice(0, 4), subjects:countBy(XC, (x?: any) => String(x.subject || x.category || '').slice(0, 40) || 'غير محدد').slice(0, 5) },
    topCats:countBy(C, (c?: any) => c.category || 'أخرى').slice(0, 4), topNegTopics:countBy(R.filter(isNeg), (r?: any) => r.item || 'غير محدد').slice(0, 4), deptFindings:countBy(A, (a?: any) => a.dept || 'غير محدد').slice(0, 5) };
}
// suppliers: the latest evaluation of each (out of 5), the weak ones and how long since they were evaluated
export function supFacts(){
  return (S.suppliers || ([] as any[])).map((x?: any) => { const ev = (x.evals || ([] as any[])).filter((e?: any) => !AIC.hotel || !e.hotel || e.hotel === AIC.hotel).slice().sort((a?: any, b?: any) => (a.date || '').localeCompare(b.date || '')), last = ev.at(-1), prev = ev.at(-2), avg = last ? supAvg(last) : null;
    return { name:x.name, category:x.category || '', last:avg != null ? Math.round(avg * 10) / 10 : null, prev:prev ? Math.round(supAvg(prev) * 10) / 10 : null, date:last?.date || '', days:last?.date ? dayDiff(today(), last.date) : null }; })
    .filter((x?: any) => x.last != null || x.name).sort((a?: any, b?: any) => (a.last ?? 9) - (b.last ?? 9)).slice(0, 15);
}
export function aicFacts(days: any = AIC.days){
  const t = today(), f = ymd(addDays(parseD(t), -days + 1)), pt = ymd(addDays(parseD(f), -1)), pf = ymd(addDays(parseD(pt), -days + 1));
  const hs = (AIC.hotel ? hotels().filter((h?: any) => h.id === AIC.hotel) : hotels()).map((h?: any) => { const m = aicHotel(h.id, f, t), p = aicHotel(h.id, pf, pt); return { id:h.id, name:h.name, ...m, prevScore:p.score }; })
    .sort((a?: any, b?: any) => (b.score ?? -1) - (a.score ?? -1));
  const g = aicHotel(AIC.hotel, f, t), gp = aicHotel(AIC.hotel, pf, pt), scored = hs.filter((h?: any) => h.score != null);
  const months = Array.from({ length:6 }, (_?: any, i?: any) => { const d = new Date(G.NOW.getFullYear(), G.NOW.getMonth() - 5 + i, 1), m0 = ymd(d), m1 = ymd(new Date(d.getFullYear(), d.getMonth() + 1, 0)), x = aicHotel(AIC.hotel, m0, m1 > t ? t : m1);
    return { m:m0.slice(0, 7), score:x.score, complaints:x.complaints, findings:x.findings, closure:aicPct(x.findingsClosed, x.findings), audits:x.parts.audits, guest:x.guestIdx }; });
  const inScope = (x?: any) => !AIC.hotel || x.hotel === AIC.hotel;
  const depts = countBy(S.capa.filter((a?: any) => inScope(a) && aicIn(aicDay(a), f, t)), (a?: any) => a.dept || 'غير محدد').slice(0, 8);
  const reps = rcaRepeats(days).filter(inScope).map((x?: any) => ({ hotel:hName(x.hotel), room:x.room, problem:x.prob, times:x.list.length, rca:!!x.rca }));
  const inc = (S.incidents || ([] as any[])).filter((x?: any) => inScope(x) && aicIn(aicDay(x), f, t)), wo = (S.workorders || ([] as any[])).filter((x?: any) => inScope(x) && !/مكتمل|مغلق/.test(x.status || ''));
  const xc = (S.extcomplaints || ([] as any[])).filter((x?: any) => inScope(x) && aicIn(x.recvDate, f, t)), tr = (S.trainings || ([] as any[])).filter((x?: any) => inScope(x) && aicIn(aicDay(x), f, t));
  return { period:{ from:f, to:t, days, prevFrom:pf, prevTo:pt }, scope:AIC.hotel ? hName(AIC.hotel) : 'كل الفنادق', group:{ ...g, prevScore:gp.score }, hotels:hs,
    groupScore:scored.length ? Math.round(scored.reduce((a?: any, h?: any) => a + h.score, 0) / scored.length) : null, months, depts, repeats:reps.slice(0, 12),
    incidents:{ count:inc.length, high:inc.filter((x?: any) => /عالية|حرجة/.test(x.severity || '')).length, types:countBy(inc, (x?: any) => x.type || 'أخرى').slice(0, 5) },
    workorders:{ open:wo.length, late:wo.filter((w?: any) => woState(w).k === 'late').length }, authorityComplaints:xc.length, authority:g.authority, suppliers:supFacts(), trainings:tr.length, compliance:cmpFacts(AIC.hotel), training:trnFacts(f, t),
    formula:'درجة الجودة = متوسط المتاح من: متوسط نتائج الجولات المكتملة، نسبة الشكاوى المغلقة ضمن وقت SLA، نسبة الإجراءات التصحيحية في موعدها، ومؤشر رضا النزلاء (متوسط المتاح من: نسبة التقييمات 4★ فأكثر، ونسبة الراضين في مكالمات المجاملة، ونسبة الراضين في استبيانات صوت النزيل).' };
}
// rule-based alerts: they work even with the AI switched off
export function aicAlerts(F?: any){
  const L: any[] = [], add = (lvl?: any, t?: any, hint?: any) => L.push({ lvl, t, hint });
  F.hotels.forEach((h?: any) => {
    if (h.overdueCapa) add('bad', `${h.name}: ${h.overdueCapa} إجراء تصحيحي متأخر`, 'capa');
    if (h.critical) add('bad', `${h.name}: ${h.critical} ملاحظة حرجة مفتوحة`, 'capa');
    if (h.complaintsLate) add('bad', `${h.name}: ${h.complaintsLate} شكوى متأخرة عن وقت الحل`, 'complaints');
    if (h.score != null && h.prevScore != null && h.score <= h.prevScore - 5) add('warn', `${h.name}: درجة الجودة نزلت من ${h.prevScore} إلى ${h.score}`, 'aic');
    if (h.score != null && h.score < 75) add('warn', `${h.name}: درجة الجودة ${h.score} أقل من 75`, 'aic');
    if (h.negNoContact) add('warn', `${h.name}: ${h.negNoContact} تقييم سلبي بدون تواصل`, 'reviews');
    if (h.auditsBelow85) add('warn', `${h.name}: ${h.auditsBelow85} جولة نتيجتها أقل من 85%`, 'rounds'); });
  F.repeats.filter((r?: any) => !r.rca).forEach((r?: any) => add('warn', `${r.hotel}: «${r.problem}» تكررت ${r.times} مرات في الغرفة ${r.room}`, 'complaints'));
  if (F.incidents.high) add('bad', `${F.incidents.high} حادث عالي الخطورة خلال الفترة`, 'incidents');
  F.hotels.forEach((h?: any) => { if (h.wo.lateOpen) add('warn', `${h.name}: ${h.wo.lateOpen} أمر صيانة متأخر`, 'maint'); if (h.authority.late) add('bad', `${h.name}: ${h.authority.late} شكوى جهة رسمية متأخرة عن المهلة`, 'ext'); if (h.nps != null && h.nps < 30 && h.surveys >= 5) add('warn', `${h.name}: مؤشر NPS ${h.nps} من ${h.surveys} استبيان`, 'guest'); });
  F.suppliers.filter((x?: any) => x.last != null && x.last < 3).slice(0, 3).forEach((x?: any) => add('warn', `مورد ضعيف: ${x.name} (${x.last} من 5)`, 'suppliers'));
  F.suppliers.filter((x?: any) => x.days != null && x.days > 120).slice(0, 2).forEach((x?: any) => add('warn', `لم يُقيَّم المورد ${x.name} منذ ${x.days} يوماً`, 'suppliers'));
  F.compliance.expired.slice(0, 5).forEach((t?: any) => add('bad', `منتهٍ: ${t}`, 'comp')); F.compliance.expiring30.slice(0, 5).forEach((t?: any) => add('warn', t, 'comp'));
  F.compliance.risks.filter((r?: any) => r.score >= 15).slice(0, 3).forEach((r?: any) => add('bad', `خطر عالٍ (${r.score}): ${r.t} — ${r.hotel}`, 'comp'));
  return L;
}
// the AI layer: a prompt built from the computed facts only, a JSON answer, and a log entry for every run
export function demoAI(F?: any, title?: any){
  const lo = F.hotels.filter((h?: any) => h.score != null).slice(-1)[0], hi = F.hotels[0], dep = F.depts[0];
  return { summary:`${title ? title + ': ' : ''}متوسط درجة الجودة ${F.groupScore ?? '—'}. الأعلى ${hi?.name || '—'} (${hi?.score ?? '—'}) والأقل ${lo?.name || '—'} (${lo?.score ?? '—'}). ${dep ? `أكثر قسم بالملاحظات ${dep[0]} (${dep[1]}).` : ''} (إجابة توضيحية في النسخة التجريبية من أرقام اللوحة)`,
    findings:[`${F.group.overdueCapa} إجراء تصحيحي متأخر`, `مؤشر رضا النزلاء ${F.group.guestIdx ?? '—'}%${F.group.nps != null ? ` و NPS ${F.group.nps}` : ''}`, `${F.compliance.expired.length} بند امتثال منتهٍ و${F.compliance.expiring30.length} قريب من الانتهاء`],
    recommendations:[{ title:`خطة متابعة لـ${lo?.name || 'الفندق الأقل'} لرفع درجة الجودة`, hotel:lo?.name || '', dept:dep?.[0] || '', why:`الدرجة ${lo?.score ?? '—'}`, priority:'مهم', days:14, st:'pending' }] };
}
export async function aicRun(agentKey?: any, question?: any){
  if (!aiOn()) throw new Error('مركز الذكاء الاصطناعي موقوف من الإعدادات');
  const ag = AI_AGENTS.find((a?: any) => a[0] === agentKey) || AI_AGENTS[0], F = aicFacts();
  const prompt = `${ag[5]}
البيانات التالية محسوبة من سجلات المنصة للفترة ${F.period.from} إلى ${F.period.to} (${F.scope})، بدون أي بيانات شخصية. لا تخترع أرقاماً غير موجودة، واذكر الرقم الذي تبني عليه كل استنتاج. اكتب بالعربية الواضحة.
${question ? `سؤال مدير الجودة: «${String(question).slice(0, 600)}». أجب عنه من البيانات فقط، وإن لم تكفِ البيانات قل ذلك.` : ''}
أعد JSON فقط: {"summary":"فقرة أو فقرتان","findings":["نقطة مع رقمها"],"recommendations":[{"title":"إجراء محدد","hotel":"اسم الفندق أو كل الفنادق","dept":"القسم","why":"السبب من الأرقام","priority":"عاجل|مهم|متابعة","days":7}]}
البيانات: ${JSON.stringify(F).slice(0, 60000)}`;
  const t0 = Date.now(); let j;
  if (ST.DEMO){ await new Promise((r?: any) => setTimeout(r, 700)); j = demoAI(F); }
  else { const raw = await aiGenerate([prompt]); try { j = JSON.parse(raw); } catch { j = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)); } }
  j = { summary:String(j.summary || ''), findings:(j.findings || ([] as any[])).map(String).slice(0, 12), recommendations:(j.recommendations || ([] as any[])).slice(0, 8).map((r?: any) => ({ title:String(r.title || ''), hotel:String(r.hotel || ''), dept:String(r.dept || ''), why:String(r.why || ''), priority:String(r.priority || 'متابعة'), days:Number(r.days) || 7, st:'pending' })) };
  const id = newId('ai'); const rec: Record<string, any> = { agent:ag[0], agentName:ag[1], question:question ? String(question).slice(0, 600) : '', scope:F.scope, from:F.period.from, to:F.period.to, ...j, ms:Date.now() - t0, at:new Date().toISOString(), by:ST.ME.id || '', byName:ST.ME.name || '' };
  try { await save('ailog', id, rec); } catch (e){ console.warn('ailog', e); }
  return { id, ...rec };
}
export const aicLog = () => [...(S.ailog || ([] as any[]))].sort((a?: any, b?: any) => (b.at || '').localeCompare(a.at || ''));
export const aicTxt = (s?: any) => esc(s).replace(/\n/g, '<br>');
export const scoreCls = (v?: any) => v == null ? 'neu' : v >= 85 ? 'ok' : v >= 75 ? 'warn' : 'bad';
export function aicOut(r?: any){
  if (!r) return '';
  return `<div class="aic-out"><div class="aic-out-h"><b>${esc(r.agentName || '')}</b><small class="note">${esc(r.scope || '')} · ${esc(r.from || '')} → ${esc(r.to || '')} · ${esc(fDateY(String(r.at || '').slice(0, 10)))}</small></div>
    ${r.question ? `<p class="aic-q">${icon('note')} ${esc(r.question)}</p>` : ''}<p>${aicTxt(r.summary)}</p>${r.findings?.length ? `<ul class="aic-ul">${r.findings.map((x?: any) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    ${r.recommendations?.length ? `<h4 class="aic-h4">توصيات تحتاج اعتمادك</h4>${r.recommendations.map((x?: any, i?: any) => `<div class="aic-rec ${x.st}"><div><b>${esc(x.title)}</b><small>${esc([x.hotel, x.dept, x.priority, x.days ? `خلال ${x.days} يوم` : ''].filter(Boolean).join(' · '))}</small>${x.why ? `<small class="note">${esc(x.why)}</small>` : ''}</div>
      <span class="row-btns">${x.st === 'pending' ? aicRecBtns(r.id, i) : `<span class="pill ${x.st === 'ok' ? 'ok' : 'neu'}">${x.st === 'ok' ? `معتمدة${x.as === 'trn' ? ' ← تدريب' : x.as === 'sop' ? ' ← تحديث SOP' : ''}` : 'مرفوضة'}</span>`}</span></div>`).join('')}` : ''}</div>`;
}
export function aiTodayCard(L?: any){
  const pend = S.capa.filter((x?: any) => x.aiClose && x.status !== 'مغلقة').length, rec = aicLog().flatMap((r?: any) => r.recommendations || ([] as any[])).filter((x?: any) => x.st === 'pending').length;
  return `<h2>${icon('focus')}عمليات الذكاء الاصطناعي اليوم<span class="meta num">${L.length}</span><button class="btn sm ghost" data-act="ai-log-all" style="margin-inline-start:auto">السجل كاملاً</button></h2>
    ${pend || rec ? `<div class="ai-today-k">${pend ? `<button class="chip warn" data-act="aic-go" data-v="capa">${pend} دليل إغلاق بانتظار قرارك</button>` : ''}${rec ? `<button class="chip" data-act="k-ai">${rec} توصية بانتظار الاعتماد</button>` : ''}</div>` : ''}
    ${L.length ? `<ul class="ai-tl">${L.slice(0, 8).map((x?: any) => `<li class="${x.auto ? 'auto' : ''}"><span class="num">${esc(String(x.at || '').slice(11, 16))}</span><div><b>${esc(x.question || x.agentName)}</b><small>${esc(x.agentName || '')}${x.scope ? ' · ' + esc(x.scope) : ''}${x.auto ? ' · تلقائي' : ''}</small>${x.summary ? `<small class="note">${esc(String(x.summary).slice(0, 120))}</small>` : ''}</div></li>`).join('')}</ul>`
      : `<p class="note" style="margin:0">لم يعمل الذكاء الاصطناعي اليوم بعد.${aiCfg().auto?.onEvent ? ' يبدأ التحليل التلقائي مع أول شكوى أو ملاحظة جديدة.' : ''}</p>`}`;
}
export function aiLogModal(){ window.__hqiModal.open('aiLog'); aicRender('log', $('#aiLogM')); } // [react-modal] src/modals/SystemModals.tsx
// --- the chat: a drawer on the right, opened from any page
export function aiChatOpen(){
  if ($('#aiDrawer')){ $('#aiDrawer').remove(); return; }
  const d = document.createElement('aside'); d.id = 'aiDrawer'; d.className = 'ai-drawer'; d.setAttribute('aria-label', 'اسألي الذكاء الاصطناعي');
  d.innerHTML = `<div class="ai-dr-h"><span class="aic-band-ic">${icon('focus')}</span><div><b>اسألي الذكاء الاصطناعي</b><small>من أرقام المنصة · ${esc(AIC.hotel ? hName(AIC.hotel) : 'كل الفنادق')} · آخر ${AIC.days} يوماً</small></div><button class="btn sm ghost" data-aiclose aria-label="إغلاق">${icon('x')}</button></div><div class="ai-dr-b" id="aiDrB"></div>`;
  document.body.appendChild(d); d.querySelector('[data-aiclose]').addEventListener('click', () => { d.remove(); aiFab(); }); aiChatPaint();
}
export function aiChatPaint(){ const b = $('#aiDrB'); if (b){ aicRender('chat', b); setTimeout(() => { const m = $('#aicMsgs'); if (m) m.scrollTop = m.scrollHeight; }, 30); } }
export function aicRender(tab?: any, el?: any){
    const F = aicFacts(), off = !aiOn(), offNote = off ? `<div class="alert warn">${icon('alert')}<div><b>الذكاء الاصطناعي موقوف</b>لوحة الأرقام والتنبيهات تعمل كالمعتاد. التشغيل من تبويب «الإعدادات».</div></div>` : '';
    if (tab === 'cmd'){
      const g = F.group, al = aicAlerts(F), last = aicLog().find((x?: any) => x.agent === 'exec' && !x.question && (x.at || '').slice(0, 10) === today());
      const pend = aicLog().flatMap((r?: any) => (r.recommendations || ([] as any[])).map((x?: any, i?: any) => ({ r, x, i }))).filter((o?: any) => o.x.st === 'pending').slice(0, 8);
      const tile = (v?: any, l?: any, cls: any = '', sub: any = '') => `<div class="card kpi ${cls}"><span class="v num">${v ?? '—'}</span><span class="l">${l}</span>${sub ? `<small class="note">${sub}</small>` : ''}</div>`;
      el.innerHTML = offNote + (aiPilot() ? `<div class="alert ok" style="margin-bottom:12px">${icon('flag')}<div><b>تجربة الذكاء الاصطناعي: ${esc(aiPilot().hotels.map(hName).join('، '))}</b>التحليل التلقائي والتقارير المجدولة لفندق التجربة فقط · <a role="button" data-act="aic-pilot">متابعة التجربة</a></div></div>` : '') + `<section class="kpis aic-k">${tile(F.groupScore != null ? F.groupScore : '—', 'متوسط درجة الجودة للمجموعة', scoreCls(F.groupScore), g.prevScore != null && g.score != null ? `الفترة السابقة ${g.prevScore}` : '')}
          ${tile(g.openFindings, 'ملاحظات مفتوحة', g.openFindings ? 'warn' : 'ok')}${tile(g.critical, 'ملاحظات حرجة', g.critical ? 'bad' : 'ok')}${tile(g.overdueCapa, 'إجراءات تصحيحية متأخرة', g.overdueCapa ? 'bad' : 'ok')}
</section>
        <section class="card"><h2>${icon('chart')}درجة الجودة لكل فندق<span class="meta">${esc(F.period.from)} → ${esc(F.period.to)}</span></h2><div class="tbl-wrap"><table class="sla-t aic-rank"><thead><tr><th>#</th><th>الفندق</th><th>الدرجة</th><th>الجولات</th><th>الشكاوى ضمن SLA</th><th>الإجراءات في موعدها</th><th>رضا النزلاء</th><th>متأخر</th><th>حرجة</th></tr></thead><tbody>
          ${F.hotels.map((h?: any, i?: any) => `<tr><td class="num">${i + 1}</td><td><b>${esc(h.name)}</b></td><td><span class="aic-sc ${scoreCls(h.score)}"><b class="num">${h.score ?? '—'}</b>${h.score != null && h.prevScore != null && h.score !== h.prevScore ? `<small class="${h.score > h.prevScore ? 'ok-t' : 'bad-t'}">${h.score > h.prevScore ? '▲' : '▼'}${Math.abs(h.score - h.prevScore)}</small>` : ''}</span><i class="aic-bar"><b style="width:${h.score || 0}%" class="${scoreCls(h.score)}"></b></i></td>
            ${['audits', 'sla', 'capa', 'guest'].map((k?: any) => `<td class="num">${h.parts[k] != null ? h.parts[k] + '%' : '—'}</td>`).join('')}<td class="num ${h.overdueCapa ? 'bad-t' : ''}">${h.overdueCapa}</td><td class="num ${h.critical ? 'bad-t' : ''}">${h.critical}</td></tr>`).join('')}</tbody></table></div>
          <p class="note">${esc(F.formula)} الأرقام تُحسب من السجلات مباشرة، والذكاء الاصطناعي لا يغيّرها.</p></section>
        ${(() => { const cl = S.capa.filter((x?: any) => x.aiClose && x.status !== 'مغلقة' && (!AIC.hotel || x.hotel === AIC.hotel)), au = aicLog().filter((x?: any) => x.auto && (!AIC.hotel || x.hotel === AIC.hotel)).slice(0, 10), ad = S.audits.filter((x?: any) => x.ai && (!AIC.hotel || x.hotel === AIC.hotel)).sort((a?: any, b?: any) => (b.finishedAt || '').localeCompare(a.finishedAt || '')).slice(0, 4);
          return `<section class="card"><h2>${icon('focus')}التحليل التلقائي<span class="meta">${aiAutoOn() ? `يعمل${AIQ.runs ? ` · ${AIQ.runs} تحليل في هذه الجلسة` : ''}` : aiCfg().auto?.onEvent ? 'يعمل من حساب مدير الجودة' : 'موقوف — فعّليه من الإعدادات'}</span></h2>
            ${cl.length ? `<h4 class="aic-h4">أدلة إغلاق بانتظار قرارك (${cl.length})</h4>${cl.slice(0, 8).map((x?: any) => `<div class="aic-rec ${x.aiClose.verdict === 'accept' ? 'ok' : ''}"><div><b>رقم ${x.no} · ${esc(hName(x.hotel))} · ${esc(x.dept || '')}</b><small>${esc((x.observation || '').slice(0, 110))}</small><small class="note">${esc(x.aiClose.reason || '')}</small></div><span class="row-btns"><span class="pill ${x.aiClose.verdict === 'accept' ? 'ok' : 'warn'}">${x.aiClose.verdict === 'accept' ? 'مقترح: قبول' : 'مقترح: إعادة فحص'}</span><button class="btn sm" data-act="aic-go" data-v="capa">فتح</button></span></div>`).join('')}` : ''}
            ${ad.length ? `<h4 class="aic-h4">آخر الجولات المحللة</h4>${ad.map((x?: any) => `<details class="aic-det"><summary>${esc(hName(x.hotel))} · ${esc(x.title)}${x.room ? ` · غرفة ${esc(x.room)}` : ''} · ${fPct(x.pct)}</summary>${aiBox(x, 'audit')}</details>`).join('')}` : ''}
            ${au.length ? `<h4 class="aic-h4">آخر العمليات التلقائية</h4><ul class="mr-list">${au.map((x?: any) => `<li><span>${esc(x.question || '')} · ${esc(x.scope || '')}<small class="note" style="display:block">${esc((x.summary || '').slice(0, 140))}</small></span><b class="num">${esc(String(x.at || '').slice(5, 16).replace('T', ' '))}</b></li>`).join('')}</ul>` : `<p class="note">${aiCfg().auto?.onEvent ? 'لا توجد تحليلات تلقائية بعد. تبدأ مع أول شكوى أو ملاحظة أو جولة جديدة.' : 'عند تفعيل «عند تسجيل شكوى أو ملاحظة» من الإعدادات: كل شكوى وملاحظة وجولة جديدة تُحلَّل تلقائياً، وتُراجَع صور الإغلاق.'}</p>`}</section>`; })()}
        <section class="card"><h2>${icon('note')}الملخص التنفيذي اليومي<span style="margin-inline-start:auto"><button class="btn sm pri" data-act="aic-sum" ${off ? 'disabled' : ''}>${icon('focus')}${last ? 'تحديث الملخص' : 'إعداد ملخص اليوم'}</button></span></h2>${last ? aicOut(last) : `<p class="note">${off ? 'الذكاء الاصطناعي موقوف.' : 'اضغطي «إعداد ملخص اليوم» ليكتب مدير التقارير الذكي ملخصاً من أرقام اللوحة.'}</p>`}</section>
        ${(() => { const ap = aicLog().flatMap((r?: any) => (r.recommendations || ([] as any[])).filter((x?: any) => x.st === 'ok').map((x?: any) => ({ r, x }))).slice(0, 10); if (!ap.length) return '';
          return `<section class="card"><h2>${icon('capa')}متابعة خطط التحسين المعتمدة<span class="meta num">${ap.length}</span></h2>${ap.map(({ r, x }: any) => { const l = S.capa.filter((a?: any) => a.aiRef === r.id), done = l.length && l.every((a?: any) => a.status === 'مغلقة'), late = l.some((a?: any) => aState(a).k === 'overdue');
            return `<div class="aic-rec ${done ? 'ok' : ''}"><div><b>${esc(x.title)}</b><small>${esc([x.hotel, x.dept, x.decidedAt ? 'اعتُمدت ' + fDateY(String(x.decidedAt).slice(0, 10)) : ''].filter(Boolean).join(' · '))}</small></div><span class="pill ${done ? 'ok' : late ? 'bad' : l.length ? 'warn' : 'neu'}">${done ? 'مُنفّذة' : late ? 'متأخرة' : l.length ? `قيد التنفيذ · إجراء ${l.map((a?: any) => a.no).join('، ')}` : 'لم يُحفظ إجراء'}</span></div>`; }).join('')}</section>`; })()}
        <section class="card"><h2>${icon('check')}توصيات تحتاج اعتماد<span class="meta num">${pend.length}</span></h2>${pend.length ? pend.map(({ r, x, i }: any) => `<div class="aic-rec pending"><div><b>${esc(x.title)}</b><small>${esc([r.agentName, x.hotel, x.dept, x.priority].filter(Boolean).join(' · '))}</small>${x.why ? `<small class="note">${esc(x.why)}</small>` : ''}</div><span class="row-btns">${aicRecBtns(r.id, i)}</span></div>`).join('') : '<p class="note">لا توجد توصيات بانتظار الاعتماد. شغّلي أي مساعد من «المساعدون الذكيون».</p>'}</section>`;
    } else if (tab === 'agents'){
      el.innerHTML = offNote + `<div class="aic-agents">${AI_AGENTS.map(([k, n, en, ic, tasks]: any) => { const on = agentOn(k), r = AIC.out[k] || aicLog().find((x?: any) => x.agent === k && !x.question);
        return `<section class="card aic-agent ${on ? '' : 'off'}"><div class="aic-ag-h"><span class="ic">${icon(ic)}</span><div><b>${esc(n)}</b><small dir="ltr">${esc(en)}</small></div><span class="pill ${on ? 'ok' : 'neu'}">${on ? 'يعمل' : 'موقوف'}</span></div>
          <ul class="aic-ul">${tasks.map((t?: any) => `<li>${esc(t)}</li>`).join('')}</ul>
          <div class="row-btns"><button class="btn sm pri" data-act="aic-run" data-k="${k}" ${on && AIC.busy !== k ? '' : 'disabled'}>${icon('focus')}${AIC.busy === k ? 'جارٍ التحليل…' : 'تشغيل التحليل'}</button>${k === 'trn' && on ? `<button class="btn sm" data-act="aic-quiz">${icon('training')}إعداد اختبار تقييم</button>` : ''}${k === 'risk' ? `<button class="btn sm" data-act="aic-go" data-v="comp">${icon('flag')}سجل الامتثال</button>` : ''}</div>${r ? `<details class="aic-det" ${AIC.out[k] ? 'open' : ''}><summary>آخر نتيجة · ${esc(fDateY(String(r.at || '').slice(0, 10)))}</summary>${aicOut(r)}</details>` : ''}</section>`; }).join('')}</div>`;
    } else if (tab === 'reports'){ el.innerHTML = airTab();
    } else if (tab === 'pilot'){ el.innerHTML = pilotTab();
    } else if (tab === 'chat'){
      const ex: any[] = ['حلّل أداء الفنادق لهذا الشهر', 'ما الفندق الأقل في مستوى الجودة ولماذا؟', 'ما أكثر الملاحظات تكراراً؟', 'ما الأقسام الأكثر ضعفاً؟', 'ما الإجراءات التصحيحية المتأخرة؟', 'اقترح خطة تحسين للفندق الأقل أداءً'];
      el.innerHTML = offNote + `<section class="card aic-chat"><div id="aicMsgs">${AIC.chat.length ? AIC.chat.map((m?: any) => m.q ? `<div class="aic-me">${esc(m.q)}</div>` : m.err ? `<div class="aic-ai bad-t">${esc(m.err)}</div>` : `<div class="aic-ai">${aicOut(m.r)}</div>`).join('') : `<p class="note">اسألي بالعربي أو الإنجليزي. الإجابة مبنية على أرقام اللوحة للفترة والفندق المختارين فوق، بدون أسماء النزلاء أو أرقامهم.</p><div class="aic-ex">${ex.map((q?: any) => `<button class="chip" data-act="aic-ask" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>`}</div>
        <form id="aicF" class="aic-in"><input id="aicQ" placeholder="مثال: ما أسباب انخفاض تقييم فندق جراند؟" maxlength="600" ${off ? 'disabled' : ''}><button class="btn pri" ${off || AIC.busy ? 'disabled' : ''}>${AIC.busy === 'chat' ? 'جارٍ…' : 'إرسال'}</button></form></section>`;
      $('#aicF').addEventListener('submit', (e?: any) => { e.preventDefault(); const q = $('#aicQ').value.trim(); if (q) aicAsk(q); });
    } else if (tab === 'log'){
      const L = aicLog();
      el.innerHTML = `<section class="card"><h2>${icon('list')}سجل عمليات الذكاء الاصطناعي<span class="meta num">${L.length}</span></h2>${listDetail('ail', L.map((r?: any) => ({ id:r.id, title:esc(r.question || r.agentName), sub:`${esc(r.agentName)} · ${esc(r.scope)} · ${esc(fDateY(String(r.at || '').slice(0, 10)))} ${esc(String(r.at || '').slice(11, 16))} · ${esc(r.byName || '')}`, search:`${r.agentName} ${r.question} ${r.summary}`, detail:() => aicOut(r) })), { empty:'لم يُشغَّل الذكاء الاصطناعي بعد.' })}
        <p class="note">كل تشغيل يُحفظ: من شغّله ومتى، والفترة، والإجابة والتوصيات وما اعتُمد منها. الذكاء الاصطناعي لا يحذف ولا يعدّل أي سجل، ولا يغلق أي ملاحظة.</p></section>`; ldBind(el);
    } else {
      const c = aiCfg(), au = c.auto || ({} as any);
      el.innerHTML = `<section class="card"><h2>${icon('lock')}تشغيل وإيقاف</h2><label class="pchk"><input type="checkbox" id="aiOn" ${aiOn() ? 'checked' : ''}><span><b>تشغيل مركز الذكاء الاصطناعي</b> — عند الإيقاف تبقى لوحة الأرقام والتنبيهات وكل صفحات المنصة تعمل.</span></label>
          <div class="rl-perms" style="margin-top:10px">${AI_AGENTS.map(([k, n]: any) => `<label class="rl-p"><input type="checkbox" class="aiAg" value="${k}" ${(c.agents || ({} as any))[k] !== false ? 'checked' : ''}><span>${esc(n)}</span></label>`).join('')}</div></section>
        <section class="card"><h2>${icon('repeat')}المهام التلقائية</h2>
          <h4 class="aic-h4">عند الأحداث (من حساب مدير الجودة)</h4>${[['onEvent', 'عند تسجيل شكوى أو ملاحظة أو إنهاء جولة: يقترح التصنيف والقسم والخطورة والإجراء، ويحلّل صور الملاحظة، ويراجع صور «بعد الإصلاح» ويقترح قبول الإغلاق أو إعادة الفحص']].map(([k, l]: any) => `<label class="pchk"><input type="checkbox" class="aiAu" value="${k}" ${au[k] ? 'checked' : ''}><span>${l}</span></label>`).join('')}
          <h4 class="aic-h4">مجدولة (من خدمة الرسائل، تُرسل بالإيميل وتُحفظ في السجل)</h4>${[['daily', 'نهاية كل يوم: التقرير اليومي للجودة'], ['weekly', 'نهاية كل أسبوع (الجمعة): مقارنة الفنادق'], ['monthly', 'آخر يوم في الشهر: تقرير الجودة الشهري'], ['remind', 'كل صباح: تذكير بالإجراءات التصحيحية التي تستحق اليوم أو غداً']].map(([k, l]: any) => `<label class="pchk"><input type="checkbox" class="aiAu" value="${k}" ${au[k] ? 'checked' : ''}><span>${l}</span></label>`).join('')}
          <div class="fgrid" style="margin-top:8px"><label class="fld">ساعة التقارير (بتوقيت السعودية)<select id="aiHr">${[18,19,20,21,22,23].map((h?: any) => `<option value="${h}" ${(Number(c.hour) || 21) === h ? 'selected' : ''}>${h - 12}:00 مساءً</option>`).join('')}</select></label>
            <label class="fld full">تُرسل التقارير إلى (إيميل في كل سطر، فارغ = مستلمو الملخص اليومي)<textarea id="aiTo" rows="2" class="mail" dir="ltr">${esc((c.to || ([] as any[])).join('\n'))}</textarea></label></div>
          <div class="row-btns" style="margin-top:8px">${[['daily', 'تجربة التقرير اليومي'], ['weekly', 'تجربة المقارنة الأسبوعية'], ['monthly', 'تجربة التقرير الشهري'], ['remind', 'تجربة التذكير']].map(([k, l]: any) => `<button class="btn sm" data-act="aic-test" data-k="${k}">${icon('mail')}${l}</button>`).join('')}</div><p class="note" id="aiTs"></p>
          <p class="note">المهام المجدولة تحتاج «كود خدمة الرسائل» الأحدث ومفتاح Gemini (أو Claude) في خدمة الرسائل، والتذكير يُرسل لمستلمي التصعيد ومديري الفندق.</p></section>
        <section class="card"><h2>${icon('lock')}الخصوصية والصلاحيات</h2><ul class="aic-ul"><li>يُرسل للذكاء الاصطناعي أرقام مجمّعة فقط: لا أسماء نزلاء ولا جوالات ولا نصوص الشكاوى.</li><li>صلاحياته: قراءة الأرقام وتحليلها وكتابة التقارير واقتراح الإجراءات. لا يحذف ولا يعدّل نتائج الجولات ولا يغلق الملاحظات.</li><li>كل توصية تتحول لإجراء تصحيحي فقط بعد اعتمادك وحفظ النموذج.</li><li>كل عملية محفوظة في «سجل العمليات».</li></ul></section>
        <div class="mfoot"><button class="btn pri" data-act="aic-save">حفظ الإعدادات</button></div>`;
    }
}
export async function aicAsk(q?: any){
  if (AIC.busy) return; AIC.busy = 'chat'; AIC.chat.push({ q }); updateView(); aiChatPaint();
  try { const r = await aicRun('qm', q); AIC.chat.push({ r }); } catch (e){ AIC.chat.push({ err:'تعذّر الحصول على إجابة الآن: ' + (e?.message && /[؀-ۿ]/.test(e.message) ? e.message : aiErrMsg(e)) + ' — لوحة الأرقام تعمل كالمعتاد.' }); }
  finally { AIC.busy = ''; updateView(); aiChatPaint(); }
}
export async function aicAgent(k?: any){
  if (AIC.busy) return; AIC.busy = k; updateView();
  try { AIC.out[k] = await aicRun(k); } catch (e){ toast('تعذّر التحليل الآن: ' + (e?.message && /[؀-ۿ]/.test(e.message) ? e.message : aiErrMsg(e))); }
  finally { AIC.busy = ''; updateView(); }
}
export const aicRecBtns = (id?: any, i?: any) => `<button class="btn sm pri" data-act="aic-ok" data-id="${id}" data-i="${i}">${icon('check')}اعتماد ← إجراء تصحيحي</button>${can('training') ? `<button class="btn sm" data-act="aic-ok" data-as="trn" data-id="${id}" data-i="${i}">${icon('today')}← تدريب</button>` : ''}<button class="btn sm" data-act="aic-ok" data-as="sop" data-id="${id}" data-i="${i}">${icon('book')}← تحديث SOP</button><button class="btn sm" data-act="aic-no" data-id="${id}" data-i="${i}">رفض</button>`;
export async function aicRec(id?: any, i?: any, ok?: any, as: any = ''){
  const r = find('ailog', id) || Object.values(AIC.out).find((x?: any) => x.id === id) || AIC.chat.map((m?: any) => m.r).find((x?: any) => x?.id === id); if (!r) return;
  const recs = (r.recommendations || ([] as any[])).map((x?: any, j?: any) => j === Number(i) ? { ...x, st:ok ? 'ok' : 'no', ...(ok && as ? { as } : {}), decidedBy:ST.ME.name || '', decidedAt:new Date().toISOString() } : x);
  try { const { id:_i, ...rest } = r; await save('ailog', id, { ...rest, recommendations:recs }); } catch {} r.recommendations = recs;
  if (!ok){ toast('رُفضت التوصية'); updateView(); return; }
  const x = recs[i], h = hotels().find((h?: any) => x.hotel && (h.name === x.hotel || x.hotel.includes(h.name))) || (AIC.hotel ? { id:AIC.hotel } : hotels()[0]);
  if (as === 'trn'){ followTrn({ hotel:h?.id, dept:x.dept, topic:x.title, note:x.why || '', aiRef:id }); return; }
  if (as === 'sop'){ followSop({ hotel:h?.id, dept:x.dept, text:`${x.title}${x.why ? ' — ' + x.why : ''}`, aiRef:id }); return; }
  const nextNo = S.capa.reduce((m?: any, a?: any) => Math.max(m, Number(a.no) || 0), 0) + 1, days = Math.min(60, Math.max(1, Number(x.days) || 7));
  capaForm({ no:nextNo, hotel:h?.id, source:/شكو|نزيل|تقييم/.test(r.agentName) ? 'شكوى' : 'جولة', dept:x.dept, observation:`${x.title}${x.why ? ' — ' + x.why : ''}`.slice(0, 500), due:ymd(addDays(G.NOW, days)), status:'مفتوحة', aiRef:id });
}

/* ---------- AI phase 2: automatic analysis of new records (runs quietly in the quality manager's session when
   «عند تسجيل شكوى أو ملاحظة» is on). It only ADDS a suggestion field (ai / aiClose) to the record: the original entry, the
   inspection result and the status are never changed, and nothing is closed without the quality manager. ---------- */
export const AIQ: Record<string, any> = { busy:false, done:new Set(), fails:0, runs:0, last:'' };
export const aiAutoOn = () => aiOn() && !!aiCfg().auto?.onEvent && ST.ROLE === 'quality' && !ST.DEMO;
export const aiRedact = (t?: any) => String(t || '').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[بريد]').replace(/\+?\d[\d\s-]{6,}\d/g, '[رقم]').slice(0, 700);
export const AI_SEV: any[] = ['منخفضة', 'متوسطة', 'عالية', 'حرجة'];
export const aiJson = (raw?: any) => { try { return JSON.parse(raw); } catch { return JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)); } };
export async function aiPhotoParts(ids?: any, n: any = 2){ const out: any[] = []; for (const id of (ids || ([] as any[])).slice(-n)){ const d = await loadPhotoData(id); if (d && d !== PIXEL && /^data:image\//.test(d)) out.push({ inlineData:{ mimeType:d.slice(5, d.indexOf(';')), data:d.split(',')[1] } }); } return out; }
export function aiqNext(){
  const since = ymd(addDays(G.NOW, -3)), seen = (k?: any) => AIQ.done.has(k), recent = (x?: any) => inPilot(x.hotel) && String(x.createdAt || x.datetime || x.finishedAt || '').slice(0, 10) >= since;
  const cl = S.capa.find((a?: any) => a.status !== 'مغلقة' && inPilot(a.hotel) && (a.afterPhotos || ([] as any[])).length && !a.aiClose && !seen('k' + a.id)); if (cl) return ['close', cl];
  const c = S.complaints.find((c?: any) => !c.ai && recent(c) && (c.description || '').trim().length > 5 && !seen('c' + c.id)); if (c) return ['complaint', c];
  const f = S.capa.find((a?: any) => !a.ai && a.status !== 'مغلقة' && recent(a) && (a.observation || '').trim().length > 5 && !seen('f' + a.id)); if (f) return ['finding', f];
  const au = S.audits.find((a?: any) => a.status === 'مكتملة' && !a.ai && recent(a) && !seen('a' + a.id)); if (au) return ['audit', au];
  return null;
}
export async function aiqJob(kind?: any, x?: any){
  const base = 'اكتب بالعربية الواضحة، واعتمد فقط على المعطيات المرفقة، ولا تذكر أسماء أشخاص. أعد JSON فقط.';
  if (kind === 'complaint'){
    const j = aiJson(await aiGenerate([`أنت محلل شكاوى نزلاء في فندق. ${base}
الشكوى: نوعها المسجّل «${x.category || '—'}»، القسم المسجّل «${x.dept || '—'}»، الوصف: «${aiRedact(x.description)}»${x.action ? `، الإجراء المتخذ: «${aiRedact(x.action)}»` : ''}.
الأنواع المتاحة: ${REQ_TYPES.map((r?: any) => r[0]).join('، ')}. الأقسام: ${DEPTS.join('، ')}.
{"category":"أنسب نوع من القائمة","dept":"أنسب قسم من القائمة","severity":"${AI_SEV.join('|')}","rootCause":"السبب المحتمل في جملة","action":"الإجراء التصحيحي المقترح","prevent":"إجراء وقائي يمنع تكرارها"}`]));
    return { category:String(j.category || ''), dept:String(j.dept || ''), severity:AI_SEV.includes(j.severity) ? j.severity : '', rootCause:String(j.rootCause || ''), action:String(j.action || ''), prevent:String(j.prevent || '') };
  }
  if (kind === 'finding'){
    const ph = await aiPhotoParts(x.photos);
    const j = aiJson(await aiGenerate([`أنت مدقق جودة فندقي. ${base}
ملاحظة من جولة تفتيش: «${aiRedact(x.observation)}»، القسم «${x.dept || '—'}»${ph.length ? '، والصور المرفقة لها' : ''}.
{"severity":"${AI_SEV.join('|')}","standard":"معيار الجودة الفندقي العام المرتبط (اقتراح، بدون أرقام بنود نظامية لا تعرفها)","action":"الإجراء التصحيحي المحدد","prevent":"الإجراء الوقائي","days":عدد أيام المعالجة المقترح حسب الخطورة,"dept":"القسم المسؤول من: ${DEPTS.join('، ')}","photo":"ماذا يظهر في الصورة باختصار، أو فارغ"}`, ...ph]));
    return { severity:AI_SEV.includes(j.severity) ? j.severity : '', standard:String(j.standard || ''), action:String(j.action || ''), prevent:String(j.prevent || ''), days:Math.min(60, Math.max(0, Number(j.days) || 0)), dept:String(j.dept || ''), photo:String(j.photo || ''), photos:ph.length };
  }
  if (kind === 'close'){
    const before = await aiPhotoParts(x.photos, 2), after = await aiPhotoParts(x.afterPhotos, 2);
    const j = aiJson(await aiGenerate([`أنت مراجع أدلة إغلاق الإجراءات التصحيحية. ${base}
الملاحظة: «${aiRedact(x.observation)}». ${x.deptNote ? `رد القسم: «${aiRedact(x.deptNote)}». ` : ''}الصور: أولاً ${before.length} صورة قبل الإصلاح، ثم ${after.length} صورة بعد الإصلاح.
قارن واحكم: هل تُظهر صور «بعد» أن الملاحظة عولجت فعلاً؟ {"verdict":"accept|recheck","reason":"السبب في جملة أو جملتين","confidence":"عالية|متوسطة|منخفضة"}`, ...before, ...after]));
    return { verdict:j.verdict === 'accept' ? 'accept' : 'recheck', reason:String(j.reason || ''), confidence:String(j.confidence || ''), before:before.length, after:after.length };
  }
  if (kind === 'audit'){
    let fails: any[] = []; try { let q = ST.DB.collection('auditItems').where('auditId', '==', x.id); if (ST.MYHOTELS.length) q = q.where('hotel', 'in', ST.MYHOTELS.slice(0, 30)); fails = (await q.get()).docs.map((d?: any) => d.data()).filter((i?: any) => i.result === 'غير مطابق'); } catch {}
    const j = aiJson(await aiGenerate([`أنت مدقق جودة فندقي. ${base}
جولة «${x.title}» في ${hName(x.hotel)}${x.room ? `، غرفة ${x.room}` : ''}: النتيجة ${x.pct}%، غير المطابق ${x.fail || 0} من ${x.total || 0}${x.critFail ? `، منها ${x.critFail} بند حرج` : ''}.
البنود غير المطابقة: ${fails.slice(0, 40).map((i?: any) => `«${i.item}»${i.note ? ` (${aiRedact(i.note).slice(0, 120)})` : ''} — ${i.dept || ''}`).join('؛ ') || 'لا يوجد'}.
{"summary":"تقييم الجولة في جملتين","severity":"${AI_SEV.join('|')}","patterns":["نمط متكرر أو سبب مشترك"],"actions":[{"t":"إجراء محدد","dept":"القسم","days":7}]}`]));
    return { summary:String(j.summary || ''), severity:AI_SEV.includes(j.severity) ? j.severity : '', patterns:(j.patterns || ([] as any[])).map(String).slice(0, 6), actions:(j.actions || ([] as any[])).slice(0, 6).map((a?: any) => ({ t:String(a.t || ''), dept:String(a.dept || ''), days:Number(a.days) || 7 })) };
  }
}
export async function aiqScan(){
  if (!aiAutoOn() || AIQ.busy || AIQ.fails >= 3 || AIQ.runs >= 40) return;
  const nx = aiqNext(); if (!nx) return; const [kind, x] = nx, key = ({ close:'k', complaint:'c', finding:'f', audit:'a' } as any)[(kind as any)] + (x as any).id;
  AIQ.busy = true; AIQ.done.add(key);
  try { const r = await aiqJob(kind, x), at = new Date().toISOString(), col = kind === 'complaint' ? 'complaints' : kind === 'audit' ? 'audits' : 'capa';
    await patch(col, (x as any).id, kind === 'close' ? { aiClose:{ ...r, at } } : { ai:{ ...r, at } }); AIQ.runs++; AIQ.fails = 0; AIQ.last = at;
    const ag = ({ complaint:['gx', 'محلل تجربة النزلاء والشكاوى'], finding:['aud', 'مدقق الجودة الذكي'], close:['capa', 'مدير الإجراءات التصحيحية الذكي'], audit:['aud', 'مدقق الجودة الذكي'] } as any)[(kind as any)];
    const what = ({ complaint:'تحليل شكوى جديدة', finding:'تحليل ملاحظة جديدة', close:'مراجعة دليل إغلاق', audit:'تحليل جولة مكتملة' } as any)[(kind as any)];
    try { await save('ailog', newId('ai'), { agent:ag[0], agentName:ag[1], auto:true, kind, ref:{ col, id:(x as any).id }, hotel:(x as any).hotel || '', scope:hName((x as any).hotel), question:what, summary:kind === 'close' ? `${r.verdict === 'accept' ? 'مقترح: قبول الإغلاق' : 'مقترح: إعادة الفحص'} — ${r.reason}` : kind === 'audit' ? r.summary : [r.severity && `الخطورة: ${r.severity}`, r.action].filter(Boolean).join(' — '),
      findings:[], recommendations:[], at, by:ST.ME.id || '', byName:'تلقائي' }); } catch {}
  } catch (e){ AIQ.fails++; console.warn('ai auto', kind, e); }
  finally { AIQ.busy = false; setTimeout(aiqScan, 2500); }
}
// the suggestion boxes shown next to the record
export function aiBox(x?: any, kind?: any){
  const a = kind === 'close' ? x.aiClose : x.ai; if (!a) return '';
  const col = kind === 'complaint' ? 'complaints' : kind === 'audit' ? 'audits' : 'capa', fbk = kind === 'close' ? 'aiClose' : 'ai';
  const head = `<div class="ai-box-h">${icon('focus')}<b>${kind === 'close' ? 'مراجعة الذكاء الاصطناعي لدليل الإغلاق' : 'اقتراح الذكاء الاصطناعي'}</b><small class="note">للاسترشاد فقط · ${esc(fDateY(String(a.at || '').slice(0, 10)))}</small>${fbBtns(col, x.id, fbk, a.fb)}</div>`;
  if (kind === 'close') return `<div class="ai-box ${a.verdict === 'accept' ? 'ok' : 'warn'}">${head}<p><span class="pill ${a.verdict === 'accept' ? 'ok' : 'warn'}">${a.verdict === 'accept' ? 'مقترح: قبول الإغلاق' : 'مقترح: إعادة الفحص'}</span>${a.confidence ? ` <small class="note">الثقة: ${esc(a.confidence)}</small>` : ''}</p><p>${esc(a.reason)}</p><small class="note">القرار لكِ: الإغلاق لا يتم إلا بزر «إغلاق».</small></div>`;
  if (kind === 'audit') return `<div class="ai-box">${head}<p>${esc(a.summary)}${a.severity ? ` <span class="pill ${/حرجة|عالية/.test(a.severity) ? 'bad' : 'neu'}">${esc(a.severity)}</span>` : ''}</p>${a.patterns?.length ? `<ul class="aic-ul">${a.patterns.map((p?: any) => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}${a.actions?.length ? `<ul class="aic-ul">${a.actions.map((p?: any) => `<li><b>${esc(p.t)}</b> <small class="note">${esc([p.dept, p.days ? `خلال ${p.days} يوم` : ''].filter(Boolean).join(' · '))}</small></li>`).join('')}</ul>` : ''}</div>`;
  return `<div class="ai-box">${head}<div class="ud-rows">${a.category ? kvRow('النوع المقترح', esc(a.category)) : ''}${a.dept ? kvRow('القسم المقترح', esc(a.dept)) : ''}${a.severity ? kvRow('الخطورة', esc(a.severity)) : ''}${a.standard ? kvRow('المعيار المرتبط', esc(a.standard)) : ''}${a.rootCause ? kvRow('السبب المحتمل', esc(a.rootCause)) : ''}${a.action ? kvRow('الإجراء المقترح', esc(a.action)) : ''}${a.prevent ? kvRow('الإجراء الوقائي', esc(a.prevent)) : ''}${a.days ? kvRow('مدة المعالجة', `خلال ${a.days} يوم`) : ''}${a.photo ? kvRow('ما في الصورة', esc(a.photo)) : ''}</div></div>`;
}

/* ---------- phase 4: the pilot. settings/ai.pilot = { hotels:[ids], since } limits the automatic analysis, the scheduled AI reports and
   the reminders to the pilot hotels; the quality manager rates each suggestion (fb: ok / bad) and the agreement is also measured from what
   was actually done (the category kept, the closure decision). «تعميم» removes the limit. ---------- */
export const aiPilot = () => { const p = aiCfg().pilot; return p && (p.hotels || ([] as any[])).length ? p : null; };
export const inPilot = (hid?: any) => { const p = aiPilot(); return !p || p.hotels.includes(hid); };
export function pilotStats(){
  const p = aiPilot(), since = p?.since || ymd(addDays(G.NOW, -14)), hs = p ? p.hotels : hotels().map((h?: any) => h.id), inP = (x?: any) => hs.includes(x.hotel) && String(x.ai?.at || x.aiClose?.at || '').slice(0, 10) >= since;
  const C = S.complaints.filter((c?: any) => c.ai && inP(c)), F = S.capa.filter((a?: any) => a.ai && inP(a)), K = S.capa.filter((a?: any) => a.aiClose && hs.includes(a.hotel) && String(a.aiClose.at || '').slice(0, 10) >= since), A = S.audits.filter((a?: any) => a.ai && inP(a));
  const fbAll = [...C.map((x?: any) => x.ai.fb), ...F.map((x?: any) => x.ai.fb), ...K.map((x?: any) => x.aiClose.fb), ...A.map((x?: any) => x.ai.fb)].filter(Boolean);
  const catAgree = C.filter((c?: any) => c.ai.category), catOk = catAgree.filter((c?: any) => c.ai.category === c.category).length;
  const deptAgree = C.filter((c?: any) => c.ai.dept), deptOk = deptAgree.filter((c?: any) => c.ai.dept === c.dept).length;
  const closeDec = K.filter((a?: any) => a.status === 'مغلقة' || a.reopenedAt), closeOk = closeDec.filter((a?: any) => (a.aiClose.verdict === 'accept') === (a.status === 'مغلقة' && !a.reopenedAt)).length;
  const logs = aicLog().filter((x?: any) => String(x.at || '').slice(0, 10) >= since), recs = logs.flatMap((r?: any) => r.recommendations || ([] as any[]));
  return { p, since, days:dayDiff(today(), since) + 1, hs, n:{ complaints:C.length, findings:F.length, closures:K.length, audits:A.length }, fb:{ ok:fbAll.filter((x?: any) => x === 'ok').length, bad:fbAll.filter((x?: any) => x === 'bad').length },
    cat:[catOk, catAgree.length], dept:[deptOk, deptAgree.length], close:[closeOk, closeDec.length], sched:logs.filter((x?: any) => x.auto && ['daily', 'weekly', 'monthly'].includes(x.kind)).length,
    recs:{ ok:recs.filter((x?: any) => x.st === 'ok').length, no:recs.filter((x?: any) => x.st === 'no').length, pending:recs.filter((x?: any) => x.st === 'pending').length }, runs:logs.length };
}
export function pilotTab(){
  const P = pilotStats(), pc = ([a, b]: any) => b ? `${Math.round(a / b * 100)}% <small class="note">(${a} من ${b})</small>` : '—', fbT = P.fb.ok + P.fb.bad;
  const steps: any[] = [['اختيار فندق التجربة', !!P.p], ['تفعيل التحليل التلقائي والمهام المجدولة', !!aiCfg().auto?.onEvent && (aiCfg().auto?.daily || aiCfg().auto?.weekly)], ['أسبوعان من التشغيل', P.p && P.days >= 14],
    ['التحقق من دقة النتائج (30 تقييماً على الأقل)', fbT >= 30], ['مراجعة الصلاحيات والأمان', !!aiCfg().secReviewAt], ['معالجة الملاحظات', !!aiCfg().notesDoneAt], ['التعميم على كل الفنادق', !!aiCfg().rolledOutAt]];
  return `<section class="card"><h2>${icon('flag')}تجربة الذكاء الاصطناعي${P.p ? `<span class="meta">${esc(P.p.hotels.map(hName).join('، '))} · من ${esc(fDateY(P.since))} · اليوم ${P.days} من 14</span>` : ''}</h2>
      ${P.p ? '' : `<div class="alert warn">${icon('alert')}<div><b>لم يُحدد فندق التجربة</b>التحليل التلقائي والتقارير المجدولة تعمل الآن على كل الفنادق.</div></div>`}
      <div class="fgrid"><label class="fld">فندق التجربة<select id="pl_h"><option value="">— كل الفنادق (بدون تجربة) —</option>${hOpts(P.p?.hotels?.[0] || '')}</select></label>
        <label class="fld">بداية التجربة<input type="date" id="pl_s" value="${esc(P.p?.since || today())}"></label></div>
      <div class="mfoot" style="justify-content:flex-start"><button class="btn pri" data-act="pl-save">${icon('check')}حفظ التجربة</button>${P.p ? `<button class="btn gold" data-act="pl-roll">${icon('repeat')}تعميم على كل الفنادق</button>` : ''}</div>
      <p class="note">أثناء التجربة: التحليل التلقائي للشكاوى والملاحظات وأدلة الإغلاق والجولات، والتقارير المجدولة، والتذكيرات، تعمل لفندق التجربة فقط. لوحة الأرقام والتقارير اليدوية تبقى لكل الفنادق.</p></section>
    <section class="kpis aic-k"><div class="card kpi"><span class="v num">${P.n.complaints + P.n.findings + P.n.closures + P.n.audits}</span><span class="l">تحليل تلقائي</span><small class="note">${P.n.complaints} شكوى · ${P.n.findings} ملاحظة · ${P.n.closures} إغلاق · ${P.n.audits} جولة</small></div>
      <div class="card kpi ${fbT ? (P.fb.ok / fbT >= .8 ? 'ok' : 'warn') : ''}"><span class="v num">${fbT ? Math.round(P.fb.ok / fbT * 100) + '%' : '—'}</span><span class="l">دقة حسب تقييمك</span><small class="note">${P.fb.ok} صحيح · ${P.fb.bad} خطأ</small></div>
      <div class="card kpi"><span class="v num">${P.sched}</span><span class="l">تقارير مجدولة أُرسلت</span></div><div class="card kpi"><span class="v num">${P.recs.ok}/${P.recs.ok + P.recs.no + P.recs.pending}</span><span class="l">توصيات معتمدة</span><small class="note">${P.recs.no} مرفوضة · ${P.recs.pending} بانتظارك</small></div></section>
    <section class="card"><h2>${icon('check')}التحقق من الدقة</h2><div class="tbl-wrap"><table class="sla-t"><thead><tr><th>المقياس</th><th>التطابق</th><th>طريقة القياس</th></tr></thead><tbody>
      <tr><td>نوع الشكوى</td><td class="num">${pc(P.cat)}</td><td>النوع المقترح = النوع المحفوظ في الشكوى</td></tr><tr><td>القسم المسؤول</td><td class="num">${pc(P.dept)}</td><td>القسم المقترح = القسم المحفوظ</td></tr>
      <tr><td>قرار الإغلاق</td><td class="num">${pc(P.close)}</td><td>اقتراح «قبول/إعادة فحص» = ما قررتِه فعلاً</td></tr><tr><td>تقييمك للاقتراحات</td><td class="num">${fbT ? pc([P.fb.ok, fbT]) : '—'}</td><td>زر 👍 / 👎 في كل صندوق اقتراح</td></tr></tbody></table></div>
      <p class="note">الهدف قبل التعميم: 80% فأكثر في الدقة، و30 تقييماً على الأقل.</p></section>
    <section class="card"><h2>${icon('list')}خطوات المرحلة الرابعة</h2>${steps.map(([t, ok]: any, i?: any) => `<div class="aic-rec ${ok ? 'ok' : ''}"><div><b>${i + 1}. ${esc(t)}</b></div><span class="row-btns">${ok ? '<span class="pill ok">تم</span>' : i === 4 ? `<button class="btn sm" data-act="pl-step" data-k="secReviewAt">تمت المراجعة</button>` : i === 5 ? `<button class="btn sm" data-act="pl-step" data-k="notesDoneAt">تمت المعالجة</button>` : '<span class="pill neu">لم يكتمل</span>'}</span></div>`).join('')}
      <details class="aic-det"><summary>نتيجة مراجعة الصلاحيات والأمان</summary><ul class="aic-ul">
        <li>مركز الذكاء الاصطناعي وسجل عملياته وإعداداته: لمدير الجودة (والسجل لمسؤول النظام)، مطبّق على الخادم.</li>
        <li>الذكاء الاصطناعي يضيف اقتراحاً فقط (حقل منفصل)، ولا يحذف ولا يعدّل الشكوى أو نتيجة الجولة أو حالة الإجراء، ولا يغلق شيئاً.</li>
        <li>التوصية تتحول لإجراء تصحيحي فقط بعد اعتمادك وحفظ النموذج.</li>
        <li>يُرسل للذكاء الاصطناعي أرقام مجمّعة، ونص الشكوى أو الملاحظة بعد حذف الجوالات والإيميلات، وصور الملاحظة عند تحليلها. لا تُرسل أسماء النزلاء أو جوالاتهم من السجلات.</li>
        <li>التقارير المعتمدة تظهر لكل مدير بحسب فنادقه فقط (مطبّق على الخادم).</li>
        <li>زر الإيقاف في الإعدادات يوقف كل عمليات الذكاء الاصطناعي، وتبقى المنصة تعمل.</li></ul></details></section>`;
}
export const fbBtns = (col?: any, id?: any, key?: any, cur?: any) => !id || ST.ROLE !== 'quality' ? '' : `<span class="ai-fb">${cur ? `<small class="note">${cur === 'ok' ? 'قيّمتِه صحيحاً' : 'قيّمتِه خطأ'}</small>` : '<small class="note">هل الاقتراح صحيح؟</small>'}<button type="button" class="${cur === 'ok' ? 'on' : ''}" data-act="ai-fb" data-col="${col}" data-id="${esc(id)}" data-key="${key}" data-v="ok" aria-label="صحيح">👍</button><button type="button" class="${cur === 'bad' ? 'on' : ''}" data-act="ai-fb" data-col="${col}" data-id="${esc(id)}" data-key="${key}" data-v="bad" aria-label="خطأ">👎</button></span>`;
