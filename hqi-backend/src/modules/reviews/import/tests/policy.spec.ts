import { duplicateHash, importPolicy } from '../policy';
describe('review import policy',()=>{
 const previous={...process.env};
 afterEach(()=>{process.env=previous;});
 it('disables unapproved production import',()=>{process.env.NODE_ENV='production';delete process.env.REVIEW_IMPORT_POLICY_APPROVED;delete process.env.REVIEW_IMPORT_POLICY_JSON;expect(()=>importPolicy()).toThrow();});
 it('scopes the local duplicate key to hotel and uses booking or note',()=>{process.env.NODE_ENV='test';process.env.REVIEW_IMPORT_POLICY='local-oq12-v1';const p=importPolicy(),r={platform:'Google',reviewDate:'2026-01-01',stars:3,note:' Some Note ',bookingNo:''};expect(duplicateHash(p,'a',r)).toBe(duplicateHash(p,'a',{...r,note:'some note'}));expect(duplicateHash(p,'a',r)).not.toBe(duplicateHash(p,'b',r));expect(duplicateHash(p,'a',{...r,bookingNo:'x'})).toBe(duplicateHash(p,'a',{...r,bookingNo:'X',note:'different'}));});
});
