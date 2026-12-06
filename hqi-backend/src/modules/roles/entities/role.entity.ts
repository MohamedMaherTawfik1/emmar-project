import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('roles') export class Role {
  @PrimaryColumn({length:64}) id!: string;
  @Column({length:160}) name!: string;
}
