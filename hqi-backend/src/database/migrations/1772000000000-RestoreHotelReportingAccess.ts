import { MigrationInterface, QueryRunner } from 'typeorm';
/** Add only explicit, hotel-scoped read capabilities. Existing grants and users are untouched. */
export class RestoreHotelReportingAccess1772000000000 implements MigrationInterface {
 async up(q:QueryRunner){await q.query(`INSERT IGNORE INTO role_permissions (role_id, permission_id) SELECT r.id, p.id FROM roles r CROSS JOIN permissions p WHERE r.id IN ('quality','manager') AND p.id IN ('hotels.read','complaints.read','inspections.read','walks.read','capa.read','reviews.read','metrics.read','reports.read')`);}
 async down(_q:QueryRunner){throw new Error('Automatic rollback would remove pre-existing role grants; review and revoke individually');}
}
