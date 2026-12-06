import { Principal } from '../../common/interfaces/principal';
import { NotFoundException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import { Hotel } from '../hotels/entities/hotel.entity';
import { hasHotel } from '../../common/utils/scope';
import { AuditService } from '../audit-logs/audit.service';
import { NameDto } from './dto/create-hotel.dto';
import { PatchNameDto } from './dto/update-hotel.dto';
@Injectable() export class HotelsService {
 constructor(@InjectRepository(Hotel) private repo:Repository<Hotel>,private audit:AuditService) {}
 
 async list(principal:Principal) {return {data:principal.globalScope ? await this.repo.find() : await this.repo.findBy({id:In(principal.hotelIds)})};}
 async create(principal:Principal,dto:NameDto) {if(!principal.globalScope) throw new NotFoundException(); const item=await this.repo.save({id:randomUUID(),...dto}); await this.audit.record(principal.id,'hotel.create',item.id,item.id); return {data:item};}
 async update(principal:Principal,id:string,dto:PatchNameDto) {if(!hasHotel(principal,id)) throw new NotFoundException(); const item=await this.repo.findOneBy({id}); if(!item) throw new NotFoundException(); await this.repo.update(id,dto); await this.audit.record(principal.id,'hotel.update',id,id); return {data:await this.repo.findOneBy({id})};}
}
