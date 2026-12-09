import {Column,Entity,PrimaryColumn} from 'typeorm';
@Entity('training_report_evidence') export class TrainingReportEvidence {
 @PrimaryColumn({name:'report_id',length:64}) reportId!:string;
 @PrimaryColumn({name:'file_id',length:64}) fileId!:string;
 @Column({name:'added_by',length:64}) addedBy!:string;
 @Column({name:'created_at',type:'datetime',precision:3}) createdAt!:Date;
}
