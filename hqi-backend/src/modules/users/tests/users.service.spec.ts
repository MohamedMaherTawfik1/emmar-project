import { NotFoundException } from '@nestjs/common';
import { UsersService } from '../users.service';
import { Principal } from '../../../common/interfaces/principal';

const actor:Principal={id:'actor',name:'Actor',email:'actor@example.com',sessionId:'s',roleId:'manager',departmentId:'d1',globalScope:false,hotelIds:['h1'],permissions:['users.read'],mustChange:false};
describe('UsersService scope',()=>{
 const user={id:'u',email:'user@example.com',name:'User',roleId:'viewer',departmentId:'d1',active:true,mustChange:true,globalScope:false,passwordHash:'secret'};
 it('returns an assigned user without its password hash',async()=>{
  const users={findOneBy:jest.fn().mockResolvedValue(user)};const assignments={findBy:jest.fn().mockResolvedValue([{userId:'u',hotelId:'h1'}])};
  const service=new UsersService({} as any,users as any,assignments as any,{} as any);
  const result=await service.get(actor,'u');expect(result.data.hotelIds).toEqual(['h1']);expect(result.data).not.toHaveProperty('passwordHash');
 });
 it('hides users assigned to a different hotel or department',async()=>{
  const users={findOneBy:jest.fn().mockResolvedValue(user)};const assignments={findBy:jest.fn().mockResolvedValue([{hotelId:'h2'}])};
  const service=new UsersService({} as any,users as any,assignments as any,{} as any);
  await expect(service.get(actor,'u')).rejects.toBeInstanceOf(NotFoundException);
  assignments.findBy.mockResolvedValue([{hotelId:'h1'}]); users.findOneBy.mockResolvedValue({...user,departmentId:'d2'});
  await expect(service.get(actor,'u')).rejects.toBeInstanceOf(NotFoundException);
 });
});
  it('prevents resetting or downgrading a user with permissions the actor lacks',async()=>{
   const user={id:'u',roleId:'admin',departmentId:'d1',globalScope:false};
   const users={findOneBy:jest.fn().mockResolvedValue(user)},assignments={findBy:jest.fn().mockResolvedValue([{hotelId:'h1'}])};
   const db={getRepository:jest.fn().mockReturnValue({findBy:jest.fn().mockResolvedValue([{permissionId:'roles.manage'}])})};
   const service=new UsersService(db as any,users as any,assignments as any,{} as any);
   await expect(service.resetPassword(actor,'u',{password:'long-enough-password'})).rejects.toBeInstanceOf(NotFoundException);
   await expect(service.update(actor,'u',{roleId:'viewer'})).rejects.toBeInstanceOf(NotFoundException);
  });
