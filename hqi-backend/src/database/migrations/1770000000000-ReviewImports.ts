import { MigrationInterface, QueryRunner } from 'typeorm';
export class ReviewImports1770000000000 implements MigrationInterface {
 async up(q:QueryRunner){for(const sql of [
 `CREATE TABLE review_import_batches (id VARCHAR(64) PRIMARY KEY, hotel_id VARCHAR(64) NOT NULL, actor_id VARCHAR(64) NOT NULL, file_hash CHAR(64) NOT NULL, policy_hash CHAR(64) NOT NULL, preview_rows JSON NULL, state VARCHAR(24) NOT NULL, result JSON NULL, created_at DATETIME(3) NOT NULL, expires_at DATETIME(3) NOT NULL, committed_at DATETIME(3) NULL, FOREIGN KEY(hotel_id) REFERENCES hotels(id), FOREIGN KEY(actor_id) REFERENCES users(id), INDEX(actor_id,expires_at))`,
 `CREATE TABLE review_import_files (hotel_id VARCHAR(64) NOT NULL, file_hash CHAR(64) NOT NULL, batch_id VARCHAR(64) NOT NULL, PRIMARY KEY(hotel_id,file_hash), FOREIGN KEY(hotel_id) REFERENCES hotels(id), FOREIGN KEY(batch_id) REFERENCES review_import_batches(id))`,
 `CREATE TABLE review_import_keys (key_hash CHAR(64) PRIMARY KEY, hotel_id VARCHAR(64) NOT NULL, review_id VARCHAR(64) NOT NULL UNIQUE, batch_id VARCHAR(64) NOT NULL, FOREIGN KEY(hotel_id) REFERENCES hotels(id), FOREIGN KEY(review_id) REFERENCES reviews(id), FOREIGN KEY(batch_id) REFERENCES review_import_batches(id))`
 ])await q.query(sql+' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci');await q.query('ALTER TABLE reviews ADD import_batch_id VARCHAR(64) NULL, ADD CONSTRAINT fk_review_import_batch FOREIGN KEY(import_batch_id) REFERENCES review_import_batches(id)');}
 async down(q:QueryRunner){await q.query('ALTER TABLE reviews DROP FOREIGN KEY fk_review_import_batch, DROP COLUMN import_batch_id');for(const t of ['review_import_keys','review_import_files','review_import_batches'])await q.query(`DROP TABLE \`${t}\``);}
}
