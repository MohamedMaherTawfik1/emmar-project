import { BadRequestException, NotFoundException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import * as argon2 from 'argon2';
import { Session } from '../auth/entities/session.entity';
import { User } from '../users/entities/user.entity';
import { Hotel } from '../hotels/entities/hotel.entity';
import { Department } from '../departments/entities/department.entity';
import { Role } from '../roles/entities/role.entity';
import { RolePermission } from '../permissions/entities/role-permission.entity';
import { UserHotel } from '../users/entities/user-hotel.entity';
import { hasHotel } from '../../common/utils/scope';
import { Principal } from '../../common/interfaces/principal';
import { page } from '../../common/utils/pagination';
import { AuditService } from '../audit-logs/audit.service';
import { CreateUserDto } from './dto/create-user.dto';
import { PatchUserDto } from './dto/update-user.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
const safeUser=(u:User)=>({id:u.id,email:u.email,name:u.name,roleId:u.roleId,departmentId:u.departmentId,active:u.active,mustChange:u.mustChange,globalScope:u.globalScope,createdAt:u.createdAt,updatedAt:u.updatedAt});
@Injectable() export class UsersService {
 constructor(private db:DataSource,@InjectRepository(User) private users:Repository<User>,@InjectRepository(UserHotel) private assignments:Repository<UserHotel>,private audit:AuditService) {}
 private async scoped(p:Principal,id:string) {const u=await this.users.findOneBy({id}); if(!u) throw new NotFoundException(); const hotels=await this.assignments.findBy({userId:id}); if(!p.globalScope && (u.globalScope || !hotels.length || hotels.some(h=>!hasHotel(p,h.hotelId)) || !u.departmentId || u.departmentId!==p.departmentId)) throw new NotFoundException(); return {u,hotelIds:hotels.map(x=>x.hotelId)};}
 private async validate(p:Principal,roleId:string,departmentId:string|null,hotelIds:string[],globalScope:boolean) { if(globalScope && (!p.globalScope || !['admin','quality'].includes(roleId))) throw new BadRequestException('Invalid global scope'); if(!p.globalScope && (globalScope || !departmentId || departmentId!==p.departmentId || !hotelIds.length || hotelIds.some(id=>!hasHotel(p,id)))) throw new NotFoundException(); const role=await this.db.getRepository(Role).findOneBy({id:roleId}); if(!role || (departmentId && !await this.db.getRepository(Department).findOneBy({id:departmentId,active:true}))) throw new BadRequestException('Invalid role or department'); const rolePerms=await this.db.getRepository(RolePermission).findBy({roleId}); if(rolePerms.some(x=>!p.permissions.includes(x.permissionId))) throw new BadRequestException('Role exceeds your permissions'); if((await this.db.getRepository(Hotel).countBy({id:In(hotelIds),active:true}))!==hotelIds.length) throw new BadRequestException('Invalid hotels'); }
 async list(principal:Principal,pg:any) {const p=page(pg); const candidates=await this.users.find({order:{id:'ASC'}}); const visible=[]; for(const u of candidates) {try {const item=await this.scoped(principal,u.id); visible.push({...safeUser(u),hotelIds:item.hotelIds});} catch(e) {if(!(e instanceof NotFoundException)) throw e;}} return {data:visible.slice((p-1)*50,p*50),meta:{page:p,total:visible.length}};}
 async get(principal:Principal,id:string) {const x=await this.scoped(principal,id);return {data:{...safeUser(x.u),hotelIds:x.hotelIds}};}
 async create(principal:Principal,dto:CreateUserDto) {await this.validate(principal,dto.roleId,dto.departmentId??null,dto.hotelIds,dto.globalScope??false); const id=randomUUID(), hash=await argon2.hash(dto.password,{type:argon2.argon2id}); await this.db.transaction(async m=>{await m.getRepository(User).save({id,email:dto.email.trim().toLowerCase(),name:dto.name,passwordHash:hash,roleId:dto.roleId,departmentId:dto.departmentId??null,globalScope:dto.globalScope??false,active:true,mustChange:true}); if(dto.hotelIds.length) await m.getRepository(UserHotel).save(dto.hotelIds.map(hotelId=>({userId:id,hotelId})));}); await this.audit.record(principal.id,'user.create',id); return this.get(principal,id);}
 async resetPassword(principal:Principal,id:string,dto:ResetPasswordDto) {await this.scoped(principal,id); if(id===principal.id) throw new BadRequestException('Use the self-service password route'); const passwordHash=await argon2.hash(dto.password,{type:argon2.argon2id}); await this.db.transaction(async m=>{await m.getRepository(User).update(id,{passwordHash,mustChange:true}); await m.getRepository(Session).update({userId:id},{revokedAt:new Date()});}); await this.audit.record(principal.id,'user.password.reset',id); return {data:{success:true}};}
 async update(principal:Principal,id:string,dto:PatchUserDto) {const {u,hotelIds}=await this.scoped(principal,id); if(id===principal.id && (dto.roleId!==undefined || dto.active!==undefined || dto.globalScope!==undefined || dto.hotelIds!==undefined || dto.departmentId!==undefined)) throw new BadRequestException('Cannot change own authorization'); const roleId=dto.roleId??u.roleId, departmentId=dto.departmentId===undefined?u.departmentId:dto.departmentId, hotels=dto.hotelIds??hotelIds, globalScope=dto.globalScope??u.globalScope; await this.validate(principal,roleId,departmentId,hotels,globalScope); await this.db.transaction(async m=>{await m.getRepository(User).update(id,{name:dto.name??u.name,active:dto.active??u.active,roleId,departmentId,globalScope}); if(dto.hotelIds) {await m.getRepository(UserHotel).delete({userId:id}); if(hotels.length) await m.getRepository(UserHotel).save(hotels.map(hotelId=>({userId:id,hotelId})));} await m.getRepository(Session).update({userId:id},{revokedAt:new Date()});}); await this.audit.record(principal.id,'user.update',id); return this.get(principal,id);}
}
