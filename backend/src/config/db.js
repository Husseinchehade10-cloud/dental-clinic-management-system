const sql = require('mssql/msnodesqlv8');
require('dotenv').config();

const config = {
  driver: 'ODBC Driver 17 for SQL Server',
  server: process.env.DB_SERVER || 'localhost',
  database: process.env.DB_DATABASE || 'DCMS',
  options: {
    instanceName: process.env.DB_INSTANCE || 'SQLEXPRESS',
    trustedConnection: true, // Windows Authentication via msnodesqlv8
    trustServerCertificate: process.env.DB_TRUST_SERVER_CERTIFICATE === 'true' || true,
    encrypt: process.env.DB_ENCRYPT === 'true' || false,
  },
};

const poolPromise = new sql.ConnectionPool(config)
  .connect()
  .then((pool) => {
    console.log('Connected to SQL Server successfully (Windows Authentication)');
    return pool;
  })
  .catch((err) => {
    console.error('Database connection failed:', err);
    throw err;
  });

module.exports = {
  sql,
  poolPromise,
};
