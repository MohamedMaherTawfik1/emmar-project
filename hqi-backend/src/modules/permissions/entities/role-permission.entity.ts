import { Entity, PrimaryColumn } from 'typeorm';

@Entity('role_permissions') export class RolePermission {
  @PrimaryColumn({name:'role_id',length:64}) roleId!: string;
  @PrimaryColumn({name:'permission_id',length:100}) permissionId!: string;
}
