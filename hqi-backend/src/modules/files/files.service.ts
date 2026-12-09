import { Principal } from '../../common/interfaces/principal';
import { BadRequestException, NotFoundException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import { promises as fs, createReadStream } from 'fs';
import { resolve, join } from 'path';
import { Hotel } from '../hotels/entities/hotel.entity';
import { Department } from '../departments/entities/department.entity';
import { FileRecord } from '../files/entities/file-record.entity';
import { FileUploadDto } from './dto/file-upload.dto';
import { canAccessDepartment, hasHotel } from '../../common/utils/scope';
import { AuditService } from '../audit-logs/audit.service';
function detect(b:Buffer):string|null {if(b.length>=8 && b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return 'image/png'; if(b.length>=3 && b[0]===255 && b[1]===216 && b[2]===255) return 'image/jpeg'; if(b.length>=12 && b.toString('ascii',0,4)==='RIFF' && b.toString('ascii',8,12)==='WEBP') return 'image/webp'; if(b.length>=12 && b.toString('ascii',4,8)==='ftyp') return 'video/mp4'; return null;}

@Injectable() export class FilesService {
 constructor(@InjectRepository(FileRecord) private files:Repository<FileRecord>,@InjectRepository(Hotel) private hotels:Repository<Hotel>,@InjectRepository(Department) private departments:Repository<Department>,private audit:AuditService) {}
 async upload(principal:Principal,dto:FileUploadDto,file:Express.Multer.File) {
  if(!hasHotel(principal,dto.hotelId) || (dto.departmentId && !canAccessDepartment(principal,dto.departmentId))) throw new NotFoundException(); if(!await this.hotels.findOneBy({id:dto.hotelId,active:true}) || (dto.departmentId && !await this.departments.findOneBy({id:dto.departmentId,active:true}))) throw new NotFoundException();
  const mime=file && detect(file.buffer); if(!mime || mime!==file.mimetype) throw new BadRequestException('Unsupported or invalid file'); const id=randomUUID(), storageKey=randomUUID(); const root=resolve(process.env.STORAGE_PATH || './storage'); await fs.mkdir(root,{recursive:true,mode:0o700}); await fs.writeFile(join(root,storageKey),file.buffer,{flag:'wx',mode:0o600});
  try {await this.files.save({id,ownerId:principal.id,hotelId:dto.hotelId,departmentId:dto.departmentId??null,storageKey,mime,sizeBytes:String(file.size)});} catch(e) {await fs.unlink(join(root,storageKey)); throw e;} await this.audit.record(principal.id,'file.create',id,dto.hotelId); return {data:{id,mime,sizeBytes:file.size}};
 }

 async download(principal:Principal,id:string) {const f=await this.files.createQueryBuilder('f').addSelect('f.storageKey').where('f.id = :id',{id}).getOne(); if(!f || !hasHotel(principal,f.hotelId) || (f.departmentId !== null && !canAccessDepartment(principal,f.departmentId)) || (f.ownerId!==principal.id && !canAccessDepartment(principal,f.departmentId))) throw new NotFoundException(); return this.openAuthorizedRecord(f); }
 /** Internal only: caller must first verify authorization, scope, and the owning domain link. */
 async openAuthorizedRecord(f:FileRecord) {if(!/^[0-9a-f-]{36}$/i.test(f.storageKey)) throw new NotFoundException(); const path=join(resolve(process.env.STORAGE_PATH || './storage'),f.storageKey); try {await fs.access(path);} catch {throw new NotFoundException();} return {mime:f.mime,stream:createReadStream(path)}; }
}
