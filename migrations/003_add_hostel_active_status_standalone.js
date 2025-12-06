const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

async function addIsActiveColumn() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Check if column already exists
    const checkColumn = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name='hostels' AND column_name='is_active'
    `);

    if (checkColumn.rows.length === 0) {
      // Add is_active column
      await client.query(`
        ALTER TABLE hostels ADD COLUMN is_active BOOLEAN DEFAULT true
      `);
      console.log('✅ Added is_active column to hostels table');
    } else {
      console.log('⚠️  Column is_active already exists, skipping...');
    }

    // Update existing hostels to be active
    await client.query(`
      UPDATE hostels SET is_active = true WHERE is_active IS NULL
    `);
    console.log('✅ Updated existing hostels to active status');

    await client.query('COMMIT');
    console.log('🎉 Migration completed successfully!');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Migration failed:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

addIsActiveColumn().catch(console.error);

