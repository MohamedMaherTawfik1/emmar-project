import type { ApiClient,Principal } from './api';
import { visibleTabs, type Tab } from './navigation';
export type GroupId='main'|'guest'|'inspection'|'actions'|'training'|'admin';
export const groups: {id:GroupId;ar:string;en:string;tabs:Tab[]}[]=[
 {id:'main',ar:'الرئيسية',en:'Overview',tabs:['home','me','dashboard','reports']},
 {id:'guest',ar:'آراء وشكاوى النزلاء',en:'Guest feedback',tabs:['complaints','reviews']},
 {id:'inspection',ar:'التدقيق والجولات الميدانية',en:'Inspections and walks',tabs:['inspections']},
 {id:'actions',ar:'التشغيل ومتابعة البلاغات',en:'Operations and follow-up',tabs:['capa']},
 {id:'training',ar:'التدريب',en:'Training',tabs:['training','trainingReports','sopAudits']},
 {id:'admin',ar:'الإدارة والإعدادات',en:'Administration',tabs:['users','roles','hotels','departments','files','audit']}
];
export function allowedGroups(me:Pick<Principal,'permissions'|'mustChange'>,sopEnabled=false){const allowed=visibleTabs(me,sopEnabled);return groups.map(g=>({...g,tabs:g.tabs.filter(t=>allowed.includes(t))})).filter(g=>g.tabs.length);}
type Complaint={status:string;slaStartedAt:string;slaMinutes:number};type Action={overdue:number|boolean};
export function countOverdueComplaints(rows:Complaint[],now=Date.now()){return rows.filter(c=>c.status==='open'&&Number.isFinite(Date.parse(c.slaStartedAt))&&now>Date.parse(c.slaStartedAt)+Number(c.slaMinutes)*60000).length;}
export function countOverdueActions(rows:Action[]){return rows.filter(x=>Number(x.overdue)===1).length;}
/** Only query sources the server has authorized; null means not loaded or unavailable. */
export async function sidebarCounts(api:Pick<ApiClient,'json'>,me:Pick<Principal,'permissions'|'mustChange'>){
 const permitted=(p:string)=>!me.mustChange&&me.permissions.includes(p);
 const [complaints,actions]=await Promise.allSettled([permitted('complaints.read')?api.json<Complaint[]>('/complaints'):Promise.resolve(null),permitted('capa.read')?api.json<Action[]>('/capa'):Promise.resolve(null)]);
 return {complaints:complaints.status==='fulfilled'&&complaints.value?countOverdueComplaints(complaints.value.data):null,capa:actions.status==='fulfilled'&&actions.value?countOverdueActions(actions.value.data):null};
}
