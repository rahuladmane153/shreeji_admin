/**
 * Converts the database default and any non-utf8mb4 tables to utf8mb4, so that
 * emoji and non-Latin text can be stored. Safe to re-run; also used by db:init.
 * Run on its own with: npm run db:utf8mb4
 */
const mysql = require('mysql2/promise');
const dbConfig = require('../../common/config/db.config');

const CHARSET = 'utf8mb4';
const COLLATE = 'utf8mb4_unicode_ci';

async function convertToUtf8mb4() {
  const conn = await mysql.createConnection({
    host: dbConfig.HOST,
    port: dbConfig.PORT,
    user: dbConfig.USER,
    password: dbConfig.PASSWORD,
    database: dbConfig.DB,
  });
  try {
    await conn.query(`ALTER DATABASE \`${dbConfig.DB}\` CHARACTER SET ${CHARSET} COLLATE ${COLLATE}`);
    const [tables] = await conn.query(
      `SELECT table_name AS name FROM information_schema.tables
       WHERE table_schema = ? AND table_type = 'BASE TABLE' AND table_collation NOT LIKE 'utf8mb4%'`,
      [dbConfig.DB]
    );
    for (const { name } of tables) {
      // eslint-disable-next-line no-await-in-loop
      await conn.query(`ALTER TABLE \`${name}\` CONVERT TO CHARACTER SET ${CHARSET} COLLATE ${COLLATE}`);
      console.log(`✔ Converted ${name} to ${CHARSET}`);
    }
    console.log(`✔ Database "${dbConfig.DB}" uses ${CHARSET}`);
  } finally {
    await conn.end();
  }
}

module.exports = { convertToUtf8mb4 };

if (require.main === module) {
  convertToUtf8mb4().catch((err) => {
    console.error('❌ utf8mb4 conversion failed:', err.message);
    process.exit(1);
  });
}
