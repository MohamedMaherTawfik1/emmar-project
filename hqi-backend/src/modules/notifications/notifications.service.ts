import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Principal } from '../../common/interfaces/principal';

/** Only complaint events with an established recipient and an authorized hotel are exposed. */
@Injectable() export class NotificationsService {
 constructor(private readonly db:DataSource){}
 private scope(p:Principal){
  if(!p.permissions.includes('complaints.read'))return null;
  const kinds=p.roleId==='quality'?['escalation_quality','quality_notification']:p.roleId==='afom'?['escalation_afom']:['fodesk','reception'].includes(p.roleId)?['guest_reopened']:[];
  if(!kinds.length||(!p.globalScope&&!p.hotelIds.length))return null;
  const sql=`e.kind IN (${kinds.map(()=>'?').join(',')})`+(p.globalScope?'':` AND c.hotel_id IN (${p.hotelIds.map(()=>'?').join(',')})`);
  return {sql,args:[...kinds,...(p.globalScope?[]:p.hotelIds)]};
 }
 async list(p:Principal){const scope=this.scope(p);if(!scope)return {data:{items:[],unread:0}};
  const base=` FROM complaint_events e JOIN complaints c ON c.id=e.complaint_id JOIN hotels h ON h.id=c.hotel_id LEFT JOIN notification_reads n ON n.event_id=e.id AND n.user_id=? WHERE ${scope.sql}`;
  const args=[p.id,...scope.args];
  const [items,count]=await Promise.all([this.db.query(`SELECT e.id,e.kind,e.complaint_id AS complaintId,e.created_at AS createdAt,h.name AS hotelName,c.room,(n.event_id IS NULL) AS unread${base} ORDER BY e.created_at DESC,e.id DESC LIMIT 50`,args),this.db.query(`SELECT COUNT(*) AS total${base} AND n.event_id IS NULL`,args)]);
  return {data:{items:items.map((x:any)=>({...x,unread:!!Number(x.unread)})),unread:Number(count[0]?.total||0)}};
 }
 async read(p:Principal,id:string){const scope=this.scope(p);if(!scope)throw new NotFoundException();
  const rows=await this.db.query(`SELECT e.id FROM complaint_events e JOIN complaints c ON c.id=e.complaint_id WHERE e.id=? AND ${scope.sql}`,[id,...scope.args]);if(!rows.length)throw new NotFoundException();
  await this.db.query('INSERT IGNORE INTO notification_reads(user_id,event_id,read_at) VALUES (?,?,UTC_TIMESTAMP(3))',[p.id,id]);return {data:{success:true}};
 }
}
