import {describe,it,expect,vi} from 'vitest';
import {loadTrainingMetrics} from './training-metrics-api';
describe('training metrics API',()=>{
 it('encodes hotel, department and month for actual KPI and report endpoints',async()=>{const data={planned:4,completed:3,overdue:1,executionPercent:75,reportCount:3};const json=vi.fn().mockResolvedValue({data});const api={json} as never;expect(await loadTrainingMetrics(api,{month:'2026-12',hotelId:'h&1',departmentId:'d/1'})).toEqual(data);expect(json).toHaveBeenCalledWith('/metrics/training?month=2026-12&hotelId=h%261&departmentId=d%2F1');await loadTrainingMetrics(api,{month:'2026-12',hotelId:'',departmentId:''},true);expect(json).toHaveBeenLastCalledWith('/reports/training?month=2026-12');});
 it('propagates authorization and network failures',async()=>{const error=new Error('forbidden');await expect(loadTrainingMetrics({json:vi.fn().mockRejectedValue(error)} as never,{month:'2026-12',hotelId:'',departmentId:''})).rejects.toBe(error);});
});
