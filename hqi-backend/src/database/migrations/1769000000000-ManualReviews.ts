import { MigrationInterface, QueryRunner } from 'typeorm';
export class ManualReviews1769000000000 implements MigrationInterface {
 async up(q:QueryRunner){for(const sql of [
 `CREATE TABLE reviews (id VARCHAR(64) PRIMARY KEY, hotel_id VARCHAR(64) NOT NULL, platform VARCHAR(24) NOT NULL, review_date DATE NOT NULL, score DECIMAL(5,2) NULL, score_max TINYINT NOT NULL, stars TINYINT NOT NULL, booking_no VARCHAR(40) NOT NULL DEFAULT '', guest VARCHAR(80) NOT NULL DEFAULT '', room VARCHAR(10) NOT NULL DEFAULT '', note TEXT NOT NULL, item VARCHAR(160) NOT NULL DEFAULT '', contacted TINYINT NOT NULL DEFAULT 0, responder VARCHAR(160) NOT NULL DEFAULT '', contact_on DATE NULL, follow_up_result VARCHAR(80) NOT NULL DEFAULT '', new_stars TINYINT NULL, follow_up_note VARCHAR(300) NOT NULL DEFAULT '', created_by VARCHAR(64) NOT NULL, created_at DATETIME(3) NOT NULL, updated_at DATETIME(3) NOT NULL, version INT NOT NULL DEFAULT 1, FOREIGN KEY(hotel_id) REFERENCES hotels(id), FOREIGN KEY(created_by) REFERENCES users(id), INDEX(hotel_id,review_date,platform), INDEX(hotel_id,stars,contacted))`,
 `CREATE TABLE review_events (id VARCHAR(64) PRIMARY KEY, review_id VARCHAR(64) NOT NULL, actor_id VARCHAR(64) NOT NULL, kind VARCHAR(32) NOT NULL, created_at DATETIME(3) NOT NULL, FOREIGN KEY(review_id) REFERENCES reviews(id), FOREIGN KEY(actor_id) REFERENCES users(id), INDEX(review_id,created_at))`
 ]) await q.query(sql+' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'); }
 async down(q:QueryRunner){await q.query('DROP TABLE review_events');await q.query('DROP TABLE reviews');}
}
