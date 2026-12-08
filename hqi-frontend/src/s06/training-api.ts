import type {ApiClient,Principal} from '../s01/api';
export type TrainingState='draft'|'scheduled'|'overdue'|'completed'|'cancelled';
export type TrainingPlan={id:string;hotelId:string;departmentId:string;topic:string;trainingDate:string;trainingTime:string;trainer:string;sopReference:string|null;status:'draft'|'published'|'cancelled';state:TrainingState;publishedAt:string|null;publishedBy:string|null;cancelledAt:string|null;completedAt:string|null;version:number};
export type TrainingInput={hotelId:string;departmentId:string;topic:string;trainingDate:string;trainingTime:string;trainer:string;sopReference:string|null};
export type TrainingFilters={month:string;hotelId:string;departmentId:string};
type JsonApi=Pick<ApiClient,'json'>;
export function trainingQuery(f:TrainingFilters){const q=new URLSearchParams();for(const [key,value] of Object.entries(f))if(value)q.set(key,value);return q.toString();}
export function trainingApi(api:JsonApi){return {
 list:(filters:TrainingFilters)=>api.json<TrainingPlan[]>('/training-plans?'+trainingQuery(filters)),
 create:(input:TrainingInput)=>api.json<TrainingPlan>('/training-plans','POST',input),
 update:(id:string,version:number,input:TrainingInput)=>api.json<TrainingPlan>('/training-plans/'+encodeURIComponent(id),'PATCH',{...input,version}),
 transition:(id:string,version:number,action:'publish'|'cancel')=>api.json<TrainingPlan>('/training-plans/'+encodeURIComponent(id)+'/'+action,'POST',{version}),
};}
export const canManageTraining=(roleId:string,permissions:string[])=>['admin','trainer'].includes(roleId)&&permissions.includes('training.plan.manage');
export function validateTraining(v:TrainingInput){const errors:string[]=[];if(!v.hotelId.trim())errors.push('hotel');if(!v.departmentId.trim())errors.push('department');if(!v.topic.trim()||v.topic.trim().length>200)errors.push('topic');if(!v.trainer.trim()||v.trainer.trim().length>160)errors.push('trainer');if(!/^[1-9]\d{3}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v.trainingDate)||Number.isNaN(Date.parse(v.trainingDate))||new Date(v.trainingDate+'T00:00:00Z').toISOString().slice(0,10)!==v.trainingDate)errors.push('date');if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(v.trainingTime))errors.push('time');if((v.sopReference?.length||0)>160)errors.push('sop');return errors;}
export const stateLabels:Record<TrainingState,[string,string]>={draft:['مسودة','Draft'],scheduled:['مجدول','Scheduled'],overdue:['متأخر','Overdue'],completed:['مكتمل','Completed'],cancelled:['ملغى','Cancelled']};

/** Defense in depth for presentation; the API remains the authorization boundary. */
export function visibleTrainingRows(rows:TrainingPlan[],me:Principal){if(me.mustChange||!me.permissions.includes('training.plan.read'))return [];const manager=canManageTraining(me.roleId,me.permissions),allDepartments=['admin','trainer','quality'].includes(me.roleId);return rows.filter(r=>(me.globalScope||me.hotelIds.includes(r.hotelId))&&(allDepartments||!!me.departmentId&&me.departmentId===r.departmentId)&&(manager||(r.status!=='draft'&&!!r.publishedAt)));}
