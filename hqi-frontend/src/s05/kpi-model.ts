export type Metrics={complaints:null|{total:number;open:number;closed:number;overdue:number;onTime:number;slaDenominator:number;slaPercent:number|null;recurringCount:number},inspections:null|{rounds:number;pass:number;fail:number;notApplicable:number;compliancePercent:number|null},capa:null|{total:number;open:number;overdue:number;closed:number;onTime:number;dueDenominator:number;onTimePercent:number|null},reviews:null|{total:number;negative:number;uncontactedNegative:number;averageStars:number|null}};
export type Period={month:string;metrics:Metrics};
export type KpiHistory={month:string;periods:Period[];hotels:{id:string;name:string;metrics:Metrics}[]};
export type KpiId='sla'|'capa'|'inspection'|'sop'|'external'|'satisfaction'|'platform'|'recurrence'|'nights'|'repeat'|'rating';
export type Definition={id:KpiId;ar:string;en:string;unit:string;formulaAr:string;formulaEn:string};
export const definitions:Definition[]=[
{id:'sla',ar:'حل الشكاوى ضمن SLA',en:'Complaints resolved within SLA',unit:'%',formulaAr:'المغلقة ضمن المدة ÷ (المغلقة + المفتوحة المتأخرة).',formulaEn:'Closed within SLA ÷ (closed + overdue open).'},
{id:'capa',ar:'إغلاق الإجراءات التصحيحية في موعدها',en:'Corrective actions closed on time',unit:'%',formulaAr:'الإجراءات المغلقة في موعدها ÷ الإجراءات المستحقة المغلقة أو المتأخرة.',formulaEn:'Actions closed on time ÷ eligible due actions.'},
{id:'inspection',ar:'الامتثال في التفتيش',en:'Inspection compliance',unit:'%',formulaAr:'البنود المطابقة ÷ (المطابقة + غير المطابقة) في الجولات المكتملة.',formulaEn:'Passed ÷ (passed + failed) in completed inspections.'},
{id:'sop',ar:'الالتزام بإجراءات التشغيل (SOP)',en:'SOP compliance',unit:'%',formulaAr:'تدقيق SOP مؤجل.',formulaEn:'SOP audits are deferred.'},
{id:'external',ar:'الرد على الشكاوى الخارجية في المهلة',en:'External complaints answered on time',unit:'%',formulaAr:'الشكاوى الخارجية مؤجلة.',formulaEn:'External complaints are deferred.'},
{id:'satisfaction',ar:'مؤشر رضا النزلاء',en:'Guest satisfaction index',unit:'%',formulaAr:'الاستبيانات والمكالمات مؤجلة.',formulaEn:'Surveys and calls are deferred.'},
{id:'platform',ar:'تقييم المنصات (القراءات اليومية)',en:'Daily platform readings',unit:'%',formulaAr:'القراءات اليومية للمنصات غير متاحة.',formulaEn:'Daily platform readings are unavailable.'},
{id:'recurrence',ar:'معدل التكرار',en:'Recurrence rate',unit:'%',formulaAr:'مقياس التكرار حسب المكان والمدة يحتاج اعتماد البيانات وقاعدة الحساب.',formulaEn:'Location and time-window recurrence requires approved data and formula.'},
{id:'nights',ar:'الشكاوى لكل 1000 ليلة مباعة',en:'Complaints per 1,000 occupied nights',unit:'',formulaAr:'بيانات الليالي المباعة غير متاحة.',formulaEn:'Occupied room nights are unavailable.'},
{id:'repeat',ar:'انخفاض الشكاوى المتكررة',en:'Reduction in recurring complaints',unit:'',formulaAr:'عدد شكاوى التصنيف المتكرر مرتين أو أكثر في الفندق والشهر.',formulaEn:'Complaints in categories recurring at least twice per hotel and month.'},
{id:'rating',ar:'متوسط التقييمات على المنصات',en:'Average platform ratings',unit:'/ 5',formulaAr:'متوسط نجوم التقييمات المسجلة خلال الشهر.',formulaEn:'Mean stars of reviews recorded during the month.'}
];
export function valueOf(id:KpiId,m:Metrics|null|undefined):number|null{if(!m)return null;switch(id){case 'sla':return m.complaints?.slaPercent??null;case 'capa':return m.capa?.onTimePercent??null;case 'inspection':return m.inspections?.compliancePercent??null;case 'repeat':return m.complaints?.total?m.complaints.recurringCount:null;case 'rating':return m.reviews?.averageStars??null;default:return null;}}
export function change(current:number|null,previous:number|null,relative=false):number|null{if(current==null||previous==null||(relative&&previous===0))return null;return Math.round((relative?(current-previous)/previous*100:current-previous)*10)/10;}
export function fmt(v:number|null,unit:string){return v==null?'—':`${v}${unit==='%'?'%':unit?' '+unit:''}`;}
