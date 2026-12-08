import {BadRequestException,ConflictException,ForbiddenException,Injectable,NotFoundException} from '@nestjs/common';
import {InjectRepository} from '@nestjs/typeorm';
import {DataSource,EntityManager,Repository} from 'typeorm';
import {randomUUID} from 'crypto';
import {Principal} from '../../common/interfaces/principal';
import {hasHotel} from '../../common/utils/scope';
import {Hotel} from '../hotels/entities/hotel.entity';
import {Department} from '../departments/entities/department.entity';
import {AuditLog} from '../audit-logs/entities/audit-log.entity';
import {validDay} from '../reviews/reviews.service';
import {TrainingPlan} from './entities/training-plan.entity';
import {CreateTrainingPlanDto,TrainingPlanFiltersDto,UpdateTrainingPlanDto} from './dto/training-plan.dto';

export function trainingState(row:Pick<TrainingPlan,'status'|'trainingDate'|'trainingTime'|'completedAt'>,now=new Date()):'draft'|'cancelled'|'scheduled'|'overdue'|'completed'{
 if(row.status==='draft')return 'draft';if(row.status==='cancelled')return 'cancelled';if(row.completedAt)return 'completed';
 const time=row.trainingTime.slice(0,5),scheduled=new Date(`${row.trainingDate}T${time}:00+03:00`);
 return now.getTime()>scheduled.getTime()?'overdue':'scheduled';
}
function canManage(p:Principal){return ['admin','trainer'].includes(p.roleId)&&p.permissions.includes('training.plan.manage');}
function allDepartments(p:Principal){return ['admin','trainer','quality'].includes(p.roleId);}
function display(row:TrainingPlan){return {...row,trainingTime:row.trainingTime.slice(0,5),state:trainingState(row),timezone:'Asia/Riyadh'};}
@Injectable() export class TrainingPlanService {
 constructor(private readonly db:DataSource,@InjectRepository(TrainingPlan) private readonly repo:Repository<TrainingPlan>){}
 private requireRead(p:Principal){if(!p.permissions.includes('training.plan.read'))throw new ForbiddenException();}
 private requireManage(p:Principal){if(!canManage(p))throw new ForbiddenException();}
 private scope(p:Principal,hotelId:string,departmentId:string){if(!hasHotel(p,hotelId)||(!allDepartments(p)&&p.departmentId!==departmentId))throw new NotFoundException();}
 private visible(p:Principal,row:TrainingPlan){this.scope(p,row.hotelId,row.departmentId);if(!canManage(p)&&!row.publishedAt)throw new NotFoundException();}
 private async validate(m:EntityManager,p:Principal,x:CreateTrainingPlanDto){
  this.scope(p,x.hotelId,x.departmentId);
  if(!x.topic?.trim()||!x.trainer?.trim()||(!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(x.trainingDate)||!validDay(x.trainingDate))||!/^([01]\d|2[0-3]):[0-5]\d$/.test(x.trainingTime))throw new BadRequestException('Invalid training plan fields');
  if(!await m.getRepository(Hotel).findOneBy({id:x.hotelId,active:true})||!await m.getRepository(Department).findOneBy({id:x.departmentId,active:true}))throw new BadRequestException('Invalid hotel or department');
 }
 private async audit(m:EntityManager,p:Principal,row:TrainingPlan,action:string){await m.getRepository(AuditLog).insert({id:randomUUID(),actorId:p.id,action:'training_plan.'+action,targetId:row.id,hotelId:row.hotelId,requestId:null,context:{departmentId:row.departmentId},createdAt:new Date()});}
 async list(p:Principal,f:TrainingPlanFiltersDto){this.requireRead(p);if(f.hotelId&&!hasHotel(p,f.hotelId))throw new NotFoundException();if(f.departmentId&&!allDepartments(p)&&f.departmentId!==p.departmentId)throw new NotFoundException();
  const q=this.repo.createQueryBuilder('p');if(!p.globalScope){if(!p.hotelIds.length)q.andWhere('1=0');else q.andWhere('p.hotel_id IN (:...hotels)',{hotels:p.hotelIds});}if(!allDepartments(p)){if(!p.departmentId)q.andWhere('1=0');else q.andWhere('p.department_id = :department',{department:p.departmentId});}if(!canManage(p))q.andWhere('p.published_at IS NOT NULL');if(f.hotelId)q.andWhere('p.hotel_id = :hotelId',{hotelId:f.hotelId});if(f.departmentId)q.andWhere('p.department_id = :departmentId',{departmentId:f.departmentId});if(f.month){if(f.month==='9999-12')q.andWhere('p.training_date >= :first AND p.training_date <= :last',{first:'9999-12-01',last:'9999-12-31'});else q.andWhere('p.training_date >= :first AND p.training_date < :next',{first:f.month+'-01',next:nextMonth(f.month)});}const rows=await q.orderBy('p.training_date','ASC').addOrderBy('p.training_time','ASC').addOrderBy('p.id','ASC').getMany();return {data:rows.map(display)};
 }
 async get(p:Principal,id:string){this.requireRead(p);const row=await this.repo.findOneBy({id});if(!row)throw new NotFoundException();this.visible(p,row);return {data:display(row)};}
 async create(p:Principal,dto:CreateTrainingPlanDto){this.requireManage(p);return this.db.transaction(async m=>{await this.validate(m,p,dto);const now=new Date(),repo=m.getRepository(TrainingPlan);const row=repo.create({id:randomUUID(),hotelId:dto.hotelId,departmentId:dto.departmentId,topic:dto.topic.trim(),trainingDate:dto.trainingDate,trainingTime:dto.trainingTime,trainer:dto.trainer.trim(),sopReference:dto.sopReference?.trim()||null,status:'draft',publishedAt:null,publishedBy:null,cancelledAt:null,cancelledBy:null,completedAt:null,createdBy:p.id,createdAt:now,updatedAt:now,version:1});await repo.insert(row);await this.audit(m,p,row,'create');return {data:display(row)};});}
 private async locked(m:EntityManager,p:Principal,id:string,version:number){const repo=m.getRepository(TrainingPlan),row=await repo.createQueryBuilder('p').setLock('pessimistic_write').where('p.id = :id',{id}).getOne();if(!row)throw new NotFoundException();this.scope(p,row.hotelId,row.departmentId);if(row.version!==version)throw new ConflictException('Training plan has changed');return {repo,row};}
 async update(p:Principal,id:string,dto:UpdateTrainingPlanDto){this.requireManage(p);return this.db.transaction(async m=>{const {repo,row}=await this.locked(m,p,id,dto.version);if(row.status!=='draft')throw new ConflictException('Only draft plans can be edited');for(const field of ['hotelId','departmentId','topic','trainingDate','trainingTime','trainer'] as const)if(dto[field]===null)throw new BadRequestException('Invalid training plan fields');const merged={hotelId:dto.hotelId??row.hotelId,departmentId:dto.departmentId??row.departmentId,topic:dto.topic??row.topic,trainingDate:dto.trainingDate??row.trainingDate,trainingTime:dto.trainingTime??row.trainingTime.slice(0,5),trainer:dto.trainer??row.trainer,sopReference:dto.sopReference===undefined?row.sopReference:dto.sopReference};await this.validate(m,p,merged);Object.assign(row,merged,{topic:merged.topic.trim(),trainer:merged.trainer.trim(),sopReference:merged.sopReference?.trim()||null,version:row.version+1,updatedAt:new Date()});await repo.save(row);await this.audit(m,p,row,'update');return {data:display(row)};});}
 async transition(p:Principal,id:string,version:number,action:'publish'|'cancel'){this.requireManage(p);return this.db.transaction(async m=>{const {repo,row}=await this.locked(m,p,id,version);if(action==='publish'&&row.status!=='draft')throw new ConflictException('Only draft plans can be published');if(action==='cancel'&&(row.status==='cancelled'||row.completedAt))throw new ConflictException('Training plan cannot be cancelled');const now=new Date();if(action==='publish'){await this.validate(m,p,{hotelId:row.hotelId,departmentId:row.departmentId,topic:row.topic,trainingDate:row.trainingDate,trainingTime:row.trainingTime.slice(0,5),trainer:row.trainer,sopReference:row.sopReference});row.status='published';row.publishedAt=now;row.publishedBy=p.id;}else{row.status='cancelled';row.cancelledAt=now;row.cancelledBy=p.id;}row.version++;row.updatedAt=now;await repo.save(row);await this.audit(m,p,row,action);return {data:display(row)};});}
}
export function nextMonth(month:string){const [y,m]=month.split('-').map(Number);return m===12?`${y+1}-01-01`:`${y}-${String(m+1).padStart(2,'0')}-01`;}
