import { Column, Entity, Index, PrimaryColumn } from 'typeorm';
@Entity('review_events') @Index(['reviewId','createdAt']) export class ReviewEvent {
 @PrimaryColumn({length:64}) id!:string;
 @Column({name:'review_id',length:64}) reviewId!:string;
 @Column({name:'actor_id',length:64}) actorId!:string;
 @Column({length:32}) kind!:string;
 @Column({name:'created_at',type:'datetime',precision:3}) createdAt!:Date;
}
