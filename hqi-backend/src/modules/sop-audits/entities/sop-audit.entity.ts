import {Column,Entity,Index,PrimaryColumn} from 'typeorm';
export type SopChecklist={id:string;title:string;items:{id:string;text:string}[]};
@Entity('sop_audits') @Index(['hotelId','departmentId','createdAt']) export class SopAudit {
 @PrimaryColumn({length:64}) id!:string;
 @Column({name:'hotel_id',length:64}) hotelId!:string;
 @Column({name:'department_id',length:64}) departmentId!:string;
 @Column({name:'owner_id',length:64}) ownerId!:string;
 @Column({name:'checklist_id',length:80}) checklistId!:string;
 @Column({name:'checklist_snapshot',type:'json'}) checklistSnapshot!:SopChecklist;
 @Column({length:16}) status!:'in_progress'|'completed';
 @Column({name:'compliant_count',type:'int',nullable:true}) compliantCount!:number|null;
 @Column({name:'noncompliant_count',type:'int',nullable:true}) noncompliantCount!:number|null;
 @Column({name:'not_applicable_count',type:'int',nullable:true}) notApplicableCount!:number|null;
 @Column({name:'compliance_percent',type:'decimal',precision:5,scale:2,nullable:true}) compliancePercent!:string|null;
 @Column({name:'completed_at',type:'datetime',precision:3,nullable:true}) completedAt!:Date|null;
 @Column({name:'created_at',type:'datetime',precision:3}) createdAt!:Date;
 @Column({name:'updated_at',type:'datetime',precision:3}) updatedAt!:Date;
 @Column({type:'int',default:1}) version!:number;
}
