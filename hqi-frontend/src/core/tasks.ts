/* eslint-disable @typescript-eslint/no-explicit-any */
/*
 * Periodic tasks and personal tasks.
 *
 * Moved from the legacy app.legacy.js (tools/carve.cjs) and still loosely typed (tsconfig.core.json): parameters
 * are `any`, and `as any` marks the places that need a real type.
 */

import { weekSun } from './reports';
import { find } from './events';
import { S } from '../data/collections';
import { state as ST } from '../data/session';
import { L, dayDiff, fDate, fDateY } from './base';
import { WEEKDAYS, monthName } from './domain';
import { esc, icon, pad, today, ymd } from './format';
import { shiftMonth } from './kpi';
import { VIEWS, viewAllowed } from './nav';
import { G } from './state';

/* ---------- periodic tasks ---------- */
export const addDays = (d?: any, n?: any) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
export const isWork = (d?: any) => d.getDay() !== 5 && d.getDay() !== 6;
export function nthWeekday(y?: any, m?: any, wd?: any, last?: any){
  if (last){ const d = new Date(y, m + 1, 0); while (d.getDay() !== wd) d.setDate(d.getDate() - 1); return d; }
  const d = new Date(y, m, 1); while (d.getDay() !== wd) d.setDate(d.getDate() + 1); return d;
}
export const PERIODIC: any[] = [
  { key:'monthly-report', title:'إعداد التقرير الشهري وإرساله', when:'أول خميس من الشهر', axis:'التقارير', out:'تقرير شهري لكل فندق (PDF)', go:'reports', rep:'monthly' },
  { key:'kpi-update', title:'تحديث مؤشرات الأداء الشهرية', when:'آخر أحد من الشهر', axis:'المؤشرات', out:'مؤشرات الشهر محدّثة', go:'kpi' },
  { key:'training-needs', title:'تحديد الاحتياجات التدريبية للشهر القادم', when:'منتصف الشهر', axis:'التدريب', out:'خطة تدريب الشهر القادم', go:'training' },
  { key:'managers-meeting', title:'اجتماع مديري الفنادق الشهري', when:'آخر خميس من الشهر', axis:'التواصل', out:'محضر الاجتماع وقرارات المتابعة', go:'kpi' },
  { key:'quarterly-report', title:'إعداد التقرير الربع سنوي', when:'الأسبوع الأول بعد نهاية الربع', axis:'التقارير', out:'تقرير الربع للإدارة', go:'reports', rep:'monthly' }
];
export function periodicOn(d?: any){
  const y = d.getFullYear(), m = d.getMonth(), ds = ymd(d), mk = `${y}-${pad(m+1)}`, out: any[] = [];
  if (!isWork(d)) return out;
  const P = (k?: any) => PERIODIC.find((p?: any) => p.key === k);
  if (ymd(nthWeekday(y, m, 4)) === ds) out.push({ ...P('monthly-report'), period: mk, title:`إعداد التقرير الشهري لشهر ${monthName(shiftMonth(mk, -1))} وإرساله` });
  if (ymd(nthWeekday(y, m, 0, true)) === ds) out.push({ ...P('kpi-update'), period: mk });
  let mid = new Date(y, m, 15); while (!isWork(mid)) mid = addDays(mid, 1);
  if (ymd(mid) === ds) out.push({ ...P('training-needs'), period: mk });
  if (ymd(nthWeekday(y, m, 4, true)) === ds) out.push({ ...P('managers-meeting'), period: mk });
  if (m % 3 === 0 && d.getDate() <= 7){
    const q = m === 0 ? 4 : m/3, qy = m === 0 ? y - 1 : y;
    out.push({ ...P('quarterly-report'), period:`${qy}-Q${q}`, title:`إعداد التقرير الربع سنوي (الربع ${(['','الأول','الثاني','الثالث','الرابع'] as any)[q]} ${qy})`, window:true });
  }
  return out;
}
export const perId = (p?: any) => `per_${p.key}_${p.period}`;
export function periodicCard(){
  const due = periodicOn(G.NOW);
  const upcoming: any[] = []; const seen = new Set(due.map(perId));
  for (let i = 1; i <= 75 && upcoming.length < 4; i++){
    const d = addDays(G.NOW, i);
    periodicOn(d).forEach((p?: any) => { if (!seen.has(perId(p)) && upcoming.length < 4){ seen.add(perId(p)); upcoming.push({ p, d }); } });
  }
  return `<h2>${icon('repeat')}المهام الدورية</h2>` + (due.length ? `<ul class="per-list">${due.map((p?: any) => { const t = find('tasks', perId(p)), done = !!t?.done;
      return `<li class="${done ? 'done' : ''}"><b>${esc(p.title)}</b><button class="donebtn ${done ? 'on' : ''}" data-act="ptask" data-k="${p.key}" data-p="${p.period}">${icon('check')}${done ? 'تمت' : 'تم'}</button>
        <small>${esc(p.when)} · المخرج: ${esc(p.out)} · <a href="#${p.go}" data-act="per-go" data-rep="${p.rep || ''}" style="color:var(--navy-ink)">فتح</a></small></li>`; }).join('')}</ul>`
    : `<p class="note" style="margin:0">لا توجد مهام دورية مستحقة اليوم.</p>`) +
    (upcoming.length ? `<div class="lbl" style="margin-top:14px">القادمة</div><ul class="upc">${upcoming.map(({p,d}: any) => `<li><span>${esc(p.title)}</span><span class="num">${esc(new Intl.DateTimeFormat(L,{ weekday:'short', day:'numeric', month:'short' }).format(d))}</span></li>`).join('')}</ul>` : '');
}

