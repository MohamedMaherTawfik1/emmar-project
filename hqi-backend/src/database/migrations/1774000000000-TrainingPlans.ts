import {MigrationInterface,QueryRunner} from 'typeorm';
/** Additive S06 tables and provisional least-privilege role grants. */
export class TrainingPlans1774000000000 implements MigrationInterface {
 async up(q:QueryRunner){
  await q.query(`CREATE TABLE training_plans (id VARCHAR(64) PRIMARY KEY, hotel_id VARCHAR(64) NOT NULL, department_id VARCHAR(64) NOT NULL, topic VARCHAR(200) NOT NULL, training_date DATE NOT NULL, training_time TIME NOT NULL, trainer VARCHAR(160) NOT NULL, sop_reference VARCHAR(160) NULL, status VARCHAR(16) NOT NULL, published_at DATETIME(3) NULL, published_by VARCHAR(64) NULL, cancelled_at DATETIME(3) NULL, cancelled_by VARCHAR(64) NULL, completed_at DATETIME(3) NULL, created_by VARCHAR(64) NOT NULL, created_at DATETIME(3) NOT NULL, updated_at DATETIME(3) NOT NULL, version INT NOT NULL DEFAULT 1, CONSTRAINT fk_tp_hotel FOREIGN KEY (hotel_id) REFERENCES hotels(id), CONSTRAINT fk_tp_department FOREIGN KEY (department_id) REFERENCES departments(id), CONSTRAINT fk_tp_creator FOREIGN KEY (created_by) REFERENCES users(id), CONSTRAINT fk_tp_publisher FOREIGN KEY (published_by) REFERENCES users(id), CONSTRAINT fk_tp_canceller FOREIGN KEY (cancelled_by) REFERENCES users(id), INDEX idx_tp_scope_month (hotel_id,department_id,training_date), INDEX idx_tp_state (status,training_date)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
  await q.query(`INSERT IGNORE INTO permissions (id) VALUES ('training.plan.read'),('training.plan.manage')`);
  await q.query(`INSERT IGNORE INTO role_permissions (role_id,permission_id) SELECT r.id,p.id FROM roles r CROSS JOIN permissions p WHERE (r.id IN ('admin','trainer') AND p.id IN ('training.plan.read','training.plan.manage')) OR (r.id IN ('quality','hklead','maintlead') AND p.id='training.plan.read')`);
 }
 async down(_q:QueryRunner){throw new Error('Manual rollback required to preserve training data and any independently assigned permissions');}
}
