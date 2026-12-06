import { Principal } from '../../common/interfaces/principal';
import { NotFoundException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from '../audit-logs/entities/audit-log.entity';
import { hasHotel } from '../../common/utils/scope';
import { page } from '../../common/utils/pagination';
@Injectable() export class AuditLogsService {
 constructor(@InjectRepository(AuditLog) private logs:Repository<AuditLog>) {}
 
 async list(principal:Principal,pg:any,hotelId?:string) {const p=page(pg); if(hotelId&&!hasHotel(principal,hotelId)) throw new NotFoundException(); const q=this.logs.createQueryBuilder('a').orderBy('a.createdAt','DESC').skip((p-1)*50).take(50); if(hotelId) q.where('a.hotelId = :hotelId',{hotelId}); else if(!principal.globalScope) {if(!principal.hotelIds.length) return {data:[],meta:{page:p,total:0}}; q.where('a.hotelId IN (:...ids)',{ids:principal.hotelIds});} const [data,total]=await q.getManyAndCount();return {data,meta:{page:p,total}};}
}
