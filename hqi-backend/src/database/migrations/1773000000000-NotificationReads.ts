import { MigrationInterface, QueryRunner } from 'typeorm';
export class NotificationReads1773000000000 implements MigrationInterface {
 async up(q:QueryRunner){await q.query(`CREATE TABLE notification_reads (user_id VARCHAR(64) NOT NULL,event_id VARCHAR(64) NOT NULL,read_at DATETIME(3) NOT NULL,PRIMARY KEY(user_id,event_id),FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,FOREIGN KEY(event_id) REFERENCES complaint_events(id) ON DELETE CASCADE) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);}
 async down(_q:QueryRunner){throw new Error('Notification read history must be reviewed before removal');}
}
