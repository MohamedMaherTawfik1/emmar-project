import { Entity, PrimaryColumn } from 'typeorm';

@Entity('permissions') export class Permission {
  @PrimaryColumn({length:100}) id!: string;
}
