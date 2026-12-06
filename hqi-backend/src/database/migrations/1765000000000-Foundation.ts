import { MigrationInterface, QueryRunner } from 'typeorm';
export class Foundation1765000000000 implements MigrationInterface {
  async up(q: QueryRunner): Promise<void> {
    const tables = [
      `CREATE TABLE hotels (id VARCHAR(64) PRIMARY KEY, name VARCHAR(200) NOT NULL, active TINYINT NOT NULL DEFAULT 1)`,
      `CREATE TABLE departments (id VARCHAR(64) PRIMARY KEY, name VARCHAR(160) NOT NULL UNIQUE, active TINYINT NOT NULL DEFAULT 1)`,
      `CREATE TABLE roles (id VARCHAR(64) PRIMARY KEY, name VARCHAR(160) NOT NULL)`,
      `CREATE TABLE permissions (id VARCHAR(100) PRIMARY KEY)`,
      `CREATE TABLE role_permissions (role_id VARCHAR(64) NOT NULL, permission_id VARCHAR(100) NOT NULL, PRIMARY KEY(role_id, permission_id), FOREIGN KEY(role_id) REFERENCES roles(id), FOREIGN KEY(permission_id) REFERENCES permissions(id))`,
      `CREATE TABLE users (id VARCHAR(64) PRIMARY KEY, email VARCHAR(255) NOT NULL UNIQUE, name VARCHAR(160) NOT NULL, password_hash VARCHAR(255) NOT NULL, role_id VARCHAR(64) NOT NULL, department_id VARCHAR(64) NULL, active TINYINT NOT NULL DEFAULT 1, must_change TINYINT NOT NULL DEFAULT 1, global_scope TINYINT NOT NULL DEFAULT 0, created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), FOREIGN KEY(role_id) REFERENCES roles(id), FOREIGN KEY(department_id) REFERENCES departments(id))`,
      `CREATE TABLE user_hotels (user_id VARCHAR(64) NOT NULL, hotel_id VARCHAR(64) NOT NULL, PRIMARY KEY(user_id,hotel_id), FOREIGN KEY(user_id) REFERENCES users(id), FOREIGN KEY(hotel_id) REFERENCES hotels(id))`,
      `CREATE TABLE sessions (id VARCHAR(64) PRIMARY KEY, user_id VARCHAR(64) NOT NULL, refresh_hash VARCHAR(255) NOT NULL, expires_at DATETIME(3) NOT NULL, revoked_at DATETIME(3) NULL, INDEX(user_id), FOREIGN KEY(user_id) REFERENCES users(id))`,
      `CREATE TABLE files (id VARCHAR(64) PRIMARY KEY, owner_id VARCHAR(64) NOT NULL, hotel_id VARCHAR(64) NOT NULL, department_id VARCHAR(64) NULL, storage_key VARCHAR(255) NOT NULL UNIQUE, mime VARCHAR(100) NOT NULL, size_bytes BIGINT NOT NULL, created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), FOREIGN KEY(owner_id) REFERENCES users(id), FOREIGN KEY(hotel_id) REFERENCES hotels(id), FOREIGN KEY(department_id) REFERENCES departments(id))`,
      `CREATE TABLE audit_logs (id VARCHAR(64) PRIMARY KEY, actor_id VARCHAR(64) NULL, action VARCHAR(100) NOT NULL, target_id VARCHAR(64) NULL, request_id VARCHAR(64) NULL, hotel_id VARCHAR(64) NULL, context JSON NULL, created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), INDEX(hotel_id,created_at), FOREIGN KEY(actor_id) REFERENCES users(id), FOREIGN KEY(hotel_id) REFERENCES hotels(id))`
    ];
    for (const table of tables) await q.query(table + ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci');
  }
  async down(q: QueryRunner): Promise<void> {
    for (const table of ['audit_logs','files','sessions','user_hotels','users','role_permissions','permissions','roles','departments','hotels']) await q.query(`DROP TABLE \`${table}\``);
  }
}
