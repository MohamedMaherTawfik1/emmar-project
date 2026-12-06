// Run only against an explicitly configured disposable MySQL database.
const { DataSource } = require('typeorm');
const { databaseOptions, initializeUtc } = require('../dist/database/data-source');
(async () => {
 if (process.env.CONFIRM_DISPOSABLE_DB !== process.env.DB_NAME || !process.env.DB_NAME) throw Error('CONFIRM_DISPOSABLE_DB must match DB_NAME');
 const db = await initializeUtc(new DataSource(databaseOptions()));
 try {
  await db.runMigrations();
  const rows = await Promise.all(Array.from({length: 10}, () => db.query('SELECT @@session.time_zone AS tz')));
  if (rows.some(r => r[0].tz !== '+00:00')) throw Error('Database session is not UTC');
  const tables = await db.query("SELECT table_name FROM information_schema.tables WHERE table_schema = DATABASE()");
  for (const name of ['users','sessions','hotels','departments','files','audit_logs']) if (!tables.some(t => Object.values(t).includes(name))) throw Error(`Missing ${name}`);
  console.log('MySQL migration and UTC checks passed');
 } finally { await db.destroy(); }
})().catch(e => {console.error(e);process.exitCode=1;});
