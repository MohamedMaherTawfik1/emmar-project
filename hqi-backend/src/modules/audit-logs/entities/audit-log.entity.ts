import { Entity, PrimaryColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('audit_logs') export class AuditLog {
  @PrimaryColumn({length:64}) id!: string;
  @Column({name:'actor_id',type:'varchar',length:64,nullable:true}) actorId!: string | null;
  @Column({length:100}) action!: string;
  @Column({name:'target_id',type:'varchar',length:64,nullable:true}) targetId!: string | null;
  @Column({name:'request_id',type:'varchar',length:64,nullable:true}) requestId!: string | null;
  @Column({name:'hotel_id',type:'varchar',length:64,nullable:true}) hotelId!: string | null;
  @Column({type:'json',nullable:true}) context!: object | null;
  @CreateDateColumn({name:'created_at',type:'datetime',precision:3}) createdAt!: Date;
}
