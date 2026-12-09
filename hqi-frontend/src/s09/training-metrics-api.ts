import type {ApiClient} from '../s01/api';
export type TrainingMetrics={month:string|null;hotelId:string|null;departmentId:string|null;timezone:string;planned:number;completed:number;overdue:number;executionPercent:number|null;reportCount:number|null};
export type TrainingMetricsFilters={month:string;hotelId:string;departmentId:string};
export async function loadTrainingMetrics(api:ApiClient,filters:TrainingMetricsFilters,report=false){const q=new URLSearchParams();for(const [key,value] of Object.entries(filters))if(value)q.set(key,value);return (await api.json<TrainingMetrics>((report?'/reports/training':'/metrics/training')+'?'+q.toString())).data;}
