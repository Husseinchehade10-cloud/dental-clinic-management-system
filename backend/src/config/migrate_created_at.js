/**
 * Migration: add CreatedAt column to the Patient table (idempotent).
 * Run once: node backend/src/config/migrate_created_at.js
 */
const { poolPromise } = require('./db');

(async () => {
  try {
    const pool = await poolPromise;

    // Check if the column already exists — safe to run multiple times
    const check = await pool.request().query(`
      SELECT COUNT(*) AS cnt
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_NAME = 'Patient' AND COLUMN_NAME = 'CreatedAt'
    `);

    if (check.recordset[0].cnt > 0) {
      console.log('Column CreatedAt already exists — nothing to do.');
      process.exit(0);
    }

    await pool.request().query(`
      ALTER TABLE Patient
      ADD CreatedAt DATETIME NOT NULL DEFAULT GETDATE()
    `);

    console.log('SUCCESS: Column CreatedAt added to Patient table with DEFAULT GETDATE().');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
})();
