import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('hotels') export class Hotel {
  @PrimaryColumn({length:64}) id!: string;
  @Column({length:200}) name!: string;
  @Column({default:true}) active!: boolean;
}
