import { MigrationInterface,QueryRunner } from 'typeorm';
/** Additive permission catalog only. Operational role grants require approval. */
export class ReportingPermissions1771000000000 implements MigrationInterface {
 async up(q:QueryRunner){await q.query("INSERT IGNORE INTO permissions(id) VALUES ('metrics.read'),('reports.read')");await q.query("INSERT IGNORE INTO role_permissions(role_id,permission_id) SELECT 'admin',p.id FROM permissions p JOIN roles r ON r.id='admin' WHERE p.id IN ('metrics.read','reports.read')");}
 async down(q:QueryRunner){const rows=await q.query("SELECT COUNT(*) AS n FROM role_permissions WHERE permission_id IN ('metrics.read','reports.read') AND role_id<>'admin'");if(Number(rows[0].n))throw new Error('Remove reporting grants explicitly before rollback');await q.query("DELETE FROM role_permissions WHERE role_id='admin' AND permission_id IN ('metrics.read','reports.read')");await q.query("DELETE FROM permissions WHERE id IN ('metrics.read','reports.read')");}
}
