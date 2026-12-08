import {Column,Entity,Index,PrimaryColumn} from 'typeorm';
export type TrainingPlanStatus='draft'|'published'|'cancelled';
@Entity('training_plans') @Index(['hotelId','departmentId','trainingDate'])
export class TrainingPlan {
 @PrimaryColumn({length:64}) id!:string;
 @Column({name:'hotel_id',length:64}) hotelId!:string;
 @Column({name:'department_id',length:64}) departmentId!:string;
 @Column({length:200}) topic!:string;
 @Column({name:'training_date',type:'date'}) trainingDate!:string;
 @Column({name:'training_time',type:'time'}) trainingTime!:string;
 @Column({length:160}) trainer!:string;
 @Column({name:'sop_reference',type:'varchar',length:160,nullable:true}) sopReference!:string|null;
 @Column({type:'varchar',length:16}) status!:TrainingPlanStatus;
 @Column({name:'published_at',type:'datetime',precision:3,nullable:true}) publishedAt!:Date|null;
 @Column({name:'published_by',type:'varchar',length:64,nullable:true}) publishedBy!:string|null;
 @Column({name:'cancelled_at',type:'datetime',precision:3,nullable:true}) cancelledAt!:Date|null;
 @Column({name:'cancelled_by',type:'varchar',length:64,nullable:true}) cancelledBy!:string|null;
 /** Reserved for the S07 execution-report transaction; never writable through S06. */
 @Column({name:'completed_at',type:'datetime',precision:3,nullable:true}) completedAt!:Date|null;
 @Column({name:'created_by',length:64}) createdBy!:string;
 @Column({name:'created_at',type:'datetime',precision:3}) createdAt!:Date;
 @Column({name:'updated_at',type:'datetime',precision:3}) updatedAt!:Date;
 @Column({type:'int',default:1}) version!:number;
}
