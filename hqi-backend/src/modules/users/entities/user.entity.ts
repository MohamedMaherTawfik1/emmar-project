import { Entity, PrimaryColumn, Column, Index, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('users') export class User {
  @PrimaryColumn({length:64}) id!: string;
  @Index({unique:true}) @Column({length:255}) email!: string;
  @Column({length:160}) name!: string;
  @Column({name:'password_hash',length:255,select:false}) passwordHash!: string;
  @Column({name:'role_id',length:64}) roleId!: string;
  @Column({name:'department_id',type:'varchar',length:64,nullable:true}) departmentId!: string | null;
  @Column({default:true}) active!: boolean;
  @Column({name:'must_change',default:true}) mustChange!: boolean;
  @Column({name:'global_scope',default:false}) globalScope!: boolean;
  @CreateDateColumn({name:'created_at',type:'datetime',precision:3}) createdAt!: Date;
  @UpdateDateColumn({name:'updated_at',type:'datetime',precision:3}) updatedAt!: Date;
}
