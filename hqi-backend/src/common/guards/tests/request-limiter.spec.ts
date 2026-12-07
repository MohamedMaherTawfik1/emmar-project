import { createRequestLimiter, MemoryRateLimitStore } from '../request-limiter';
describe('request limiter',()=>{
 it('counts malformed auth requests before route validation and expires buckets',async()=>{
  let time=0;const middleware=createRequestLimiter(2,()=>time),next=jest.fn(),res:any={status:jest.fn().mockReturnThis(),json:jest.fn(),setHeader:jest.fn()};
  const req:any={path:'/api/v1/AUTH/login/',method:'POST',ip:'1',socket:{}};
  for(let i=0;i<11;i++)await middleware(req,res,next);
  expect(next).toHaveBeenCalledTimes(10);expect(res.status).toHaveBeenCalledWith(429);
  time=60001;await middleware(req,res,next);expect(next).toHaveBeenCalledTimes(11);
 });
 it('bounds active buckets and does not evict active clients',async()=>{
  const middleware=createRequestLimiter(1,()=>1),next=jest.fn(),res:any={status:jest.fn().mockReturnThis(),json:jest.fn(),setHeader:jest.fn()};
  await middleware({path:'/api/v1/public/complaints',method:'POST',ip:'1',socket:{}} as any,res,next);
  await middleware({path:'/api/v1/public/complaints',method:'POST',ip:'2',socket:{}} as any,res,next);
  expect(next).toHaveBeenCalledTimes(1);expect(res.status).toHaveBeenCalledWith(429);
 });
 it('supports a shared atomic store across middleware instances and fails closed',async()=>{
  const store=new MemoryRateLimitStore(),a=createRequestLimiter(100,Date.now,store),b=createRequestLimiter(100,Date.now,store),next=jest.fn(),res:any={status:jest.fn().mockReturnThis(),json:jest.fn(),setHeader:jest.fn()},req:any={path:'/api/v1/auth/login',method:'POST',ip:'1',socket:{}};
  for(let i=0;i<10;i++)await (i%2?a:b)(req,res,next);
  await a(req,res,next);expect(next).toHaveBeenCalledTimes(10);expect(res.status).toHaveBeenCalledWith(429);
  const failed=createRequestLimiter(100,Date.now,{consume:async()=>{throw Error('unavailable');}});await failed(req,res,next);expect(res.status).toHaveBeenCalledWith(503);
 });
});
