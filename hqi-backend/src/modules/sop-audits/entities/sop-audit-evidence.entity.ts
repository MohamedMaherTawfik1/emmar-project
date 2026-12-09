import {Column,Entity,PrimaryColumn} from 'typeorm';
@Entity('sop_audit_evidence') export class SopAuditEvidence {
 @PrimaryColumn({name:'audit_id',length:64}) auditId!:string;
 @PrimaryColumn({name:'item_id',length:80}) itemId!:string;
 @PrimaryColumn({name:'file_id',length:64}) fileId!:string;
 @Column({name:'added_by',length:64}) addedBy!:string;
 @Column({name:'created_at',type:'datetime',precision:3}) createdAt!:Date;
}
