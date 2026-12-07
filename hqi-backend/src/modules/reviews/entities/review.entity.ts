import { Column, Entity, Index, PrimaryColumn } from 'typeorm';
@Entity('reviews') @Index(['hotelId','reviewDate','platform']) export class Review {
 @PrimaryColumn({length:64}) id!:string;
 @Column({name:'hotel_id',length:64}) hotelId!:string;
 @Column({length:24}) platform!:string;
 @Column({name:'review_date',type:'date'}) reviewDate!:string;
 @Column({type:'decimal',precision:5,scale:2,nullable:true}) score!:string|null;
 @Column({name:'score_max',type:'tinyint'}) scoreMax!:number;
 @Column({type:'tinyint'}) stars!:number;
 @Column({name:'booking_no',length:40,default:''}) bookingNo!:string;
 @Column({length:80,default:''}) guest!:string;
 @Column({length:10,default:''}) room!:string;
 @Column({type:'text'}) note!:string;
 @Column({length:160,default:''}) item!:string;
 @Column({default:false}) contacted!:boolean;
 @Column({length:160,default:''}) responder!:string;
 @Column({name:'contact_on',type:'date',nullable:true}) contactOn!:string|null;
 @Column({name:'follow_up_result',length:80,default:''}) followUpResult!:string;
 @Column({name:'new_stars',type:'tinyint',nullable:true}) newStars!:number|null;
 @Column({name:'follow_up_note',length:300,default:''}) followUpNote!:string;
 @Column({name:'import_batch_id',type:'varchar',length:64,nullable:true}) importBatchId!:string|null;
 @Column({name:'created_by',length:64}) createdBy!:string;
 @Column({name:'created_at',type:'datetime',precision:3}) createdAt!:Date;
 @Column({name:'updated_at',type:'datetime',precision:3}) updatedAt!:Date;
 @Column({type:'int',default:1}) version!:number;
}
