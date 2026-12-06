import { Entity, PrimaryColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('files') export class FileRecord {
  @PrimaryColumn({length:64}) id!: string;
  @Column({name:'owner_id',length:64}) ownerId!: string;
  @Column({name:'hotel_id',length:64}) hotelId!: string;
  @Column({name:'department_id',type:'varchar',length:64,nullable:true}) departmentId!: string | null;
  @Column({name:'storage_key',length:255,unique:true,select:false}) storageKey!: string;
  @Column({length:100}) mime!: string;
  @Column({name:'size_bytes',type:'bigint'}) sizeBytes!: string;
  @CreateDateColumn({name:'created_at',type:'datetime',precision:3}) createdAt!: Date;
}
