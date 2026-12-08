import { Injectable,NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Principal } from '../../common/interfaces/principal';
import { hasHotel } from '../../common/utils/scope';
import { MetricsService } from './metrics.service';
import { KpiQueryDto } from './metrics.dto';
export function shiftMonth(month:string,offset:number){const [y,m]=month.split('-').map(Number),d=new Date(Date.UTC(y,m-1+offset,1));return `${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}`;}
export function bounds(month:string){const [y,m]=month.split('-').map(Number),last=new Date(Date.UTC(y,m,0)).getUTCDate();return {from:month+'-01',to:month+'-'+String(last).padStart(2,'0')};}
@Injectable() export class KpiService {
 constructor(private readonly db:DataSource,private readonly metrics:MetricsService){}
 async get(p:Principal,f:KpiQueryDto){const month=f.month||new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Riyadh',year:'numeric',month:'2-digit'}).format(new Date()).slice(0,7);if(f.hotelId&&!hasHotel(p,f.hotelId))throw new NotFoundException();
 const ids=f.hotelId?[f.hotelId]:p.globalScope?null:p.hotelIds;const hotels:any[]=ids===null?await this.db.query('SELECT id,name FROM hotels WHERE active=1 ORDER BY name'):ids.length?await this.db.query(`SELECT id,name FROM hotels WHERE id IN (${ids.map(()=>'?').join(',')}) AND active=1 ORDER BY name`,ids):[];if(f.hotelId&&!hotels.length)throw new NotFoundException();
 const months=[month,shiftMonth(month,-1),shiftMonth(month,-2),shiftMonth(month,-12)];const periods=[];for(const m of months){const result=await this.metrics.get(p,{...bounds(m),hotelId:f.hotelId});periods.push({month:m,metrics:result.data});}
 const byHotel=[];for(const h of hotels){const history=[];for(const m of months){const result=await this.metrics.get(p,{...bounds(m),hotelId:h.id});history.push({month:m,metrics:result.data});}byHotel.push({...h,metrics:history[0].metrics,periods:history});}
 return {data:{month,periods,hotels:byHotel}};
 }
}
