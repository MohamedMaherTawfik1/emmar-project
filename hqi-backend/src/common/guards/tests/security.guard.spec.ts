import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { SecurityGuard } from '../security.guard';
function setup(options:{permission?:string; mustChange?:boolean; active?:boolean; grants?:string[]; public?:boolean}={}) {
 const reflector={getAllAndOverride:jest.fn((key:string)=>key==='public'?options.public:key==='permission'?options.permission:false)};
 const jwt={verifyAsync:jest.fn().mockResolvedValue({typ:'access',sub:'u',sid:'s'})};
 const users={findOneBy:jest.fn().mockResolvedValue(options.active===false?null:{id:'u',name:'Example User',email:'u@example.com',roleId:'manager',departmentId:'d',globalScope:false,mustChange:!!options.mustChange})};
 const sessions={findOneBy:jest.fn().mockResolvedValue({id:'s',expiresAt:new Date(Date.now()+100000),revokedAt:null})};
 const hotels={findBy:jest.fn().mockResolvedValue([{hotelId:'h'}])}; const perms={findBy:jest.fn().mockResolvedValue((options.grants||[]).map(permissionId=>({permissionId})))};
 const req:any={headers:{authorization:'Bearer token'}}; const ctx:any={getHandler:()=>function(){},getClass:()=>class {},switchToHttp:()=>({getRequest:()=>req})};
 return {guard:new SecurityGuard(reflector as any,jwt as any,users as any,sessions as any,hotels as any,perms as any),ctx,req};
}
describe('authorization guard',()=>{it('denies endpoints without declared permissions',async()=>{const x=setup();await expect(x.guard.canActivate(x.ctx)).rejects.toBeInstanceOf(ForbiddenException);});it('denies absent grants',async()=>{const x=setup({permission:'users.read'});await expect(x.guard.canActivate(x.ctx)).rejects.toBeInstanceOf(ForbiddenException);});it('allows matching grant and attaches current scope',async()=>{const x=setup({permission:'users.read',grants:['users.read']});expect(await x.guard.canActivate(x.ctx)).toBe(true);expect(x.req.user.hotelIds).toEqual(['h']);expect(x.req.user.name).toBe('Example User');expect(x.req.user.email).toBe('u@example.com');});it('denies inactive account',async()=>{const x=setup({active:false});await expect(x.guard.canActivate(x.ctx)).rejects.toBeInstanceOf(UnauthorizedException);});it('blocks forced password change from ordinary routes',async()=>{const x=setup({mustChange:true,permission:'users.read',grants:['users.read']});await expect(x.guard.canActivate(x.ctx)).rejects.toBeInstanceOf(ForbiddenException);});});
