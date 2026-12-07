import { trustedProxyCidrs } from './config';
describe('trusted proxy configuration',()=>{
 it('is disabled by default and only accepts explicit valid IPs or CIDRs',()=>{
  expect(trustedProxyCidrs('')).toEqual([]);expect(trustedProxyCidrs('127.0.0.1/32, ::1/128')).toEqual(['127.0.0.1/32','::1/128']);
  for(const bad of ['true','loopback','0.0.0.0/99','127.0.0.1/-1','127.0.0.1/32/2','127.0.0.1,'])expect(()=>trustedProxyCidrs(bad)).toThrow();
 });
});
