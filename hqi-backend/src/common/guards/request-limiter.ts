import { Request, Response, NextFunction } from 'express';
type Bucket={count:number;until:number};
export type RateLimitResult={allowed:boolean;retryAfterSeconds:number};
/** Implementations must increment and set expiry atomically across all workers. */
export interface RateLimitStore { consume(key:string,limit:number,windowMs:number):Promise<RateLimitResult>; }
export class MemoryRateLimitStore implements RateLimitStore {
 private readonly buckets=new Map<string,Bucket>();
 constructor(private readonly maxKeys=10000,private readonly now=()=>Date.now()){}
 async consume(key:string,limit:number,windowMs:number):Promise<RateLimitResult>{
  const time=this.now();let entry=this.buckets.get(key);
  if(!entry||entry.until<=time){
   if(this.buckets.size>=this.maxKeys)for(const [k,v] of this.buckets)if(v.until<=time)this.buckets.delete(k);
   if(!entry&&this.buckets.size>=this.maxKeys)return {allowed:false,retryAfterSeconds:60};
   entry={count:0,until:time+windowMs};this.buckets.set(key,entry);
  }
  return {allowed:++entry.count<=limit,retryAfterSeconds:Math.max(1,Math.ceil((entry.until-time)/1000))};
 }
}
/** Per-process fallback; inject a verified atomic shared store or enforce at a trusted edge. */
export function createRequestLimiter(maxKeys=10000,now=()=>Date.now(),store:RateLimitStore=new MemoryRateLimitStore(maxKeys,now)) {
 return async (req:Request,res:Response,next:NextFunction)=>{
  const path=req.path.toLowerCase().replace(/\/+$/, '')||'/', auth=req.method==='POST'&&(path==='/api/v1/auth/login'||path==='/api/v1/auth/refresh');
  const guest=path==='/api/v1/public/complaints'||path.startsWith('/api/v1/public/complaints/');
  if(!auth&&!guest)return next();
  const key=(auth?'auth:':'guest:')+(req.ip||req.socket.remoteAddress||'unknown');
  try{
   const result=await store.consume(key,auth?10:30,60000);
   if(!result.allowed){res.setHeader('Retry-After',String(result.retryAfterSeconds));res.status(429).json({error:{code:'HTTP_429',message:'Too many requests'}});return;}
   next();
  }catch{res.status(503).json({error:{code:'HTTP_503',message:'Service unavailable'}});}
 };
}
