import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { SecurityGuard } from '../security.guard';
function setup(options:{permission?:string; mustChange?:boolean; active?:boolean; grants?:string[]; public?:boolean; role?:string}={}) {
 const reflector={getAllAndOverride:jest.fn((key:string)=>key==='public'?options.public:key==='permission'?options.permission:false)};
 const jwt={verifyAsync:jest.fn().mockResolvedValue({typ:'access',sub:'u',sid:'s'})};
 const users={findOneBy:jest.fn().mockResolvedValue(options.active===false?null:{id:'u',name:'Example User',email:'u@example.com',roleId:options.role||'manager',departmentId:'d',globalScope:false,mustChange:!!options.mustChange})};
 const sessions={findOneBy:jest.fn().mockResolvedValue({id:'s',expiresAt:new Date(Date.now()+100000),revokedAt:null})};
 const hotels={findBy:jest.fn().mockResolvedValue([{hotelId:'h'}])}; const perms={findBy:jest.fn().mockResolvedValue((options.grants||[]).map(permissionId=>({permissionId})))};
 const req:any={headers:{authorization:'Bearer token'}}; const ctx:any={getHandler:()=>function(){},getClass:()=>class {},switchToHttp:()=>({getRequest:()=>req})};
 return {guard:new SecurityGuard(reflector as any,jwt as any,users as any,sessions as any,hotels as any,perms as any),ctx,req};
}
describe('authorization guard',()=>{it('denies endpoints without declared permissions',async()=>{const x=setup();await expect(x.guard.canActivate(x.ctx)).rejects.toBeInstanceOf(ForbiddenException);});it('denies absent grants',async()=>{const x=setup({permission:'users.read'});await expect(x.guard.canActivate(x.ctx)).rejects.toBeInstanceOf(ForbiddenException);});it('allows matching grant and attaches current scope',async()=>{const x=setup({role:'admin',permission:'users.read',grants:['users.read']});expect(await x.guard.canActivate(x.ctx)).toBe(true);expect(x.req.user.hotelIds).toEqual(['h']);expect(x.req.user.name).toBe('Example User');expect(x.req.user.email).toBe('u@example.com');});it('denies inactive account',async()=>{const x=setup({active:false});await expect(x.guard.canActivate(x.ctx)).rejects.toBeInstanceOf(UnauthorizedException);});it('blocks forced password change from ordinary routes',async()=>{const x=setup({mustChange:true,permission:'users.read',grants:['users.read']});await expect(x.guard.canActivate(x.ctx)).rejects.toBeInstanceOf(ForbiddenException);});});
import { JwtService } from '@nestjs/jwt';
it('rejects an access token signed with a different HMAC algorithm',async()=>{
 const before=process.env.JWT_SECRET;process.env.JWT_SECRET='j'.repeat(64);
 try{const jwt=new JwtService(),token=await jwt.signAsync({typ:'access',sub:'u',sid:'s'},{secret:process.env.JWT_SECRET,algorithm:'HS512'});
  const guard=new SecurityGuard({getAllAndOverride:()=>false} as any,jwt,{} as any,{} as any,{} as any,{} as any);
  const ctx:any={getHandler:()=>null,getClass:()=>null,switchToHttp:()=>({getRequest:()=>({headers:{authorization:'Bearer '+token}})})};
  await expect(guard.canActivate(ctx)).rejects.toBeInstanceOf(UnauthorizedException);
 }finally{if(before===undefined)delete process.env.JWT_SECRET;else process.env.JWT_SECRET=before;}
});

it('filters manager operational writes even when present in role storage',async()=>{const x=setup({permission:'complaints.reply',grants:['complaints.reply','users.write','complaints.read']});await expect(x.guard.canActivate(x.ctx)).rejects.toBeInstanceOf(ForbiddenException);expect(x.req.user.permissions).toEqual(['complaints.read']);});
