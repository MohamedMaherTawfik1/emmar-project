/* eslint-disable @typescript-eslint/no-explicit-any */
/*
 * «جولات التدقيق»: audit rounds in one place.
 *
 * Moved from the legacy app.legacy.js (tools/carve.cjs) and still loosely typed (tsconfig.core.json): parameters
 * are `any`, and `as any` marks the places that need a real type.
 */

import { S } from '../data/collections';
import { state as ST } from '../data/session';
import { can, canSee } from './accounts';
import { monthName } from './domain';
import { esc, icon, pad, today } from './format';
import { inM } from './kpi';
import { SOP_REDO, SOP_TARGET, sopPct } from './rounds';
import { G } from './state';

/* ---------- «جولات التدقيق»: one place for audit rounds — the schedule with target departments, the results and violations,
   the corrective actions with owner and due date, and closure follow-up per department. The training manager sees the SOP audits. ---------- */
export const AUR: Record<string, any> = { tab:'s', hotel:'', dept:'', m:'', kind:'' };
// «تدقيق تطبيق الـSOP»: the training manager always; the quality manager by choosing it
export const aurSopOnly = () => (!canSee('rounds') && canSee('sop')) || AUR.kind === 'sop';
export const aurCl = (id?: any) => S.checklists.find((c?: any) => c.id === id);
// each person who carries out rounds sees their own rounds (two assistants or two managers of a hotel each see theirs);
// the quality manager and the training manager see all, and a department that only views results sees its department's
export const ownRounds = () => !['quality', 'admin'].includes(ST.ROLE) && can('rounds') && !can('training');
export const aurAudits = () => S.audits.filter((a?: any) => a.status === 'مكتملة' && (!ownRounds() || a.by === ST.ME.id) && (!aurSopOnly() || a.kind === 'sop') && (!AUR.hotel || a.hotel === AUR.hotel) && (!AUR.dept || (a.dept || '') === AUR.dept) && (!AUR.m || inM(a.date, AUR.m)));
export const aurCapa = () => { const ids = new Set(S.audits.filter((a?: any) => !aurSopOnly() || a.kind === 'sop').map((a?: any) => a.id));
  return S.capa.filter((c?: any) => (c.auditId ? ids.has(c.auditId) : !aurSopOnly() && (c.walkId || /جولة|تدقيق/.test(c.source || ''))) && (!AUR.hotel || c.hotel === AUR.hotel) && (!AUR.dept || (c.dept || '') === AUR.dept) && (!AUR.m || inM(c.createdAt || c.date, AUR.m))); };
// compliance per job for the last 6 months (was in «متابعة SOP»)
export function sopMatrixHtml(A?: any){
  const m = today().slice(0, 7), months: any[] = []; for (let i = 5; i >= 0; i--){ const d = new Date(G.NOW.getFullYear(), G.NOW.getMonth() - i, 1); months.push(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`); }
  const roles: any[] = [...new Set(A.map((a?: any) => a.role || a.title).filter(Boolean))];
  const cell = (v?: any) => v == null ? '<td class="num" style="color:var(--muted)">—</td>' : `<td class="num"><span class="pill ${v >= SOP_TARGET ? 'ok' : v >= SOP_REDO ? 'warn' : 'bad'}">${v}%</span></td>`;
  const mat = roles.map((rl?: any) => { const l = A.filter((a?: any) => (a.role || a.title) === rl); return { rl, vals:months.map((mm?: any) => sopPct(l.filter((a?: any) => inM(a.date, mm)))), cur:sopPct(l.filter((a?: any) => inM(a.date, m))) }; }).sort((a?: any, b?: any) => (a.cur ?? 101) - (b.cur ?? 101));
  const weak = mat.filter((x?: any) => x.cur != null && x.cur < SOP_TARGET);
  return `${weak.length ? `<div class="alert warn">${icon('alert')}<div><b>وظائف تحت هدف الالتزام هذا الشهر: ${weak.slice(0, 3).map((x?: any) => `${esc(x.rl)} <span class="num">${x.cur}%</span>`).join('، ')}</b>يُنصح بجلسة تدريب على الإجراء ثم إعادة التدقيق.</div></div>` : ''}
    <section class="card"><h2>${icon('chart')}الالتزام لكل وظيفة شهراً بشهر<span class="meta">الهدف ${SOP_TARGET}% · إعادة التدقيق تحت ${SOP_REDO}%</span></h2>${mat.length ? `<div class="tbl-wrap"><table class="sla-t"><thead><tr><th>الوظيفة</th>${months.map((mm?: any) => `<th>${esc(monthName(mm))}</th>`).join('')}</tr></thead><tbody>${mat.map((x?: any) => `<tr><td><b>${esc(x.rl)}</b></td>${x.vals.map(cell).join('')}</tr>`).join('')}</tbody></table></div>` : '<div class="empty">لا توجد تدقيقات SOP مكتملة بعد.</div>'}</section>`;
}
