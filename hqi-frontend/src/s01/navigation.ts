import type { Principal } from './api';
export type Tab='home'|'dashboard'|'reports'|'reviews'|'capa'|'inspections'|'complaints'|'trainingReports'|'training'|'sopAudits'|'me'|'users'|'roles'|'hotels'|'departments'|'files'|'audit';
/** Navigation reflects the effective server-provided permissions, never a role name. */
export function visibleTabs(me:Pick<Principal,'mustChange'|'permissions'>,sopEnabled=false):Tab[]{
 if(me.mustChange)return ['me'];const can=(p:string)=>me.permissions.includes(p);
 return ['home','me',...(can('metrics.read')?['dashboard' as const]:[]),...(can('reports.read')?['reports' as const]:[]),...(sopEnabled&&can('sop.audit.read')?['sopAudits' as const]:[]),...(can('training.report.read')||can('training.report.submit')?['trainingReports' as const]:[]),...(can('training.plan.read')?['training' as const]:[]),...(can('reviews.read')?['reviews' as const]:[]),...(can('capa.read')?['capa' as const]:[]),...(can('inspections.read')||can('walks.read')?['inspections' as const]:[]),...(can('complaints.read')?['complaints' as const]:[]),...(can('users.read')?['users' as const]:[]),...(can('roles.read')?['roles' as const]:[]),...(can('hotels.read')?['hotels' as const]:[]),...(can('departments.read')?['departments' as const]:[]),...(can('files.read')||can('files.write')?['files' as const]:[]),...(can('audit.read')?['audit' as const]:[])];
}
