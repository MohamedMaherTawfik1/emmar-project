import { Entity, PrimaryColumn, Column, Index } from 'typeorm';

@Entity('sessions') export class Session {
  @PrimaryColumn({length:64}) id!: string;
  @Index() @Column({name:'user_id',length:64}) userId!: string;
  @Column({name:'refresh_hash',length:255,select:false}) refreshHash!: string;
  @Column({name:'expires_at',type:'datetime',precision:3}) expiresAt!: Date;
  @Column({name:'revoked_at',type:'datetime',precision:3,nullable:true}) revokedAt!: Date | null;
}
