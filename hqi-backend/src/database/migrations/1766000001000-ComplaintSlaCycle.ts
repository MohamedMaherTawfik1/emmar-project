import { MigrationInterface, QueryRunner } from 'typeorm';
export class ComplaintSlaCycle1766000001000 implements MigrationInterface {
 async up(q:QueryRunner){await q.query('ALTER TABLE complaints ADD sla_started_at DATETIME(3) NULL');await q.query('UPDATE complaints SET sla_started_at=created_at WHERE sla_started_at IS NULL');await q.query('ALTER TABLE complaints MODIFY sla_started_at DATETIME(3) NOT NULL');}
 async down(q:QueryRunner){await q.query('ALTER TABLE complaints DROP COLUMN sla_started_at');}
}
