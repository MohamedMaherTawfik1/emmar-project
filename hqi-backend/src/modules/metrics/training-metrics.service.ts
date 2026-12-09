import {BadRequestException, ForbiddenException, Injectable, NotFoundException} from '@nestjs/common';
import {DataSource} from 'typeorm';
import {Principal} from '../../common/interfaces/principal';
import {hasHotel} from '../../common/utils/scope';
import {TrainingPlanFiltersDto} from '../training-plan/dto/training-plan.dto';
import {nextMonth} from '../training-plan/training-plan.service';

const unrestrictedDepartments=['admin','trainer','quality'];
const reportRoles=['admin','trainer','quality','hklead','maintlead'];
@Injectable() export class TrainingMetricsService {
 constructor(private readonly db:DataSource){}
 async get(p:Principal,f:TrainingPlanFiltersDto, report=false){
  if(!p.permissions.includes('training.plan.read')) throw new ForbiddenException();
  if(report&&(!p.permissions.includes('training.report.read')||!reportRoles.includes(p.roleId))) throw new ForbiddenException();
  if(f.month&&!/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(f.month)) throw new BadRequestException('Invalid month');
  if(f.hotelId&&!hasHotel(p,f.hotelId)) throw new NotFoundException();
  const allDepartments=unrestrictedDepartments.includes(p.roleId);
  if(f.departmentId&&!allDepartments&&f.departmentId!==p.departmentId) throw new NotFoundException();
  const where=["p.status = 'published'",'p.published_at IS NOT NULL']; const args:string[]=[];
  if(!p.globalScope){if(!p.hotelIds.length)where.push('1=0');else {where.push(`p.hotel_id IN (${p.hotelIds.map(()=>'?').join(',')})`);args.push(...p.hotelIds);}}
  if(!allDepartments){if(!p.departmentId)where.push('1=0');else {where.push('p.department_id = ?');args.push(p.departmentId);}}
  if(f.hotelId){where.push('p.hotel_id = ?');args.push(f.hotelId);}
  if(f.departmentId){where.push('p.department_id = ?');args.push(f.departmentId);}
  if(f.month){where.push('p.training_date >= ?');args.push(f.month+'-01');if(f.month==='9999-12'){where.push('p.training_date <= ?');args.push('9999-12-31');}else{where.push('p.training_date < ?');args.push(nextMonth(f.month));}}
  const canSeeReports=p.permissions.includes('training.report.read')&&reportRoles.includes(p.roleId);
  const sql=`SELECT COUNT(DISTINCT p.id) AS planned, COUNT(DISTINCT CASE WHEN p.completed_at IS NOT NULL THEN p.id END) AS completed, COUNT(DISTINCT CASE WHEN p.completed_at IS NULL AND TIMESTAMP(p.training_date,p.training_time) < DATE_ADD(UTC_TIMESTAMP(3), INTERVAL 3 HOUR) THEN p.id END) AS overdue, ${canSeeReports?'COUNT(DISTINCT r.id)':'NULL'} AS reportCount FROM training_plans p ${canSeeReports?'LEFT JOIN training_reports r ON r.plan_id = p.id AND r.hotel_id = p.hotel_id AND r.department_id = p.department_id':''} WHERE ${where.join(' AND ')}`;
  const [row]=await this.db.query(sql,args);const planned=Number(row?.planned||0),completed=Number(row?.completed||0),overdue=Number(row?.overdue||0);
  return {data:{month:f.month||null,hotelId:f.hotelId||null,departmentId:f.departmentId||null,timezone:'Asia/Riyadh',planned,completed,overdue,executionPercent:planned?Math.round(completed*10000/planned)/100:null,reportCount:canSeeReports?Number(row?.reportCount||0):null}};
 }
}
