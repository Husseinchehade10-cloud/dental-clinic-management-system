/**
 * Migration: create PatientPasswordResetRequest table (idempotent).
 * Run once: node backend/src/config/migrate_patient_reset.js
 */
const { poolPromise } = require('./db');

(async () => {
  try {
    const pool = await poolPromise;

    const check = await pool.request().query(`
      SELECT COUNT(*) AS cnt
      FROM INFORMATION_SCHEMA.TABLES
      WHERE TABLE_NAME = 'PatientPasswordResetRequest'
    `);

    if (check.recordset[0].cnt > 0) {
      console.log('Table PatientPasswordResetRequest already exists — nothing to do.');
      process.exit(0);
    }

    await pool.request().query(`
      CREATE TABLE PatientPasswordResetRequest (
        RequestID   INT          NOT NULL PRIMARY KEY,
        PatientID   INT          NOT NULL,
        Username    NVARCHAR(100) NOT NULL,
        RequestedAt DATETIME     NOT NULL DEFAULT GETDATE(),
        Status      NVARCHAR(20) NOT NULL DEFAULT 'Pending',
        ResolvedAt  DATETIME     NULL,
        ResolvedBy  NVARCHAR(100) NULL
      )
    `);

    console.log('SUCCESS: Table PatientPasswordResetRequest created.');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
})();