import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import { AuditLog } from './entities/audit-log.entity';
@Injectable() export class AuditService {
 constructor(@InjectRepository(AuditLog) private logs:Repository<AuditLog>) {}
 async record(actorId:string|null,action:string,targetId:string|null,hotelId:string|null=null,context:object|null=null) { await this.logs.save({id:randomUUID(),actorId,action,targetId,hotelId,context,requestId:null}); }
}
