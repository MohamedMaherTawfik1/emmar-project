import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('departments') export class Department {
  @PrimaryColumn({length:64}) id!: string;
  @Column({length:160, unique:true}) name!: string;
  @Column({default:true}) active!: boolean;
}
