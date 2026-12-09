import {Column,Entity,Index,PrimaryColumn} from 'typeorm';
@Entity('training_reports') @Index(['hotelId','departmentId','executionDate'])
export class TrainingReport {
 @PrimaryColumn({length:64}) id!:string;
 @Index({unique:true}) @Column({name:'plan_id',length:64}) planId!:string;
 @Column({name:'hotel_id',length:64}) hotelId!:string;
 @Column({name:'department_id',length:64}) departmentId!:string;
 @Column({name:'execution_date',type:'date'}) executionDate!:string;
 @Column({length:200}) topic!:string;
 @Column({length:160}) trainer!:string;
 @Column({name:'target_job',length:160}) targetJob!:string;
 @Column({name:'created_by',length:64}) createdBy!:string;
 @Column({name:'created_at',type:'datetime',precision:3}) createdAt!:Date;
}
