const { Pool } = require('pg');
require('dotenv').config();

const dbUrl = process.env.DATABASE_URL || '';
const isInternal = dbUrl.includes('railway.internal') || dbUrl.includes('localhost') || dbUrl.includes('127.0.0.1');

const pool = dbUrl
  ? new Pool({
      connectionString: dbUrl,
      ssl: isInternal ? false : { rejectUnauthorized: false },
    })
  : new Pool({
      host: process.env.PGHOST || 'localhost',
      port: Number(process.env.PGPORT || 5432),
      user: process.env.PGUSER || 'postgres',
      password: process.env.PGPASSWORD || 'postgres',
      database: process.env.PGDATABASE || 'syncsquad_db',
    });

pool.on('error', (err) => {
  console.error('[PostgreSQL Pool Error]', err.message);
});

module.exports = { pool };
