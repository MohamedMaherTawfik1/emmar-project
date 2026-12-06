import { Principal } from '../../common/interfaces/principal';
import { NotFoundException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import { Department } from '../departments/entities/department.entity';
import { AuditService } from '../audit-logs/audit.service';
import { NameDto } from './dto/create-department.dto';
import { PatchNameDto } from './dto/update-department.dto';
@Injectable() export class DepartmentsService {
 constructor(@InjectRepository(Department) private repo:Repository<Department>,private audit:AuditService) {}
 
 async list(principal:Principal) {return {data:principal.globalScope ? await this.repo.find() : await this.repo.findBy({id:principal.departmentId ?? ''})};}
 async create(principal:Principal,dto:NameDto) {if(!principal.globalScope) throw new NotFoundException(); const item=await this.repo.save({id:randomUUID(),...dto}); await this.audit.record(principal.id,'department.create',item.id); return {data:item};}
 async update(principal:Principal,id:string,dto:PatchNameDto) {if(!principal.globalScope) throw new NotFoundException(); if(!await this.repo.findOneBy({id})) throw new NotFoundException(); await this.repo.update(id,dto); await this.audit.record(principal.id,'department.update',id); return {data:await this.repo.findOneBy({id})};}
}