/* ---------- personal tasks: daily / weekly / monthly / yearly (every user) ---------- */
export const FREQ: Record<string, any> = { daily:'يومية', weekly:'أسبوعية', monthly:'شهرية', yearly:'سنوية', once:'مرة واحدة' };
export const MT: Record<string, any> = { tab:'today', arm:null };
export const MONTHS_AR: any[] = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
export function mtPeriod(t?: any, d: any = G.NOW){
  const y = d.getFullYear(), m = d.getMonth();
  if (t.freq === 'daily') return ymd(d);
  if (t.freq === 'weekly') return ymd(weekSun(d));
  if (t.freq === 'monthly') return `${y}-${pad(m+1)}`;
  if (t.freq === 'yearly') return String(y);
  return 'once';
}
export function mtDue(t?: any, d: any = G.NOW){
  const y = d.getFullYear(), m = d.getMonth();
  if (t.freq === 'daily') return ymd(d);
  if (t.freq === 'weekly') return ymd(addDays(weekSun(d), Number(t.wd) || 0));
  if (t.freq === 'monthly'){ const last = new Date(y, m + 1, 0).getDate(); return ymd(new Date(y, m, t.md === 'last' ? last : Math.min(Number(t.md) || 1, last))); }
  if (t.freq === 'yearly'){ const mm = (Number(t.ym) || 1) - 1, last = new Date(y, mm + 1, 0).getDate(); return ymd(new Date(y, mm, Math.min(Number(t.yd) || 1, last))); }
  return t.date || today();
}
export function mtState(t?: any){
  const done = !!(t.done || ({} as any))[mtPeriod(t)], due = mtDue(t), td = today();
  if (done) return { k:'done', due };
  if (due < td){
    const created = (t.createdAt || '').slice(0, 10);
    if ((created && due < created) || (t.freq === 'yearly' && dayDiff(td, due) > 30)){
      const y = G.NOW.getFullYear(), m = G.NOW.getMonth();
      const nx = t.freq === 'weekly' ? addDays(G.NOW, 7) : t.freq === 'monthly' ? new Date(y, m + 1, 1) : t.freq === 'yearly' ? new Date(y + 1, 0, 1) : G.NOW;
      return { k:'soon', due: t.freq === 'once' ? due : mtDue(t, nx) };
    }
    return { k:'late', due };
  }
  if (due === td) return { k:'today', due };
  return { k:'soon', due };
}
export function mtWhen(t?: any){
  const tm = t.time ? ` · ${t.time}${t.end ? '–' + t.end : ''}` : '';
  if (t.freq === 'daily') return `كل يوم${tm}`;
  if (t.freq === 'weekly') return `كل ${WEEKDAYS[Number(t.wd) || 0]}${tm}`;
  if (t.freq === 'monthly') return `${t.md === 'last' ? 'آخر يوم' : 'يوم ' + (t.md || 1)} من كل شهر${tm}`;
  if (t.freq === 'yearly') return `كل سنة في ${t.yd || 1} ${MONTHS_AR[(Number(t.ym) || 1) - 1]}${tm}`;
  return `${t.date ? fDateY(t.date) : ''}${tm}`;
}
export const myTasks = () => (S.mytasks || ([] as any[])).filter((t?: any) => t.owner === ST.ME.id);
export function mtRow(t?: any, manage?: any){
  const s = mtState(t), cls = ({ done:'ok', late:'bad', today:'warn', soon:'neu' } as any)[s.k];
  const lbl = ({ done:'تمت', late:'متأخرة', today: t.freq === 'daily' ? '' : 'اليوم', soon: t.freq === 'daily' ? '' : 'موعدها ' + fDate(s.due) } as any)[s.k];
  return `<li class="mt ${s.k === 'done' ? 'done' : ''}"><button class="donebtn ${s.k === 'done' ? 'on' : ''}" data-act="mt-done" data-id="${t.id}" aria-pressed="${s.k === 'done'}">${icon('check')}${s.k === 'done' ? 'تمت' : 'تم'}</button>
    <div class="mt-b"><b>${esc(t.title)}</b><small>${esc(mtWhen(t))}${t.note ? ' · ' + esc(t.note) : ''}${t.go && VIEWS[t.go] && viewAllowed(t.go) ? ` · <a href="#${t.go}">فتح ${esc(VIEWS[t.go].title)}</a>` : ''}</small></div>
    <span class="mt-r">${manage ? `<span class="chip">${FREQ[t.freq]}</span>` : lbl ? `<span class="pill ${cls}">${esc(lbl)}</span>` : ''}
      <button class="btn sm ghost" data-act="mt-edit" data-id="${t.id}" aria-label="تعديل">${icon('edit')}</button>
      <button class="btn sm ghost ${MT.arm === t.id ? 'danger' : ''}" data-act="mt-del" data-id="${t.id}" aria-label="حذف">${MT.arm === t.id ? 'تأكيد الحذف' : icon('trash')}</button></span></li>`;
}
