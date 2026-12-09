import {Column,Entity,PrimaryColumn} from 'typeorm';
export type SopResult='compliant'|'non_compliant'|'not_applicable';
@Entity('sop_audit_answers') export class SopAuditAnswer {
 @PrimaryColumn({name:'audit_id',length:64}) auditId!:string;
 @PrimaryColumn({name:'item_id',length:80}) itemId!:string;
 @Column({length:24}) result!:SopResult;
 @Column({type:'varchar',length:2000,nullable:true}) note!:string|null;
 @Column({name:'updated_at',type:'datetime',precision:3}) updatedAt!:Date;
}
