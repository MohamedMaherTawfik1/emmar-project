import { describe,it,expect,vi } from 'vitest';
import { allowedGroups,countOverdueComplaints,countOverdueActions,sidebarCounts } from './sidebar-model';

describe('API sidebar permissions and counters',()=>{
 it('shows only authorized pages and never includes deferred modules',()=>{const sections=allowedGroups({mustChange:false,permissions:['self','complaints.read','capa.read']});expect(sections.flatMap(x=>x.tabs)).toEqual(['home','me','complaints','capa']);});
 it('shows only account during mandatory password change',()=>{expect(allowedGroups({mustChange:true,permissions:['complaints.read','metrics.read']}).flatMap(x=>x.tabs)).toEqual(['me']);});
 it('counts only overdue open complaints and server-scoped overdue actions',()=>{const now=Date.parse('2026-01-01T01:00:00Z');expect(countOverdueComplaints([{status:'open',slaStartedAt:'2026-01-01T00:00:00Z',slaMinutes:30},{status:'closed',slaStartedAt:'2026-01-01T00:00:00Z',slaMinutes:30},{status:'open',slaStartedAt:'2026-01-01T00:55:00Z',slaMinutes:30}],now)).toBe(1);expect(countOverdueActions([{overdue:1},{overdue:0},{overdue:true}])).toBe(2);});
 it('never queries data without its granted permission',async()=>{const json=vi.fn();expect(await sidebarCounts({json} as never,{mustChange:false,permissions:['self']})).toEqual({complaints:null,capa:null});expect(json).not.toHaveBeenCalled();});
 it('does not invent a count when an authorized source fails',async()=>{const json=vi.fn().mockRejectedValue(new Error('offline'));expect(await sidebarCounts({json} as never,{mustChange:false,permissions:['capa.read']})).toEqual({complaints:null,capa:null});expect(json).toHaveBeenCalledTimes(1);});
});
