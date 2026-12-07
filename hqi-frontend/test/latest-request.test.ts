import { describe,expect,it } from 'vitest';
import { LatestRequest } from '../src/s01/latest-request';
describe('latest filter requests',()=>{
 it('ignores an older response that resolves after a newer filter',async()=>{
  const guard=new LatestRequest(),updates:string[]=[];let finishOld!:(value:string)=>void;const old=new Promise<string>(r=>finishOld=r),id1=guard.start();
  const pending=old.then(v=>{if(guard.isCurrent(id1))updates.push(v);});const id2=guard.start();await Promise.resolve('new').then(v=>{if(guard.isCurrent(id2))updates.push(v);});finishOld('old');await pending;expect(updates).toEqual(['new']);
 });
 it('ignores a response after the view is invalidated',()=>{const guard=new LatestRequest(),id=guard.start();guard.invalidate();expect(guard.isCurrent(id)).toBe(false);});
});
