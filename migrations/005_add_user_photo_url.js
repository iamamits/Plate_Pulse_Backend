const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

async function addPhotoUrlColumn() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Check if column already exists
    const checkColumn = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name='users' AND column_name='photo_url'
    `);

    if (checkColumn.rows.length === 0) {
      // Add photo_url column
      await client.query(`
        ALTER TABLE users ADD COLUMN photo_url TEXT
      `);
      console.log('✅ Added photo_url column to users table');
    } else {
      console.log('⚠️  Column photo_url already exists, skipping...');
    }

    await client.query('COMMIT');
    console.log('🎉 Migration 005 completed successfully!');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Migration 005 failed:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

addPhotoUrlColumn().catch(console.error);

