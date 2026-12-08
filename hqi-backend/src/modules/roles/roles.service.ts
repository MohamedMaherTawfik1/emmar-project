import { MANAGER_ALLOWED_PERMISSIONS } from '../../common/utils/role-policy';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from '../roles/entities/role.entity';
import { RolePermission } from '../permissions/entities/role-permission.entity';
@Injectable() export class RolesService {
 constructor(@InjectRepository(Role) private roles:Repository<Role>,@InjectRepository(RolePermission) private perms:Repository<RolePermission>) {}
 
 async list() {const roles=await this.roles.find(), perms=await this.perms.find(); return {data:roles.map(r=>({...r,permissions:perms.filter(p=>p.roleId===r.id).map(p=>p.permissionId).filter(id=>r.id!=='manager'||MANAGER_ALLOWED_PERMISSIONS.includes(id))}))};}
}
